import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

const root = dirname(fileURLToPath(import.meta.url));
const scenes = new Set('ping prologue_chenmo prologue_bot stage1_chenmo stage1_colleagues stage2_alex_group stage2_colleagues stage3_chat stage4_launch_chat stage4_feedback_schedule stage4_defense_eval vhs_roast xinzangquan_and_smti'.split(' '));
const failure = (code, status = 502) => Object.assign(new Error(code), { status });

function configFromEnv() {
  if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
  const number = (name, fallback, min, max) => {
    const n = Number(process.env[name] || fallback);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} 必须为 ${min}–${max} 之间的整数`);
    return n;
  };
  return {
    apiKey: process.env.DEEPSEEK_API_KEY?.trim() || '',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    timeoutMs: number('AI_TIMEOUT_MS', 5000, 100, 30000),
    maxTokens: number('AI_MAX_TOKENS', 220, 64, 512),
    allowedOrigins: (process.env.AI_ALLOWED_ORIGINS ?? 'null').split(',').map(s => s.trim()).filter(Boolean),
    host: process.env.HOST || '127.0.0.1',
    port: number('PORT', 8000, 1, 65535)
  };
}

async function readInput(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 65536) chunks.push(chunk);
  }
  if (size > 65536) throw failure('REQUEST_TOO_LARGE', 413);
  let input;
  try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw failure('INVALID_JSON', 400); }
  if (!scenes.has(input?.scene) || typeof input.userText !== 'string' || input.userText.length > 6000 || typeof input.sysPrompt !== 'string' || input.sysPrompt.length > 10000) throw failure('INVALID_AI_REQUEST', 400);
  for (const field of ['labels', 'flags']) {
    if (input[field] !== undefined && (!Array.isArray(input[field]) || input[field].length > 12 || input[field].some(v => typeof v !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(v)))) throw failure('INVALID_RESULT_SCHEMA', 400);
  }
  if (input.expectJson && !input.labels?.length && !input.flags?.length) throw failure('MISSING_RESULT_SCHEMA', 400);
  return input;
}

// SSE 的 JSON 按完整行解析，UTF-8 字符或数据行可以跨网络分块。
async function* streamData(body) {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, end).trimEnd();
      buffer = buffer.slice(end + 1);
      if (line.startsWith('data:')) yield line.slice(5).trimStart();
    }
  }
  buffer += decoder.decode();
  if (buffer.startsWith('data:')) yield buffer.slice(5).trim();
}

export async function requestDeepSeek(config, input, signal, onDelta = () => {}) {
  const start = performance.now();
  const structured = !!input.expectJson;
  const schema = structured ? (input.labels?.length ? `verdict 只能是 ${input.labels.join('|')}。` : `以下字段必须是布尔值：${input.flags.join('、')}。`) : '';
  const prompt = input.sysPrompt + '\n回复自然简短，通常40字以内。' + (structured ? `输出 JSON 对象，含非空 reply。${schema}` : '只输出回复正文。');
  const history = Array.isArray(input.recentHistory) ? input.recentHistory.slice(-4).filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 700) })) : [];
  const context = JSON.stringify({ scene: input.scene, stage: input.stage, clock: input.clock, player: input.player, payload: input.payload });
  const response = await fetch(config.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.apiKey },
    body: JSON.stringify({
      model: config.model, thinking: { type: 'disabled' }, stream: true,
      max_tokens: config.maxTokens, temperature: 0.3,
      ...(structured ? { response_format: { type: 'json_object' } } : {}),
      messages: [{ role: 'system', content: prompt }, ...history, { role: 'user', content: `当前游戏上下文：${context}\n玩家消息：${input.userText}` }]
    })
  });
  if (!response.ok) { await response.body?.cancel(); throw failure('DEEPSEEK_HTTP_' + response.status); }
  let text = '', ttftMs = null, finish;
  for await (const line of streamData(response.body)) {
    if (line === '[DONE]') break;
    let packet;
    try { packet = JSON.parse(line); } catch { throw failure('INVALID_UPSTREAM_STREAM'); }
    if (packet.error) throw failure('DEEPSEEK_STREAM_ERROR');
    const choice = packet.choices?.[0];
    const delta = choice?.delta?.content;
    if (typeof delta === 'string' && delta) {
      ttftMs ??= Math.round(performance.now() - start);
      text += delta;
      if (text.length > 12000) throw failure('UPSTREAM_REPLY_TOO_LARGE');
      if (!structured) onDelta(delta);
    }
    if (choice?.finish_reason) finish = choice.finish_reason;
  }
  if (finish !== 'stop' || !text.trim()) throw failure(finish === 'length' ? 'AI_REPLY_TRUNCATED' : 'AI_REPLY_INCOMPLETE');
  let result = { reply: text.trim() };
  if (structured) {
    try { result = JSON.parse(text.trim()); } catch { throw failure('INVALID_AI_JSON'); }
    if (typeof result.reply !== 'string' || !result.reply.trim() || input.labels?.length && !input.labels.includes(result.verdict) || input.flags?.some(k => typeof result[k] !== 'boolean')) throw failure('INVALID_AI_RESULT');
    result = { reply: result.reply.trim(), ...(input.labels?.length ? { verdict: result.verdict } : {}), ...Object.fromEntries((input.flags || []).map(k => [k, result[k]])) };
  }
  return { ...result, model: config.model, ttftMs, elapsedMs: Math.round(performance.now() - start) };
}

export function createAIServer(config) {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const publicConfig = { provider: 'backend', prodBackendEndpoint: '/api/ai/act', enableFullAI: true, replyDelayMs: 0, aiTimeoutMs: config.timeoutMs + 1000 };
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const json = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); };
    const path = req.url.split('?')[0];
    if (path === '/api/ai/act') {
      const origin = req.headers.origin;
      if (origin && ![`http://${req.headers.host}`, `https://${req.headers.host}`, ...(config.allowedOrigins ?? ['null'])].includes(origin)) return json(403, { error: 'ORIGIN_NOT_ALLOWED' });
      if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
      if (req.method === 'OPTIONS') {
        res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' });
        return res.end();
      }
    }
    if (req.method === 'GET') {
      if (path === '/' || path === '/index.html') {
        const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
        const pageConfig = { ...publicConfig, prodBackendEndpoint: `${protocol}://${req.headers.host}/api/ai/act` };
        const script = '<script id="serverAIConfig">window.__PM_SIM_AI_CONFIG__=' + JSON.stringify(pageConfig).replaceAll('<', '\\u003c') + ';</script>';
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(html.replace('<script id="serverAIConfig"></script>', script));
      }
      if (path === '/ai-config.js') {
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        return res.end('window.__PM_SIM_AI_CONFIG__=' + JSON.stringify(publicConfig) + ';');
      }
      if (path === '/api/health') return json(200, { configured: !!config.apiKey, model: config.model, timeoutMs: config.timeoutMs });
      if (path === '/favicon.ico') { res.writeHead(204); return res.end(); }
    }
    if (req.method !== 'POST' || path !== '/api/ai/act') return json(404, { error: 'NOT_FOUND' });
    if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'JSON_REQUIRED' });
    const ctrl = new AbortController();
    let timer, timedOut = false;
    const event = data => { if (!res.destroyed) res.write('data: ' + JSON.stringify(data) + '\n\n'); };
    res.on('close', () => { if (!res.writableEnded) ctrl.abort(); });
    try {
      const input = await readInput(req);
      if (!config.apiKey) return json(503, { error: '请在 .env 中填写 DEEPSEEK_API_KEY，然后重启服务。' });
      timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, config.timeoutMs);
      const result = await requestDeepSeek(config, input, ctrl.signal, text => {
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' });
        event({ type: 'delta', text });
      });
      if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' });
      event({ type: 'result', data: result });
      res.end();
      console.info(`[AI] ${input.scene} ${config.model} 首字=${result.ttftMs}ms 完整=${result.elapsedMs}ms`);
    } catch (err) {
      if (res.destroyed) return;
      const error = timedOut ? 'AI_TIMEOUT' : err.status ? err.message : err.message.startsWith('DEEPSEEK_') || err.message.startsWith('INVALID_AI_') || err.message.startsWith('AI_REPLY_') ? err.message : 'AI_UNAVAILABLE';
      if (res.headersSent) { event({ type: 'error', error }); res.end(); }
      else json(err.status || (timedOut ? 504 : 502), { error });
    } finally { clearTimeout(timer); }
  });
}

async function checkAI(config) {
  if (!config.apiKey) { console.error('NOT_RUN：请先在 .env 填写 DEEPSEEK_API_KEY。'); process.exitCode = 1; return; }
  for (let i = 1; i <= 5; i++) {
    const result = await requestDeepSeek(config, { scene: 'ping', sysPrompt: '用一句短中文回复，不超过20字。', userText: '请作为产品经理同事，确认收到灰度排查请求。', payload: {} }, AbortSignal.timeout(config.timeoutMs));
    console.log(`第${i}次：模型=${result.model} 首字=${result.ttftMs}ms 完整=${result.elapsedMs}ms`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const config = configFromEnv();
    if (process.argv.includes('--check-ai')) await checkAI(config);
    else createAIServer(config).listen(config.port, config.host, () => {
      console.log(`产品经理模拟器：http://${config.host}:${config.port} · ${config.model}`);
      if (!config.apiKey) console.log('尚未填写 DEEPSEEK_API_KEY；游戏暂使用本地规则。');
    });
  } catch { console.error('启动或 AI 检查失败，请检查 .env 配置、网络和端口。'); process.exitCode = 1; }
}
