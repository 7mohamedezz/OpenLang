import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Settings as SettingsIcon, 
  Cpu, 
  Volume2, 
  Database, 
  Check, 
  Sparkles, 
  Flame, 
  Trophy, 
  Award, 
  Key, 
  Eye, 
  EyeOff, 
  ExternalLink, 
  Activity, 
  Sliders, 
  VolumeX, 
  Globe, 
  Target, 
  Clock, 
  BookOpen, 
  AlertCircle, 
  CheckCircle2, 
  RotateCcw, 
  Download, 
  ShieldCheck, 
  Zap, 
  Mic, 
  MessageSquare, 
  HelpCircle,
  Play,
  Languages,
  Rocket,
  GraduationCap,
  PawPrint,
  Eye as EyeIcon,
  Shield,
  Bot,
  MessageCircle,
  BriefcaseBusiness,
  Plane,
  Zap as ZapIcon,
  Brain,
  Monitor,
  Handshake,
  Coffee,
  Circle,
  CircleDot,
  Lightbulb as LightbulbIcon
} from 'lucide-react';
import { ISettings, IUserProgress, CEFR } from '../types';
import { fetchSettings, saveSettings, testAIConnection, fetchProviderModels, exportUserData, resetUserData } from '../services/api';
import { speechService } from '../services/speech';

interface SettingsProfileViewProps {
  progress: IUserProgress | null;
  onRefreshProgress: () => void;
  onSelectLevel: (lvl: CEFR) => void;
}

const CEFR_LEVELS_INFO: Record<CEFR, { name: string; color: string; desc: string }> = {
  A1: { name: 'Beginner', color: '#10b981', desc: 'Basic greetings, numbers, ordering food & daily phrases' },
  A2: { name: 'Elementary', color: '#06b6d4', desc: 'Past events, asking directions, travel stories & shopping' },
  B1: { name: 'Intermediate', color: '#3b82f6', desc: 'Workplace situations, opinions, expressing hopes & dreams' },
  B2: { name: 'Upper-Intermediate', color: '#8b5cf6', desc: 'Complex debates, abstract thoughts, spontaneous discussions' },
  C1: { name: 'Advanced', color: '#ec4899', desc: 'Executive meetings, idiomatic expressions, academic analysis' },
  C2: { name: 'Mastery', color: '#f59e0b', desc: 'Native-level fluency, subtle humor, irony & philosophical depth' },
};

const NATIVE_LANGUAGES = [
  { code: 'Spanish', label: 'Spanish (Español)' },
  { code: 'French', label: 'French (Français)' },
  { code: 'German', label: 'German (Deutsch)' },
  { code: 'Arabic', label: 'Arabic (العربية)' },
  { code: 'Japanese', label: 'Japanese (日本語)' },
  { code: 'Chinese', label: 'Chinese (中文)' },
  { code: 'Turkish', label: 'Turkish (Türkçe)' },
  { code: 'Portuguese', label: 'Portuguese (Português)' },
  { code: 'Italian', label: 'Italian (Italiano)' },
  { code: 'Korean', label: 'Korean (한국어)' },
  { code: 'Russian', label: 'Russian (Русский)' },
  { code: 'Hindi', label: 'Hindi (हिन्दी)' },
  { code: 'Other', label: 'Other Language' }
];

const AVATAR_OPTIONS = [
  { id: 'avatar-1', icon: Rocket, label: 'Explorer', bg: 'linear-gradient(135deg, #6366f1, #3b82f6)' },
  { id: 'avatar-2', icon: GraduationCap, label: 'Scholar', bg: 'linear-gradient(135deg, #10b981, #06b6d4)' },
  { id: 'avatar-3', icon: PawPrint, label: 'Quick Fox', bg: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'avatar-4', icon: EyeIcon, label: 'Wise Owl', bg: 'linear-gradient(135deg, #8b5cf6, #ec4899)' },
  { id: 'avatar-5', icon: Shield, label: 'Bold Lion', bg: 'linear-gradient(135deg, #eab308, #f97316)' },
  { id: 'avatar-6', icon: Bot, label: 'Cyber Polyglot', bg: 'linear-gradient(135deg, #06b6d4, #6366f1)' }
];

