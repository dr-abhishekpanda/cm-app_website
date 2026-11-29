/* Helpers shared by the AI services: an error type that says what went wrong, reading
 * Server-Sent Events, taking the text out of each event, removing a model's chat-format markers,
 * and a rough token count. */

/* kind: 'used_up' (daily free allowance spent), 'busy', 'too_long', 'not_set_up' (no key, wrong key,
 * model not available), 'bad_request' (a setting the service refused), 'empty' or 'failed'. */
export class AIError extends Error {
  constructor(kind, message, extra = {}) {
    super(message || kind);
    this.kind = kind;
    Object.assign(this, extra);
  }
}

export function asAIError(err) {
  if (err instanceof AIError) return err;
  return new AIError('failed', String((err && err.message) || err || 'unknown error'));
}

const DONE = Symbol('done');

function parseEvent(chunk) {
  const data = chunk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
  if (!data) return null;
  if (data === '[DONE]') return DONE;
  try { return JSON.parse(data); } catch { return null; }
}

/* Yields the JSON of each "data:" event in a Server-Sent Events byte stream, until "data: [DONE]". */
export async function* sseEvents(body) {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let cut;
      while ((cut = buf.indexOf('\n\n')) >= 0) {
        const ev = parseEvent(buf.slice(0, cut));
        buf = buf.slice(cut + 2);
        if (ev === DONE) return;
        if (ev) yield ev;
      }
    }
    const last = parseEvent(buf + dec.decode());
    if (last && last !== DONE) yield last;
  } finally {
    try { await reader.cancel(); } catch { /* already closed */ }
  }
}

/* The answer text in one event, in the formats the services use: OpenAI-style chunks
 * (Groq, newer Workers AI models), whole messages, or older Workers AI models' { response }.
 * Reasoning ("thinking") fields are never shown. */
export function pieceOf(ev) {
  if (!ev || typeof ev !== 'object') return '';
  const c = Array.isArray(ev.choices) ? ev.choices[0] : null;
  if (c) {
    if (c.delta && typeof c.delta.content === 'string') return c.delta.content;
    if (c.message && typeof c.message.content === 'string') return c.message.content;
    if (typeof c.text === 'string') return c.text;
    return '';
  }
  if (typeof ev.response === 'string') return ev.response;
  return '';
}

/* Open models sometimes let their chat-format markers into the text, such as Gemma's
 * "<|channel>thought ... <channel|>" block or gpt-oss's "<|return|>". This removes them while the
 * text streams, holding back the last few characters while a marker may still be arriving. */
const MARKER = /<\|[a-z_]{1,24}\|?>|<[a-z_]{1,24}\|>/g;
const PARTIAL = /<\|?[a-z_]{0,24}\|?$/;
const THOUGHT_OPEN = /<\|channel\|?>/;
const THOUGHT_CLOSE = '<channel|>';

export function createCleaner() {
  let held = '';
  let inThought = false;
  const flush = (final) => {
    let out = '';
    for (;;) {
      if (inThought) {
        const end = held.indexOf(THOUGHT_CLOSE);
        if (end < 0) {
          held = final ? '' : held.slice(-THOUGHT_CLOSE.length);
          return out.replace(MARKER, '');
        }
        held = held.slice(end + THOUGHT_CLOSE.length);
        inThought = false;
        continue;
      }
      const m = held.match(THOUGHT_OPEN);
      if (!m) break;
      out += held.slice(0, m.index);
      held = held.slice(m.index + m[0].length);
      inThought = true;
    }
    let text = (out + held).replace(MARKER, '');
    held = '';
    if (!final) {
      const tail = text.match(PARTIAL);
      if (tail && tail[0]) {
        held = tail[0];
        text = text.slice(0, -tail[0].length);
      }
    }
    return text;
  };
  return {
    push: (piece) => { held += piece; return flush(false); },
    end: () => flush(true),
  };
}

/* A cautious token estimate: UTF-8 bytes divided by 3. English runs at about 4 characters a token,
 * so this over-counts it; Odia and Hindi letters take 3 bytes each, so it suits them too. */
const enc = new TextEncoder();
export function estimateTokens(text) {
  return Math.ceil(enc.encode(String(text || '')).length / 3);
}
