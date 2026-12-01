import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import content from '../content/site.json' with { type: 'json' };
import { createAssistant, maxQuestionLength } from './core.mjs';
import { makeKnowledge, questionLanguage } from './knowledge.mjs';
import { askOpenAI, inputTokenLimit, maxRequestMicros, outputTokenLimit } from './openai.mjs';
import { reserve, setupQuota } from './quota.mjs';

const site = 'https://maaakeee.github.io/xiaomawangshiwo.github.io/';
const siteOrigin = new URL(site).origin;
const env = {
  OPENAI_API_KEY: 'mock-only',
  RATE_LIMIT_SECRET: 'unpublished-test-fixture-secret-value',
  SITE_BASE_URL: site,
};
const allow = {
  allowed: true,
  dailyRequests: 1,
  monthlyRequests: 1,
  monthlyReservedMicros: maxRequestMicros,
};

function request(value, options = {}) {
  return new Request('https://assistant.example/ask', {
    method: 'POST',
    body: JSON.stringify(value),
    ...options,
    headers: {
      Origin: siteOrigin,
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '192.0.2.2',
      ...options.headers,
    },
  });
}

function handler(overrides = {}) {
  return createAssistant({
    content,
    reserveQuota: async () => allow,
    log: () => {},
    askModel: async ({ records }) => ({
      result: { scope: 'site', known: true, answer: 'Mock answer', source_ids: [records[0].id, 'invented-id'] },
    }),
    ...overrides,
  });
}

test('finds relevant public content and infers the question language', () => {
  const search = makeKnowledge(content);
  assert.equal(questionLanguage('马可的主要研究方向是什么？', 'en'), 'zh');
  assert.equal(questionLanguage('Where did Ke Ma earn her PhD?', 'zh'), 'en');
  const education = search('Where did Ke Ma earn her PhD?', 'en', site);
  assert.match(education[0].evidence, /Hunan University/);
  assert.equal(new URL(education[0].url).protocol, 'https:');
  assert.deepEqual(search('What is the diameter of Jupiter?', 'en', site), []);
});

test('uses native anchors in both languages and preserves the Pages base path', () => {
  const formerSite = 'https://maaaakeeee.com';
  const lookup = makeKnowledge({
    education: [{ school: 'Hunan University', detail: 'Design PhD', source: formerSite + '/cv/' }],
    research: [{ title: 'Research methods', text: 'Interview methods' }],
    publications: [
      { id: 'interview-preprint', title: 'Interview preprint', source: site + 'publications/' },
      { id: 'interview-article', title: 'Interview article', url: 'https://doi.org/10.0000/example' },
    ],
    portfolio: [
      { id: 'beverage-machine', title: 'Beverage machine', source: formerSite + '/portfolio/portfolio-1/' },
    ],
  });
  const link = (title, locale) => lookup(title, locale, site).find((entry) => entry.title === title)?.url;

  assert.equal(link('Hunan University', 'zh'), site + 'zh/#education');
  assert.equal(link('Research methods', 'zh'), site + 'zh/#research');
  assert.equal(link('Interview preprint', 'zh'), site + 'zh/#paper-interview-preprint');
  assert.equal(link('Beverage machine', 'zh'), site + 'zh/#work-beverage-machine');
  assert.equal(link('Interview article', 'zh'), 'https://doi.org/10.0000/example');
  assert.equal(link('Research methods', 'en'), site + 'en/#research');
  assert.equal(link('Beverage machine', 'en'), site + 'en/#work-beverage-machine');
});

test('indexes current research contexts, appointments, teaching terms and news', () => {
  const lookup = makeKnowledge(content);
  const xr = lookup('XR spatial feedback', 'en', site).find((record) => record.title === 'XR');
  assert.match(xr.evidence, /Research question.*spatial feedback/);
  assert.equal(xr.url, site + 'en/#research');
  const appointment = lookup('重庆大学工业设计中心副主任任职时间', 'zh', site).find((record) => record.title === '副主任');
  assert.match(appointment.evidence, /2025-11 至今/);
  assert.equal(appointment.url, site + 'zh/#cv-appointments');
  const course = lookup('What are the teaching weeks for ID30031 in Fall 2026?', 'en', site)[0];
  assert.match(course.evidence, /ID30031.*Teaching weeks 7–12/);
  assert.equal(course.url, site + 'en/#teaching-2026-fall');
  const news = lookup('Young Scholars Dialogue at the World Science and Technology Development Forum', 'en', site)
    .find((record) => record.title.startsWith('Young Scholars Dialogue'));
  assert.match(news.evidence, /Panelist.*Chongqing Science Hall/);
  assert.equal(news.url, 'https://www.scfai.edu.cn/info/1125/262704.htm');
});

