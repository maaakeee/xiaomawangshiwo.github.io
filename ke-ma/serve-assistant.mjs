import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import content from './web/content/site.json' with { type: 'json' };
import { createAssistant } from './web/assistant/core.mjs';
import { readLimits, reserve, setupQuota } from './web/assistant/quota.mjs';

const host = '127.0.0.1';
const port = Number(process.env.ASSISTANT_PORT || 4183);
const sitePort = Number(process.env.SITE_PORT || 4182);
if (![port, sitePort].every(value => Number.isInteger(value) && value > 0 && value <= 65535)) {
  throw new Error('ASSISTANT_PORT and SITE_PORT must be valid TCP ports.');
}

const authority = `${host}:${port}`;
const origin = `http://${authority}`;
const siteOrigin = `http://${host}:${sitePort}`;
const env = { ...process.env, ALLOWED_ORIGINS: siteOrigin, SITE_BASE_URL: `${siteOrigin}/` };
let setupToken = !env.OPENAI_API_KEY && process.argv.includes('--setup') ? randomBytes(24).toString('hex') : '';
if (!env.OPENAI_API_KEY && !setupToken) throw new Error('Set OPENAI_API_KEY or start with --setup.');

const limits = readLimits(env);
const ledger = new DatabaseSync(':memory:');
const sql = {
  exec(statement, ...params) {
    const prepared = ledger.prepare(statement);
    if (statement.startsWith('SELECT')) return { toArray: () => prepared.all(...params) };
    prepared.run(...params);
  },
};
setupQuota(sql);
const answer = createAssistant({
  content,
  identifyClient: () => 'local-preview',
  reserveQuota(_env, client) {
    ledger.exec('BEGIN IMMEDIATE');
    try {
      const result = reserve(sql, Date.now(), client, limits);
      ledger.exec('COMMIT');
      return result;
    } catch (error) {
      ledger.exec('ROLLBACK');
      throw error;
    }
  },
});

function setupPage(nonce) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>学术助手 API 设置</title>
<style>
  body{max-width:34rem;margin:12vh auto;padding:0 1.5rem;font:1rem/1.6 system-ui;background:#fcf9f6;color:#202725}
  label{display:block;margin-bottom:.45rem}input{box-sizing:border-box;width:100%;padding:.65rem;font:inherit}
  button{margin-top:.8rem;padding:.55rem 1rem;font:inherit}p{margin-block:.8rem}
</style>
<h1>学术助手 API 设置</h1>
<p>使用获得额度的 OpenAI 组织下的项目密钥。录入后，密钥保存在本机服务的当前会话中。</p>
<form autocomplete="off">
  <label for="key">OpenAI API Key</label>
  <input id="key" type="password" spellcheck="false" autocomplete="off" required>
  <button>连接学术助手</button>
</form>
<p role="status"></p>
<script nonce="${nonce}">
  const input = document.querySelector('input');
  const form = document.querySelector('form');
  const button = form.querySelector('button');
  const status = document.querySelector('[role=status]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    try {
      const result = await fetch('/setup', {
        method: 'POST',
        headers: {'Authorization': 'Bearer ' + location.hash.slice(1), 'Content-Type': 'text/plain'},
        body: input.value.trim()
      });
      if (!result.ok) throw new Error();
      input.value = '';
      history.replaceState(null, '', location.pathname);
      form.hidden = true;
      status.textContent = '密钥已录入。';
    } catch {
      status.textContent = '录入失败。请检查密钥格式，并确认使用当前的一次性设置链接。';
      button.disabled = false;
    }
  });
</script></html>`;
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.headers.host !== authority) return response.writeHead(403).end();

  try {
    if (request.url === '/health' && request.method === 'GET') {
      return response.writeHead(200, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({ configured: Boolean(env.OPENAI_API_KEY) }),
      );
    }
    if (request.url === '/setup' && setupToken) {
      if (request.method === 'GET') {
        const nonce = randomBytes(18).toString('base64');
        return response.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'`,
        }).end(setupPage(nonce));
      }
      const auth = Buffer.from(request.headers.authorization || '');
      const expected = Buffer.from('Bearer ' + setupToken);
      if (request.method !== 'POST' || request.headers.origin !== origin ||
          auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
        return response.writeHead(403).end();
      }
      const parts = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 1024) return response.writeHead(413).end();
        parts.push(chunk);
      }
      const key = Buffer.concat(parts).toString('utf8').trim();
      if (!/^sk-[A-Za-z0-9_-]{16,}$/.test(key)) return response.writeHead(400).end();
      if (!setupToken) return response.writeHead(409).end();
      env.OPENAI_API_KEY = key;
      setupToken = '';
      console.log('OpenAI key configured.');
      return response.writeHead(204).end();
    }
    if (request.url !== '/ask') return response.writeHead(404).end();
    const upstream = await answer(new Request(`${origin}/ask`, {
      method: request.method,
      headers: request.headers,
      ...(request.method === 'POST' ? { body: Readable.toWeb(request), duplex: 'half' } : {}),
    }), env);
    response.writeHead(upstream.status, Object.fromEntries(upstream.headers));
    response.end(await upstream.text());
  } catch {
    if (response.headersSent) response.destroy();
    else response.writeHead(503).end();
  }
});

server.listen(port, host, () => {
  console.log(`Academic assistant: ${origin}/ask`);
  if (setupToken) console.log(`One-time key setup: ${origin}/setup#${setupToken}`);
});
