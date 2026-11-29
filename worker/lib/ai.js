/* Which AI writes the answers. The services named in AI_PROVIDERS (wrangler.jsonc) are tried in order;
 * by default Cloudflare Workers AI first, then Groq. The next service takes over when one has used up
 * its free daily allowance, is busy, fails or sends nothing for AI_FIRST_PIECE_MS (25 s), but only
 * before any text has reached the user. A service with no key is skipped; one that reports its daily
 * allowance used up is skipped until that allowance resets.
 *   workers-ai  Cloudflare Workers AI (AI binding, no key)    see workers-ai.js
 *   groq        Groq (GROQ_API_KEY secret)                     see groq.js
 *   anthropic   Anthropic's Claude (ANTHROPIC_API_KEY, paid)   see claude.js */
import { config } from './config.js';
import { AIError, asAIError, createCleaner, estimateTokens } from './stream.js';
import { workersAi } from './workers-ai.js';
import { groq } from './groq.js';
import { claude } from './claude.js';

export { AIError };

const SERVICES = { 'workers-ai': workersAi, groq, anthropic: claude };
const resting = new Map(); // service id -> time (ms) until which it is skipped

export function aiChain(env) {
  return config(env).aiProviders.map((id) => SERVICES[id]).filter((s) => s && s.ready(env));
}

export function aiReady(env) {
  return aiChain(env).length > 0;
}

/* For tests: forget which services reported their daily allowance used up. */
export function _resetAiForTests() {
  resting.clear();
}

/* Keep only well-formed turns, newest last, starting with the user; refuse an over-long question. */
export function cleanMessages(raw, { maxTurns = 12, maxChars = 4000, maxTotal = 24000 } = {}) {
  if (!Array.isArray(raw) || !raw.length) return { error: 'Please type a question.' };
  let list = raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim() }))
    .filter((m) => m.content);
  const last = list[list.length - 1];
  if (!last || last.role !== 'user') return { error: 'Please type a question.' };
  if (last.content.length > maxChars) return { error: `Please keep a message under ${maxChars.toLocaleString('en-IN')} characters.` };
  list = list.slice(-maxTurns).map((m) => ({ role: m.role, content: m.content.slice(0, maxChars * 2) }));
  while (list.length && list[0].role !== 'user') list.shift();
  const merged = [];
  for (const m of list) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === m.role) prev.content += '\n\n' + m.content;
    else merged.push({ ...m });
  }
  let total = merged.reduce((a, m) => a + m.content.length, 0);
  while (merged.length > 1 && total > maxTotal) {
    total -= merged.shift().content.length;
    while (merged.length && merged[0].role !== 'user') total -= merged.shift().content.length;
  }
  return merged.length ? { list: merged } : { error: 'Please type a question.' };
}

function istClock(ms) {
  const d = new Date(ms + 5.5 * 3600 * 1000);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
}

export function friendlyError(err) {
  const e = asAIError(err);
  switch (e.kind) {
    case 'used_up':
      return `Today's free AI answers have run out. Please try again after ${istClock(e.until || Date.now())} (India time).`;
    case 'busy':
      return 'The AI service is busy right now. Please try again in a minute.';
    case 'too_long':
      return 'This conversation is too long for the AI service. Start a new chat, or ask a shorter question.';
    case 'not_set_up':
      return 'The assistant is not set up correctly yet. Please tell Dr. Panda.';
    case 'bad_request':
      return 'The AI service could not process this message. Please rephrase it or start a new chat.';
    default:
      return 'Something went wrong while answering. Please try again.';
  }
}

/* The request each service receives: the same instructions, plus one line naming the model that
 * answers, so the assistant can say truthfully what it runs on. */
function requestFor(service, env, req) {
  const base = Array.isArray(req.system) ? req.system : [{ type: 'text', text: String(req.system || '') }];
  const blocks = [...base, { type: 'text', text: `AI SERVICE: This answer is written by ${service.about(env)}.` }];
  return {
    mode: req.mode,
    maxTokens: req.maxTokens,
    messages: req.messages,
    systemBlocks: blocks,
    system: blocks.map((b) => b.text).join('\n\n'),
  };
}

