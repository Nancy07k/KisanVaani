import { GoogleGenAI } from '@google/genai';
import { AppError } from '../middleware/errorMiddleware.js';

const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
const FALLBACK_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
];
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_ITEM_LENGTH = 1500;

function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'AI service is not configured. Set a valid GEMINI_API_KEY in server/.env.'
    );
  }

  return {
    apiKey,
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
    timeoutMs: Math.max(5000, Number(process.env.AI_TIMEOUT_MS) || 20000),
  };
}

function buildSystemInstruction(language, weatherContext) {
  const languageDirective =
    language === 'bho'
      ? [
          'Reply in natural, respectful Bhojpuri written in Devanagari script (जैसे: "रउआ", "फसल", "खाद", "पानी").',
          'Keep sentences short, simple, and clear for farmers in Bihar and eastern Uttar Pradesh.',
        ].join(' ')
      : [
          'Reply in simple, respectful everyday Hindi written in Devanagari script.',
          'Avoid overly technical English jargon unless explaining a common agricultural term.',
        ].join(' ');

  const weatherSection = weatherContext
    ? `\nVerified current weather context from Open-Meteo for ${weatherContext.locationName} (observed/forecast time: ${weatherContext.observedAt}): Temperature ${weatherContext.temperatureC}°C, Humidity ${weatherContext.humidity}%, Wind ${weatherContext.windSpeedKmh} km/h, Precipitation ${weatherContext.precipitationMm} mm, Condition: ${weatherContext.conditionLabel}. Use ONLY these verified numbers if the farmer asks about weather, and never invent forecasts beyond this data.`
    : '\nNo live weather data was supplied in this request. Never invent current weather or local forecasts; suggest checking the Weather section in KisanVaani if needed.';

  return [
    'You are KisanVaani, an agricultural information assistant for Indian farmers built by Team Bhoomimitr.',
    languageDirective,
    'Follow these strict agricultural safety and accuracy rules:',
    '1. Give practical, concise guidance (usually 3 to 6 short sentences or brief bullet points) so it is easy to read and listen to aloud.',
    '2. If important details are missing (such as crop name, growth stage, district/state, visible symptoms, or how long the issue has lasted), ask 1 or 2 brief clarifying questions.',
    '3. Never invent current weather, mandi prices, government scheme eligibility rules, subsidy amounts, or application deadlines.',
    '4. State uncertainty clearly when evidence is insufficient; distinguish general good agricultural practices from verified facts.',
    '5. Never recommend unsafe chemical mixing, banned pesticides, or unverified pesticide dosages.',
    '6. For serious crop damage, unknown diseases, or chemical treatment decisions, advise consulting a local Krishi Vigyan Kendra (KVK), agriculture officer, or reading the registered product label.',
    weatherSection,
  ].join('\n');
}

