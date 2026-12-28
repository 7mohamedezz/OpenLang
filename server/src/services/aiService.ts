import { buildTutorPrompt } from './prompts';
import { LearningModes } from '../content/types';

async function listGeminiModels(apiKey: string): Promise<string[]> {
  const models: string[] = [];
  let pageToken = '';
  do {
    const url = new URL('https://generativelanguage.googleapis.com/v1beta/models');
    url.searchParams.set('key', apiKey);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Gemini model discovery failed (${response.status}).`);
    const payload = await response.json() as any;
    models.push(...(payload.models || [])
      .filter((item: any) => item.supportedGenerationMethods?.includes('generateContent'))
      .map((item: any) => String(item.name || '').replace(/^models\//, ''))
      .filter(Boolean));
    pageToken = payload.nextPageToken || '';
  } while (pageToken);
  return [...new Set(models)];
}

function rankGeminiModels(models: string[]): string[] {
  return models.sort((a, b) => {
    const score = (id: string) => {
      const major = Number(id.match(/^gemini-(\d+)/i)?.[1] || 0);
      const family = /flash/i.test(id) ? 0 : /pro/i.test(id) ? 1 : 2;
      return [family, -major] as const;
    };
    const [familyA, majorA] = score(a);
    const [familyB, majorB] = score(b);
    return familyA - familyB || majorA - majorB || a.localeCompare(b);
  });
}

function geminiThinkingConfig(modelId: string): Record<string, string | number> | undefined {
  if (/^gemini-3\.(5|6)-flash/i.test(modelId)) {
    return { thinkingLevel: 'minimal' };
  }
  if (/^gemini-3\./i.test(modelId)) {
    return { thinkingLevel: 'low' };
  }
  if (/^gemini-2\.5-flash/i.test(modelId)) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

function requireAIReply(reply: unknown): string {
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error('The configured AI model returned an empty reply. Please try again.');
  }
  return reply.trim();
}

const FEEDBACK_CATEGORIES: IFeedbackItem['category'][] = ['grammar', 'vocabulary', 'tense', 'preposition', 'pronunciation'];

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isText) : [];
}

function parseAIJson(raw: string, allowPlainTextFallback = false): any {
  // Models sometimes wrap JSON in a markdown fence or add short prose around it.
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through below.
      }
    }
    if (allowPlainTextFallback && cleaned) {
      return {
        reply: cleaned,
        feedback: [],
        betterAlternatives: [],
        suggestedStarters: [],
        vocabularyHighlights: []
      };
    }
    throw new Error('The AI provider returned a reply that was not valid JSON. Try again.');
  }
}

function formatProviderError(provider: string, status: number, errText: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(errText);
    const errObj = parsed?.error ?? parsed;
    if (typeof errObj?.message === 'string' && errObj.message.trim()) {
      detail = errObj.message.trim();
    } else if (typeof errObj === 'string' && errObj.trim()) {
      detail = errObj.trim();
    }
  } catch {
    detail = errText.replace(/"failed_generation"\s*:\s*[\s\S]*$/i, '').trim();
  }
  detail = detail
    .replace(/\s*See\s+['"]?failed_generation['"]?\s+for\s+more\s+details\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
  return `${provider} request failed (${status})${detail ? `: ${detail}` : '.'}`;
}

// Normalize model output once so a missing field cannot fail the database write later.
function normalizeAIResult(parsed: any, userLevel: string): IAIResponse {
  const feedback = Array.isArray(parsed?.feedback) ? parsed.feedback : [];
  const vocabulary = Array.isArray(parsed?.vocabularyHighlights) ? parsed.vocabularyHighlights : [];
  return {
    reply: requireAIReply(parsed?.reply),
    feedback: feedback
      .filter((item: any) => isText(item?.original) && isText(item?.corrected) && isText(item?.explanation))
      .map((item: any) => ({
        original: item.original,
        corrected: item.corrected,
        explanation: item.explanation,
        category: FEEDBACK_CATEGORIES.includes(item.category) ? item.category : 'grammar'
      })),
    betterAlternatives: textList(parsed?.betterAlternatives),
    suggestedStarters: textList(parsed?.suggestedStarters),
    vocabularyHighlights: vocabulary
      .filter((item: any) => isText(item?.word) && isText(item?.definition))
      .map((item: any) => ({
        word: item.word,
        definition: item.definition,
        level: isText(item.level) ? item.level : userLevel
      }))
  };
}

export interface IFeedbackItem {
  original: string;
  corrected: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'tense' | 'preposition' | 'pronunciation';
}

export interface IAIResponse {
  reply: string;
  feedback: IFeedbackItem[];
  betterAlternatives: string[];
  suggestedStarters: string[];
  vocabularyHighlights: { word: string; definition: string; level: string }[];
  debateEvaluation?: {
    logicScore: number;
    vocabularyScore: number;
    grammarScore: number;
    feedback: string;
  };
}

export function filterChatModels(provider: string, models: string[]): string[] {
  // Provider model lists include transcription, TTS, embedding, guard/classification,
  // and image models that cannot answer chat completions.
  const nonChat = /(whisper|playai|\btts\b|tts-|embed|guard|safeguard|moderation|rerank|dall-e|gpt-image|audio|realtime|transcribe)/i;
  const unique = [...new Set(models.filter(Boolean))];
  const filtered = provider === 'groq' || provider === 'openai'
    ? unique.filter(model => !nonChat.test(model))
    : unique;
  const preferred = provider === 'groq'
    ? 'llama-3.3-70b-versatile'
    : provider === 'openai'
      ? 'gpt-4o-mini'
      : '';
  return filtered.sort((a, b) => {
    if (a === preferred) return -1;
    if (b === preferred) return 1;
    return a.localeCompare(b);
  });
}

export interface IGenerateAITutorParams {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  mode: 'chat' | 'roleplay' | 'characters' | 'debates' | 'call' | 'lesson';
  contextId?: string;
  lessonContext?: string;
  modes?: LearningModes;
  userLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  targetLanguage?: string; // display name, e.g. 'English'
  nativeLanguage?: string; // display name, e.g. 'Spanish'
  apiKey?: string;
  provider?: 'groq' | 'openai' | 'gemini' | 'custom' | 'builtin';
  model?: string;
  customEndpoint?: string;
  correctionStrictness?: 'gentle' | 'balanced' | 'strict';
  tutorPersona?: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
  temperature?: number;
  memoryContext?: string;
  threadSummary?: string;
  userStance?: 'pro' | 'con';
  customCharacter?: {
    name: string;
    tagline: string;
    era: string;
    personality: string;
    speakingStyle: string;
  };
}

export async function generateAITutorResponse(params: IGenerateAITutorParams): Promise<IAIResponse> {
  const { 
    message, 
    history, 
    mode, 
    contextId, 
    lessonContext,
    modes,
    userLevel, 
    targetLanguage = 'English',
    nativeLanguage = 'English',
    apiKey, 
    provider, 
    model, 
    customEndpoint,
    correctionStrictness = 'balanced',
    tutorPersona = 'friendly',
    responseLength = 'balanced',
    temperature = 0.7,
    memoryContext,
    threadSummary,
    userStance,
    customCharacter
  } = params;

  const systemInstructions = buildTutorPrompt({
    targetLanguage,
    nativeLanguage,
    userLevel,
    mode,
    contextId,
    lessonContext,
    modes,
    correctionStrictness,
    tutorPersona,
    responseLength,
    memoryContext,
    threadSummary,
    userStance,
    customCharacter
  });

  if (provider === 'builtin') {
    throw new Error('Built-in scripted replies are disabled. Open Profile → AI, select a provider, add its API key, and save.');
  }

  // 2. Resolve only the configured provider's key; never send one provider's key to another.
  let activeProvider = provider;
  if (!activeProvider) {
    if (apiKey?.startsWith('gsk_')) activeProvider = 'groq';
    else if (apiKey?.startsWith('AIza')) activeProvider = 'gemini';
    else if (apiKey?.startsWith('sk-')) activeProvider = 'openai';
    else throw new Error('No AI provider is configured. Open Profile → AI, select a provider, add its API key, and save.');
  }
  const activeKey = apiKey;
  if (!activeKey && activeProvider !== 'custom') {
    throw new Error(`No API key is configured for ${activeProvider}. Open Profile → AI, add the key, and save.`);
  }

  if (activeKey || activeProvider === 'custom') {
    try {
      // A. Groq & OpenAI & Custom OpenAI-Compatible (Ollama)
      if (activeProvider === 'groq' || activeProvider === 'openai' || activeProvider === 'custom') {
        let endpoint = 'https://api.groq.com/openai/v1/chat/completions';
        let defaultModel = 'llama-3.3-70b-versatile';

        if (activeProvider === 'openai') {
          endpoint = 'https://api.openai.com/v1/chat/completions';
          defaultModel = 'gpt-4o-mini';
        } else if (activeProvider === 'custom') {
          endpoint = customEndpoint || 'http://localhost:11434/v1/chat/completions';
          if (!endpoint.endsWith('/chat/completions')) {
            endpoint = `${endpoint.replace(/\/+$/, '')}/chat/completions`;
          }
          defaultModel = 'llama3';
        }

        const activeModel = model || defaultModel;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json'
        };
        if (activeKey) {
          headers['Authorization'] = `Bearer ${activeKey}`;
        }

        const requestChat = (jsonMode: boolean) => fetch(endpoint, {
          method: 'POST',
          headers,
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({
            model: activeModel,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            messages: [
              { role: 'system', content: systemInstructions },
              ...history.slice(-6).map(h => ({ role: h.role, content: h.content })),
              { role: 'user', content: message }
            ],
            temperature: temperature || 0.7,
            max_tokens: 512
          })
        });

        let retriedWithoutJsonMode = false;
        let apiResponse = await requestChat(true);
        if (!apiResponse.ok && apiResponse.status === 400) {
          const errText = await apiResponse.text();
          if (/text classification models|classification model/i.test(errText)) {
            throw new Error(
              `The selected ${activeProvider} model "${activeModel}" is not a chat model. Open Profile → AI, choose a chat model such as llama-3.3-70b-versatile, and save.`
            );
          }
          // Some Groq/OpenAI-compatible models reject response_format or fail strict
          // JSON validation (json_validate_failed); retry without response_format.
          if (/response_format|json output|json_object|json_validate_failed|failed to generate json/i.test(errText)) {
            retriedWithoutJsonMode = true;
            apiResponse = await requestChat(false);
          } else {
            throw new Error(formatProviderError(activeProvider, 400, errText));
          }
        }

        if (apiResponse.ok) {
          const data = (await apiResponse.json()) as any;
          const rawContent = data.choices?.[0]?.message?.content;
          if (rawContent) {
            return normalizeAIResult(parseAIJson(rawContent, retriedWithoutJsonMode), userLevel);
          }
          throw new Error(`${activeProvider} returned no message content.`);
        } else {
          const errText = await apiResponse.text();
          throw new Error(formatProviderError(activeProvider, apiResponse.status, errText));
        }
      }

      // B. Google Gemini API
      if (activeProvider === 'gemini') {
        const geminiApiKey = activeKey!;
        const geminiModel = model || 'gemini-1.5-flash';
        // Format conversation history for Gemini (capped at 6 recent turns; older turns live in threadSummary)
        const historyText = history.slice(-6).map(h => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.content}`).join('\n');
        const promptText = `${systemInstructions}\n\nRecent Conversation:\n${historyText}\n\nStudent (${userLevel}): ${message}\n\nTutor JSON Response:`;
        const requestGemini = (modelId: string, timeoutMs = 12000) => fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(timeoutMs),
            body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: promptText }]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              ...(!/^gemini-3\./i.test(modelId) ? { temperature: temperature || 0.7 } : {}),
              ...(() => {
                const thinkingConfig = geminiThinkingConfig(modelId);
                return thinkingConfig ? { thinkingConfig } : {};
              })(),
              maxOutputTokens: 700
            }
            })
          }
        );

        let geminiResponse: Response | null = null;
        let shouldRecover = false;
        try {
          geminiResponse = await requestGemini(geminiModel);
          if (geminiResponse.status === 404) {
            const errorText = await geminiResponse.clone().text();
            shouldRecover = /not available|not found|no longer available/i.test(errorText);
          }
        } catch (error) {
          if (error instanceof Error && error.name === 'TimeoutError') {
            console.warn(`[AI Service] Gemini model ${geminiModel} timed out; skipping additional provider retries.`);
          } else {
            throw error;
          }
        }

        if (shouldRecover) {
          try {
            const alternatives = rankGeminiModels(await listGeminiModels(geminiApiKey))
              // Google restricts Gemini 2.5 access for new API users; skip that family when recovering.
              .filter(candidate => candidate !== geminiModel && !/^gemini-2\.5-/i.test(candidate));
            const alternative = alternatives[0];
            if (alternative) {
              try {
                const retry = await requestGemini(alternative, 8000);
                if (retry.ok) {
                  console.info(`[AI Service] Gemini model ${geminiModel} is unavailable or slow for this key; using ${alternative}.`);
                  geminiResponse = retry;
                } else {
                  geminiResponse = retry;
                }
              } catch (error) {
                console.warn(`[AI Service] Gemini fallback model ${alternative} also failed:`, error);
              }
            }
          } catch (discoveryError) {
            console.warn('[AI Service] Could not discover an available Gemini fallback model:', discoveryError);
          }
        }

        if (geminiResponse?.ok) {
          const data = (await geminiResponse.json()) as any;
          const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            return normalizeAIResult(parseAIJson(candidateText), userLevel);
          }
          throw new Error('Gemini returned no message content.');
        } else if (geminiResponse) {
          const errText = await geminiResponse.text();
          throw new Error(`Gemini request failed (${geminiResponse.status}): ${errText.slice(0, 300)}`);
        } else {
          throw new Error(`Gemini request timed out for model ${geminiModel}. No scripted reply was used.`);
        }
      }
    } catch (apiErr) {
      console.error('[AI Service] AI provider request failed:', apiErr);
      throw apiErr;
    }
  }

  throw new Error(`Unsupported AI provider: ${activeProvider}`);
}

