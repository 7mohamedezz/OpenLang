import { useCallback, useRef, useState } from 'react';
import {
  fetchBootstrap,
  fetchCourse,
  fetchProgress,
  fetchReview
} from '../services/api';
import { speechService } from '../services/speech';
import {
  ICEFRLevel,
  IEnrollment,
  ILanguage,
  INativeLanguage,
  IRoleplayScenario,
  ICharacter,
  IDebateTopic,
  ICallContact,
  ISentenceExercise
} from '../types';

// Keep the learner's chosen voice only when the course supports it.
export function variantFor(language: ILanguage | undefined, preferred: string | undefined): string | undefined {
  if (!language) return preferred;
  return language.variants.some(variant => variant.code === preferred) ? preferred : language.defaultVariant;
}

export interface BootstrapResult {
  activeLanguage: string;
  supported: boolean;
}

export function useLearningSession() {
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<string>('en');
  const [roadmapLevels, setRoadmapLevels] = useState<ICEFRLevel[]>([]);
  const [progress, setProgress] = useState<IEnrollment | null>(null);
  const [nativeLanguage, setNativeLanguage] = useState<string>('es');
  const [nativeLanguages, setNativeLanguages] = useState<INativeLanguage[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [supportsModes, setSupportsModes] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Modes data
  const [scenarios, setScenarios] = useState<IRoleplayScenario[]>([]);
  const [characters, setCharacters] = useState<ICharacter[]>([]);
  const [debates, setDebates] = useState<IDebateTopic[]>([]);
  const [callContacts, setCallContacts] = useState<ICallContact[]>([]);
  const [sentenceExercises, setSentenceExercises] = useState<ISentenceExercise[]>([]);
  const [solvedSentenceIds, setSolvedSentenceIds] = useState<string[]>([]);

  const bootstrapRequestId = useRef(0);

  const applyProgress = useCallback((enrollment: IEnrollment | null | undefined) => {
    if (!enrollment) return;
    setProgress(enrollment);
  }, []);

  const refreshProgress = useCallback(async (languageOverride?: string): Promise<IEnrollment | null> => {
    const targetLanguage = languageOverride ?? activeLanguage;
    try {
      const updated = await fetchProgress(targetLanguage);
      setProgress(updated);
      return updated;
    } catch (err) {
      console.error('Failed to refresh progress:', err);
      return null;
    }
  }, [activeLanguage]);

  const bootstrap = useCallback(async (languageOverride?: string): Promise<BootstrapResult | null> => {
    const requestId = ++bootstrapRequestId.current;
    setLoadError('');
    try {
      let bootstrapData;
      let courseData;

      if (languageOverride) {
        [bootstrapData, courseData] = await Promise.all([
          fetchBootstrap(languageOverride),
          fetchCourse(languageOverride)
        ]);
      } else {
        bootstrapData = await fetchBootstrap();
        courseData = await fetchCourse(bootstrapData.activeLanguage);
      }

      if (requestId !== bootstrapRequestId.current) return null;

      const languageCode = bootstrapData.activeLanguage;
      const languageInfo = bootstrapData.languages.find(language => language.code === languageCode);

      speechService.applySettings(bootstrapData.settings);
      speechService.setLanguage(languageCode, variantFor(languageInfo, bootstrapData.settings.voiceVariant));

      setLanguages(bootstrapData.languages);
      setNativeLanguages(bootstrapData.nativeLanguages);
      setActiveLanguage(languageCode);
      setRoadmapLevels(courseData.levels);
      setProgress(bootstrapData.progress);
      setNativeLanguage(bootstrapData.settings.nativeLanguage || 'es');
      setDueCount(bootstrapData.dueCount);
      setSolvedSentenceIds(
        bootstrapData.solvedExerciseIds.filter(id =>
          bootstrapData.modes.sentenceExercises.some(exercise => exercise.id === id)
        )
      );
      setSupportsModes(bootstrapData.modes.supported);

      setScenarios(bootstrapData.modes.scenarios);
      setCharacters(bootstrapData.modes.characters);
      setDebates(bootstrapData.modes.debates);
      setCallContacts(bootstrapData.modes.callContacts);
      setSentenceExercises(bootstrapData.modes.sentenceExercises);

      return { activeLanguage: languageCode, supported: bootstrapData.modes.supported };
    } catch (err) {
      if (requestId !== bootstrapRequestId.current) return null;
      console.error('Failed to load initial platform data:', err);
      setLoadError(err instanceof Error ? err.message : 'Could not reach the OpenLang server.');
      return null;
    }
  }, []);

  const refreshDueCount = useCallback(async () => {
    try {
      const reviewData = await fetchReview(activeLanguage);
      setDueCount(reviewData.dueCount);
    } catch {
      // Ignore background refresh errors.
    }
  }, [activeLanguage]);

  const markExerciseSolved = useCallback((itemId: string) => {
    setSolvedSentenceIds(current => (current.includes(itemId) ? current : [...current, itemId]));
  }, []);

  return {
    languages,
    nativeLanguages,
    activeLanguage,
    setActiveLanguage,
    roadmapLevels,
    progress,
    setProgress,
    nativeLanguage,
    dueCount,
    setDueCount,
    supportsModes,
    loadError,
    scenarios,
    characters,
    debates,
    callContacts,
    sentenceExercises,
    solvedSentenceIds,
    bootstrap,
    applyProgress,
    refreshProgress,
    refreshDueCount,
    markExerciseSolved
  };
}
