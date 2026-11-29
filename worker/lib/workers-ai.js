/* Cloudflare Workers AI, through the Worker's AI binding ("ai" in wrangler.jsonc). It needs no key:
 * every Cloudflare account gets 10,000 free Neurons a day, and the allowance resets at 00:00 UTC
 * (5:30 am IST). On the Workers Free plan, requests then fail until the reset, so the next service
 * in AI_PROVIDERS (Groq) takes over. Cloudflare keeps no prompts or answers and does not train on them. */
import { config } from './config.js';
import { AIError, sseEvents, pieceOf } from './stream.js';

const NAMES = {
  '@cf/google/gemma-4-26b-a4b-it': "Google's open model Gemma 4 (26B)",
};

export function nextUtcMidnight(now = Date.now()) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

/* Workers AI errors carry a numeric code in their message, for example
 * "3036: You have used up your daily free allocation of 10,000 neurons ...". */
export function workersAiError(err) {
  if (err instanceof AIError) return err;
  const msg = String((err && err.message) || err || '');
  if (/\b3036\b|daily free allocation/i.test(msg)) return new AIError('used_up', msg, { until: nextUtcMidnight() });
  if (/\b(3040|3007|3008)\b|capacity|timed? ?out|aborted/i.test(msg)) return new AIError('busy', msg);
  if (/\b3006\b|too large/i.test(msg)) return new AIError('too_long', msg);
  if (/\b(5035|5007|3042|5028|5018|3041|5016|3023)\b|no such model|workers paid|deprecated/i.test(msg)) return new AIError('not_set_up', msg);
  if (/\b(5006|5004|3003)\b|invalid|required propert|additional propert|not met|schema/i.test(msg)) return new AIError('bad_request', msg);
  return new AIError('failed', msg);
}

/* Local tests only: `wrangler dev` cannot reach Workers AI without a Cloudflare login, so the tests set
 * WORKERS_AI_TEST_URL to a stand-in that answers the way the binding does. Never set in production. */
async function run(env, model, input) {
  if (env.WORKERS_AI_TEST_URL) {
    const res = await fetch(env.WORKERS_AI_TEST_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, input }),
    });
    if (!res.ok) throw new Error(await res.text());
    return input.stream ? res.body : res.json();
  }
  return env.AI.run(model, input);
}

async function* eventsOf(result) {
  if (result && typeof result.getReader === 'function') {
    yield* sseEvents(result);
  } else if (result && typeof result === 'object') {
    yield result; // a service that answered in one piece
  }
}

export const workersAi = {
  id: 'workers-ai',
  label: 'Cloudflare Workers AI',
  ready: (env) => Boolean(env.WORKERS_AI_TEST_URL || (env.AI && typeof env.AI.run === 'function')),
  about(env) {
    const model = config(env).workersAiModel;
    return `${NAMES[model] || model}, run on Cloudflare Workers AI`;
  },
  async *stream(env, { system, messages, maxTokens, mode }) {
    const model = config(env).workersAiModel;
    const chat = [{ role: 'system', content: system }, ...messages];
    let result;
    try {
      result = await run(env, model, {
        messages: chat,
        max_completion_tokens: maxTokens,
        temperature: mode === 'grounded' ? 0.3 : 0.7,
        chat_template_kwargs: { enable_thinking: false },
        stream: true,
      });
    } catch (err) {
      const e = workersAiError(err);
      if (e.kind !== 'bad_request') throw e;
      // A model that refuses one of the settings above: ask once more with the plainest request.
      console.warn('Workers AI refused the request settings; retrying without them:', e.message.slice(0, 300));
      try {
        result = await run(env, model, { messages: chat, max_tokens: maxTokens, stream: true });
      } catch (err2) {
        throw workersAiError(err2);
      }
    }
    let usage = null;
    try {
      for await (const ev of eventsOf(result)) {
        if (ev.error || ev.errors) throw workersAiError(new Error(JSON.stringify(ev.error || ev.errors)));
        const piece = pieceOf(ev);
        if (piece) yield piece;
        if (ev.usage) usage = ev.usage;
      }
    } catch (err) {
      throw workersAiError(err);
    }
    return { in: (usage && usage.prompt_tokens) || 0, out: (usage && usage.completion_tokens) || 0 };
  },
};
