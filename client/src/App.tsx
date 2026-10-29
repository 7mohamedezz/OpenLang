import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  fetchRoadmap, 
  fetchProgress, 
  fetchModes, 
  completeLesson, 
  setCEFRLevel 
} from './services/api';
import { 
  ICEFRLevel, 
  IUserProgress, 
  ILesson, 
  CEFR,
  IRoleplayScenario, 
  ICharacter, 
  IDebateTopic, 
  ICallContact, 
  ISentenceExercise 
} from './types';
import { Navbar } from './components/Navbar';
import { RoadmapView } from './components/RoadmapView';
import { ChatView } from './components/ChatView';
import { RoleplayView } from './components/RoleplayView';
import { CharactersView } from './components/CharactersView';
import { DebatesView } from './components/DebatesView';
import { CallView } from './components/CallView';
import { SentenceMasterView } from './components/SentenceMasterView';
import { VocabBankView } from './components/VocabBankView';
import { MistakesView } from './components/MistakesView';
import { SettingsProfileView } from './components/SettingsProfileView';
import { SettingsModal } from './components/SettingsModal';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('roadmap');
  const [roadmapLevels, setRoadmapLevels] = useState<ICEFRLevel[]>([]);
  const [progress, setProgress] = useState<IUserProgress | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<ILesson | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Modes Data
  const [scenarios, setScenarios] = useState<IRoleplayScenario[]>([]);
  const [characters, setCharacters] = useState<ICharacter[]>([]);
  const [debates, setDebates] = useState<IDebateTopic[]>([]);
  const [callContacts, setCallContacts] = useState<ICallContact[]>([]);
  const [sentenceExercises, setSentenceExercises] = useState<ISentenceExercise[]>([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [roadmapData, progressData, modesData] = await Promise.all([
        fetchRoadmap(),
        fetchProgress(),
        fetchModes()
      ]);

      setRoadmapLevels(roadmapData.levels);
      setProgress(progressData);

      setScenarios(modesData.scenarios);
      setCharacters(modesData.characters);
      setDebates(modesData.debates);
      setCallContacts(modesData.callContacts);
      setSentenceExercises(modesData.sentenceExercises);
    } catch (err) {
      console.error('Failed to load initial platform data:', err);
    }
  };

  const handleStartLesson = (lesson: ILesson, level: CEFR) => {
    setSelectedLesson(lesson);
    setActiveTab('chat');
  };

  const handleLevelChange = async (level: CEFR) => {
    try {
      await setCEFRLevel(level);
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
      const updated = await completeLesson(lessonId);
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

  const handleExerciseCompleted = (xpReward: number) => {
    setProgress(prev => prev ? { ...prev, xp: prev.xp + xpReward } : null);
    confetti({
      particleCount: 40,
      spread: 50,
      origin: { y: 0.7 }
    });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        progress={progress}
        onSelectLevel={handleLevelChange}
        onOpenSettings={() => setActiveTab('settings')}
      />

      {/* Main Content Area */}
      <main style={{ flex: 1 }}>
        {activeTab === 'roadmap' && (
          <RoadmapView
            levels={roadmapLevels}
            progress={progress}
            onStartLesson={handleStartLesson}
            onSetLevel={handleLevelChange}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            initialLesson={selectedLesson}
            currentLevel={progress?.cefrLevel || 'A1'}
            onLessonCompleted={handleLessonCompleted}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'roleplay' && (
          <RoleplayView
            scenarios={scenarios}
            currentLevel={progress?.cefrLevel || 'A1'}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'characters' && (
          <CharactersView
            characters={characters}
            currentLevel={progress?.cefrLevel || 'A1'}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'debates' && (
          <DebatesView
            debates={debates}
            currentLevel={progress?.cefrLevel || 'A1'}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'call' && (
          <CallView
            contacts={callContacts}
            currentLevel={progress?.cefrLevel || 'A1'}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'sentence' && (
          <SentenceMasterView
            exercises={sentenceExercises}
            currentLevel={progress?.cefrLevel || 'A1'}
            onExerciseCompleted={handleExerciseCompleted}
          />
        )}

        {activeTab === 'vocab' && (
          <VocabBankView
            currentLevel={progress?.cefrLevel || 'A1'}
            onRefreshProgress={loadInitialData}
          />
        )}

        {activeTab === 'mistakes' && (
          <MistakesView />
        )}

        {activeTab === 'settings' && (
          <SettingsProfileView
            progress={progress}
            onRefreshProgress={loadInitialData}
            onSelectLevel={handleLevelChange}
          />
        )}
      </main>

      {/* Legacy Settings Modal (if opened via external trigger) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};

export default App;
