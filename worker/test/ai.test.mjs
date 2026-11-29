/* Unit tests of the AI services and the order they are tried in (worker/lib/ai.js), with stand-ins for
 * the Workers AI binding and the Groq and Anthropic APIs. No network, no keys.
 *   node --test worker/test/ai.test.mjs */
import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { answerPieces, askAI, streamAnswer, aiChain, aiReady, friendlyError, cleanMessages, _resetAiForTests } from '../lib/ai.js';
import { createCleaner, pieceOf, sseEvents, estimateTokens, AIError } from '../lib/stream.js';
import { fitBudget } from '../lib/groq.js';
import { workersAiError, nextUtcMidnight } from '../lib/workers-ai.js';

const enc = new TextEncoder();

/* A byte stream of Server-Sent Events, cut into uneven pieces as a network would. */
function sse(events, { done = true, cut = 7 } = {}) {
  const text = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + (done ? 'data: [DONE]\n\n' : '');
  const bytes = enc.encode(text);
  let i = 0;
  return new ReadableStream({
    pull(ctrl) {
      if (i >= bytes.length) return ctrl.close();
      ctrl.enqueue(bytes.slice(i, i + cut));
      i += cut;
    },
  });
}
const chunks = (text, size = 5) => (text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) || []).map((t) => ({ choices: [{ index: 0, delta: { content: t } }] }));

function fakeBinding(behaviour) {
  const ai = { calls: [] };
  ai.run = async (model, input) => {
    ai.calls.push({ model, input });
    return behaviour(input, ai.calls.length);
  };
  return ai;
}

let realFetch;
let fetchCalls;
function fakeFetch(handler) {
  fetchCalls = [];
  globalThis.fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    fetchCalls.push({ url: String(url), headers: init.headers || {}, body });
    return handler(String(url), body, init);
  };
}
const groqAnswer = (text) => new Response(sse([...chunks(text), { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], x_groq: { usage: { prompt_tokens: 900, completion_tokens: 40 } } }]), { status: 200, headers: { 'content-type': 'text/event-stream' } });
const groqFail = (status, message, headers = {}) => new Response(JSON.stringify({ error: { message } }), { status, headers: { 'content-type': 'application/json', ...headers } });

const REQ = {
  mode: 'general',
  system: [{ type: 'text', text: 'BASE INSTRUCTIONS', cache_control: { type: 'ephemeral' } }, { type: 'text', text: 'Context line' }],
  messages: [{ role: 'user', content: 'How do I write a prompt?' }],
  maxTokens: 500,
};
const env = (extra = {}) => ({ AI_PROVIDERS: 'workers-ai,groq', ...extra });

beforeEach(() => { realFetch = globalThis.fetch; _resetAiForTests(); });
afterEach(() => { globalThis.fetch = realFetch; });

test('text is taken from every event format; reasoning is never shown', () => {
  assert.equal(pieceOf({ choices: [{ delta: { content: 'Hi' } }] }), 'Hi');
  assert.equal(pieceOf({ choices: [{ delta: { reasoning_content: 'thinking...' } }] }), '');
  assert.equal(pieceOf({ choices: [{ delta: { reasoning: 'thinking...', content: '' } }] }), '');
  assert.equal(pieceOf({ choices: [{ message: { content: 'Whole answer', reasoning_content: 'x' } }] }), 'Whole answer');
  assert.equal(pieceOf({ response: 'Older format' }), 'Older format');
  assert.equal(pieceOf({ usage: { prompt_tokens: 3 } }), '');
});

