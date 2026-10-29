import { Router, Request, Response } from 'express';
import { UserProgress } from '../models/UserProgress';
import { VocabItem } from '../models/VocabItem';
import { MistakeItem } from '../models/MistakeItem';
import { Settings } from '../models/Settings';
import { ENGLISH_ROADMAP } from '../data/roadmapData';
import { 
  ROLEPLAY_SCENARIOS, 
  CHARACTERS, 
  DEBATE_TOPICS, 
  CALL_CONTACTS, 
  SENTENCE_EXERCISES 
} from '../data/learningModesData';
import { generateAITutorResponse, testAIConnection } from '../services/aiService';

export const apiRouter = Router();

// Helper to get or create default user progress
async function getOrCreateProgress(userId: string = 'default_user') {
  let progress = await UserProgress.findOne({ userId });
  if (!progress) {
    progress = await UserProgress.create({
      userId,
      cefrLevel: 'A1',
      xp: 120,
      streakDays: 3,
      speakingMinutes: 18,
      wordsLearned: 14,
      accuracyScore: 88,
      completedLessons: ['a1-u1-l1']
    });
  }
  return progress;
}

// 1. Chat & Conversational AI Endpoint
apiRouter.post('/chat', async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      message, 
      history = [], 
      mode = 'chat', 
      contextId, 
      lessonContext,
      userId = 'default_user' 
    } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message string is required' });
      return;
    }

    const progress = await getOrCreateProgress(userId);
    const settings = await Settings.findOne({ userId });

    const aiResult = await generateAITutorResponse({
      message,
      history,
      mode,
      contextId,
      lessonContext: typeof lessonContext === 'string' ? lessonContext.slice(0, 4000) : undefined,
      userLevel: progress.cefrLevel,
      apiKey: settings?.apiKey,
      provider: settings?.provider as any,
      model: settings?.model,
      customEndpoint: settings?.customEndpoint,
      correctionStrictness: settings?.correctionStrictness as any,
      tutorPersona: settings?.tutorPersona,
      responseLength: settings?.responseLength as any,
      temperature: settings?.temperature
    });

    // Award XP for interaction
    progress.xp += 15;
    progress.speakingMinutes += 1;

    // Log grammar feedback if errors occurred
    if (aiResult.feedback && aiResult.feedback.length > 0) {
      for (const item of aiResult.feedback) {
        await MistakeItem.create({
          userId,
          originalText: item.original,
          correctedText: item.corrected,
          explanation: item.explanation,
          category: item.category || 'grammar',
          contextMode: mode
        });
      }
    }

    // Auto-save highlighted vocabulary
    if (aiResult.vocabularyHighlights && aiResult.vocabularyHighlights.length > 0) {
      for (const v of aiResult.vocabularyHighlights) {
        const existing = await VocabItem.findOne({ userId, word: v.word });
        if (!existing) {
          await VocabItem.create({
            userId,
            word: v.word,
            definition: v.definition,
            exampleSentence: `Extracted from dialogue: "${v.word}"`,
            cefrLevel: v.level || progress.cefrLevel,
            masteryLevel: 'learning'
          });
          progress.wordsLearned += 1;
        }
      }
    }

    await progress.save();

    res.json({
      success: true,
      data: {
        ...aiResult,
        userProgress: {
          xp: progress.xp,
          cefrLevel: progress.cefrLevel,
          streakDays: progress.streakDays
        }
      }
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: error.message || 'Internal tutor error' });
  }
});

