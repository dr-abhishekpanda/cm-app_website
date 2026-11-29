/* Groq (https://console.groq.com), through its OpenAI-compatible API. It writes the answers when
 * Workers AI has used up its free daily allowance, is busy or fails. It needs the GROQ_API_KEY secret
 * (the free plan needs no card). Groq's terms do not allow it to train on the text it is sent.
 * The free plan caps each request (8,000 tokens a minute for gpt-oss-120b), so long conversations
 * are shortened from the oldest turn to fit GROQ_MAX_REQUEST_TOKENS. */
import { config } from './config.js';
import { AIError, sseEvents, pieceOf, estimateTokens } from './stream.js';

const NAMES = {
  'openai/gpt-oss-120b': "OpenAI's open model gpt-oss-120b",
};

/* Keeps the newest turns that fit the token budget (the question itself is always kept). */
export function fitBudget(system, messages, budget) {
  const cost = (list) => estimateTokens(system) + list.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0);
  let list = messages.slice();
  while (list.length > 1 && cost(list) > budget) {
    list = list.slice(1);
    while (list.length > 1 && list[0].role !== 'user') list = list.slice(1);
  }
  return list;
}

export async function groqError(res) {
  const text = await res.text().catch(() => '');
  let msg = text;
  try { msg = JSON.parse(text).error.message || text; } catch { /* not JSON */ }
  const s = res.status;
  if (s === 401 || s === 403) return new AIError('not_set_up', msg, { status: s });
  if (s === 413) return new AIError('too_long', msg, { status: s });
  if (s === 429) {
    if (/per day|\((TPD|RPD)\)|daily/i.test(msg)) {
      const wait = parseInt(res.headers.get('retry-after') || '', 10);
      const seconds = Math.min(Math.max(Number.isFinite(wait) ? wait : 3600, 60), 86400);
      return new AIError('used_up', msg, { status: s, until: Date.now() + seconds * 1000 });
    }
    return new AIError('busy', msg, { status: s });
  }
  if (s === 400 || s === 404 || s === 422) return new AIError('bad_request', msg, { status: s });
  return new AIError('busy', msg, { status: s });
}

export const groq = {
  id: 'groq',
  label: 'Groq',
  ready: (env) => Boolean(env.GROQ_API_KEY),
  about(env) {
    const model = config(env).groqModel;
    return `${NAMES[model] || model}, run on Groq`;
  },
  async *stream(env, { system, messages, maxTokens }, signal) {
    const C = config(env);
    const reasoning = /^openai\/gpt-oss/.test(C.groqModel);
    // gpt-oss thinks briefly before it answers; that counts against max_completion_tokens.
    const maxOut = maxTokens + (reasoning ? 300 : 0);
    const fitted = fitBudget(system, messages, C.groqMaxRequestTokens - maxOut);
    const res = await fetch(`${C.groqBase}/chat/completions`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.GROQ_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: C.groqModel,
        messages: [{ role: 'system', content: system }, ...fitted],
        max_completion_tokens: maxOut,
        stream: true,
        ...(reasoning ? { reasoning_effort: 'low', include_reasoning: false } : {}),
      }),
      signal,
    });
    if (!res.ok || !res.body) throw await groqError(res);
    let usage = null;
    for await (const ev of sseEvents(res.body)) {
      if (ev.error) throw new AIError('failed', ev.error.message || 'stream error');
      const piece = pieceOf(ev);
      if (piece) yield piece;
      const u = (ev.x_groq && ev.x_groq.usage) || ev.usage;
      if (u) usage = u;
    }
    return { in: (usage && usage.prompt_tokens) || 0, out: (usage && usage.completion_tokens) || 0 };
  },
};
