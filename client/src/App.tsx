import React, { useRef, useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  fetchLanguages,
  fetchCourse, 
  fetchProgress, 
  fetchModes, 
  fetchReview,
  fetchSolvedItems,
  fetchSettings,
  saveSettings,
  completeLesson, 
  setCEFRLevel,
  recordAttempt
} from './services/api';
import { 
  ICEFRLevel, 
  IEnrollment, 
  ILesson, 
  CEFR,
  ILanguage,
  INativeLanguage,
  IRoleplayScenario, 
  ICharacter, 
  IDebateTopic, 
  ICallContact, 
  ISentenceExercise 
} from './types';
import { Navbar, MODE_TABS } from './components/Navbar';
import { RoadmapView } from './components/RoadmapView';
import { ReviewView } from './components/ReviewView';
import { ChatView } from './components/ChatView';
import { RoleplayView } from './components/RoleplayView';
import { CharactersView } from './components/CharactersView';
import { DebatesView } from './components/DebatesView';
import { CallView } from './components/CallView';
import { SentenceMasterView } from './components/SentenceMasterView';
import { VocabBankView } from './components/VocabBankView';
import { MistakesView } from './components/MistakesView';
import { LessonView } from './components/LessonView';
import { SettingsProfileView } from './components/SettingsProfileView';
import { speechService } from './services/speech';
import { getVoiceRuntimeStatus } from './services/voice';

function pickLanguage(override: string | undefined, stored: string | undefined, list: ILanguage[]): string {
  for (const candidate of [override, stored, list[0]?.code, 'en']) {
    if (candidate && list.some(language => language.code === candidate)) return candidate;
  }
  return 'en';
}

