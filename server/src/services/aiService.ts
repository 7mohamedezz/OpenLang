import { ROLEPLAY_SCENARIOS, CHARACTERS, DEBATE_TOPICS } from '../data/learningModesData';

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

export interface IGenerateAITutorParams {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  mode: 'chat' | 'roleplay' | 'characters' | 'debates' | 'call' | 'lesson';
  contextId?: string;
  lessonContext?: string;
  userLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  apiKey?: string;
  provider?: 'groq' | 'openai' | 'gemini' | 'custom' | 'builtin';
  model?: string;
  customEndpoint?: string;
  correctionStrictness?: 'gentle' | 'balanced' | 'strict';
  tutorPersona?: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
  temperature?: number;
}

export async function generateAITutorResponse(params: IGenerateAITutorParams): Promise<IAIResponse> {
  const { 
    message, 
    history, 
    mode, 
    contextId, 
    lessonContext,
    userLevel, 
    apiKey, 
    provider, 
    model, 
    customEndpoint,
    correctionStrictness = 'balanced',
    tutorPersona = 'friendly',
    responseLength = 'balanced',
    temperature = 0.7
  } = params;

  // 1. Build Persona and Instructions based on Mode, Level, Persona and Strictness
  let personaDescription = 'Warm, encouraging, and patient English language tutor.';
  if (tutorPersona === 'academic') {
    personaDescription = 'Prestigious Oxford linguist and formal scholar. Speak with eloquent, polished vocabulary.';
  } else if (tutorPersona === 'coach') {
    personaDescription = 'Dynamic executive communication coach. Focus on punchy, high-impact English and professional clarity.';
  } else if (tutorPersona === 'casual') {
    personaDescription = 'Friendly native English peer. Use everyday natural phrasing, contemporary idioms, and friendly humor.';
  }

  let strictnessInstruction = 'Balanced correction: Gently correct clear grammatical or vocabulary mistakes while praising good attempts.';
  if (correctionStrictness === 'gentle') {
    strictnessInstruction = 'Gentle correction: Only point out errors that impair comprehension. Prioritize conversational fluency and building the student\'s confidence.';
  } else if (correctionStrictness === 'strict') {
    strictnessInstruction = 'Meticulous correction: Identify every grammatical inconsistency, unnatural preposition, or awkward phrasing. Provide precise native alternatives.';
  }

  let lengthInstruction = 'Keep replies to 2-3 sentences, followed by an engaging question to keep the conversation flowing.';
  if (responseLength === 'concise' || mode === 'call') {
    lengthInstruction = 'Keep replies short, punchy, and conversational (1-2 sentences maximum, like a quick phone conversation).';
  } else if (responseLength === 'detailed') {
    lengthInstruction = 'Provide a rich, detailed response (3-5 sentences) with thoughtful expansion on ideas.';
  }

  let systemPrompt = `You are a world-class AI English tutor.
Persona: ${personaDescription}
Student CEFR Level: ${userLevel} (Adapt your vocabulary and complexity appropriately for an ${userLevel} student).
Feedback Strictness: ${strictnessInstruction}
Length Guideline: ${lengthInstruction}`;

  if (mode === 'roleplay' && contextId) {
    const scenario = ROLEPLAY_SCENARIOS.find(s => s.id === contextId);
    if (scenario) {
      systemPrompt += `\nRoleplay Scenario: "${scenario.title}". You are playing "${scenario.partnerRole}". The student is playing "${scenario.userRole}". Stay strictly in character while maintaining a supportive tutor tone.`;
    }
  } else if (mode === 'characters' && contextId) {
    const character = CHARACTERS.find(c => c.id === contextId);
    if (character) {
      systemPrompt += `\nYou are roleplaying as ${character.name} (${character.tagline}, ${character.era}). Personality: ${character.personality}. Speaking style: ${character.speakingStyle}. Stay in character while speaking clear English appropriate for level ${userLevel}.`;
    }
  } else if (mode === 'debates' && contextId) {
    const debate = DEBATE_TOPICS.find(d => d.id === contextId);
    if (debate) {
      systemPrompt += `\nYou are a sharp, articulate debate opponent in an Oxford-style debate on: "${debate.title}". Stance to defend: "${debate.conStance}". Evaluate the user's arguments critically, challenge assumptions logically, and encourage them to elaborate using sophisticated vocabulary.`;
    }
  } else if (mode === 'call') {
    systemPrompt += `\nYou are on a realistic smartphone phone call. Keep responses brief, conversational, and natural like a real phone call (1-2 sentences per turn). Use natural conversational fillers when appropriate.`;
  }
  if (lessonContext) {
    systemPrompt += `\nLesson context: ${lessonContext.slice(0, 4000)}. Keep every reply tied to this scene and the student's latest message.`;
  }

  const systemInstructions = `${systemPrompt}

CRITICAL: You must reply strictly in valid JSON with EXACTLY this structure (no markdown wrappers outside JSON):
{
  "reply": "Your conversational response in character to the student",
  "feedback": [
    {
      "original": "mistaken phrase or word from the user message, or leave array empty if user had no grammatical mistakes",
      "corrected": "corrected version",
      "explanation": "clear 1-sentence pedagogical explanation of why this was corrected",
      "category": "grammar"
    }
  ],
  "betterAlternatives": [
    "A more natural or native-sounding alternative to express what the user said"
  ],
  "suggestedStarters": [
    "Suggested response 1 that user can click to say next",
    "Suggested response 2 that user can click to say next"
  ],
  "vocabularyHighlights": [
    {
      "word": "interesting new word from your reply",
      "definition": "brief definition",
      "level": "${userLevel}"
    }
  ]
}`;

  if (provider === 'builtin') {
    throw new Error('Built-in scripted replies are disabled. Select an AI provider and save its API key in settings.');
  }

  // 2. Resolve only the configured provider's key; never send one provider's key to another.
  let activeProvider = provider;
  if (!activeProvider) {
    if (apiKey?.startsWith('gsk_') || process.env.GROQ_API_KEY) activeProvider = 'groq';
    else if (apiKey?.startsWith('AIza') || process.env.GEMINI_API_KEY) activeProvider = 'gemini';
    else if (apiKey?.startsWith('sk-') || process.env.OPENAI_API_KEY) activeProvider = 'openai';
    else throw new Error('No AI provider is configured. Select a provider, add its API key, and save settings.');
  }
  const activeKey = apiKey || (activeProvider === 'groq'
    ? process.env.GROQ_API_KEY
    : activeProvider === 'openai'
      ? process.env.OPENAI_API_KEY
      : activeProvider === 'gemini'
        ? process.env.GEMINI_API_KEY
        : undefined);
  if (!activeKey && activeProvider !== 'custom') {
    throw new Error(`No API key is configured for ${activeProvider}. Add the key in AI settings and save.`);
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

        const apiResponse = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: activeModel,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemInstructions },
              ...history.slice(-6).map(h => ({ role: h.role, content: h.content })),
              { role: 'user', content: message }
            ],
            temperature: temperature || 0.7,
            max_tokens: 800
          })
        });

        if (apiResponse.ok) {
          const data = (await apiResponse.json()) as any;
          const rawContent = data.choices?.[0]?.message?.content;
          if (rawContent) {
            const parsed = JSON.parse(rawContent);
            return {
              reply: requireAIReply(parsed.reply),
              feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
              betterAlternatives: Array.isArray(parsed.betterAlternatives) ? parsed.betterAlternatives : [],
              suggestedStarters: Array.isArray(parsed.suggestedStarters) ? parsed.suggestedStarters : [],
              vocabularyHighlights: Array.isArray(parsed.vocabularyHighlights) ? parsed.vocabularyHighlights : []
            };
          }
          throw new Error(`${activeProvider} returned no message content.`);
        } else {
          const errText = await apiResponse.text();
          throw new Error(`${activeProvider} request failed (${apiResponse.status}): ${errText.slice(0, 300)}`);
        }
      }

      // B. Google Gemini API
      if (activeProvider === 'gemini') {
        const geminiApiKey = activeKey!;
        const geminiModel = model || 'gemini-1.5-flash';
        // Format conversation history for Gemini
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
            const parsed = JSON.parse(candidateText);
            return {
              reply: requireAIReply(parsed.reply),
              feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
              betterAlternatives: Array.isArray(parsed.betterAlternatives) ? parsed.betterAlternatives : [],
              suggestedStarters: Array.isArray(parsed.suggestedStarters) ? parsed.suggestedStarters : [],
              vocabularyHighlights: Array.isArray(parsed.vocabularyHighlights) ? parsed.vocabularyHighlights : []
            };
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