// 2. English Roadmap & Lessons
apiRouter.get('/roadmap', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const progress = await getOrCreateProgress(userId);

    const roadmapWithStatus = ENGLISH_ROADMAP.map(level => {
      const unitsWithStatus = level.units.map(unit => {
        const lessonsWithStatus = unit.lessons.map(lesson => ({
          ...lesson,
          isCompleted: progress.completedLessons.includes(lesson.id),
          isCurrent: !progress.completedLessons.includes(lesson.id) && progress.cefrLevel === level.level
        }));
        return {
          ...unit,
          lessons: lessonsWithStatus
        };
      });

      return {
        ...level,
        units: unitsWithStatus
      };
    });

    res.json({
      success: true,
      currentLevel: progress.cefrLevel,
      xp: progress.xp,
      completedLessons: progress.completedLessons,
      levels: roadmapWithStatus
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Mark Lesson as Completed
apiRouter.post('/progress/complete-lesson', async (req: Request, res: Response): Promise<void> => {
  try {
    const { lessonId, xpReward = 50, userId = 'default_user' } = req.body;
    const progress = await getOrCreateProgress(userId);

    if (!progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
      progress.xp += xpReward;

      // Check level upgrades
      const completedCount = progress.completedLessons.length;
      if (completedCount >= 10 && progress.cefrLevel === 'C1') progress.cefrLevel = 'C2';
      else if (completedCount >= 8 && progress.cefrLevel === 'B2') progress.cefrLevel = 'C1';
      else if (completedCount >= 6 && progress.cefrLevel === 'B1') progress.cefrLevel = 'B2';
      else if (completedCount >= 4 && progress.cefrLevel === 'A2') progress.cefrLevel = 'B1';
      else if (completedCount >= 2 && progress.cefrLevel === 'A1') progress.cefrLevel = 'A2';

      await progress.save();
    }

    res.json({ success: true, progress });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Update CEFR Level directly
apiRouter.post('/progress/set-level', async (req: Request, res: Response): Promise<void> => {
  try {
    const { level, userId = 'default_user' } = req.body;
    if (!['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(level)) {
      res.status(400).json({ error: 'Invalid CEFR level' });
      return;
    }
    const progress = await getOrCreateProgress(userId);
    progress.cefrLevel = level;
    await progress.save();
    res.json({ success: true, cefrLevel: progress.cefrLevel });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. User Progress & Stats
apiRouter.get('/progress', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const progress = await getOrCreateProgress(userId);
    res.json({ success: true, progress });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. All Learning Modes Data (Scenarios, Characters, Debates, Calls, Sentences)
apiRouter.get('/modes', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    scenarios: ROLEPLAY_SCENARIOS,
    characters: CHARACTERS,
    debates: DEBATE_TOPICS,
    callContacts: CALL_CONTACTS,
    sentenceExercises: SENTENCE_EXERCISES
  });
});

// 7. Vocabulary Bank
apiRouter.get('/vocab', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const items = await VocabItem.find({ userId }).sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/vocab', async (req: Request, res: Response): Promise<void> => {
  try {
    const { word, definition, translation, exampleSentence, cefrLevel = 'A1', userId = 'default_user' } = req.body;
    if (!word || !definition) {
      res.status(400).json({ error: 'Word and definition are required' });
      return;
    }
    const item = await VocabItem.create({
      userId,
      word,
      definition,
      translation,
      exampleSentence,
      cefrLevel,
      masteryLevel: 'learning'
    });
    res.json({ success: true, item });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.patch('/vocab/:id/mastery', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { masteryLevel } = req.body;
    const item = await VocabItem.findByIdAndUpdate(id, { masteryLevel }, { new: true });
    res.json({ success: true, item });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.delete('/vocab/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await VocabItem.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Grammar Mistakes Tracker
apiRouter.get('/mistakes', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const mistakes = await MistakeItem.find({ userId }).sort({ createdAt: -1 });
    res.json({ success: true, mistakes });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.patch('/mistakes/:id/resolve', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const mistake = await MistakeItem.findByIdAndUpdate(id, { resolved: true }, { new: true });
    res.json({ success: true, mistake });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Settings (Cloud API Keys, AI Models & Voice Configurations)
apiRouter.get('/settings', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let settings = await Settings.findOne({ userId });
    if (!settings) {
      settings = await Settings.create({
        userId,
        userName: 'Alex Morgan',
        userAvatar: 'avatar-1',
        nativeLanguage: 'Spanish',
        learningGoal: 'conversational_fluency',
        provider: 'groq',
        apiKey: process.env.GROQ_API_KEY || '',
        model: 'llama-3.3-70b-versatile',
        providerSettings: {
          groq: {
            apiKey: process.env.GROQ_API_KEY || '',
            model: 'llama-3.3-70b-versatile'
          }
        },
        customEndpoint: 'http://localhost:11434/v1',
        correctionStrictness: 'balanced',
        tutorPersona: 'friendly',
        responseLength: 'balanced',
        temperature: 0.7,
        voiceSpeed: 1.0,
        voicePitch: 1.0,
        voiceAccent: 'US',
        preferredVoiceName: '',
        autoPlayVoice: true,
        soundEffects: true,
        speechInputMode: 'voice',
        dailyGoalMinutes: 15
      });
    }
    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/settings', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.body.userId || 'default_user';
    const fieldsToUpdate = { ...req.body };
    delete fieldsToUpdate.userId;

    if (fieldsToUpdate.provider && fieldsToUpdate.provider !== 'builtin') {
      const provider = fieldsToUpdate.provider as 'openai' | 'groq' | 'gemini' | 'custom';
      const existing = await Settings.findOne({ userId }).select('providerSettings').lean();
      fieldsToUpdate.providerSettings = {
        ...(existing?.providerSettings || {}),
        ...(fieldsToUpdate.providerSettings || {}),
        [provider]: {
          apiKey: fieldsToUpdate.apiKey ?? fieldsToUpdate.providerSettings?.[provider]?.apiKey ?? '',
          model: fieldsToUpdate.model ?? fieldsToUpdate.providerSettings?.[provider]?.model ?? ''
        }
      };
    }

    const settings = await Settings.findOneAndUpdate(
      { userId },
      { $set: fieldsToUpdate },
      { upsert: true, new: true }
    );

    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Test AI Connection & Model Live
apiRouter.post('/settings/models', async (req: Request, res: Response): Promise<void> => {
  try {
    const { provider, apiKey, customEndpoint } = req.body;
    let endpoint: string;
    const headers: Record<string, string> = {};

    if (provider === 'groq' || provider === 'openai' || provider === 'custom') {
      const base = provider === 'groq'
        ? 'https://api.groq.com/openai/v1'
        : provider === 'openai'
          ? 'https://api.openai.com/v1'
          : (customEndpoint || 'http://localhost:11434/v1').replace(/\/+$/, '');
      endpoint = `${base}/models`;
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    } else if (provider === 'gemini') {
      if (!apiKey) {
        res.status(400).json({ error: 'API key is required to fetch Gemini models.' });
        return;
      }
      endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    } else {
      res.status(400).json({ error: 'Model discovery is not available for this provider.' });
      return;
    }

    const response = await fetch(endpoint, { headers });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      res.status(response.status).json({ error: `Provider model request failed (${response.status}): ${detail}` });
      return;
    }
    const payload = await response.json() as any;
    const models: string[] = provider === 'gemini'
      ? (payload.models || [])
          .filter((item: any) => item.supportedGenerationMethods?.includes('generateContent'))
          .map((item: any) => String(item.name || '').replace(/^models\//, ''))
      : (payload.data || []).map((item: any) => String(item.id || ''));
    res.json({ success: true, models: [...new Set(models.filter(Boolean))].sort() });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch provider models.' });
  }
});

apiRouter.post('/settings/test-connection', async (req: Request, res: Response): Promise<void> => {
  try {
    const { provider, apiKey, model, customEndpoint } = req.body;
    const testResult = await testAIConnection({
      provider: provider || 'builtin',
      apiKey,
      model,
      customEndpoint
    });
    res.json(testResult);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Connection test failed' });
  }
});

// 11. User Profile Management
apiRouter.get('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const progress = await getOrCreateProgress(userId);
    const settings = await Settings.findOne({ userId });

    res.json({
      success: true,
      profile: {
        userId,
        name: settings?.userName || 'Alex Morgan',
        avatar: settings?.userAvatar || 'avatar-1',
        nativeLanguage: settings?.nativeLanguage || 'Spanish',
        learningGoal: settings?.learningGoal || 'conversational_fluency',
        cefrLevel: progress.cefrLevel,
        dailyGoalMinutes: settings?.dailyGoalMinutes || 15,
        xp: progress.xp,
        streakDays: progress.streakDays,
        speakingMinutes: progress.speakingMinutes,
        wordsLearned: progress.wordsLearned,
        accuracyScore: progress.accuracyScore,
        completedLessonsCount: progress.completedLessons.length
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.body.userId || 'default_user';
    const { name, avatar, nativeLanguage, learningGoal, dailyGoalMinutes, cefrLevel } = req.body;

    const settings = await Settings.findOneAndUpdate(
      { userId },
      {
        ...(name && { userName: name }),
        ...(avatar && { userAvatar: avatar }),
        ...(nativeLanguage && { nativeLanguage }),
        ...(learningGoal && { learningGoal }),
        ...(dailyGoalMinutes && { dailyGoalMinutes })
      },
      { upsert: true, new: true }
    );

    if (cefrLevel) {
      const progress = await getOrCreateProgress(userId);
      progress.cefrLevel = cefrLevel;
      await progress.save();
    }

    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 12. Export Full Learning Data
apiRouter.get('/data/export', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const [progress, vocab, mistakes, settings] = await Promise.all([
      UserProgress.findOne({ userId }),
      VocabItem.find({ userId }),
      MistakeItem.find({ userId }),
      Settings.findOne({ userId })
    ]);

    res.json({
      exportDate: new Date().toISOString(),
      platform: 'OpenLang AI Tutor',
      userProgress: progress,
      vocabularyBank: vocab,
      mistakesLog: mistakes,
      settings
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 13. Reset User Progress
apiRouter.post('/data/reset', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.body.userId || 'default_user';
    await UserProgress.findOneAndUpdate(
      { userId },
      {
        xp: 0,
        streakDays: 1,
        completedLessons: [],
        speakingMinutes: 0,
        wordsLearned: 0,
        accuracyScore: 90,
        cefrLevel: 'A1'
      }
    );
    await MistakeItem.deleteMany({ userId });
    res.json({ success: true, message: 'Progress reset successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
