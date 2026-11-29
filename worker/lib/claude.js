/* Anthropic's Claude Messages API. Not used by default: add "anthropic" to AI_PROVIDERS in
 * wrangler.jsonc and set the ANTHROPIC_API_KEY secret (paid, by tokens) to use it. The fixed
 * instructions are marked for prompt caching, so repeated requests cost less. */
import { config } from './config.js';
import { AIError, sseEvents } from './stream.js';

export async function claudeError(res) {
  const detail = await res.text().catch(() => '');
  const s = res.status;
  const extra = { status: s, detail: detail.slice(0, 400) };
  if (s === 401 || s === 403) return new AIError('not_set_up', `Claude API returned ${s}`, extra);
  if (s === 429 || s === 529 || s === 503) return new AIError('busy', `Claude API returned ${s}`, extra);
  if (s === 413) return new AIError('too_long', `Claude API returned ${s}`, extra);
  if (s === 400 || s === 404) return new AIError('bad_request', `Claude API returned ${s}`, extra);
  return new AIError('failed', `Claude API returned ${s}`, extra);
}

export const claude = {
  id: 'anthropic',
  label: "Anthropic's Claude",
  ready: (env) => Boolean(env.ANTHROPIC_API_KEY),
  about: (env) => `Anthropic's Claude (${config(env).claudeModel})`,
  async *stream(env, { systemBlocks, messages, maxTokens }, signal) {
    const C = config(env);
    const res = await fetch(`${C.anthropicBase}/v1/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model: C.claudeModel, max_tokens: maxTokens, system: systemBlocks, messages, stream: true }),
      signal,
    });
    if (!res.ok || !res.body) throw await claudeError(res);
    let usage = {};
    for await (const ev of sseEvents(res.body)) {
      if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
        yield ev.delta.text;
      } else if (ev.type === 'message_start' && ev.message && ev.message.usage) {
        usage = { ...usage, ...ev.message.usage };
      } else if (ev.type === 'message_delta' && ev.usage) {
        usage = { ...usage, ...ev.usage };
      } else if (ev.type === 'error') {
        throw new AIError(ev.error && ev.error.type === 'overloaded_error' ? 'busy' : 'failed', (ev.error && ev.error.message) || 'stream error');
      }
    }
    return {
      in: (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0),
      out: usage.output_tokens || 0,
    };
  },
};