test('ACAO is exact and disallowed or malformed requests never reserve quota', async () => {
  const handle = handler({ reserveQuota: () => assert.fail('must not reserve') });
  const value = { question: 'Tell me about design research methods.', locale: 'en' };
  const denied = await handle(request(value, { headers: { Origin: 'https://other.example' } }), env);
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
  const preflight = await handle(request(null, { method: 'OPTIONS', body: undefined }), env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), siteOrigin);
  const malformed = await handle(request(null, { body: '{' }), env);
  assert.equal(malformed.status, 400);
  const oversized = await handle(request({ ...value, question: '字'.repeat(maxQuestionLength + 1) }), env);
  assert.equal(oversized.status, 413);
  const oversizedBody = await handle(request({ ...value, unused: 'x'.repeat(4097) }), env);
  assert.equal(oversizedBody.status, 413);
});

test('lets a loopback adapter supply identity and cite its own local site base', async () => {
  const localSite = 'http://127.0.0.1:4182';
  const localEnv = { OPENAI_API_KEY: 'mock-only', SITE_BASE_URL: localSite + '/preview' };
  const handle = handler({
    content: { research: [{ title: 'Research methods', text: 'Interview methods' }] },
    identifyClient: (_, config) => {
      assert.equal(config, localEnv);
      return 'local-preview';
    },
    reserveQuota: async (_, client) => {
      assert.equal(client, 'local-preview');
      return allow;
    },
  });
  const incoming = new Request(localSite + '/ask', {
    method: 'POST',
    headers: { Origin: localSite, 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'Research methods', locale: 'en' }),
  });
  const response = await handle(incoming, localEnv);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).sources, [
    { label: 'Research methods', url: localSite + '/preview/en/#research' },
  ]);
});

test('rate denial skips OpenAI for site and general questions, with an explicit retry interval', async () => {
  const handle = handler({
    reserveQuota: async () => ({ allowed: false, code: 'rate_limit', retryAfter: 19 }),
    askModel: () => assert.fail('must not call the model'),
  });
  for (const question of ['Where did Ke Ma earn her PhD?', 'What is the diameter of Jupiter?']) {
    const response = await handle(request({ question, locale: 'en' }), env);
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('Retry-After'), '19');
    assert.deepEqual(await response.json(), { error: { code: 'rate_limit' } });
  }
});

test('returns only vetted source links and anonymizes the throttle key', async () => {
  let usedModel = false;
  const handle = handler({
    reserveQuota: async (_, client) => {
      assert.match(client, /^[0-9a-f]{64}$/);
      assert.ok(!client.includes('192.0.2.2'));
      return allow;
    },
    askModel: async ({ locale, records }) => {
      assert.equal(locale, 'zh');
      usedModel = true;
      return { result: { scope: 'site', known: true, answer: '测试回答', source_ids: ['https://irrelevant.example/', records[0].id] } };
    },
  });
  const response = await handle(request({ question: '马可的主要研究方向是什么？', locale: 'en' }), env);
  assert.equal(response.status, 200);
  assert.equal(usedModel, true);
  const result = await response.json();
  assert.equal(result.answer, '测试回答');
  assert.equal(result.sources.length, 1);
  assert.notEqual(result.sources[0].url, 'https://irrelevant.example/');
  assert.equal(new URL(result.sources[0].url).protocol, 'https:');
});

