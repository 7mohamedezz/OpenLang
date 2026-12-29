import React, { useCallback, useRef, useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  saveSettings,
  completeLesson,
  setCEFRLevel,
  recordAttempt
} from './services/api';
import {
  ILesson,
  CEFR
} from './types';
import { useLearningSession, variantFor } from './hooks/useLearningSession';
import { Navbar, MODE_TABS } from './components/Navbar';
import { SkipLink } from './components/SkipLink';
import { useDocumentTitle } from './hooks/useDocumentTitle';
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
import { LiveAnnouncerProvider } from './context/LiveAnnouncerContext';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('roadmap');
  const [selectedLesson, setSelectedLesson] = useState<ILesson | null>(null);
  const [voiceNotice, setVoiceNotice] = useState('');
  const voiceNoticeTimer = useRef<number | undefined>(undefined);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') return 'dark';
    return 'light';
  });

  const {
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
    refreshDueCount,
    markExerciseSolved
  } = useLearningSession();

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

  const activeLanguageInfo = languages.find(language => language.code === activeLanguage);
  const languageName = activeLanguageInfo?.name ?? 'English';

  useDocumentTitle(activeTab, languageName, selectedLesson?.title);

  const handleBootstrap = useCallback(async (languageOverride?: string) => {
    const result = await bootstrap(languageOverride);
    if (result && !result.supported) {
      setActiveTab(current => (MODE_TABS.has(current) ? 'roadmap' : current));
    }
  }, [bootstrap]);

  useEffect(() => {
    void handleBootstrap();
    void getVoiceRuntimeStatus();
  }, [handleBootstrap]);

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

  const handleLanguageChange = async (code: string) => {
    const language = languages.find(item => item.code === code);
    if (!language) return;

    // Keep the chosen voice only when the new course supports it.
    const variant = variantFor(language, speechService.variant);

    setActiveLanguage(code);
    setSelectedLesson(null);
    speechService.stopSpeaking();
    speechService.setLanguage(code, variant);

    try {
      await saveSettings({ activeLanguage: code, voiceVariant: variant });
      await handleBootstrap(code);
    } catch (e) {
      console.error('Failed to switch language:', e);
    }
  };

  const handleTabChange = (tab: string) => {
    speechService.stopSpeaking();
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
      applyProgress(updated);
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
      applyProgress(result.progress);
      if (correct) markExerciseSolved(itemId);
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

  return (
    <LiveAnnouncerProvider>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <SkipLink />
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
      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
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
              <button type="button" className="btn-primary" onClick={() => void handleBootstrap()}>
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
            language={activeLanguage}
            languageName={languageName}
            onStartLesson={handleStartLesson}
          />
        )}

        {activeTab === 'lesson' && selectedLesson && (
          <LessonView
            lesson={selectedLesson}
            language={activeLanguage}
            nativeLanguage={nativeLanguage}
            onProgress={applyProgress}
            onComplete={handleLessonCompleted}
            onReviewUpdated={refreshDueCount}
            onPractiseWithTutor={handlePractiseWithTutor}
            onExit={() => {
              speechService.stopSpeaking();
              setSelectedLesson(null);
              setActiveTab('roadmap');
            }}
          />
        )}

        {activeTab === 'review' && (
          <ReviewView
            language={activeLanguage}
            nativeLanguage={nativeLanguage}
            onProgress={applyProgress}
            onDueChange={setDueCount}
            onGoToRoadmap={() => setActiveTab('roadmap')}
            onGoToVocab={() => setActiveTab('vocab')}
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
            onProgressUpdate={applyProgress}
            onReviewUpdated={refreshDueCount}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'roleplay' && (
          <RoleplayView
            scenarios={scenarios}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'characters' && (
          <CharactersView
            characters={characters}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'debates' && (
          <DebatesView
            debates={debates}
            currentLevel={progress?.cefrLevel || 'A1'}
            language={activeLanguage}
            onProgressUpdate={applyProgress}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'call' && (
          <CallView
            contacts={callContacts}
            currentLevel={progress?.cefrLevel || 'A1'}
            onProgressUpdate={applyProgress}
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
            onProgressUpdate={applyProgress}
            onReviewUpdated={refreshDueCount}
            onOpenReview={() => setActiveTab('review')}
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
            onRefreshProgress={() => void handleBootstrap()}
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
    </LiveAnnouncerProvider>
  );
};

export default App;
