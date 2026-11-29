/* What happens when the free AI allowances run out, run locally with `wrangler dev` and the stand-ins
 * in mock-apis.mjs. Kept apart from integration.test.mjs because a used-up service stays skipped for
 * the rest of the server's life, as it would until the daily reset. From the repository root:
 *   node --test worker/test/fallback.test.mjs */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDevServer, TEST } from './dev-server.mjs';

let server;
let BASE;
let mock;

before(async () => {
  server = await startDevServer({ port: 8792, mockPort: 8793, vars: { OPEN_DAILY_PER_DEVICE: '20' } });
  BASE = server.base;
  mock = server.mock;
});

after(() => { if (server) server.stop(); });

const ask = (content, device, extra = {}) => fetch(`${BASE}/api/assistant/chat`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ channel: 'web', device, messages: [{ role: 'user', content }], ...extra }),
});

async function streamed(content, device) {
  const raw = await (await ask(content, device, { stream: true })).text();
  return raw.trim().split('\n\n').map((block) => ({
    ev: (block.match(/^event: (.+)$/m) || [])[1],
    data: JSON.parse((block.match(/^data: (.+)$/m) || [])[1] || 'null'),
  }));
}

test('Workers AI writes the answer while it has Neurons left', async () => {
  const events = await streamed('Explain confidence intervals simply', 'device-fb-0001');
  const text = events.filter((e) => e.ev === 'delta').map((e) => e.data.t).join('');
  assert.match(text, /MOCK\[provider=workers-ai;/);
  assert.deepEqual(events.at(-1), { ev: 'done', data: { stop: 'end_turn', provider: 'workers-ai' } });
  assert.equal(mock.calls.groq.length, 0, 'Groq is not asked while Workers AI answers');
});

test('when Workers AI has used up its Neurons, Groq answers, and Workers AI rests until the reset', async () => {
  const first = await (await ask('What is RAG? NEURONS_USED_UP', 'device-fb-0002')).json();
  assert.match(first.reply, /MOCK\[provider=groq;model=openai\/gpt-oss-120b;notes=false;grounded=false;turns=1\]/);
  const groqCall = mock.calls.groq.at(-1);
  assert.equal(groqCall.headers.authorization, 'Bearer test-groq-key');
  assert.equal(groqCall.body.reasoning_effort, 'low');
  assert.match(groqCall.body.messages[0].content, /AI SERVICE: This answer is written by OpenAI's open model gpt-oss-120b, run on Groq/);

  const asked = mock.calls.workersAi.length;
  const next = await (await ask('And what is a vector database?', 'device-fb-0002')).json();
  assert.match(next.reply, /provider=groq/);
  assert.equal(mock.calls.workersAi.length, asked, 'Workers AI is skipped until 00:00 UTC');
  assert.equal(next.remaining, 18, 'both answers were counted');
});

test('when Groq has used up its day too, people are told when answers come back', async () => {
  const r = await ask('Summarise this GROQ_USED_UP', 'device-fb-0003');
  assert.equal(r.status, 503);
  const j = await r.json();
  assert.equal(j.error, 'ai_used_up');
  assert.match(j.message, /Today's free AI answers have run out\. Please try again after \d{1,2}:\d{2} (am|pm) \(India time\)\./);
  const events = await streamed('One more question', 'device-fb-0003');
  assert.equal(events.at(-1).ev, 'error');
  assert.equal(events.at(-1).data.code, 'used_up');
  const status = await (await fetch(`${BASE}/api/assistant/status`)).json();
  assert.equal(status.ai, true, 'AI stays switched on: the allowances come back by themselves');
});

test('the usage page shows which service answered and how often one failed', async () => {
  const page = await (await fetch(`${BASE}/api/assistant/admin/stats?key=${TEST.admin}`)).text();
  assert.match(page, /<th>Workers AI<\/th><th>Groq<\/th><th>Claude<\/th>/);
  assert.match(page, /\(1 failed\)/, 'Workers AI failed once, when its Neurons ran out');
  assert.match(page, /workers-ai, groq/);
});

test('without a Groq key, Workers AI works alone and a used-up day is explained', async () => {
  const solo = await startDevServer({ port: 8794, mockPort: 8795, vars: { GROQ_API_KEY: '' } });
  try {
    const status = await (await fetch(`${solo.base}/api/assistant/status`)).json();
    assert.deepEqual(status.aiServices, ['workers-ai']);
    const post = (content, device) => fetch(`${solo.base}/api/assistant/chat`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'web', device, messages: [{ role: 'user', content }] }),
    });
    const ok = await (await post('How do I use NotebookLM?', 'device-solo-001')).json();
    assert.match(ok.reply, /provider=workers-ai/);
    const spent = await post('Another one NEURONS_USED_UP', 'device-solo-002');
    assert.equal(spent.status, 503);
    assert.match((await spent.json()).message, /try again after 5:30 am \(India time\)/);
    assert.equal(solo.mock.calls.groq.length, 0);
  } finally {
    solo.stop();
  }
});