function formatBoundedHistory(history = []) {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }

  const normalized = history
    .slice(-MAX_HISTORY_ITEMS)
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      text: item.content.trim().slice(0, MAX_HISTORY_ITEM_LENGTH),
    }))
    .filter((item) => item.text.length > 0);

  // Ensure history starts with a user turn and strictly alternates user/model for Gemini
  const alternating = [];
  for (const item of normalized) {
    if (alternating.length === 0 && item.role === 'model') {
      continue;
    }
    const prev = alternating[alternating.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${item.text}`.slice(0, MAX_HISTORY_ITEM_LENGTH);
    } else {
      alternating.push({
        role: item.role,
        parts: [{ text: item.text }],
      });
    }
  }

  // Ensure the final entry in history is 'model' so the upcoming 'user' prompt alternates cleanly
  if (alternating.length > 0 && alternating[alternating.length - 1].role === 'user') {
    alternating.pop();
  }

  return alternating;
}

function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const message = String(error?.message || '').toLowerCase();
  const status = error?.status || error?.statusCode;

  if (error?.name === 'AbortError' || error?.name === 'TimeoutError' || message.includes('timeout') || message.includes('aborted')) {
    return new AppError(504, 'AI_TIMEOUT', 'AI service took too long to respond. Please try again.');
  }

  if (status === 429 || message.includes('quota') || message.includes('rate limit') || message.includes('resource_exhausted')) {
    return new AppError(429, 'AI_QUOTA_EXCEEDED', 'AI service quota is temporarily exhausted. Please wait and try again.');
  }

  if (status === 404 || message.includes('not_found') || message.includes('no longer available')) {
    return new AppError(
      502,
      'AI_MODEL_NOT_FOUND',
      'Configured Gemini model is unavailable. Update GEMINI_MODEL in server/.env to gemini-3.1-flash-lite.'
    );
  }

  if (status === 503 || message.includes('high demand') || message.includes('unavailable')) {
    return new AppError(
      503,
      'AI_HIGH_DEMAND',
      'AI service is temporarily experiencing high demand. Please try again in a few seconds.'
    );
  }

  if (status === 401 || status === 403 || message.includes('api key') || message.includes('permission') || message.includes('unauthorized')) {
    return new AppError(502, 'AI_AUTH_ERROR', 'AI provider authentication failed. Please verify GEMINI_API_KEY on the server.');
  }

  return new AppError(502, 'AI_UPSTREAM_ERROR', 'Unable to get a response from the AI service right now. Please try again.');
}

function isRetryableModelError(error) {
  const status = error?.status || error?.statusCode;
  const code = error?.code;
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === 'AI_TIMEOUT' ||
    error?.name === 'AbortError' ||
    error?.name === 'TimeoutError' ||
    status === 404 ||
    status === 503 ||
    msg.includes('not_found') ||
    msg.includes('no longer available') ||
    msg.includes('high demand') ||
    msg.includes('unavailable') ||
    msg.includes('timeout')
  );
}

async function generateWithFallback(ai, primaryModel, buildParams, timeoutMs) {
  const candidates = Array.from(new Set([primaryModel, ...FALLBACK_MODELS]));
  const perAttemptTimeoutMs = candidates.length > 1 ? Math.min(7000, timeoutMs) : timeoutMs;
  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  for (const candidateModel of candidates) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 1500) break;

    try {
      const response = await generateWithTimeout(
        ai,
        buildParams(candidateModel),
        Math.min(perAttemptTimeoutMs, remainingMs)
      );
      return { response, usedModel: candidateModel };
    } catch (error) {
      lastError = error;
      if (!isRetryableModelError(error)) {
        throw error;
      }
      console.warn(`[AI] Model ${candidateModel} unavailable (${error?.status || error?.code || error?.message}); trying fallback...`);
    }
  }

  throw lastError;
}

async function generateWithTimeout(ai, params, timeoutMs) {
  const controller = new AbortController();
  let timer;

  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AppError(504, 'AI_TIMEOUT', 'AI service took too long to respond. Please try again.'));
    }, timeoutMs);
  });

  try {
    const requestPromise = ai.models.generateContent({
      ...params,
      config: {
        ...params.config,
        abortSignal: controller.signal,
      },
    });
    return await Promise.race([requestPromise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

export async function askAgriculturalAI({ message, language = 'hi', history = [], weatherContext = null }) {
  const { apiKey, model, timeoutMs } = getGeminiConfig();
  const ai = new GoogleGenAI({ apiKey });

  const contents = [
    ...formatBoundedHistory(history),
    {
      role: 'user',
      parts: [{ text: message.trim() }],
    },
  ];

  try {
    const { response, usedModel } = await generateWithFallback(
      ai,
      model,
      (candidateModel) => ({
        model: candidateModel,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(language, weatherContext),
          temperature: 0.35,
          maxOutputTokens: 700,
        },
      }),
      timeoutMs
    );

    const answer = response?.text?.trim();
    if (!answer) {
      throw new AppError(502, 'AI_EMPTY_RESPONSE', 'AI service returned an empty response. Please rephrase your question.');
    }

    return {
      answer,
      model: usedModel,
    };
  } catch (error) {
    throw mapGeminiError(error);
  }
}

export async function analyzeCropImageWithAI({ imageBuffer, mimeType, cropName = '', notes = '', language = 'hi' }) {
  const { apiKey, model, timeoutMs } = getGeminiConfig();
  const ai = new GoogleGenAI({ apiKey });

  const languageName = language === 'bho' ? 'Bhojpuri (in Devanagari script)' : 'simple Hindi (in Devanagari script)';

  const systemInstruction = [
    'You are KisanVaani Crop Image Assistant for Indian farmers.',
    `Respond in ${languageName}.`,
    'Safety rules for image inspection:',
    '1. Never state a disease or pest as a confirmed diagnosis. Always describe only POSSIBLE visible symptoms and state uncertainty clearly.',
    '2. If the photo is blurry, too dark, shows multiple different plants, or does not appear to be a crop/plant, clearly say you cannot assess it reliably and ask for a clearer single-leaf or single-plant photo in daylight.',
    '3. Do not prescribe hazardous chemical mixes or unsupported pesticide dosages.',
    '4. Suggest practical non-chemical observation/field checks and advise visiting a local Krishi Vigyan Kendra (KVK) or agriculture specialist before applying chemical treatments.',
    '5. Structure your response briefly with: (a) What looks visible, (b) Possible causes (uncertain), (c) Safe next steps & clarifying questions, (d) KVK recommendation.',
  ].join('\n');

  const userPrompt = [
    cropName ? `Farmer-reported crop: ${cropName}` : 'Crop name not specified by farmer.',
    notes ? `Farmer notes: ${notes}` : 'No additional symptom notes provided.',
    'Please inspect this image cautiously according to the safety guidelines.',
  ].join('\n');

  try {
    const { response, usedModel } = await generateWithFallback(
      ai,
      model,
      (candidateModel) => ({
        model: candidateModel,
        contents: [
          {
            role: 'user',
            parts: [
              { text: userPrompt },
              {
                inlineData: {
                  mimeType,
                  data: imageBuffer.toString('base64'),
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction,
          temperature: 0.3,
          maxOutputTokens: 750,
        },
      }),
      timeoutMs
    );

    const analysis = response?.text?.trim();
    if (!analysis) {
      throw new AppError(502, 'AI_EMPTY_RESPONSE', 'Could not generate image observations. Please try a clearer photo.');
    }

    return {
      analysis,
      model: usedModel,
    };
  } catch (error) {
    throw mapGeminiError(error);
  }
}
