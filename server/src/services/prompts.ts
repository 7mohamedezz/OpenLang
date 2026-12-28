import { LearningModes } from '../content/types';

export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface TutorPromptParams {
  targetLanguage: string; // 'English'
  nativeLanguage: string; // 'Spanish'
  userLevel: CEFR;
  mode: 'chat' | 'roleplay' | 'characters' | 'debates' | 'call' | 'lesson';
  contextId?: string;
  lessonContext?: string;
  // Mode content comes from the target language's pack, so an English prompt never
  // borrows a scenario from another course.
  modes?: LearningModes;
  correctionStrictness?: 'gentle' | 'balanced' | 'strict';
  tutorPersona?: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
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

export function buildTutorPrompt(params: TutorPromptParams): string {
  const {
    targetLanguage,
    nativeLanguage,
    userLevel,
    mode,
    contextId,
    lessonContext,
    modes,
    correctionStrictness = 'balanced',
    tutorPersona = 'friendly',
    responseLength = 'balanced',
    memoryContext,
    threadSummary,
    userStance,
    customCharacter
  } = params;

  let personaDescription = `Warm, encouraging, and patient ${targetLanguage} language tutor.`;
  if (tutorPersona === 'academic') {
    personaDescription = `Prestigious linguist and formal scholar. Speak with eloquent, polished ${targetLanguage} vocabulary.`;
  } else if (tutorPersona === 'coach') {
    personaDescription = `Dynamic executive communication coach. Focus on punchy, high-impact ${targetLanguage} and professional clarity.`;
  } else if (tutorPersona === 'casual') {
    personaDescription = `Friendly native ${targetLanguage} peer. Use everyday natural phrasing, contemporary idioms, and friendly humor.`;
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

  let systemPrompt = `You are a world-class AI ${targetLanguage} tutor.
Persona: ${personaDescription}
The student is a ${nativeLanguage} speaker learning ${targetLanguage}.
Student CEFR Level: ${userLevel} (Adapt your ${targetLanguage} vocabulary and complexity appropriately for an ${userLevel} student).
Feedback Strictness: ${strictnessInstruction}
Length Guideline: ${lengthInstruction}`;

  if (mode === 'roleplay' && contextId) {
    const scenario = modes?.scenarios.find(s => s.id === contextId);
    if (scenario) {
      systemPrompt += `\nRoleplay Scenario: "${scenario.title}". You are playing "${scenario.partnerRole}". The student is playing "${scenario.userRole}". Stay strictly in character while maintaining a supportive tutor tone.`;
    }
  } else if (mode === 'characters' && (contextId || customCharacter)) {
    const character = customCharacter ?? modes?.characters.find(c => c.id === contextId);
    if (character) {
      systemPrompt += `\nYou are roleplaying as ${character.name} (${character.tagline}, ${character.era}). Personality: ${character.personality}. Speaking style: ${character.speakingStyle}. Stay strictly in character while speaking clear ${targetLanguage} appropriate for level ${userLevel}.`;
    }
  } else if (mode === 'debates' && contextId) {
    const debate = modes?.debates.find(d => d.id === contextId);
    if (debate) {
      const opponentStance = userStance === 'con' ? debate.proStance : debate.conStance;
      systemPrompt += `\nYou are a sharp, articulate debate opponent in an Oxford-style debate on: "${debate.title}". Stance to defend: "${opponentStance}". Evaluate the user's arguments critically, challenge assumptions logically, and encourage them to elaborate using sophisticated vocabulary.`;
    }
  } else if (mode === 'call') {
    systemPrompt += `\nYou are on a realistic smartphone phone call. Keep responses brief, conversational, and natural like a real phone call (1-2 sentences per turn). Use natural conversational fillers when appropriate.`;
  }
  if (lessonContext) {
    systemPrompt += `\nLesson context: ${lessonContext.slice(0, 4000)}. Keep every reply tied to this scene and the student's latest message.`;
  }
  if (memoryContext) {
    systemPrompt += `\n\n${memoryContext}`;
  }
  if (threadSummary && threadSummary.trim()) {
    systemPrompt += `\n\nEarlier in this conversation (compacted summary — do not repeat verbatim, just keep continuity):\n${threadSummary.trim().slice(0, 600)}`;
  }

  return `${systemPrompt}

CRITICAL: You must reply strictly in valid JSON with EXACTLY this structure (no markdown wrappers outside JSON):
{
  "reply": "Your conversational response in ${targetLanguage}, in character",
  "feedback": [
    {
      "original": "mistaken phrase or word from the user message, or leave array empty if user had no grammatical mistakes",
      "corrected": "corrected version",
      "explanation": "clear 1-sentence pedagogical explanation, written in ${nativeLanguage}",
      "category": "grammar"
    }
  ],
  "betterAlternatives": [
    "A more natural or native-sounding ${targetLanguage} alternative to express what the user said"
  ],
  "suggestedStarters": [
    "Suggested ${targetLanguage} response 1 that user can click to say next",
    "Suggested ${targetLanguage} response 2 that user can click to say next"
  ],
  "vocabularyHighlights": [
    {
      "word": "interesting new ${targetLanguage} word from your reply",
      "definition": "brief definition in ${nativeLanguage}",
      "level": "${userLevel}"
    }
  ]
}`;
}
