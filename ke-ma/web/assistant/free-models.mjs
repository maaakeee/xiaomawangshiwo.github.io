import { instructions, ModelError, outputTokenLimit } from './openai.mjs';

const providers = [
  {
    id: 'siliconflow',
    endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
    key: 'SILICONFLOW_API_KEY',
    model: 'SILICONFLOW_MODEL',
    defaultModel: 'Qwen/Qwen3.5-4B',
    timeoutMs: 15_000,
    options: { enable_thinking: false, response_format: { type: 'json_object' } },
  },
  {
    id: 'modelscope',
    endpoint: 'https://api-inference.modelscope.cn/v1/chat/completions',
    key: 'MODELSCOPE_API_KEY',
    model: 'MODELSCOPE_MODEL',
    defaultModel: 'Qwen/Qwen3.8-Flash-Next',
    timeoutMs: 8_000,
    options: { chat_template_kwargs: { enable_thinking: false } },
  },
];

const jsonInstructions = 'Return one JSON object with exactly these keys: scope ("site" or "general"), ' +
  'known (boolean), answer (string), source_ids (array of string IDs). Do not use markdown outside the JSON.';

export function hasFreeModelKey(env) {
  return providers.some(({ key }) => Boolean(env[key]?.trim()));
}

function readAnswer(text) {
  if (typeof text !== 'string') throw new ModelError('empty_model_response');
  const cleaned = text.trim().replace(/^\uFEFF/u, '');
  const fenced = /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/iu.exec(cleaned);
  let result;
  try {
    result = JSON.parse(fenced?.[1] ?? cleaned);
  } catch {
    throw new ModelError('invalid_model_response');
  }
  if (!['site', 'general'].includes(result?.scope) || typeof result.known !== 'boolean' ||
      typeof result.answer !== 'string' || result.answer.length > 4800 ||
      (result.known && !result.answer.trim()) ||
      !Array.isArray(result.source_ids) || !result.source_ids.every(id => typeof id === 'string')) {
    throw new ModelError('invalid_model_response');
  }
  return result;
}

async function askProvider(provider, env, messages, fetcher) {
  const response = await fetcher(provider.endpoint, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env[provider.key].trim(),
      'Content-Type': 'application/json',
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(provider.timeoutMs),
    body: JSON.stringify({
      model: env[provider.model]?.trim() || provider.defaultModel,
      messages,
      stream: false,
      max_tokens: outputTokenLimit,
      temperature: 0.3,
      ...provider.options,
    }),
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    throw new ModelError('upstream_rejected', response.status, provider.id, 'chat_completions');
  }
  const completion = await response.json();
  const choice = completion?.choices?.[0];
  const usage = {
    input_tokens: completion?.usage?.prompt_tokens,
    output_tokens: completion?.usage?.completion_tokens,
  };
  // Declined output is final, rather than an outage to route around.
  const declined = choice?.finish_reason === 'content_filter' || choice?.message?.refusal;
  return { result: declined ? null : readAnswer(choice?.message?.content), usage, provider: provider.id };
}

export async function askFreeModels({ question, locale, records, history = [], env, fetcher = fetch }) {
  const evidence = records.slice(0, 8).map(({ id, title, evidence }) =>
    ({ id, title: title.slice(0, 200), evidence: evidence.slice(0, 640) }));
  const messages = [
    { role: 'system', content: instructions + ' ' + jsonInstructions },
    {
      role: 'user',
      content: JSON.stringify({
        language: locale === 'zh' ? 'Simplified Chinese' : 'English',
        question,
        evidence,
        conversation_history: history,
      }),
    },
  ];
  const evidenceIds = new Set(evidence.map(({ id }) => id));
  let lastError = new ModelError('no_provider_configured');
  for (const provider of providers) {
    if (!env[provider.key]?.trim()) continue;
    try {
      const response = await askProvider(provider, env, messages, fetcher);
      if (response.result?.scope === 'site') {
        response.result.source_ids = response.result.source_ids.filter(id => evidenceIds.has(id));
      }
      return response;
    } catch (error) {
      lastError = error instanceof ModelError
        ? error
        : new ModelError('upstream_unavailable', undefined, provider.id, 'chat_completions');
    }
  }
  throw lastError;
}
