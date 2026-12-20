import Groq from 'groq-sdk';
import { env } from '../config/env.js';
import { logSafeError } from '../utils/safeLogger.js';

const PLACEHOLDER_GROQ_KEYS = new Set(['', 'MY_GROQ_API_KEY', 'YOUR_GROQ_API_KEY']);

export function isGroqConfigured() {
  return Boolean(env.groqApiKey && !PLACEHOLDER_GROQ_KEYS.has(env.groqApiKey));
}

export function createGroqClient() {
  return new Groq({
    apiKey: env.groqApiKey,
    timeout: 30000,
    maxRetries: 1,
  });
}

function stripThinkingTags(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
}

export function classifyGroqError(err) {
  if (!err) {
    return {
      code: 'GROQ_ERROR',
      userMessage: 'The AI service encountered an unexpected issue. Please try again.',
    };
  }

  if (err.code === 'MISSING_API_KEY' || err.code === 'EMPTY_RESPONSE') {
    return { code: err.code, userMessage: err.userMessage || err.message };
  }

  const status = err.status || err.statusCode;
  const rawMsg = String(err.message || '').toLowerCase();

  if (status === 401 || rawMsg.includes('invalid api key') || rawMsg.includes('authentication')) {
    return {
      code: 'INVALID_API_KEY',
      userMessage:
        'The configured Groq API key is invalid or unauthorized. Please verify GROQ_API_KEY in server/.env.',
    };
  }

  if (status === 429 || rawMsg.includes('rate limit') || rawMsg.includes('too many requests')) {
    return {
      code: 'RATE_LIMIT',
      userMessage:
        'Groq API rate limit reached temporarily. Please wait a moment and send your message again.',
    };
  }

  if (
    status === 413 ||
    rawMsg.includes('context_length') ||
    rawMsg.includes('maximum context') ||
    rawMsg.includes('too many tokens') ||
    rawMsg.includes('request entity too large')
  ) {
    return {
      code: 'TOKEN_LIMIT',
      userMessage:
        'This conversation exceeded the model token limit. Please start a new counseling session or send a shorter message.',
    };
  }

  if (
    status === 404 ||
    rawMsg.includes('model_not_found') ||
    rawMsg.includes('does not exist') ||
    rawMsg.includes('decommissioned')
  ) {
    return {
      code: 'MODEL_UNAVAILABLE',
      userMessage: `The configured Groq model (${env.groqModel}) is unavailable or deprecated. Update GROQ_MODEL in server/.env.`,
    };
  }

  if (
    err.name === 'APIConnectionError' ||
    err.name === 'APIConnectionTimeoutError' ||
    rawMsg.includes('econnrefused') ||
    rawMsg.includes('enotfound') ||
    rawMsg.includes('etimedout') ||
    rawMsg.includes('fetch failed') ||
    rawMsg.includes('network') ||
    rawMsg.includes('timed out')
  ) {
    return {
      code: 'NETWORK_ERROR',
      userMessage:
        'Unable to reach the Groq API due to a network or timeout error. Check your internet connection and try again.',
    };
  }

  return {
    code: 'GROQ_ERROR',
    userMessage: 'The AI Counselor could not generate a response right now. Please try again shortly.',
  };
}

export async function invokeGroqChat({
  systemPrompt,
  chatHistory = [],
  userMessage,
  model = env.groqModel,
}) {
  if (!isGroqConfigured()) {
    const err = new Error(
      'Groq API key is not configured yet. Add your GROQ_API_KEY in server/.env and restart the server.'
    );
    err.code = 'MISSING_API_KEY';
    err.userMessage = err.message;
    throw err;
  }

  const client = createGroqClient();

  const messages = [
    { role: 'system', content: systemPrompt },
    ...chatHistory
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .map((m) => ({ role: m.role, content: String(m.content) })),
    { role: 'user', content: String(userMessage) },
  ];

  const requestPayload = {
    model,
    messages,
    temperature: 0.35,
    max_tokens: 850,
    ...(String(model).toLowerCase().includes('qwen') ? { reasoning_effort: 'none' } : {}),
  };

  let completion;
  try {
    completion = await client.chat.completions.create(requestPayload);
  } catch (err) {
    // If a custom Groq model rejects reasoning_effort, retry cleanly without it
    if (requestPayload.reasoning_effort && err?.status === 400 && String(err?.message || '').includes('reasoning_effort')) {
      delete requestPayload.reasoning_effort;
      completion = await client.chat.completions.create(requestPayload);
    } else {
      throw err;
    }
  }

  const rawContent = completion?.choices?.[0]?.message?.content;
  const cleaned = stripThinkingTags(rawContent);

  if (!cleaned) {
    const emptyErr = new Error('Groq returned an empty response. Please try rephrasing your question.');
    emptyErr.code = 'EMPTY_RESPONSE';
    emptyErr.userMessage = emptyErr.message;
    throw emptyErr;
  }

  return {
    content: cleaned,
    modelUsed: completion.model || model,
  };
}

export async function invokeGroqJson({
  systemPrompt,
  userMessage,
  model = env.groqModel,
  maxTokens = 240,
}) {
  if (!isGroqConfigured()) {
    const err = new Error('Groq API key is not configured.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const client = createGroqClient();
  const payload = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: String(userMessage) },
    ],
    temperature: 0.1,
    max_tokens: maxTokens,
    response_format: { type: 'json_object' },
    ...(String(model).toLowerCase().includes('qwen') ? { reasoning_effort: 'none' } : {}),
  };

  let completion;
  try {
    completion = await client.chat.completions.create(payload);
  } catch (err) {
    if (
      payload.reasoning_effort &&
      err?.status === 400 &&
      String(err?.message || '').includes('reasoning_effort')
    ) {
      delete payload.reasoning_effort;
      completion = await client.chat.completions.create(payload);
    } else {
      throw err;
    }
  }

  const rawContent = stripThinkingTags(completion?.choices?.[0]?.message?.content);
  if (!rawContent) {
    const emptyErr = new Error('Empty JSON response from Groq');
    emptyErr.code = 'EMPTY_RESPONSE';
    throw emptyErr;
  }

  return JSON.parse(rawContent);
}

export async function checkGroqStatus() {
  if (!isGroqConfigured()) {
    return {
      provider: 'groq',
      configured: false,
      reachable: false,
      configuredModel: env.groqModel,
      modelAvailable: false,
      error: 'GROQ_API_KEY not configured in server/.env',
    };
  }

  try {
    const client = createGroqClient();
    const list = await client.models.list();
    const models = (list?.data || []).map((m) => m.id);
    const modelAvailable = models.includes(env.groqModel);

    return {
      provider: 'groq',
      configured: true,
      reachable: true,
      configuredModel: env.groqModel,
      modelAvailable,
      error: modelAvailable ? '' : `Model "${env.groqModel}" was not found in Groq model list`,
    };
  } catch (err) {
    const classified = classifyGroqError(err);
    logSafeError('GroqStatusCheck', err);
    return {
      provider: 'groq',
      configured: true,
      reachable: false,
      configuredModel: env.groqModel,
      modelAvailable: false,
      error: classified.userMessage,
    };
  }
}
