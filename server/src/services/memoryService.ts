import { ItemProgress } from '../models/ItemProgress';
import { MistakeItem } from '../models/MistakeItem';
import { VocabItem } from '../models/VocabItem';
import { LearnerMemory } from '../models/LearnerMemory';
import { getCourse } from '../content';
import { VocabEntry } from '../content/types';
import { parseSavedVocabItemId } from './srs';

export interface LearnerMemorySummary {
  notes: { _id: string; note: string; source: 'user' | 'auto'; createdAt: Date }[];
  weakReviewWords: { itemId: string; term: string; strength: number; attempts: number; correct: number }[];
  learningVocab: { word: string; definition: string; cefrLevel: string }[];
  recentMistakes: { originalText: string; correctedText: string; category: string }[];
}

function buildVocabLookup(language: string): Map<string, VocabEntry> {
  const map = new Map<string, VocabEntry>();
  const course = getCourse(language);
  if (!course) return map;
  for (const level of course.levels) {
    for (const unit of level.units) {
      for (const lesson of unit.lessons) {
        for (const entry of lesson.vocabulary ?? []) map.set(entry.id, entry);
      }
    }
  }
  return map;
}

export async function getLearnerMemorySummary(userId: string, language: string): Promise<LearnerMemorySummary> {
  const [notes, weakProgress, learningVocab, recentMistakes] = await Promise.all([
    LearnerMemory.find({ userId, language }).sort({ createdAt: -1 }).limit(15).lean(),
    ItemProgress.find({ userId, language, kind: 'vocab' })
      .sort({ strength: 1, dueAt: 1 })
      .limit(6)
      .lean(),
    VocabItem.find({ userId, language, masteryLevel: { $ne: 'mastered' } })
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    MistakeItem.find({ userId, language, resolved: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
  ]);

  const lookup = buildVocabLookup(language);
  const savedIds = weakProgress
    .map(item => parseSavedVocabItemId(item.itemId))
    .filter((id): id is string => Boolean(id));
  const savedDocs = savedIds.length
    ? await VocabItem.find({ _id: { $in: savedIds }, userId, language }).select('_id word').lean()
    : [];
  const savedWordMap = new Map(savedDocs.map(doc => [String(doc._id), doc.word]));

  return {
    notes: notes.map(item => ({
      _id: String(item._id),
      note: item.note,
      source: item.source as 'user' | 'auto',
      createdAt: item.createdAt
    })),
    weakReviewWords: weakProgress
      .map(item => {
        const savedId = parseSavedVocabItemId(item.itemId);
        if (savedId && !savedWordMap.has(savedId)) return null;
        const term = savedId
          ? savedWordMap.get(savedId)!
          : (lookup.get(item.itemId)?.term ?? item.itemId);
        return {
          itemId: item.itemId,
          term,
          strength: item.strength,
          attempts: item.attempts,
          correct: item.correct
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
    learningVocab: learningVocab.map(item => ({
      word: item.word,
      definition: item.definition,
      cefrLevel: item.cefrLevel
    })),
    recentMistakes: recentMistakes.map(item => ({
      originalText: item.originalText,
      correctedText: item.correctedText,
      category: item.category
    }))
  };
}

export function formatMemoryForPrompt(summary: LearnerMemorySummary, learnerName?: string): string {
  const lines: string[] = [];

  if (learnerName && learnerName.trim() && learnerName.trim() !== 'Alex Morgan') {
    lines.push(`- Learner name: ${learnerName.trim()}`);
  }
  if (summary.notes.length) {
    lines.push(`- Personal facts & preferences to remember: ${summary.notes.slice(0, 8).map(n => n.note).join('; ')}`);
  }
  const vocabTerms = [
    ...summary.weakReviewWords.map(w => w.term),
    ...summary.learningVocab.map(v => v.word)
  ];
  const uniqueTerms = [...new Set(vocabTerms)].slice(0, 8);
  if (uniqueTerms.length) {
    lines.push(`- Target vocabulary currently being studied (weave 1-2 in naturally when relevant): ${uniqueTerms.join(', ')}`);
  }
  if (summary.recentMistakes.length) {
    const mistakes = summary.recentMistakes
      .slice(0, 4)
      .map(m => `[${m.category}] "${m.originalText}" -> "${m.correctedText}"`)
      .join('; ');
    lines.push(`- Recent recurring mistakes to watch for gently: ${mistakes}`);
  }

  if (!lines.length) return '';
  return `Learner Memory (use naturally without quoting this block verbatim):\n${lines.join('\n')}`;
}