test('Server-Sent Events are read across uneven pieces and stop at [DONE]', async () => {
  const got = [];
  for await (const ev of sseEvents(sse([{ a: 1 }, { b: 'two\nlines' }, { c: 3 }], { cut: 3 }))) got.push(ev);
  assert.deepEqual(got, [{ a: 1 }, { b: 'two\nlines' }, { c: 3 }]);
  const crlf = new ReadableStream({ start(c) { c.enqueue(enc.encode('event: x\r\ndata: {"n":1}\r\n\r\ndata: [DONE]\r\n\r\ndata: {"n":2}\r\n\r\n')); c.close(); } });
  const got2 = [];
  for await (const ev of sseEvents(crlf)) got2.push(ev);
  assert.deepEqual(got2, [{ n: 1 }]);
});

test('chat-format markers and thinking blocks never reach the user, even when split', () => {
  const run = (pieces) => { const c = createCleaner(); return pieces.map((p) => c.push(p)).join('') + c.end(); };
  assert.equal(run(['Hello', ' world<|ret', 'urn|>']), 'Hello world');
  assert.equal(run(['<|chan', 'nel>thought\nI should list steps', '...<chan', 'nel|>Here are the steps.']), 'Here are the steps.');
  assert.equal(run(['Use <b>bold</b> and x < y, a<', 'b']), 'Use <b>bold</b> and x < y, a<b');
  assert.equal(run(['Answer<turn|>']), 'Answer');
  assert.equal(run(['<|channel>thought never closed']), '');
});

test('a cautious token estimate', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abcdef'), 2);
  assert.ok(estimateTokens('ଓଡ଼ିଆ') >= 5, 'Odia letters count about one token each');
});

test('long conversations are shortened from the oldest turn for Groq; the question stays', () => {
  const msgs = [];
  for (let i = 0; i < 10; i++) msgs.push({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(3000) });
  msgs.push({ role: 'user', content: 'final question' });
  const fitted = fitBudget('system', msgs, 3000);
  assert.equal(fitted.at(-1).content, 'final question');
  assert.equal(fitted[0].role, 'user');
  assert.ok(fitted.length < msgs.length);
  assert.deepEqual(fitBudget('s', [{ role: 'user', content: 'y'.repeat(99999) }], 10).length, 1, 'never drops the question itself');
});

test('Workers AI errors are told apart by their codes', () => {
  const used = workersAiError(new Error('3036: You have used up your daily free allocation of 10,000 neurons. Please upgrade to Cloudflare\'s Workers Paid plan if you would like to continue usage.'));
  assert.equal(used.kind, 'used_up');
  assert.equal(used.until, nextUtcMidnight());
  assert.equal(new Date(used.until).getUTCHours(), 0);
  assert.equal(workersAiError(new Error('3040: Capacity temporarily exceeded, please try again.')).kind, 'busy');
  assert.equal(workersAiError(new Error('5035: This model requires the Workers Paid plan')).kind, 'not_set_up');
  assert.equal(workersAiError(new Error('5007: No such model @cf/x or task')).kind, 'not_set_up');
  assert.equal(workersAiError(new Error("5006: Error: additional properties at '/' are not allowed")).kind, 'bad_request');
  assert.equal(workersAiError(new Error('something odd')).kind, 'failed');
});

test('services are tried in the configured order, and only those that are set up', () => {
  const AI = fakeBinding(() => sse([]));
  assert.deepEqual(aiChain(env({ AI })).map((s) => s.id), ['workers-ai']);
  assert.deepEqual(aiChain(env({ AI, GROQ_API_KEY: 'k' })).map((s) => s.id), ['workers-ai', 'groq']);
  assert.deepEqual(aiChain({ AI, GROQ_API_KEY: 'k', ANTHROPIC_API_KEY: 'a', AI_PROVIDERS: 'Claude, cloudflare' }).map((s) => s.id), ['anthropic', 'workers-ai']);
  assert.deepEqual(aiChain({ AI }).map((s) => s.id), ['workers-ai'], 'the default order is workers-ai, groq');
  assert.equal(aiReady({ AI_PROVIDERS: 'workers-ai,groq' }), false, 'no binding and no key: AI is off');
});