function withTimeout(promise, ms, controller) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AIError('busy', `no answer within ${ms / 1000} s`));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const ORDER = ['busy', 'too_long', 'bad_request', 'failed', 'empty', 'used_up', 'not_set_up'];

function finalError(errors, soonest) {
  const pick = errors.slice().sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))[0];
  if (soonest < Infinity && (!pick || pick.kind === 'used_up' || pick.kind === 'not_set_up')) {
    return new AIError('used_up', 'every free AI allowance is used up for now', { until: soonest });
  }
  return pick || new AIError('not_set_up', 'no AI service is set up');
}

/* Yields the answer in pieces as it is written; returns { provider, usage: { in, out } }. */
export async function* answerPieces(env, req, { onFailover } = {}) {
  const C = config(env);
  const errors = [];
  let soonest = Infinity;
  for (const service of aiChain(env)) {
    const until = resting.get(service.id) || 0;
    if (until > Date.now()) {
      soonest = Math.min(soonest, until);
      continue;
    }
    const request = requestFor(service, env, req);
    const controller = new AbortController();
    const cleaner = createCleaner();
    const it = service.stream(env, request, controller.signal);
    let text = '';
    try {
      for (;;) {
        const step = await withTimeout(it.next(), text.trim() ? C.aiNextPieceMs : C.aiFirstPieceMs, controller);
        const piece = step.done ? cleaner.end() : cleaner.push(step.value);
        if (piece) {
          text += piece;
          yield piece;
        }
        if (step.done) {
          if (!text.trim()) throw new AIError('empty', 'the service sent no text');
          const u = step.value || {};
          return {
            provider: service.id,
            usage: {
              in: u.in || estimateTokens(request.system + request.messages.map((m) => m.content).join('\n')),
              out: u.out || estimateTokens(text),
            },
          };
        }
      }
    } catch (err) {
      const e = asAIError(err);
      if (text.trim()) throw e; // part of the answer is already on the user's screen
      if (e.kind === 'used_up') {
        const back = e.until || Date.now() + 3600 * 1000;
        resting.set(service.id, back);
        soonest = Math.min(soonest, back);
      }
      console.error(`AI service ${service.id} failed (${e.kind}):`, String(e.message).slice(0, 300));
      if (onFailover) {
        try { await onFailover(service.id, e); } catch { /* counting must not stop the answer */ }
      }
      errors.push(e);
    }
  }
  throw finalError(errors, soonest);
}

/* The whole answer at once (Telegram). */
export async function askAI(env, req, hooks) {
  const it = answerPieces(env, req, hooks);
  let text = '';
  for (;;) {
    const step = await it.next();
    if (step.done) return { text: text.trim(), ...step.value };
    text += step.value;
  }
}

/* Streams the answer to the browser as Server-Sent Events: "meta" first (sources, messages left),
 * then "delta" pieces of text, then "done", or "error" with a message a person can act on. */
export function streamAnswer(env, req, { meta, onDone, onError, onFailover }) {
  const enc = new TextEncoder();
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const send = (event, data) => writer.write(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  const pump = (async () => {
    let full = '';
    try {
      await send('meta', meta);
      const it = answerPieces(env, req, { onFailover });
      for (;;) {
        const step = await it.next();
        if (step.done) {
          await send('done', { stop: 'end_turn', provider: step.value.provider });
          if (onDone) await onDone({ text: full, ...step.value });
          break;
        }
        full += step.value;
        await send('delta', { t: step.value });
      }
    } catch (err) {
      const e = asAIError(err);
      try { await send('error', { message: friendlyError(e), code: e.kind }); } catch { /* the browser has gone */ }
      if (onError) await onError(e, { partial: full });
    } finally {
      try { await writer.close(); } catch { /* already closed */ }
    }
  })();
  return { readable, pump };
}