test('reserves quota and answers general questions with no site evidence', async () => {
  let reservations = 0;
  const question = 'What is the diameter of Jupiter?';
  const answer = 'Jupiter’s equatorial diameter is about 143,000 km.';
  const handle = handler({
    reserveQuota: async () => {
      reservations += 1;
      return allow;
    },
    askModel: async (input) => {
      assert.equal(input.question, question);
      assert.equal(reservations, 1);
      assert.deepEqual(input.records, []);
      return { result: { scope: 'general', known: true, answer, source_ids: [] } };
    },
  });
  const result = await handle(request({ question, locale: 'en' }), env);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { answer, sources: [] });
});

test('does not cite incidental site records for broad questions', async () => {
  const answer = 'Research interviews use structured questions to collect qualitative data.';
  const handle = handler({
    content: { research: [{ title: 'Research methods', text: 'Interview methods' }] },
    askModel: async ({ records }) => {
      assert.ok(records.length > 0);
      return { result: { scope: 'general', known: true, answer, source_ids: [records[0].id] } };
    },
  });
  const result = await handle(request({ question: 'What are research interviews?', locale: 'en' }), env);
  assert.deepEqual(await result.json(), { answer, sources: [] });
});

test('preserves the site-specific unknown result when a model lacks vetted evidence', async () => {
  for (const result of [
    { scope: 'site', known: false, answer: '', source_ids: [] },
    { scope: 'site', known: true, answer: 'Unsupported assertion', source_ids: ['unknown'] },
  ]) {
    const unsupported = handler({ askModel: async () => ({ result }) });
    const response = await unsupported(request({ question: '马可的研究方向是什么？', locale: 'zh' }), env);
    assert.deepEqual(await response.json(), { answer: '马可已公开的学术资料中没有这方面的信息。', sources: [] });
  }
});

test('OpenAI request checks exact input tokens, constrains output and forwards no raw record URLs', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    assert.equal(options.headers.Authorization, 'Bearer mock-only');
    if (calls.length === 1) return Response.json({ input_tokens: inputTokenLimit });
    return Response.json({
      status: 'completed',
      output: [{
        type: 'message',
        content: [{ type: 'output_text', text: '{"scope":"site","known":true,"answer":"Grounded","source_ids":["1"]}' }],
      }],
      usage: { input_tokens: inputTokenLimit, output_tokens: 24 },
    });
  };
  const input = {
    question: 'What does she study?',
    locale: 'en',
    records: [{ id: '1', title: 'Methods', evidence: 'Evidence', url: site }],
    apiKey: 'mock-only',
  };
  const result = await askOpenAI({ ...input, fetcher });
  assert.equal(result.result.answer, 'Grounded');
  assert.deepEqual(calls.map((call) => call.url), [
    'https://api.openai.com/v1/responses/input_tokens',
    'https://api.openai.com/v1/responses',
  ]);
  assert.equal(calls[1].body.max_output_tokens, outputTokenLimit);
  assert.equal(calls[1].body.store, false);
  assert.equal(maxRequestMicros, 1700);
  assert.deepEqual(calls[1].body.text.format.schema.properties.scope.enum, ['site', 'general']);
  assert.equal(calls[1].body.tools, undefined);
  assert.equal(calls[1].body.input.includes(site), false);
  let counted = 0;
  await assert.rejects(askOpenAI({
    ...input,
    fetcher: async () => {
      counted += 1;
      return Response.json({ input_tokens: inputTokenLimit + 1 });
    },
  }), { code: 'context_limit' });
  assert.equal(counted, 1);
});

test('SQLite reservations enforce attempts and budget, with UTC rollover', () => {
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(query, ...parameters) {
      const records = db.prepare(query).all(...parameters);
      return { toArray: () => records };
    },
  };
  setupQuota(sql);
  const now = Date.UTC(2026, 10, 30, 23, 58, 0);
  const limits = { perMinute: 1, perDay: 3, perMonth: 4, budgetMicros: maxRequestMicros * 2 };
  assert.equal(reserve(sql, now, 'a', limits).allowed, true);
  assert.equal(reserve(sql, now, 'a', limits).code, 'rate_limit');
  assert.equal(reserve(sql, now, 'b', limits).monthlyReservedMicros, maxRequestMicros * 2);
  assert.equal(reserve(sql, now, 'c', limits).code, 'budget_limit');
  assert.equal(reserve(sql, Date.UTC(2026, 11, 1), 'c', limits).monthlyReservedMicros, maxRequestMicros);
  db.close();
});