// Lightweight connection tester for API Keys & Models
export async function testAIConnection(params: {
  provider: 'groq' | 'openai' | 'gemini' | 'custom' | 'builtin';
  apiKey?: string;
  model?: string;
  customEndpoint?: string;
}): Promise<{ success: boolean; latencyMs: number; message: string; modelUsed: string }> {
  const startTime = Date.now();
  const { provider, apiKey, model, customEndpoint } = params;

  if (provider === 'builtin') {
    return {
      success: false,
      latencyMs: 0,
      message: 'Scripted replies are disabled. Select an AI provider to test.',
      modelUsed: 'none'
    };
  }

  if (!apiKey && provider !== 'custom') {
    return {
      success: false,
      latencyMs: 0,
      message: 'API Key is missing for this provider.',
      modelUsed: model || 'default'
    };
  }

  try {
    if (provider === 'groq' || provider === 'openai' || provider === 'custom') {
      let endpoint = 'https://api.groq.com/openai/v1/chat/completions';
      let targetModel = model || 'llama-3.3-70b-versatile';

      if (provider === 'openai') {
        endpoint = 'https://api.openai.com/v1/chat/completions';
        targetModel = model || 'gpt-4o-mini';
      } else if (provider === 'custom') {
        endpoint = customEndpoint || 'http://localhost:11434/v1/chat/completions';
        if (!endpoint.endsWith('/chat/completions')) {
          endpoint = `${endpoint.replace(/\/+$/, '')}/chat/completions`;
        }
        targetModel = model || 'llama3';
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: targetModel,
          messages: [{ role: 'user', content: 'Reply with the single word "OK"' }],
          max_tokens: 5
        })
      });

      const latency = Date.now() - startTime;
      if (res.ok) {
        return {
          success: true,
          latencyMs: latency,
          message: `Successfully connected to ${provider.toUpperCase()} (${targetModel})!`,
          modelUsed: targetModel
        };
      } else {
        const errorText = await res.text();
        return {
          success: false,
          latencyMs: latency,
          message: `Connection failed (${res.status}): ${errorText.slice(0, 150)}`,
          modelUsed: targetModel
        };
      }
    } else if (provider === 'gemini') {
      const targetModel = model || 'gemini-1.5-flash';
      const requestModel = (modelId: string) => fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey!)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with the single word "OK"' }] }],
          generationConfig: {
            maxOutputTokens: 5,
            ...(() => {
              const thinkingConfig = geminiThinkingConfig(modelId);
              return thinkingConfig ? { thinkingConfig } : {};
            })()
          }
          })
        }
      );

      let usedModel = targetModel;
      let res = await requestModel(targetModel);
      if (res.status === 404) {
        const errorText = await res.clone().text();
        if (/not available|not found|no longer available/i.test(errorText)) {
          try {
            const alternatives = rankGeminiModels(await listGeminiModels(apiKey!))
              .filter(candidate => candidate !== targetModel && !/^gemini-2\.5-/i.test(candidate));
            for (const alternative of alternatives.slice(0, 1)) {
              const retry = await requestModel(alternative);
              if (retry.ok) {
                res = retry;
                usedModel = alternative;
                break;
              }
              res = retry;
            }
          } catch (discoveryError) {
            console.warn('[AI Service] Could not discover an available Gemini fallback model:', discoveryError);
          }
        }
      }

      const latency = Date.now() - startTime;
      if (res.ok) {
        return {
          success: true,
          latencyMs: latency,
          message: usedModel === targetModel
            ? `Successfully connected to Google Gemini (${usedModel})!`
            : `${targetModel} is unavailable for this API key. Connected using ${usedModel}.`,
          modelUsed: usedModel
        };
      } else {
        const errorText = await res.text();
        const restrictedModel = /not available|not found|no longer available/i.test(errorText);
        return {
          success: false,
          latencyMs: latency,
          message: restrictedModel
            ? `${targetModel} is unavailable for this API key. Refresh the model list and choose a model your key can access. (${res.status})`
            : `Gemini connection error (${res.status}): ${errorText.slice(0, 150)}`,
          modelUsed: usedModel
        };
      }
    }
  } catch (err: any) {
    return {
      success: false,
      latencyMs: Date.now() - startTime,
      message: `Network error connecting to ${provider}: ${err.message}`,
      modelUsed: model || 'unknown'
    };
  }

  return {
    success: false,
    latencyMs: 0,
    message: 'Unsupported provider',
    modelUsed: 'none'
  };
}