export const SettingsProfileView: React.FC<SettingsProfileViewProps> = ({
  progress,
  onRefreshProgress,
  onSelectLevel
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'ai' | 'voice' | 'data'>('profile');
  
  const [settings, setSettings] = useState<ISettings>({
    userName: 'Alex Morgan',
    userAvatar: 'avatar-1',
    nativeLanguage: 'Spanish',
    learningGoal: 'conversational_fluency',
    provider: 'groq',
    apiKey: '',
    model: 'llama-3.3-70b-versatile',
    providerSettings: { groq: { apiKey: '', model: 'llama-3.3-70b-versatile' } },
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

  const [showApiKey, setShowApiKey] = useState(false);
  const [hasLoadedSettings, setHasLoadedSettings] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const lastSavedSettings = useRef('');
  const latestSettingsSnapshot = useRef('');
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  latestSettingsSnapshot.current = JSON.stringify(settings);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; latencyMs: number; message: string; modelUsed: string } | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isVoiceTesting, setIsVoiceTesting] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState('');

  useEffect(() => {
    loadSettings();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const updateVoices = () => {
        setAvailableVoices(speechService.getAvailableVoices());
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  useEffect(() => {
    if (!hasLoadedSettings) return;
    const snapshot = JSON.stringify(settings);
    if (snapshot === lastSavedSettings.current) return;

    const timer = window.setTimeout(() => {
      setAutoSaveStatus('saving');
      const saveTask = saveQueue.current.then(async () => {
        await saveSettings(settings);
        lastSavedSettings.current = snapshot;
        if (latestSettingsSnapshot.current === snapshot) setAutoSaveStatus('saved');
      });
      saveQueue.current = saveTask.then(() => undefined, error => {
        console.error('Failed to auto-save settings:', error);
        if (latestSettingsSnapshot.current === snapshot) setAutoSaveStatus('error');
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [settings, hasLoadedSettings]);

  useEffect(() => {
    if (activeSubTab !== 'ai' || settings.provider === 'builtin') return;
    const timer = window.setTimeout(async () => {
      setIsLoadingModels(true);
      setModelsError('');
      try {
        const models = await fetchProviderModels({
          provider: settings.provider,
          apiKey: settings.apiKey,
          customEndpoint: settings.customEndpoint
        });
        setAvailableModels(models);
        if (models.length && !models.includes(settings.model)) {
          setSettings(current => ({
            ...current,
            model: models[0],
            providerSettings: {
              ...current.providerSettings,
              [current.provider]: { apiKey: current.apiKey, model: models[0] }
            }
          }));
        }
      } catch (error) {
        setAvailableModels([]);
        setModelsError(error instanceof Error ? error.message : 'Could not fetch models.');
      } finally {
        setIsLoadingModels(false);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [activeSubTab, settings.provider, settings.apiKey, settings.customEndpoint]);

  const loadSettings = async () => {
    try {
      const data = await fetchSettings();
      if (data) {
        lastSavedSettings.current = JSON.stringify(data);
        setSettings(data);
        setHasLoadedSettings(true);
        speechService.speed = data.voiceSpeed || 1.0;
        speechService.pitch = data.voicePitch || 1.0;
        speechService.accent = data.voiceAccent || 'US';
        speechService.preferredVoiceName = data.preferredVoiceName || '';
        speechService.soundEffectsEnabled = data.soundEffects !== false;
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testAIConnection({
        provider: settings.provider,
        apiKey: settings.apiKey,
        model: settings.model,
        customEndpoint: settings.customEndpoint
      });
      if (res.success && settings.provider === 'gemini' && res.modelUsed !== settings.model) {
        setSettings(current => ({
          ...current,
          model: res.modelUsed,
          providerSettings: {
            ...current.providerSettings,
            gemini: { apiKey: current.apiKey, model: res.modelUsed }
          }
        }));
        setTestResult({
          ...res,
          message: `${res.message} The model selection was updated; save settings to keep it.`
        });
      } else {
        setTestResult(res);
      }
      if (res.success) {
        speechService.playAudioChime('correct');
      } else {
        speechService.playAudioChime('error');
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        latencyMs: 0,
        message: e.message || 'Connection test failed',
        modelUsed: settings.model
      });
      speechService.playAudioChime('error');
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestVoice = () => {
    setIsVoiceTesting(true);
    speechService.speed = settings.voiceSpeed;
    speechService.pitch = settings.voicePitch || 1.0;
    speechService.accent = settings.voiceAccent;
    speechService.preferredVoiceName = settings.preferredVoiceName || '';

    const sampleText = `Hello ${settings.userName || 'there'}! I am your AI language tutor. We are currently practicing for ${settings.dailyGoalMinutes} minutes a day at the ${progress?.cefrLevel || 'A1'} CEFR level. Your pronunciation and fluency will improve every single day!`;
    
    speechService.speak(
      sampleText,
      () => setIsVoiceTesting(true),
      () => setIsVoiceTesting(false)
    );
  };

  const handleExportData = async () => {
    try {
      const data = await exportUserData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `openlang-learning-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      speechService.playAudioChime('success');
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetData = async () => {
    if (window.confirm('Are you sure you want to reset your learning progress and grammar mistakes? This action cannot be undone.')) {
      try {
        await resetUserData();
        onRefreshProgress();
        speechService.playAudioChime('levelUp');
        alert('Learning progress and error logs have been reset to start fresh!');
      } catch (e) {
        console.error(e);
      }
    }
  };

  const currentAvatar = AVATAR_OPTIONS.find(a => a.id === settings.userAvatar) || AVATAR_OPTIONS[0];
  const currentLevelInfo = CEFR_LEVELS_INFO[progress?.cefrLevel || 'A1'];

  // Achievements calculation
  const achievements = [
    { id: 'first_lesson', title: 'First Milestone', desc: 'Complete your first structured lesson', icon: BookOpen, unlocked: (progress?.completedLessons.length || 0) >= 1 },
    { id: 'streak_3', title: 'Consistency Streak', desc: 'Maintain a 3+ day practice streak', icon: Flame, unlocked: (progress?.streakDays || 0) >= 3 },
    { id: 'xp_500', title: 'XP Climber', desc: 'Earn over 300 total experience points', icon: Trophy, unlocked: (progress?.xp || 0) >= 300 },
    { id: 'speaker_15', title: 'Active Speaker', desc: 'Log at least 15 active conversation minutes', icon: Mic, unlocked: (progress?.speakingMinutes || 0) >= 15 },
    { id: 'vocab_10', title: 'Lexicon Builder', desc: 'Save 5 or more target vocabulary words', icon: Sparkles, unlocked: (progress?.wordsLearned || 0) >= 5 },
    { id: 'accuracy_90', title: 'Sharp Accuracy', desc: 'Maintain an accuracy score above 85%', icon: ShieldCheck, unlocked: (progress?.accuracyScore || 0) >= 85 }
  ];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px 80px' }}>
      {/* Page Hero Profile Banner */}
      <div className="glass-panel" style={{
        padding: '32px',
        marginBottom: 32,
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.85)), radial-gradient(circle at top right, rgba(99, 102, 241, 0.15), transparent 70%)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          {/* Avatar Icon */}
          <div style={{
            width: 88,
            height: 88,
            borderRadius: 24,
            background: currentAvatar.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.5rem',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
            border: '2px solid rgba(255, 255, 255, 0.2)',
            position: 'relative'
          }}>
            <currentAvatar.icon size={28} color="#ffffff" />
            <div style={{
              position: 'absolute',
              bottom: -4,
              right: -4,
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: '#10b981',
              border: '3px solid #0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Check size={14} color="#ffffff" />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
                {settings.userName || 'Alex Morgan'}
              </h1>
              <span className="badge-level" style={{
                backgroundColor: `${currentLevelInfo.color}25`,
                color: currentLevelInfo.color,
                border: `1px solid ${currentLevelInfo.color}50`
              }}>
                {progress?.cefrLevel || 'A1'} • {currentLevelInfo.name}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Languages size={15} color="#38bdf8" />
                Native: <strong>{settings.nativeLanguage}</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color="#a855f7" />
                Daily Target: <strong>{settings.dailyGoalMinutes} min/day</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Cpu size={15} color="#10b981" />
                Engine: <strong style={{ textTransform: 'capitalize' }}>{settings.provider}</strong>
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: autoSaveStatus === 'error' ? '#f87171' : 'var(--text-muted)', fontSize: '0.82rem' }}>
          {autoSaveStatus === 'saving' ? <Activity size={15} /> : autoSaveStatus === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span>{autoSaveStatus === 'saving' ? 'Saving changes…' : autoSaveStatus === 'error' ? 'Auto-save failed. Change a setting to retry.' : 'Changes save automatically'}</span>
        </div>
      </div>

      {/* Main Page Navigation Tabs */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        marginBottom: 28,
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: 12,
        overflowX: 'auto'
      }}>
        {[
          { id: 'profile', label: 'User Profile & Goals', icon: User },
          { id: 'ai', label: 'AI Model & Intelligence', icon: Cpu },
          { id: 'voice', label: 'Voice & Speech Audio', icon: Volume2 },
          { id: 'data', label: 'Preferences & Backup', icon: Database },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                speechService.playAudioChime('click');
                setActiveSubTab(tab.id as any);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 20px',
                background: isActive ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(6, 182, 212, 0.15))' : 'rgba(255, 255, 255, 0.03)',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                border: isActive ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid var(--border-subtle)',
                borderRadius: 12,
                fontSize: '0.92rem',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={18} color={isActive ? '#38bdf8' : 'currentColor'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================== TAB 1: USER PROFILE & GOALS ===================== */}
      {activeSubTab === 'profile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* Lifetime Stats Quick Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
            {[
              { label: 'Total Experience', value: `${progress?.xp || 0} XP`, icon: Trophy, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
              { label: 'Practice Streak', value: `${progress?.streakDays || 1} Days`, icon: Flame, color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)' },
              { label: 'Speaking Logged', value: `${progress?.speakingMinutes || 0} Mins`, icon: Mic, color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.1)' },
              { label: 'Vocabulary Saved', value: `${progress?.wordsLearned || 0} Words`, icon: BookOpen, color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)' },
              { label: 'Accuracy Rating', value: `${progress?.accuracyScore || 85}%`, icon: ShieldCheck, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)' },
              { label: 'Completed Lessons', value: `${progress?.completedLessons.length || 0} Lessons`, icon: Target, color: '#ec4899', bg: 'rgba(236, 72, 153, 0.1)' },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="glass-panel" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: stat.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: stat.color
                  }}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                      {stat.value}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {stat.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            {/* Identity & Personal Info Card */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <User size={20} color="#38bdf8" />
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
                  Personal Identity
                </h2>
              </div>

              {/* Avatar Picker */}
              <div style={{ marginBottom: 22 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 10 }}>
                  Choose Your Learning Avatar
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }}>
                  {AVATAR_OPTIONS.map(av => {
                    const isSelected = settings.userAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSettings(s => ({ ...s, userAvatar: av.id }))}
                        title={av.label}
                        style={{
                          height: 52,
                          borderRadius: 14,
                          background: av.bg,
                          border: isSelected ? '3px solid #ffffff' : '1px solid rgba(255, 255, 255, 0.1)',
                          fontSize: '1.6rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transform: isSelected ? 'scale(1.08)' : 'none',
                          boxShadow: isSelected ? '0 0 15px rgba(99, 102, 241, 0.5)' : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <av.icon size={22} color="#ffffff" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Display Name */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Display Name / Nickname
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    value={settings.userName}
                    onChange={e => setSettings(s => ({ ...s, userName: e.target.value }))}
                    placeholder="Enter your name"
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      color: '#ffffff',
                      fontSize: '0.92rem'
                    }}
                  />
                </div>
              </div>

              {/* Native Language */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Your Native Language
                </label>
                <select
                  value={settings.nativeLanguage}
                  onChange={e => setSettings(s => ({ ...s, nativeLanguage: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    background: '#0f172a',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 10,
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    cursor: 'pointer'
                  }}
                >
                  {NATIVE_LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.code} style={{ background: '#0f172a', color: '#ffffff' }}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  <LightbulbIcon size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} /> The AI tutor provides translations and error explanations referencing your native language logic.
                </div>
              </div>
            </div>

            {/* Learning Goals & Target CEFR */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <Target size={20} color="#ec4899" />
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
                  Learning Ambitions & CEFR Target
                </h2>
              </div>

              {/* Daily Target Minutes */}
              <div style={{ marginBottom: 22 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 10 }}>
                  Daily Practice Commitment
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {[
                    { mins: 5, label: '5 Mins', intensity: 'Casual' },
                    { mins: 15, label: '15 Mins', intensity: 'Standard' },
                    { mins: 30, label: '30 Mins', intensity: 'Intense' },
                    { mins: 45, label: '45 Mins', intensity: 'Immersion' },
                  ].map(plan => {
                    const isSelected = settings.dailyGoalMinutes === plan.mins;
                    return (
                      <button
                        key={plan.mins}
                        type="button"
                        onClick={() => setSettings(s => ({ ...s, dailyGoalMinutes: plan.mins }))}
                        style={{
                          padding: '12px 8px',
                          borderRadius: 10,
                          background: isSelected ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                          border: isSelected ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
                          color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          textAlign: 'center'
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{plan.label}</div>
                        <div style={{ fontSize: '0.7rem', color: isSelected ? '#a5b4fc' : 'var(--text-muted)' }}>{plan.intensity}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target CEFR Level Selector with details */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Current CEFR Mastery Level
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, marginBottom: 12 }}>
                  {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map(lvl => {
                    const isSelected = (progress?.cefrLevel || 'A1') === lvl;
                    const info = CEFR_LEVELS_INFO[lvl];
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onSelectLevel(lvl)}
                        style={{
                          padding: '10px 4px',
                          borderRadius: 8,
                          background: isSelected ? `${info.color}30` : 'rgba(255, 255, 255, 0.04)',
                          border: isSelected ? `2px solid ${info.color}` : '1px solid var(--border-subtle)',
                          color: isSelected ? info.color : 'var(--text-secondary)',
                          fontWeight: 800,
                          fontSize: '0.9rem',
                          cursor: 'pointer'
                        }}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>

                {/* Level description box */}
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 10,
                  background: `${currentLevelInfo.color}15`,
                  border: `1px solid ${currentLevelInfo.color}30`,
                  fontSize: '0.84rem',
                  lineHeight: 1.5,
                  color: '#e2e8f0'
                }}>
                  <strong style={{ color: currentLevelInfo.color }}>{progress?.cefrLevel} — {currentLevelInfo.name}:</strong> {currentLevelInfo.desc}
                </div>
              </div>

              {/* Primary Motivation */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Primary Motivation
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {[
                    { id: 'conversational_fluency', label: 'Spontaneous Fluency', icon: MessageCircle },
                    { id: 'career_business', label: 'Career & Interviewing', icon: BriefcaseBusiness },
                    { id: 'travel_abroad', label: 'Travel & Daily Life', icon: Plane },
                    { id: 'academic_exams', label: 'Academic & IELTS/TOEFL', icon: GraduationCap },
                  ].map(mot => {
                    const isSelected = settings.learningGoal === mot.id;
                    return (
                      <button
                        key={mot.id}
                        type="button"
                        onClick={() => setSettings(s => ({ ...s, learningGoal: mot.id }))}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: isSelected ? 'rgba(6, 182, 212, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                          border: isSelected ? '1px solid #06b6d4' : '1px solid var(--border-subtle)',
                          color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <mot.icon size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} /> {mot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Badges & Achievements Collection */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Award size={22} color="#f59e0b" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                  Achievements & Learning Trophies
                </h2>
              </div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {achievements.filter(a => a.unlocked).length} of {achievements.length} Unlocked
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {achievements.map(ach => {
                const Icon = ach.icon;
                return (
                  <div
                    key={ach.id}
                    style={{
                      padding: '16px',
                      borderRadius: 14,
                      background: ach.unlocked ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                      border: ach.unlocked ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      opacity: ach.unlocked ? 1 : 0.6
                    }}
                  >
                    <div style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      background: ach.unlocked ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: ach.unlocked ? '#ffffff' : 'var(--text-muted)',
                      boxShadow: ach.unlocked ? '0 0 15px rgba(245, 158, 11, 0.35)' : 'none'
                    }}>
                      <Icon size={22} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: '0.92rem', color: ach.unlocked ? '#ffffff' : 'var(--text-secondary)' }}>
                          {ach.title}
                        </span>
                        {ach.unlocked && (
                          <span style={{ fontSize: '0.65rem', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '2px 6px', borderRadius: 6, fontWeight: 700 }}>
                            UNLOCKED
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {ach.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: AI MODEL & INTELLIGENCE ===================== */}
      {activeSubTab === 'ai' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* AI Provider Cards */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Cpu size={22} color="#6366f1" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                  AI Intelligence Engine & Cloud Provider
                </h2>
              </div>
              <span style={{ fontSize: '0.8rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: 5 }}>
                <CheckCircle2 size={15} /> Active: {settings.provider.toUpperCase()}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              {[
                { 
                  id: 'groq', 
                  name: 'Groq Cloud', 
                  badge: 'Ultra-Fast',
                  badgeIcon: ZapIcon,
                  desc: 'Llama 3.3 70B & Mixtral. Ideal for instant real-time speech dialogue.', 
                  color: '#f97316',
                  models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it']
                },
                { 
                  id: 'openai', 
                  name: 'OpenAI', 
                  badge: 'High Reasoning',
                  badgeIcon: Brain,
                  desc: 'GPT-4o Mini & GPT-4o. Superb nuance, deep idioms, and structured grammar.', 
                  color: '#10b981',
                  models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo']
                },
                { 
                  id: 'gemini', 
                  name: 'Google Gemini', 
                  badge: 'Multimodal Fast',
                  badgeIcon: Sparkles,
                  desc: 'Gemini 2.0 Flash & Gemini 1.5 Pro. High intelligence with massive context.', 
                  color: '#3b82f6',
                  models: ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']
                },
                { 
                  id: 'custom', 
                  name: 'Ollama / Local LLM', 
                  badge: 'Private & Offline',
                  badgeIcon: Monitor,
                  desc: 'Run Llama 3 locally via Ollama or custom OpenAI-compatible server.', 
                  color: '#8b5cf6',
                  models: ['llama3', 'mistral', 'deepseek-r1']
                },
              ].map(prov => {
                const isSelected = settings.provider === prov.id;
                return (
                  <div
                    key={prov.id}
                    onClick={() => {
                      speechService.playAudioChime('click');
                      setSettings(current => {
                        const provider = prov.id as ISettings['provider'];
                        const providerSettings = {
                          ...current.providerSettings,
                          ...(current.provider === 'builtin' ? {} : {
                            [current.provider]: { apiKey: current.apiKey, model: current.model }
                          })
                        };
                        const saved = provider === 'builtin' ? undefined : providerSettings[provider];
                        return {
                          ...current,
                          provider,
                          apiKey: saved?.apiKey || '',
                          model: saved?.model || '',
                          providerSettings
                        };
                      });
                    }}
                    style={{
                      padding: '20px',
                      borderRadius: 14,
                      background: isSelected ? 'rgba(99, 102, 241, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                      border: isSelected ? `2px solid ${prov.color}` : '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: '1.05rem', color: isSelected ? '#ffffff' : '#cbd5e1' }}>
                        {prov.name}
                      </span>
                      {isSelected && (
                        <div style={{ width: 20, height: 20, borderRadius: '50%', background: prov.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Check size={12} color="#ffffff" />
                        </div>
                      )}
                    </div>
                    <div style={{
                      display: 'inline-block',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: prov.color,
                      background: `${prov.color}20`,
                      padding: '2px 8px',
                      borderRadius: 6,
                      marginBottom: 10
                    }}>
                      <prov.badgeIcon size={12} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                      {prov.badge}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      {prov.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Model Selection & API Keys Card */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Key size={22} color="#f59e0b" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                Model & Credentials Configuration
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginBottom: 24 }}>
              {/* Model Selector Dropdown */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Target AI Model
                </label>
                {settings.provider !== 'builtin' && (
                  <>
                    <select
                      value={settings.model}
                      onChange={e => setSettings(s => ({
                        ...s,
                        model: e.target.value,
                        providerSettings: {
                          ...s.providerSettings,
                          [s.provider]: { apiKey: s.apiKey, model: e.target.value }
                        }
                      }))}
                      style={{ width: '100%', padding: '12px 14px', background: '#0f172a', border: '1px solid var(--border-subtle)', borderRadius: 10, color: '#ffffff', fontSize: '0.92rem' }}
                    >
                      {settings.model && !availableModels.includes(settings.model) && (
                        <option value={settings.model}>{settings.model} (saved selection)</option>
                      )}
                      {availableModels.map(model => <option key={model} value={model}>{model}</option>)}
                      {!availableModels.length && !settings.model && <option value="">No models loaded</option>}
                    </select>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 7 }}>
                      <span style={{ fontSize: '0.75rem', color: modelsError ? '#f87171' : 'var(--text-muted)' }}>
                        {isLoadingModels ? 'Fetching models…' : modelsError || `${availableModels.length} models available`}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          setIsLoadingModels(true);
                          setModelsError('');
                          try {
                            const models = await fetchProviderModels({ provider: settings.provider, apiKey: settings.apiKey, customEndpoint: settings.customEndpoint });
                            setAvailableModels(models);
                            if (models.length && !models.includes(settings.model)) setSettings(s => ({
                              ...s,
                              model: models[0],
                              providerSettings: {
                                ...s.providerSettings,
                                [s.provider]: { apiKey: s.apiKey, model: models[0] }
                              }
                            }));
                          } catch (error) {
                            setModelsError(error instanceof Error ? error.message : 'Could not fetch models.');
                          } finally {
                            setIsLoadingModels(false);
                          }
                        }}
                        disabled={isLoadingModels}
                        style={{ background: 'transparent', border: 'none', color: '#a5b4fc', cursor: isLoadingModels ? 'wait' : 'pointer', fontSize: '0.75rem' }}
                      >
                        Refresh models
                      </button>
                    </div>
                  </>
                )}

                {settings.provider === 'builtin' && (
                  <div style={{ padding: '12px 14px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 10, color: '#fca5a5', fontSize: '0.92rem' }}>
                    Scripted replies are disabled. Select an AI provider and configure its API key below.
                  </div>
                )}
              </div>

              {/* API Key or Endpoint */}
              {settings.provider !== 'builtin' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1' }}>
                      {settings.provider === 'custom' ? 'Local Ollama Endpoint URL' : `${settings.provider.toUpperCase()} API Key`}
                    </label>
                    {settings.provider === 'groq' && (
                      <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: '#f97316', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                        Get Free Key <ExternalLink size={12} />
                      </a>
                    )}
                    {settings.provider === 'openai' && (
                      <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                        Get OpenAI Key <ExternalLink size={12} />
                      </a>
                    )}
                    {settings.provider === 'gemini' && (
                      <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                        Get Gemini Key <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  {settings.provider === 'custom' ? (
                    <input
                      type="text"
                      value={settings.customEndpoint}
                      onChange={e => setSettings(s => ({ ...s, customEndpoint: e.target.value }))}
                      placeholder="http://localhost:11434/v1"
                      style={{ width: '100%', padding: '12px 14px', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 10, color: '#ffffff', fontSize: '0.92rem' }}
                    />
                  ) : (
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        value={settings.apiKey}
                        onChange={e => setSettings(s => ({
                          ...s,
                          apiKey: e.target.value,
                          providerSettings: {
                            ...s.providerSettings,
                            [s.provider]: { apiKey: e.target.value, model: s.model }
                          }
                        }))}
                        placeholder={
                          settings.provider === 'groq' ? 'gsk_...' :
                          settings.provider === 'openai' ? 'sk-...' :
                          'AIzaSy...'
                        }
                        style={{
                          width: '100%',
                          padding: '12px 42px 12px 14px',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 10,
                          color: '#ffffff',
                          fontSize: '0.92rem'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        style={{
                          position: 'absolute',
                          right: 12,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer'
                        }}
                      >
                        {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  )}
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    <Shield size={13} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} /> Keys are stored securely in your local database. Never transmitted to third-party logs.
                  </div>
                </div>
              )}
            </div>

            {/* Test Connection Button & Status */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
              paddingTop: 16,
              borderTop: '1px solid var(--border-subtle)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTesting}
                  className="btn-secondary"
                  style={{ gap: 8 }}
                >
                  <Activity size={16} color={isTesting ? '#f59e0b' : '#38bdf8'} />
                  {isTesting ? 'Testing Connection...' : 'Test AI Connection'}
                </button>

                {testResult && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 10,
                    background: testResult.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${testResult.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                    color: testResult.success ? '#4ade80' : '#f87171',
                    fontSize: '0.85rem',
                    fontWeight: 600
                  }}>
                    {testResult.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    <span>{testResult.message} ({testResult.latencyMs}ms)</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI Tutor Pedagogical Behavior & Persona */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Sliders size={22} color="#8b5cf6" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                AI Tutor Persona & Correction Strictness
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
              {/* Tutor Persona */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 10 }}>
                  Tutor Persona & Tone
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { id: 'friendly', name: 'Friendly Companion', icon: Handshake, desc: 'Warm, encouraging, empathetic, patient' },
                    { id: 'academic', name: 'Oxford Professor', icon: GraduationCap, desc: 'Formal, eloquent, precise vocabulary and rhetoric' },
                    { id: 'coach', name: 'Executive Coach', icon: BriefcaseBusiness, desc: 'Direct, energetic, focused on workplace impact' },
                    { id: 'casual', name: 'Native Friend', icon: Coffee, desc: 'Everyday idioms, colloquial, playful and modern' },
                  ].map(p => {
                    const isSelected = settings.tutorPersona === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSettings(s => ({ ...s, tutorPersona: p.id }))}
                        style={{
                          padding: '12px 16px',
                          borderRadius: 10,
                          background: isSelected ? 'rgba(139, 92, 246, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                          border: isSelected ? '1px solid #8b5cf6' : '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isSelected ? '#ffffff' : '#e2e8f0', display: 'flex', alignItems: 'center', gap: 7 }}><p.icon size={15} />{p.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.desc}</div>
                        </div>
                        {isSelected && <Check size={16} color="#8b5cf6" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Correction Strictness & Temperature */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 10 }}>
                  Grammar Correction Strictness
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                  {[
                    { id: 'gentle', name: 'Gentle (Fluency First)', icon: Circle, color: '#22c55e', desc: 'Only fixes major blockers, prioritizes conversational flow' },
                    { id: 'balanced', name: 'Balanced (Recommended)', icon: CircleDot, color: '#eab308', desc: 'Fixes noticeable errors + offers natural native alternatives' },
                    { id: 'strict', name: 'Strict (Academic Perfection)', icon: AlertCircle, color: '#ef4444', desc: 'Meticulously catches every preposition, idiom & tense slip' },
                  ].map(st => {
                    const isSelected = settings.correctionStrictness === st.id;
                    return (
                      <div
                        key={st.id}
                        onClick={() => setSettings(s => ({ ...s, correctionStrictness: st.id as any }))}
                        style={{
                          padding: '12px 16px',
                          borderRadius: 10,
                          background: isSelected ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                          border: isSelected ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isSelected ? '#ffffff' : '#e2e8f0', display: 'flex', alignItems: 'center', gap: 7 }}><st.icon size={15} color={st.color} />{st.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{st.desc}</div>
                        </div>
                        {isSelected && <Check size={16} color="#6366f1" />}
                      </div>
                    );
                  })}
                </div>

                {/* Creativity / Temperature Slider */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1' }}>AI Creativity / Temperature</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#a5b4fc' }}>{settings.temperature ?? 0.7}</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.1"
                    value={settings.temperature ?? 0.7}
                    onChange={e => setSettings(s => ({ ...s, temperature: parseFloat(e.target.value) }))}
                    style={{ width: '100%', accentColor: '#6366f1', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    <span>0.2 (Predictable & Strict)</span>
                    <span>0.7 (Balanced)</span>
                    <span>1.0 (Creative & Playful)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 3: VOICE & AUDIO TUNING ===================== */}
      {activeSubTab === 'voice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Volume2 size={22} color="#06b6d4" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                  Text-to-Speech Engine & Accent Customization
                </h2>
              </div>
              <button
                type="button"
                onClick={handleTestVoice}
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: '0.88rem' }}
              >
                <Play size={16} /> {isVoiceTesting ? 'Playing Voice...' : 'Preview Voice'}
              </button>
            </div>

            {/* Accent Cards */}
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 10 }}>
                Target English Accent
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                {[
                  { code: 'US', name: 'American English', desc: 'Standard General American' },
                  { code: 'UK', name: 'British English', desc: 'Received Pronunciation (RP)' },
                  { code: 'AU', name: 'Australian English', desc: 'Casual Australian cadence' },
                  { code: 'CA', name: 'Canadian English', desc: 'North American clarity' },
                  { code: 'IN', name: 'Indian English', desc: 'Global subcontinental cadence' }
                ].map(acc => {
                  const isSelected = settings.voiceAccent === acc.code;
                  return (
                    <div
                      key={acc.code}
                      onClick={() => setSettings(s => ({ ...s, voiceAccent: acc.code as any }))}
                      style={{
                        padding: '16px',
                        borderRadius: 12,
                        background: isSelected ? 'rgba(6, 182, 212, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                        border: isSelected ? '2px solid #06b6d4' : '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Globe size={24} color={isSelected ? '#06b6d4' : 'var(--text-muted)'} style={{ marginBottom: 8 }} />
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: isSelected ? '#ffffff' : '#e2e8f0' }}>{acc.name}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{acc.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Browser Installed Voice Override */}
            {availableVoices.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
                  Specific System Synthesis Voice (Optional)
                </label>
                <select
                  value={settings.preferredVoiceName || ''}
                  onChange={e => setSettings(s => ({ ...s, preferredVoiceName: e.target.value }))}
                  style={{ width: '100%', padding: '12px 14px', background: '#0f172a', border: '1px solid var(--border-subtle)', borderRadius: 10, color: '#ffffff', fontSize: '0.92rem' }}
                >
                  <option value="">Auto-select natural voice based on accent</option>
                  {availableVoices.map(v => (
                    <option key={v.name} value={v.name} style={{ background: '#0f172a', color: '#ffffff' }}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Sliders: Rate & Pitch */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginBottom: 24 }}>
              {/* Voice Speed */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1' }}>Speech Playback Rate</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#06b6d4' }}>{settings.voiceSpeed}x</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="1.4"
                  step="0.05"
                  value={settings.voiceSpeed}
                  onChange={e => setSettings(s => ({ ...s, voiceSpeed: parseFloat(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#06b6d4', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  <span>0.6x (Beginner Slow)</span>
                  <span>1.0x (Natural Normal)</span>
                  <span>1.4x (Fast Native)</span>
                </div>
              </div>

              {/* Voice Pitch */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1' }}>Voice Pitch Tone</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#06b6d4' }}>{settings.voicePitch ?? 1.0}</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.2"
                  step="0.05"
                  value={settings.voicePitch ?? 1.0}
                  onChange={e => setSettings(s => ({ ...s, voicePitch: parseFloat(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#06b6d4', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  <span>0.8 (Deeper)</span>
                  <span>1.0 (Natural)</span>
                  <span>1.2 (Higher)</span>
                </div>
              </div>
            </div>

            {/* Audio Toggles */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {/* Auto Speak Toggle */}
              <div
                onClick={() => setSettings(s => ({ ...s, autoPlayVoice: !s.autoPlayVoice }))}
                style={{
                  padding: '16px',
                  borderRadius: 12,
                  background: settings.autoPlayVoice ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  border: settings.autoPlayVoice ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#ffffff' }}>Auto-Speak AI Responses</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Automatically reads replies using TTS</div>
                </div>
                <div style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: settings.autoPlayVoice ? '#10b981' : 'rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {settings.autoPlayVoice && <Check size={14} color="#ffffff" />}
                </div>
              </div>

              {/* Sound Effects Toggle */}
              <div
                onClick={() => setSettings(s => ({ ...s, soundEffects: !s.soundEffects }))}
                style={{
                  padding: '16px',
                  borderRadius: 12,
                  background: settings.soundEffects ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  border: settings.soundEffects ? '1px solid rgba(99, 102, 241, 0.35)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#ffffff' }}>Interactive Audio Chimes</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Play subtle feedback chimes on milestones</div>
                </div>
                <div style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: settings.soundEffects ? '#6366f1' : 'rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {settings.soundEffects && <Check size={14} color="#ffffff" />}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 4: PREFERENCES & DATA MANAGEMENT ===================== */}
      {activeSubTab === 'data' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Database size={22} color="#10b981" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
                Data Management, Backups & Reset
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              {/* Export Data */}
              <div style={{
                padding: '24px',
                borderRadius: 14,
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <Download size={20} color="#38bdf8" />
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff' }}>
                      Export Learning Backup
                    </h3>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 20 }}>
                    Download a full JSON archive containing your saved vocabulary bank, past grammar mistake logs, completed CEFR lessons, and user settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportData}
                  className="btn-secondary"
                  style={{ alignSelf: 'flex-start' }}
                >
                  <Download size={16} /> Download Backup (.json)
                </button>
              </div>

              {/* Reset Data */}
              <div style={{
                padding: '24px',
                borderRadius: 14,
                background: 'rgba(239, 68, 68, 0.04)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <RotateCcw size={20} color="#f87171" />
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f87171' }}>
                      Reset Learning Progress
                    </h3>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 20 }}>
                    Reset all XP, streak counters, completed lessons, and grammar mistakes log to start a clean learning journey from scratch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="btn-danger"
                  style={{ alignSelf: 'flex-start' }}
                >
                  <RotateCcw size={16} /> Reset Progress
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