test('Workers AI answers first, with the settings it needs', async () => {
  const AI = fakeBinding(() => sse(chunks('**Answer** for you.')));
  const out = await askAI(env({ AI, GROQ_API_KEY: 'k' }), { ...REQ, mode: 'grounded' });
  assert.equal(out.provider, 'workers-ai');
  assert.equal(out.text, '**Answer** for you.');
  assert.ok(out.usage.in > 0 && out.usage.out > 0, 'usage is estimated when the service gives none');
  const { model, input } = AI.calls[0];
  assert.equal(model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(input.stream, true);
  assert.equal(input.max_completion_tokens, 500);
  assert.equal(input.temperature, 0.3, 'notes-only answers keep close to the notes');
  assert.deepEqual(input.chat_template_kwargs, { enable_thinking: false });
  assert.equal(input.messages[0].role, 'system');
  assert.match(input.messages[0].content, /^BASE INSTRUCTIONS\n\nContext line\n\nAI SERVICE: This answer is written by Google's open model Gemma 4 \(26B\), run on Cloudflare Workers AI\.$/);
  assert.deepEqual(input.messages.slice(1), REQ.messages);
});

test('a setting Workers AI refuses is dropped and the question asked again', async () => {
  const AI = fakeBinding((input) => {
    if (input.chat_template_kwargs) throw new Error("5006: Error: additional properties at '/chat_template_kwargs' are not allowed");
    return sse(chunks('Plain answer'));
  });
  const out = await askAI(env({ AI }), REQ);
  assert.equal(out.text, 'Plain answer');
  assert.equal(AI.calls.length, 2);
  assert.deepEqual(Object.keys(AI.calls[1].input).sort(), ['max_tokens', 'messages', 'stream']);
});

test('when Workers AI has used up its Neurons, Groq takes over, and Workers AI rests until 00:00 UTC', async () => {
  const AI = fakeBinding(() => { throw new Error('3036: You have used up your daily free allocation of 10,000 neurons.'); });
  fakeFetch(() => groqAnswer('Groq answer'));
  const e = env({ AI, GROQ_API_KEY: 'gsk_test' });
  const failed = [];
  const out = await askAI(e, REQ, { onFailover: (id, err) => failed.push(`${id}:${err.kind}`) });
  assert.equal(out.provider, 'groq');
  assert.equal(out.text, 'Groq answer');
  assert.deepEqual(out.usage, { in: 900, out: 40 });
  assert.deepEqual(failed, ['workers-ai:used_up']);
  const call = fetchCalls[0];
  assert.equal(call.url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(call.headers.authorization, 'Bearer gsk_test');
  assert.equal(call.body.model, 'openai/gpt-oss-120b');
  assert.equal(call.body.reasoning_effort, 'low');
  assert.equal(call.body.include_reasoning, false);
  assert.equal(call.body.max_completion_tokens, 800, 'room for gpt-oss to think briefly');
  assert.match(call.body.messages[0].content, /AI SERVICE: This answer is written by OpenAI's open model gpt-oss-120b, run on Groq\./);

  const again = await askAI(e, REQ);
  assert.equal(again.provider, 'groq');
  assert.equal(AI.calls.length, 1, 'Workers AI is not asked again until its allowance resets');
  _resetAiForTests();
  await askAI(e, REQ);
  assert.equal(AI.calls.length, 2);
});

test('with no Groq key, a used-up allowance is explained with the time it comes back', async () => {
  const AI = fakeBinding(() => { throw new Error('3036: You have used up your daily free allocation of 10,000 neurons.'); });
  await assert.rejects(askAI(env({ AI }), REQ), (err) => {
    assert.equal(err.kind, 'used_up');
    assert.match(friendlyError(err), /run out\. Please try again after 5:30 am \(India time\)/);
    return true;
  });
  await assert.rejects(askAI(env({ AI }), REQ), (err) => err.kind === 'used_up', 'still explained while Workers AI rests');
  assert.equal(AI.calls.length, 1);
});

test('Groq errors: daily limit rests it, a minute limit is "busy", an over-long request is "too long"', async () => {
  const AI = fakeBinding(() => { throw new Error('3040: Capacity temporarily exceeded, please try again.'); });
  fakeFetch(() => groqFail(429, 'Rate limit reached for model `openai/gpt-oss-120b` on tokens per day (TPD): Limit 200000, Used 199500, Requested 3000.', { 'retry-after': '600' }));
  const before = Date.now();
  await assert.rejects(askAI(env({ AI, GROQ_API_KEY: 'k' }), REQ), (err) => err.kind === 'busy', 'Workers AI busy beats Groq used up: try again in a minute');
  await assert.rejects(askAI(env({ AI: fakeBinding(() => { throw new Error('3036: daily free allocation'); }), GROQ_API_KEY: 'k' }), REQ), (err) => {
    assert.equal(err.kind, 'used_up');
    assert.ok(err.until >= before + 600 * 1000 - 50 && err.until <= Date.now() + 600 * 1000, 'Groq comes back after its retry-after');
    return true;
  });
  _resetAiForTests();
  fakeFetch(() => groqFail(429, 'Rate limit reached for model `openai/gpt-oss-120b` on tokens per minute (TPM): Limit 8000, Used 7000, Requested 3000.'));
  await assert.rejects(askAI(env({ AI: fakeBinding(() => { throw new Error('3036: x'); }), GROQ_API_KEY: 'k' }), REQ), (err) => err.kind === 'busy');
  _resetAiForTests();
  fakeFetch(() => groqFail(413, 'Request too large for model `openai/gpt-oss-120b` on tokens per minute (TPM): Limit 8000, Requested 9000'));
  await assert.rejects(askAI(env({ AI: fakeBinding(() => { throw new Error('3036: x'); }), GROQ_API_KEY: 'k' }), REQ), (err) => {
    assert.match(friendlyError(err), /too long/);
    return err.kind === 'too_long';
  });
  _resetAiForTests();
  fakeFetch(() => groqFail(401, 'Invalid API Key'));
  await assert.rejects(askAI(env({ AI: fakeBinding(() => { throw new Error('3036: x'); }), GROQ_API_KEY: 'bad' }), REQ), (err) => err.kind === 'used_up', 'a wrong Groq key is logged; users are told the allowance is used up');
});

test('a service that sends nothing in time is passed over', async () => {
  const AI = fakeBinding(() => new Promise(() => {}));
  fakeFetch(() => groqAnswer('Quick answer'));
  const out = await askAI(env({ AI, GROQ_API_KEY: 'k', AI_FIRST_PIECE_MS: '60' }), REQ);
  assert.equal(out.provider, 'groq');
});

test('once part of an answer is on screen, the next service does not start over', async () => {
  let pulls = 0;
  const AI = fakeBinding(() => new ReadableStream({
    pull(c) {
      pulls += 1;
      if (pulls === 1) c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Half an ans' } }] })}\n\n`));
      else c.error(new Error('3040: Capacity temporarily exceeded'));
    },
  }));
  fakeFetch(() => groqAnswer('should not be used'));
  const pieces = [];
  await assert.rejects((async () => { for await (const p of answerPieces(env({ AI, GROQ_API_KEY: 'k' }), REQ)) pieces.push(p); })(), (err) => err.kind === 'busy');
  assert.equal(pieces.join(''), 'Half an ans');
  assert.equal(fetchCalls.length, 0);
});

test('an empty answer counts as a failure', async () => {
  const AI = fakeBinding(() => sse([{ choices: [{ delta: { content: '' } }] }]));
  fakeFetch(() => groqAnswer('Groq filled in'));
  assert.equal((await askAI(env({ AI, GROQ_API_KEY: 'k' }), REQ)).text, 'Groq filled in');
});

test('Workers AI in the older { response } format, or in one piece, also works', async () => {
  const older = fakeBinding(() => sse([{ response: 'Old ' }, { response: 'style' }, { response: '', usage: { prompt_tokens: 50, completion_tokens: 2 } }]));
  const a = await askAI(env({ AI: older }), REQ);
  assert.equal(a.text, 'Old style');
  assert.deepEqual(a.usage, { in: 50, out: 2 });
  const whole = fakeBinding(() => ({ choices: [{ message: { content: 'All at once' } }], usage: { prompt_tokens: 10, completion_tokens: 3 } }));
  assert.equal((await askAI(env({ AI: whole }), REQ)).text, 'All at once');
});

test('Claude, when listed, gets cached instructions and the model line as its own block', async () => {
  fakeFetch(() => new Response(sse([
    { type: 'message_start', message: { usage: { input_tokens: 100, cache_read_input_tokens: 50, output_tokens: 1 } } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Claude ' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'answer' } },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 20 } },
  ], { done: false }), { status: 200 }));
  const out = await askAI({ AI_PROVIDERS: 'anthropic', ANTHROPIC_API_KEY: 'sk-test' }, REQ);
  assert.equal(out.provider, 'anthropic');
  assert.equal(out.text, 'Claude answer');
  assert.deepEqual(out.usage, { in: 150, out: 20 });
  const body = fetchCalls[0].body;
  assert.equal(body.model, 'claude-haiku-5-5');
  assert.equal(body.system[0].cache_control.type, 'ephemeral');
  assert.match(body.system.at(-1).text, /^AI SERVICE: This answer is written by Anthropic's Claude/);
  assert.equal(fetchCalls[0].headers['anthropic-version'], '2023-06-01');
});

test('the browser stream: meta, pieces, done with the service; or an error it can show', async () => {
  const read = async (readable) => {
    const raw = await new Response(readable).text();
    return raw.trim().split('\n\n').map((b) => ({ ev: b.match(/^event: (.+)$/m)[1], data: JSON.parse(b.match(/^data: (.+)$/m)[1]) }));
  };
  const AI = fakeBinding(() => sse(chunks('Streamed answer')));
  let done = null;
  const ok = streamAnswer(env({ AI }), REQ, { meta: { sources: [] }, onDone: (r) => { done = r; } });
  const events = await read(ok.readable);
  await ok.pump;
  assert.equal(events[0].ev, 'meta');
  assert.equal(events.filter((e) => e.ev === 'delta').map((e) => e.data.t).join(''), 'Streamed answer');
  assert.deepEqual(events.at(-1), { ev: 'done', data: { stop: 'end_turn', provider: 'workers-ai' } });
  assert.equal(done.provider, 'workers-ai');
  assert.equal(done.text, 'Streamed answer');

  _resetAiForTests();
  const spent = fakeBinding(() => { throw new Error('3036: daily free allocation'); });
  let failure = null;
  const bad = streamAnswer(env({ AI: spent }), REQ, { meta: {}, onError: (err, info) => { failure = { kind: err.kind, partial: info.partial }; } });
  const evs = await read(bad.readable);
  await bad.pump;
  assert.equal(evs.at(-1).ev, 'error');
  assert.equal(evs.at(-1).data.code, 'used_up');
  assert.match(evs.at(-1).data.message, /5:30 am/);
  assert.deepEqual(failure, { kind: 'used_up', partial: '' });
});

test('messages are cleaned before any service sees them', () => {
  assert.equal(cleanMessages([]).error, 'Please type a question.');
  const { list } = cleanMessages([{ role: 'assistant', content: 'hi' }, { role: 'user', content: ' a ' }, { role: 'user', content: 'b' }]);
  assert.deepEqual(list, [{ role: 'user', content: 'a\n\nb' }]);
  assert.match(cleanMessages([{ role: 'user', content: 'x'.repeat(4001) }]).error, /under 4,000 characters/);
  assert.ok(new AIError('busy') instanceof Error);
});