// Keep the learner's chosen voice only when the course supports it.
function variantFor(language: ILanguage | undefined, preferred: string | undefined): string | undefined {
  if (!language) return preferred;
  return language.variants.some(variant => variant.code === preferred) ? preferred : language.defaultVariant;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('roadmap');
  const [languages, setLanguages] = useState<ILanguage[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<string>('en');
  const [roadmapLevels, setRoadmapLevels] = useState<ICEFRLevel[]>([]);
  const [progress, setProgress] = useState<IEnrollment | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<ILesson | null>(null);
  const [nativeLanguage, setNativeLanguage] = useState<string>('es');
  const [nativeLanguages, setNativeLanguages] = useState<INativeLanguage[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [supportsModes, setSupportsModes] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');
  const voiceNoticeTimer = useRef<number | undefined>(undefined);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') return 'dark';
    return 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('openlang.theme', theme);
    } catch {
      // Ignore storage failures.
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#161816' : '#b23a2e');
  }, [theme]);

  const toggleTheme = () => setTheme(current => (current === 'dark' ? 'light' : 'dark'));

  // Modes Data
  const [scenarios, setScenarios] = useState<IRoleplayScenario[]>([]);
  const [characters, setCharacters] = useState<ICharacter[]>([]);
  const [debates, setDebates] = useState<IDebateTopic[]>([]);
  const [callContacts, setCallContacts] = useState<ICallContact[]>([]);
  const [sentenceExercises, setSentenceExercises] = useState<ISentenceExercise[]>([]);
  const [solvedSentenceIds, setSolvedSentenceIds] = useState<string[]>([]);

  const activeLanguageInfo = languages.find(language => language.code === activeLanguage);
  const languageName = activeLanguageInfo?.name ?? 'English';

  useEffect(() => {
    void loadInitialData();
    void getVoiceRuntimeStatus();
  }, []);

  useEffect(() => {
    speechService.onNotice = (message: string) => {
      setVoiceNotice(message);
      window.clearTimeout(voiceNoticeTimer.current);
      voiceNoticeTimer.current = window.setTimeout(() => setVoiceNotice(''), 6000);
    };
    return () => {
      speechService.onNotice = undefined;
      window.clearTimeout(voiceNoticeTimer.current);
    };
  }, []);

  const loadInitialData = async (languageOverride?: string) => {
    setLoadError('');
    try {
      const [{ languages: languageList, nativeLanguages: nativeLanguageList }, settingsData] = await Promise.all([
        fetchLanguages(),
        fetchSettings()
      ]);
      const languageCode = pickLanguage(languageOverride, settingsData.activeLanguage, languageList);
      const languageInfo = languageList.find(language => language.code === languageCode);

      const [courseData, progressData, modesData, reviewData, solvedItems] = await Promise.all([
        fetchCourse(languageCode),
        fetchProgress(languageCode),
        fetchModes(languageCode),
        fetchReview(languageCode),
        fetchSolvedItems(languageCode, 'exercise')
      ]);

      speechService.applySettings(settingsData);
      speechService.setLanguage(languageCode, variantFor(languageInfo, settingsData.voiceVariant));

      setLanguages(languageList);
      setNativeLanguages(nativeLanguageList);
      setActiveLanguage(languageCode);
      setRoadmapLevels(courseData.levels);
      setProgress(progressData);
      setNativeLanguage(settingsData.nativeLanguage || 'es');
      setDueCount(reviewData.dueCount);
      setSolvedSentenceIds(solvedItems.filter(id => modesData.sentenceExercises.some(exercise => exercise.id === id)));
      setSupportsModes(modesData.supported);
      setActiveTab(current => (!modesData.supported && MODE_TABS.has(current) ? 'roadmap' : current));

      setScenarios(modesData.scenarios);
      setCharacters(modesData.characters);
      setDebates(modesData.debates);
      setCallContacts(modesData.callContacts);
      setSentenceExercises(modesData.sentenceExercises);
    } catch (err) {
      console.error('Failed to load initial platform data:', err);
      setLoadError(err instanceof Error ? err.message : 'Could not reach the OpenLang server.');
    }
  };

  const handleLanguageChange = async (code: string) => {
    const language = languages.find(item => item.code === code);
    if (!language) return;

    // Keep the chosen voice only when the new course supports it.
    const variant = variantFor(language, speechService.variant);

    setActiveLanguage(code);
    setSelectedLesson(null);
    speechService.setLanguage(code, variant);

    try {
      await saveSettings({ activeLanguage: code, voiceVariant: variant });
      await loadInitialData(code);
    } catch (e) {
      console.error('Failed to switch language:', e);
    }
  };

  const handleTabChange = (tab: string) => {
    if (tab !== 'chat') setSelectedLesson(null);
    setActiveTab(tab);
  };

  const handleStartLesson = (lesson: ILesson) => {
    setSelectedLesson(lesson);
    setActiveTab('lesson');
  };

  const handlePractiseWithTutor = (lesson: ILesson) => {
    setSelectedLesson(lesson);
    setActiveTab('chat');
  };

  const handleLevelChange = async (level: CEFR) => {
    try {
      await setCEFRLevel(activeLanguage, level);
      setProgress(prev => prev ? { ...prev, cefrLevel: level } : null);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.2 }
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleLessonCompleted = async (lessonId: string) => {
    try {
      const updated = await completeLesson(activeLanguage, lessonId);
      setProgress(updated);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Exercise answers are stored server-side so XP and review schedules survive a reload.
  const handleAttempt = async (itemId: string, correct: boolean) => {
    try {
      const result = await recordAttempt({ language: activeLanguage, kind: 'exercise', itemId, correct });
      setProgress(result.progress);
      if (correct) setSolvedSentenceIds(current => current.includes(itemId) ? current : [...current, itemId]);
      if (correct) {
        confetti({
          particleCount: 40,
          spread: 50,
          origin: { y: 0.7 }
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const applyProgressUpdate = (update: Partial<IEnrollment>) => {
    setProgress(prev => {
      if (prev) return { ...prev, ...update };
      if (
        typeof update.userId === 'string' &&
        typeof update.language === 'string' &&
        Array.isArray(update.completedLessons)
      ) {
        return update as IEnrollment;
      }
      return prev;
    });
  };

  const refreshProgress = async () => {
    try {
      const progressData = await fetchProgress(activeLanguage);
      setProgress(progressData);
    } catch (err) {
      console.error('Failed to refresh progress:', err);
    }
  };

  const refreshDueCount = async () => {
    try {
      const reviewData = await fetchReview(activeLanguage);
      setDueCount(reviewData.dueCount);
    } catch {
      // Ignore background refresh errors.
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        progress={progress}
        languages={languages}
        activeLanguage={activeLanguage}
        dueCount={dueCount}
        supportsModes={supportsModes}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectLanguage={handleLanguageChange}
        onSelectLevel={handleLevelChange}
      />

      {/* Main Content Area */}
      <main style={{ flex: 1 }}>
        {roadmapLevels.length === 0 && (loadError || languages.length === 0) ? (
          loadError ? (
            <div className="page page--narrow" role="alert">
              <div className="page-head">
                <div className="kicker">Connection error</div>
                <h1 className="page-title">Could not load OpenLang</h1>
                <p className="page-lede">
                  The app could not reach its API server ({loadError}). Make sure the server is running, then try again.
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={() => void loadInitialData()}>
                Try again
              </button>
            </div>
          ) : (
            <div className="page page--narrow" aria-live="polite">
              <p className="mono">Loading course…</p>
            </div>
          )
        ) : (
          <>
        {activeTab === 'roadmap' && (
          <RoadmapView
            levels={roadmapLevels}
            progress={progress}
            languageName={languageName}
            onStartLesson={handleStartLesson}
          />
        )}

        {activeTab === 'lesson' && selectedLesson && (
          <LessonView
            lesson={selectedLesson}
            language={activeLanguage}
            nativeLanguage={nativeLanguage}
            onProgress={setProgress}
            onComplete={handleLessonCompleted}
            onReviewUpdated={refreshDueCount}
            onPractiseWithTutor={handlePractiseWithTutor}
            onExit={() => {
              setSelectedLesson(null);
              setActiveTab('roadmap');
            }}
          />
        )}

        {activeTab === 'review' && (
          <ReviewView
            language={activeLanguage}
            nativeLanguage={nativeLanguage}
            onProgress={setProgress}
            onDueChange={setDueCount}
            onGoToRoadmap={() => setActiveTab('roadmap')}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            initialLesson={selectedLesson}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            languageName={languageName}
            onLessonCompleted={handleLessonCompleted}
            onLessonClosed={() => setSelectedLesson(null)}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'roleplay' && (
          <RoleplayView
            scenarios={scenarios}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'characters' && (
          <CharactersView
            characters={characters}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'debates' && (
          <DebatesView
            debates={debates}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'call' && (
          <CallView
            contacts={callContacts}
            currentLevel={progress?.cefrLevel || 'A1'}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'sentence' && (
          <SentenceMasterView
            exercises={sentenceExercises}
            currentLevel={progress?.cefrLevel || 'A1'}
            solvedIds={solvedSentenceIds}
            onAttempt={handleAttempt}
          />
        )}

        {activeTab === 'vocab' && (
          <VocabBankView
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgressUpdate}
            onRefreshProgress={refreshProgress}
          />
        )}

        {activeTab === 'mistakes' && (
          <MistakesView language={activeLanguage} />
        )}

        {activeTab === 'settings' && (
          <SettingsProfileView
            progress={progress}
            language={activeLanguageInfo}
            nativeLanguages={nativeLanguages}
            onRefreshProgress={loadInitialData}
            onSelectLevel={handleLevelChange}
          />
        )}
          </>
        )}
      </main>

      {voiceNotice && (
        <div
          role="status"
          aria-live="polite"
          onClick={() => setVoiceNotice('')}
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 1000,
            maxWidth: 380,
            padding: '12px 16px',
            background: 'var(--ink)',
            color: 'var(--paper)',
            border: '1px solid var(--rule-strong)',
            borderRadius: 2,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
            fontSize: '0.84rem',
            lineHeight: 1.45,
            cursor: 'pointer'
          }}
        >
          {voiceNotice}
        </div>
      )}
    </div>
  );
};

export default App;