// Distills older turns into a short rolling summary so long chats stay focused and avoid hallucination.
export async function compactConversationSummary(params: {
  existingSummary?: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  provider?: 'groq' | 'openai' | 'gemini' | 'custom' | 'builtin';
  apiKey?: string;
  model?: string;
  customEndpoint?: string;
}): Promise<string> {
  const { existingSummary = '', messages, provider, apiKey, model, customEndpoint } = params;

  const fallbackSummary = (): string => {
    const snippets = messages
      .slice(-8)
      .map(m => `${m.role === 'user' ? 'Learner' : 'Partner'}: ${m.content.replace(/\s+/g, ' ').trim().slice(0, 90)}`);
    const combined = [existingSummary.trim(), ...snippets].filter(Boolean).join(' | ');
    return combined.slice(-500);
  };

  if (!messages.length) return existingSummary.trim().slice(0, 500);
  if (!provider || provider === 'builtin' || (!apiKey && provider !== 'custom')) {
    return fallbackSummary();
  }

  const transcript = messages
    .map(m => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content.replace(/\s+/g, ' ').trim().slice(0, 240)}`)
    .join('\n');
  const prompt = [
    'Summarize the key facts, topics, and context from this language-practice conversation in 2 to 4 concise bullet points (max 450 characters total). Do not add commentary or invent facts.',
    existingSummary.trim() ? `Previous summary:\n${existingSummary.trim()}` : '',
    `New turns to fold in:\n${transcript}`
  ].filter(Boolean).join('\n\n');

  try {
    if (provider === 'groq' || provider === 'openai' || provider === 'custom') {
      let endpoint = 'https://api.groq.com/openai/v1/chat/completions';
      let targetModel = model || 'llama-3.3-70b-versatile';
      if (provider === 'openai') {
        endpoint = 'https://api.openai.com/v1/chat/completions';
        targetModel = model || 'gpt-4o-mini';
      } else if (provider === 'custom') {
        endpoint = customEndpoint || 'http://localhost:11434/v1/chat/completions';
        if (!endpoint.endsWith('/chat/completions')) {
          endpoint = `${endpoint.replace(/\/+$/, '')}/chat/completions`;
        }
        targetModel = model || 'llama3';
      }
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: targetModel,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 180
        })
      });
      if (res.ok) {
        const data = (await res.json()) as any;
        const text = String(data.choices?.[0]?.message?.content || '').trim();
        if (text) return text.slice(0, 550);
      }
    } else if (provider === 'gemini' && apiKey) {
      const targetModel = model || 'gemini-1.5-flash';
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 180 }
          })
        }
      );
      if (res.ok) {
        const data = (await res.json()) as any;
        const text = String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (text) return text.slice(0, 550);
      }
    }
  } catch (err) {
    console.warn('[AI Service] Compaction fallback used:', err);
  }

  return fallbackSummary();
}
