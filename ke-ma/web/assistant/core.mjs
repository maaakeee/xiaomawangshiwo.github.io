import { makeKnowledge, questionLanguage, unknownAnswer } from './knowledge.mjs';
import { askOpenAI, ModelError } from './openai.mjs';

export const maxQuestionLength = 800;
const maxQuestionBodyBytes = 4096;
const maxBodyBytes = 16 * 1024;
const maxHistoryMessages = 4;
const textEncoder = new TextEncoder();
const errorCodes = new Set(['rate_limit', 'daily_limit', 'monthly_limit', 'budget_limit']);
const defaultSiteBase = 'https://maaakeee.github.io/xiaomawangshiwo.github.io/';
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const generalUnknown = {
  en: 'I don’t have enough information to answer this reliably.',
  zh: '我目前没有足够的信息来可靠地回答这个问题。',
};

class RequestError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

function json(body, status, headers = {}) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Origin',
      ...headers,
    },
  });
}

const fail = (code, status, headers) => json({ error: { code } }, status, headers);

function conversationHistory(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maxHistoryMessages || value.length % 2 !== 0) {
    throw new RequestError('invalid_question', 400);
  }
  return value.map((entry, index) => {
    const role = index % 2 === 0 ? 'user' : 'assistant';
    if (entry?.role !== role || typeof entry.content !== 'string' || !entry.content.trim()) {
      throw new RequestError('invalid_question', 400);
    }
    const limit = role === 'user' ? 500 : 700;
    return { role, content: [...entry.content.trim()].slice(0, limit).join('') };
  });
}

async function getQuestion(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError('invalid_json', 400);
  }
  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    throw new RequestError('question_too_long', 413);
  }
  if (!request.body) throw new RequestError('invalid_json', 400);

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        throw new RequestError('question_too_long', 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || typeof value.question !== 'string' ||
        (value.locale !== 'en' && value.locale !== 'zh')) {
      throw new RequestError('invalid_question', 400);
    }
    const question = value.question.trim();
    if (!question) throw new RequestError('invalid_question', 400);
    if ([...question].length > maxQuestionLength) throw new RequestError('question_too_long', 413);
    const history = conversationHistory(value.history);
    if (size > maxQuestionBodyBytes) {
      const historyBytes = history.length ? textEncoder.encode(JSON.stringify(value.history)).length : 0;
      if (size - historyBytes > maxQuestionBodyBytes) throw new RequestError('question_too_long', 413);
    }
    return { question, locale: questionLanguage(question, value.locale), history };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError('invalid_json', 400);
  } finally {
    reader.releaseLock();
  }
}

async function identifyCloudflareClient(request, env) {
  const ip = request.headers.get('CF-Connecting-IP');
  const secret = env.RATE_LIMIT_SECRET;
  if (!ip || !/^[\da-f:.]{3,45}$/i.test(ip) || !secret || secret.length < 32) {
    throw new Error('missing_request_identity');
  }
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(secret), algorithm, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, textEncoder.encode(ip));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function siteBaseUrl(env) {
  const url = new URL(env.SITE_BASE_URL || env.SITE_ORIGIN || defaultSiteBase);
  const local = url.protocol === 'http:' && loopbackHosts.has(url.hostname);
  if ((!local && url.protocol !== 'https:') || url.username || url.password || url.hash || url.search) {
    throw new Error('invalid_site_base_url');
  }
  return url;
}

function groundResponse(response, records, locale) {
  const siteAnswer = response?.scope === 'site';
  const unknown = siteAnswer ? unknownAnswer(locale) : { answer: generalUnknown[locale], sources: [] };
  const answer = typeof response?.answer === 'string' ? response.answer.trim() : '';
  if (response?.known !== true || !answer || answer.length > 4800 || !Array.isArray(response.source_ids)) {
    return unknown;
  }
  if (response.scope === 'general') return { answer, sources: [] };
  if (!siteAnswer) return unknown;

  const selectedIds = new Set(response.source_ids);
  const sources = [...new Map(records.filter(({ id }) => selectedIds.has(id)).map(({ title, url }) =>
    [url, { label: title, url }])).values()].slice(0, 4);
  return sources.length ? { answer, sources } : unknown;
}

export function createAssistant({
  content,
  reserveQuota,
  askModel = askOpenAI,
  modelConfigured = (env) => Boolean(env.OPENAI_API_KEY),
  identifyClient = identifyCloudflareClient,
  log = (event) => console.info(event),
}) {
  const findRecords = makeKnowledge(content);

  return async function handle(request, env) {
    if (new URL(request.url).pathname !== '/ask') return fail('not_found', 404);
    let siteBase;
    try {
      siteBase = siteBaseUrl(env);
    } catch {
      return fail('assistant_unavailable', 503);
    }
    const origin = request.headers.get('Origin');
    const allowedOrigins = (env.ALLOWED_ORIGINS || siteBase.origin).split(',').map((entry) => entry.trim());
    if (!origin || !allowedOrigins.includes(origin)) return fail('origin_not_allowed', 403);

    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Expose-Headers': 'Retry-After',
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '3600',
          'Vary': 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
        },
      });
    }
    if (request.method !== 'POST') return fail('method_not_allowed', 405, { ...headers, Allow: 'POST, OPTIONS' });
    if (!modelConfigured(env)) return fail('assistant_unavailable', 503, headers);

    let stage = 'request';
    try {
      const { question, locale, history } = await getQuestion(request);
      stage = 'records';
      const direct = findRecords(question, locale, siteBase);
      const previous = history.findLast(({ role }) => role === 'user');
      const context = previous ? findRecords(previous.content, locale, siteBase) : [];
      const directIds = new Set(direct.map(({ id }) => id));
      const records = direct.slice(0, 6).concat(
        context.filter(({ id }) => !directIds.has(id)).slice(0, 2),
        direct.slice(6),
      ).slice(0, 12);

      stage = 'identity';
      const client = await identifyClient(request, env);
      if (typeof client !== 'string' || !client) throw new Error('missing_request_identity');
      stage = 'quota';
      const reservation = await reserveQuota(env, client);
      if (!reservation.allowed) {
        const code = errorCodes.has(reservation.code) ? reservation.code : 'rate_limit';
        log({ event: 'assistant_limit_denied', code });
        return fail(code, 429, { ...headers, 'Retry-After': String(reservation.retryAfter) });
      }

      stage = 'model';
      const { result, usage, provider } = await askModel({ question, locale, records, history, apiKey: env.OPENAI_API_KEY, env });
      log({
        event: 'assistant_response',
        provider,
        inputTokens: usage?.input_tokens ?? null,
        outputTokens: usage?.output_tokens ?? null,
        dailyRequests: reservation.dailyRequests,
        monthlyRequests: reservation.monthlyRequests,
        monthlyReservedMicros: reservation.monthlyReservedMicros,
      });
      const answerHeaders = provider === 'siliconflow' || provider === 'modelscope'
        ? { ...headers, 'X-Assistant-Provider': provider }
        : headers;
      return json(groundResponse(result, records, locale), 200, answerHeaders);
    } catch (error) {
      if (error instanceof RequestError) return fail(error.code, error.status, headers);
      log({
        event: 'assistant_unavailable',
        stage,
        code: error instanceof ModelError ? error.code : 'unexpected_failure',
        upstreamStatus: error instanceof ModelError ? error.upstreamStatus : undefined,
        upstreamCode: error instanceof ModelError ? error.upstreamCode : undefined,
        upstreamOperation: error instanceof ModelError ? error.upstreamOperation : undefined,
      });
      return fail('assistant_unavailable', 503, headers);
    }
  };
}
