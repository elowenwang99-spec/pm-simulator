import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createAIServer } from '../server.mjs';

const key = 'test-only-secret';
const input = { scene: 'stage2_alex_group', userText: '保留原版，做限时彩蛋。', sysPrompt: '请用中文回答。', payload: {}, recentHistory: [] };

async function listen(server, t) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}

async function setup(t, respond, config = {}) {
  const requests = [];
  const upstream = await listen(createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    requests.push({ url: req.url, authorization: req.headers.authorization, body: JSON.parse(body) });
    respond(req, res);
  }), t);
  const base = await listen(createAIServer({ apiKey: key, baseUrl: upstream, model: 'deepseek-flash', timeoutMs: 1000, maxTokens: 220, ...config }), t);
  return { base, requests, post: data => fetch(base + '/api/ai/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }) };
}

function stream(res, parts, finish = 'stop') {
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  for (const content of parts) res.write('data: ' + JSON.stringify({ choices: [{ delta: { content }, finish_reason: null }] }) + '\n\n');
  res.end('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] }) + '\n\ndata: [DONE]\n\n');
}

function events(text) {
  return text.split('\n\n').filter(s => s.startsWith('data: ')).map(s => JSON.parse(s.slice(6)));
}

test('serves the game and public configuration but never environment or source files', async t => {
  const { base } = await setup(t, () => {});
  assert.match(await (await fetch(base)).text(), /产品经理模拟器/);
  const config = await (await fetch(base + '/ai-config.js')).text();
  assert.match(config, /backend/);
  assert.ok(!config.includes(key));
  for (const path of ['/.env', '/.env.example', '/server.mjs', '/.git/config', '/%2eenv']) assert.equal((await fetch(base + path)).status, 404);
});

test('reports an empty key and returns a usable local-fallback error', async t => {
  const { base, post, requests } = await setup(t, () => {}, { apiKey: '' });
  assert.equal((await (await fetch(base + '/api/health')).json()).configured, false);
  const res = await post(input);
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /DEEPSEEK_API_KEY/);
  assert.equal(requests.length, 0);
});

test('streams Chinese reply deltas and sends the exact model with thinking disabled', async t => {
  const { post, requests } = await setup(t, (_, res) => stream(res, ['收到，', '先灰度验证。']));
  const res = await post(input);
  assert.match(res.headers.get('content-type'), /text\/event-stream/);
  const list = events(await res.text());
  assert.deepEqual(list.filter(e => e.type === 'delta').map(e => e.text), ['收到，', '先灰度验证。']);
  assert.equal(list.at(-1).type, 'result');
  assert.equal(list.at(-1).data.reply, '收到，先灰度验证。');
  assert.ok(Number.isFinite(list.at(-1).data.elapsedMs));
  assert.ok(Number.isFinite(list.at(-1).data.ttftMs));
  assert.equal(requests[0].url, '/chat/completions');
  assert.equal(requests[0].authorization, 'Bearer ' + key);
  assert.equal(requests[0].body.model, 'deepseek-flash');
  assert.deepEqual(requests[0].body.thinking, { type: 'disabled' });
  assert.equal(requests[0].body.stream, true);
  assert.equal(requests[0].body.max_tokens, 220);
});

test('keeps structured verdicts atomic and validates their allowed values', async t => {
  const { post, requests } = await setup(t, (_, res) => stream(res, ['{"reply":"可以，', '保留原版。","verdict":"pass"}']));
  const list = events(await (await post({ ...input, expectJson: true, labels: ['pass', 'ask'] })).text());
  assert.equal(list.filter(e => e.type === 'delta').length, 0);
  assert.equal(list.at(-1).data.verdict, 'pass');
  assert.equal(list.at(-1).data.reply, '可以，保留原版。');
  assert.deepEqual(requests[0].body.response_format, { type: 'json_object' });
});

test('accepts boolean game flags without turning strings into true', async t => {
  const { post } = await setup(t, (_, res) => stream(res, ['{"reply":"已确认。","riskSynced":true}']));
  const result = events(await (await post({ ...input, expectJson: true, flags: ['riskSynced'] })).text()).at(-1);
  assert.equal(result.data.riskSynced, true);
  const invalid = await setup(t, (_, res) => stream(res, ['{"reply":"已确认。","riskSynced":"true"}']));
  const rejected = await invalid.post({ ...input, expectJson: true, flags: ['riskSynced'] });
  assert.equal(rejected.status, 502);
  assert.equal((await rejected.json()).error, 'INVALID_AI_RESULT');
});

test('invalid JSON, unknown verdicts and truncated responses fail without a game result', async t => {
  for (const [reply, finish] of [['invalid', 'stop'], ['{"reply":"收到","verdict":"invented"}', 'stop'], ['{"reply":"收到","verdict":"pass"}', 'length']]) {
    const { post } = await setup(t, (_, res) => stream(res, [reply], finish));
    const res = await post({ ...input, expectJson: true, labels: ['pass'] });
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.match(body.error, /INVALID_AI_|AI_REPLY_TRUNCATED/);
    assert.ok(!Object.hasOwn(body, 'reply'));
  }
});

test('reports a stream failure after partial text without confirming a verdict', async t => {
  const { post } = await setup(t, (_, res) => stream(res, ['尚未完成'], 'length'));
  const list = events(await (await post(input)).text());
  assert.equal(list[0].type, 'delta');
  assert.equal(list.at(-1).type, 'error');
  assert.equal(list.at(-1).error, 'AI_REPLY_TRUNCATED');
  assert.ok(!list.some(e => e.type === 'result'));
});

test('decodes UTF-8 correctly when upstream splits a Chinese character across packets', async t => {
  const { post } = await setup(t, (_, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const line = Buffer.from('data: ' + JSON.stringify({ choices: [{ delta: { content: '检查灰度。' }, finish_reason: 'stop' }] }) + '\r\n\r\ndata: [DONE]\r\n\r\n');
    const split = line.indexOf(Buffer.from('检')) + 1;
    res.write(line.subarray(0, split));
    setTimeout(() => res.end(line.subarray(split)), 5);
  });
  assert.equal(events(await (await post(input)).text()).at(-1).data.reply, '检查灰度。');
});

test('rejects cross-origin calls, invalid scenes and oversized input before billing', async t => {
  const { base, post, requests } = await setup(t, () => {});
  assert.equal((await fetch(base + '/api/ai/act', { method: 'POST', headers: { Origin: 'https://elsewhere.example', 'Content-Type': 'application/json' }, body: JSON.stringify(input) })).status, 403);
  assert.equal((await post({ ...input, scene: 'unknown' })).status, 400);
  assert.equal((await post({ ...input, userText: 'x'.repeat(70000) })).status, 413);
  assert.equal(requests.length, 0);
});

test('allows file:// HTML preflight and replies while rejecting unlisted web origins', async t => {
  const { base } = await setup(t, (_, res) => stream(res, ['远程 AI 已接入。']));
  const preflight = await fetch(base + '/api/ai/act', { method: 'OPTIONS', headers: { Origin: 'null', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'null');
  assert.match(preflight.headers.get('access-control-allow-methods'), /POST/);
  const res = await fetch(base + '/api/ai/act', { method: 'POST', headers: { Origin: 'null', 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  assert.equal(res.headers.get('access-control-allow-origin'), 'null');
  assert.equal(events(await res.text()).at(-1).data.reply, '远程 AI 已接入。');
});

test('served HTML remains self-contained with no external runtime scripts', async t => {
  const { base } = await setup(t, () => {});
  const html = await (await fetch(base)).text();
  assert.ok(!/<script\b[^>]*\bsrc=/i.test(html));
  assert.match(html, /window\.__PM_SIM_AI_CONFIG__=/);
});

test('times out upstream calls and does not expose upstream bodies or the key', async t => {
  const { post } = await setup(t, (_, res) => { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.flushHeaders(); }, { timeoutMs: 60 });
  const res = await post(input);
  const body = await res.text();
  assert.match(body, /AI_TIMEOUT/);
  assert.ok(!body.includes(key));
  const failed = await setup(t, (_, res) => { res.writeHead(401); res.end('private upstream body ' + key); });
  const rejected = await failed.post(input);
  assert.equal(rejected.status, 502);
  assert.ok(!(await rejected.text()).includes(key));
});
