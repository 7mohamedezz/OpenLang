import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  Key,
  Loader2,
  MessageCircle,
  Plane,
  RotateCcw,
  Sparkles,
  X
} from 'lucide-react';
import { CEFR, INativeLanguage, ISettings } from '../types';
import { saveSettings, setCEFRLevel, testAIConnection } from '../services/api';
import {
  ALL_CEFR_LEVELS,
  PLACEMENT_QUESTIONS,
  PlacementResult,
  computePlacementResult
} from '../data/placementQuiz';
import { levelColor } from '../theme';

export type OnboardingModalMode = 'onboarding' | 'placement-only';

interface OnboardingModalProps {
  mode: OnboardingModalMode;
  activeLanguage: string;
  languageName: string;
  currentLevel: CEFR;
  nativeLanguages: INativeLanguage[];
  initialSettings: ISettings | null;
  onSettingsUpdated: (settings: ISettings) => void;
  onLevelUpdated: (level: CEFR) => void;
  onComplete: (options?: { openRoadmap?: boolean }) => void;
  onClose: () => void;
}

const MOTIVATIONS = [
  { id: 'conversational_fluency', label: 'Spontaneous Fluency', desc: 'Speak naturally in daily conversations', icon: MessageCircle },
  { id: 'career_business', label: 'Career & Interviewing', desc: 'Meetings, emails, and job interviews', icon: BriefcaseBusiness },
  { id: 'travel_abroad', label: 'Travel & Daily Life', desc: 'Navigate trips, dining, and errands', icon: Plane },
  { id: 'academic_exams', label: 'Academic & IELTS/TOEFL', desc: 'Structured writing and exam prep', icon: GraduationCap }
] as const;

const DAILY_GOALS = [
  { mins: 5, label: '5 mins', intensity: 'Casual' },
  { mins: 15, label: '15 mins', intensity: 'Standard' },
  { mins: 30, label: '30 mins', intensity: 'Intense' },
  { mins: 45, label: '45 mins', intensity: 'Immersion' }
] as const;

const AI_PROVIDERS = [
  { id: 'groq' as const, name: 'Groq Cloud', defaultModel: 'llama-3.3-70b-versatile', placeholder: 'gsk_...' },
  { id: 'openai' as const, name: 'OpenAI', defaultModel: 'gpt-4o-mini', placeholder: 'sk-...' },
  { id: 'gemini' as const, name: 'Google Gemini', defaultModel: 'gemini-2.0-flash', placeholder: 'AIza...' },
  { id: 'custom' as const, name: 'Ollama / Local', defaultModel: 'llama3', placeholder: 'Optional API key' }
];

const FREE_MODES = ['Roadmap', 'Review', 'Grammar Lab', 'Vocabulary', 'Mistakes'];
const BYOK_MODES = ['Chat', 'Roleplay', 'Characters', 'Debates', 'Call'];

type ProviderChoice = 'groq' | 'openai' | 'gemini' | 'custom';
type Step2SubView = 'choose' | 'manual' | 'quiz' | 'result';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    el => !el.hasAttribute('aria-hidden') && el.offsetParent !== null
  );
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  mode,
  activeLanguage,
  languageName,
  currentLevel,
  nativeLanguages,
  initialSettings,
  onSettingsUpdated,
  onLevelUpdated,
  onComplete,
  onClose
}) => {
  const isPlacementOnly = mode === 'placement-only';
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const fillInputRef = useRef<HTMLInputElement>(null);

  // Wizard step state (1: Profile, 2: Placement/Level, 3: AI BYOK)
  const [step, setStep] = useState<1 | 2 | 3>(isPlacementOnly ? 2 : 1);
  const [step2View, setStep2View] = useState<Step2SubView>(isPlacementOnly ? 'quiz' : 'choose');

  // Step 1 state — avoid silently defaulting to 'Alex Morgan' or 'es' during first-run onboarding
  const [userName, setUserName] = useState<string>(() => {
    const existing = initialSettings?.userName?.trim() || '';
    if (!existing || existing === 'Alex Morgan') return '';
    return existing;
  });
  const [nativeLanguage, setNativeLanguage] = useState<string>(() => {
    if (!initialSettings?.onboardingCompleted && initialSettings?.nativeLanguage === 'es') {
      return '';
    }
    return initialSettings?.nativeLanguage || '';
  });
  const [learningGoal, setLearningGoal] = useState<string>(
    initialSettings?.learningGoal || 'conversational_fluency'
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    initialSettings?.dailyGoalMinutes || 15
  );
  const [step1Error, setStep1Error] = useState<string>('');
  const [isSavingStep1, setIsSavingStep1] = useState(false);

  // Step 2 state — manual level & offline placement quiz
  const [manualLevel, setManualLevel] = useState<CEFR>(currentLevel || 'A1');
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [placementResult, setPlacementResult] = useState<PlacementResult | null>(null);
  const [chosenQuizLevel, setChosenQuizLevel] = useState<CEFR>('A1');
  const [isSavingLevel, setIsSavingLevel] = useState(false);
  const [step2Error, setStep2Error] = useState<string>('');

  // Step 3 state — BYOK AI setup
  const [provider, setProvider] = useState<ProviderChoice>(() => {
    const initial = initialSettings?.provider;
    if (initial === 'openai' || initial === 'gemini' || initial === 'custom' || initial === 'groq') {
      return initial;
    }
    return 'groq';
  });
  const [apiKey, setApiKey] = useState<string>('');
  const [customEndpoint, setCustomEndpoint] = useState<string>(
    initialSettings?.customEndpoint || 'http://localhost:11434/v1'
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<{
    success: boolean;
    latencyMs: number;
    message: string;
    modelUsed: string;
    testedFingerprint: string;
  } | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [step3Error, setStep3Error] = useState<string>('');

  const [isSkipping, setIsSkipping] = useState(false);

  const activeProviderMeta = useMemo(
    () => AI_PROVIDERS.find(p => p.id === provider) ?? AI_PROVIDERS[0],
    [provider]
  );

  const currentConnectionFingerprint = `${provider}|${apiKey.trim()}|${customEndpoint.trim()}`;
  const isConnectionVerified = Boolean(
    connectionResult?.success && connectionResult.testedFingerprint === currentConnectionFingerprint
  );

  const handleSkip = async () => {
    if (isSkipping) return;
    setIsSkipping(true);
    try {
      if (!isPlacementOnly) {
        const updated = await saveSettings({ onboardingCompleted: true });
        onSettingsUpdated(updated);
      }
    } catch (err) {
      console.error('Failed to persist onboarding skip state:', err);
    } finally {
      setIsSkipping(false);
      onClose();
    }
  };

  const handleSkipRef = useRef<() => Promise<void>>(handleSkip);
  useEffect(() => {
    handleSkipRef.current = handleSkip;
  });

  // Lock body scroll, manage initial focus, restore focus, and trap Tab + handle Escape
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const dialog = dialogRef.current;
    if (dialog) {
      const focusables = getFocusableElements(dialog);
      (focusables[0] ?? dialog).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        void handleSkipRef.current();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, []);

  // Auto-focus fill-in-the-blank input when advancing through quiz items
  useEffect(() => {
    if (step === 2 && step2View === 'quiz') {
      const currentQuestion = PLACEMENT_QUESTIONS[quizIndex];
      if (currentQuestion?.type === 'fill-blank') {
        fillInputRef.current?.focus();
      }
    }
  }, [step, step2View, quizIndex]);

  const handleSaveStep1 = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = userName.trim();
    if (!trimmedName) {
      setStep1Error('Please enter your display name so we can personalize your course.');
      return;
    }
    if (!nativeLanguage) {
      setStep1Error('Please choose your native language for explanations and translations.');
      return;
    }

    setStep1Error('');
    setIsSavingStep1(true);
    try {
      const updated = await saveSettings({
        userName: trimmedName,
        nativeLanguage,
        learningGoal,
        dailyGoalMinutes
      });
      onSettingsUpdated(updated);
      setStep(2);
    } catch (err: any) {
      setStep1Error(err?.message || 'Could not save your profile. Please try again.');
    } finally {
      setIsSavingStep1(false);
    }
  };

  const handleCommitLevel = async (level: CEFR) => {
    setStep2Error('');
    setIsSavingLevel(true);
    try {
      const savedLevel = await setCEFRLevel(activeLanguage, level);
      onLevelUpdated(savedLevel);
      if (isPlacementOnly) {
        onComplete({ openRoadmap: true });
      } else {
        setStep(3);
      }
    } catch (err: any) {
      setStep2Error(err?.message || 'Could not save your starting level. Please try again.');
    } finally {
      setIsSavingLevel(false);
    }
  };

  const handleFinishQuiz = () => {
    const result = computePlacementResult(quizAnswers);
    setPlacementResult(result);
    setChosenQuizLevel(result.recommendedLevel);
    setStep2View('result');
  };

  const handleRestartQuiz = () => {
    setQuizAnswers({});
    setQuizIndex(0);
    setPlacementResult(null);
    setStep2View('quiz');
  };

  const runConnectionTest = async (): Promise<{
    success: boolean;
    latencyMs: number;
    message: string;
    modelUsed: string;
  }> => {
    setIsTestingConnection(true);
    setStep3Error('');
    try {
      const result = await testAIConnection({
        provider,
        apiKey: apiKey.trim(),
        model: activeProviderMeta.defaultModel,
        customEndpoint: provider === 'custom' ? customEndpoint.trim() : undefined
      });
      setConnectionResult({
        ...result,
        testedFingerprint: currentConnectionFingerprint
      });
      return result;
    } catch (err: any) {
      const failed = {
        success: false,
        latencyMs: 0,
        message: err?.message || 'Connection test failed.',
        modelUsed: activeProviderMeta.defaultModel
      };
      setConnectionResult({
        ...failed,
        testedFingerprint: currentConnectionFingerprint
      });
      return failed;
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleSaveAIAndFinish = async () => {
    setStep3Error('');
    const trimmedKey = apiKey.trim();
    const trimmedEndpoint = customEndpoint.trim();

    if (provider !== 'custom' && !trimmedKey) {
      setStep3Error('Enter an API key to verify and save, or choose "Skip AI setup & start learning" below.');
      return;
    }
    if (provider === 'custom' && !trimmedEndpoint) {
      setStep3Error('Enter a local/custom OpenAI-compatible endpoint URL, or skip AI setup for now.');
      return;
    }

    setIsFinishing(true);
    try {
      let verifiedModel = connectionResult?.modelUsed || activeProviderMeta.defaultModel;
      if (!isConnectionVerified) {
        const testRes = await runConnectionTest();
        if (!testRes.success) {
          setStep3Error('Verify a working connection before saving your key, or skip AI setup for now.');
          setIsFinishing(false);
          return;
        }
        verifiedModel = testRes.modelUsed || verifiedModel;
      }

      const updated = await saveSettings({
        provider,
        apiKey: trimmedKey,
        model: verifiedModel,
        ...(provider === 'custom' ? { customEndpoint: trimmedEndpoint } : {}),
        onboardingCompleted: true
      });
      onSettingsUpdated(updated);
      onComplete({ openRoadmap: true });
    } catch (err: any) {
      setStep3Error(err?.message || 'Could not save AI settings.');
    } finally {
      setIsFinishing(false);
    }
  };

  const handleSkipAISetup = async () => {
    setStep3Error('');
    setIsFinishing(true);
    try {
      const updated = await saveSettings({ onboardingCompleted: true });
      onSettingsUpdated(updated);
      onComplete({ openRoadmap: true });
    } catch (err: any) {
      setStep3Error(err?.message || 'Could not finish onboarding.');
    } finally {
      setIsFinishing(false);
    }
  };

  const currentQuestion = PLACEMENT_QUESTIONS[quizIndex];
  const currentAnswer = currentQuestion ? (quizAnswers[currentQuestion.id] ?? '') : '';
  const answeredCount = PLACEMENT_QUESTIONS.filter(q => Boolean(quizAnswers[q.id]?.trim())).length;

  const dialogTitle = isPlacementOnly
    ? step2View === 'result'
      ? 'Your Recommended CEFR Level'
      : 'Quick CEFR Placement Quiz'
    : step === 1
      ? `Welcome to OpenLang — Set Up Your ${languageName} Course`
      : step === 2
        ? step2View === 'quiz'
          ? 'Quick CEFR Placement Quiz'
          : step2View === 'result'
            ? 'Your Recommended CEFR Level'
            : 'Choose Your Starting CEFR Level'
        : 'Free Offline Course vs. Optional AI Modes';

  return (
    <div
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(25, 28, 25, 0.56)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px'
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-dialog-title"
        tabIndex={-1}
        style={{
          width: '100%',
          maxWidth: 740,
          maxHeight: '92vh',
          overflowY: 'auto',
          background: 'var(--paper)',
          border: '1px solid var(--ink)',
          borderRadius: 2,
          boxShadow: '0 24px 60px rgba(25, 28, 25, 0.24)',
          outline: 'none'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 28px 18px',
            borderBottom: '1px solid var(--rule)',
            background: 'var(--paper-raised)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div className="kicker" style={{ marginBottom: 0 }}>
              {isPlacementOnly
                ? 'PLACEMENT DIAGNOSTIC · OFFLINE · A1–C1'
                : `STEP ${step} OF 3 · ${
                    step === 1
                      ? 'LEARNER PROFILE'
                      : step === 2
                        ? 'STARTING LEVEL'
                        : 'MODES & AI KEY (OPTIONAL)'
                  }`}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={handleSkip}
                disabled={isSkipping}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                {isPlacementOnly ? 'Close' : 'Skip for now'}
              </button>
              <button
                type="button"
                onClick={handleSkip}
                disabled={isSkipping}
                aria-label={isPlacementOnly ? 'Close placement quiz' : 'Skip onboarding for now'}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--rule)',
                  borderRadius: 2,
                  width: 32,
                  height: 32,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--ink-2)',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {!isPlacementOnly && (
            <div
              aria-hidden="true"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}
            >
              {[1, 2, 3].map(num => (
                <div
                  key={num}
                  style={{
                    height: 3,
                    background: num <= step ? 'var(--accent)' : 'var(--paper-3)',
                    transition: 'background-color 0.2s ease'
                  }}
                />
              ))}
            </div>
          )}

          <h2
            id="onboarding-dialog-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.35rem, 2.4vw, 1.75rem)',
              fontWeight: 600,
              color: 'var(--ink)',
              marginTop: 2
            }}
          >
            {dialogTitle}
          </h2>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px 28px 28px' }}>
          {/* ============================================================
              STEP 1: PROFILE, NATIVE LANGUAGE, GOAL, DAILY MINUTES
             ============================================================ */}
          {!isPlacementOnly && step === 1 && (
            <form onSubmit={handleSaveStep1} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <p style={{ fontSize: '0.94rem', color: 'var(--ink-2)' }}>
                Tell us who you are and which language you speak at home so lessons, translations, and daily targets fit you from day one.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div>
                  <label
                    htmlFor="onboarding-display-name"
                    style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}
                  >
                    Display name
                  </label>
                  <input
                    id="onboarding-display-name"
                    type="text"
                    value={userName}
                    onChange={e => {
                      setUserName(e.target.value);
                      if (step1Error) setStep1Error('');
                    }}
                    placeholder="e.g. Nadia, Omar, Alex"
                    autoComplete="name"
                    style={{ width: '100%', padding: '10px 12px' }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboarding-native-language"
                    style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}
                  >
                    Native language
                  </label>
                  <select
                    id="onboarding-native-language"
                    value={nativeLanguage}
                    onChange={e => {
                      setNativeLanguage(e.target.value);
                      if (step1Error) setStep1Error('');
                    }}
                    style={{ width: '100%', padding: '10px 12px' }}
                  >
                    <option value="">Select your native language...</option>
                    {nativeLanguages.map(lang => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name}{lang.nativeName ? ` (${lang.nativeName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 8 }}>
                  Primary motivation
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                  {MOTIVATIONS.map(item => {
                    const selected = learningGoal === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setLearningGoal(item.id)}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 2,
                          textAlign: 'left',
                          cursor: 'pointer',
                          background: selected ? 'var(--paper-3)' : 'var(--paper-raised)',
                          border: selected ? '1px solid var(--ink)' : '1px solid var(--rule)',
                          color: 'var(--ink)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.88rem' }}>
                            <Icon size={15} color={selected ? 'var(--accent)' : 'var(--ink-3)'} />
                            {item.label}
                          </span>
                          {selected && <Check size={14} color="var(--accent)" />}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-3)' }}>{item.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 8 }}>
                  Daily study goal
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {DAILY_GOALS.map(goal => {
                    const selected = dailyGoalMinutes === goal.mins;
                    return (
                      <button
                        key={goal.mins}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setDailyGoalMinutes(goal.mins)}
                        style={{
                          padding: '11px 8px',
                          borderRadius: 2,
                          cursor: 'pointer',
                          textAlign: 'center',
                          background: selected ? 'var(--paper-3)' : 'var(--paper-raised)',
                          border: selected ? '1px solid var(--accent)' : '1px solid var(--rule)',
                          color: 'var(--ink)'
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{goal.label}</div>
                        <div style={{ fontSize: '0.72rem', color: selected ? 'var(--accent-ink)' : 'var(--ink-3)' }}>
                          {goal.intensity}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {step1Error && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    background: 'var(--accent-wash)',
                    border: '1px solid var(--accent)',
                    color: 'var(--accent-ink)',
                    fontSize: '0.85rem'
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{step1Error}</span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTop: '1px solid var(--rule)',
                  gap: 12
                }}
              >
                <span className="mono" style={{ fontSize: '0.74rem' }}>
                  You can change these anytime in Profile settings.
                </span>
                <button type="submit" className="btn-primary" disabled={isSavingStep1}>
                  {isSavingStep1 ? (
                    <>
                      <Loader2 size={15} className="spin" /> Saving...
                    </>
                  ) : (
                    <>
                      Save &amp; Continue <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ============================================================
              STEP 2: CHOOSE STARTING LEVEL / PLACEMENT QUIZ
             ============================================================ */}
          {step === 2 && step2View === 'choose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <p style={{ fontSize: '0.94rem', color: 'var(--ink-2)' }}>
                Start from the beginning, take a 2-minute offline placement quiz across A1–C1, or pick your CEFR band directly. You can always switch levels later from the top bar.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                <button
                  type="button"
                  onClick={() => void handleCommitLevel('A1')}
                  disabled={isSavingLevel}
                  className="glass-panel-interactive"
                  style={{ padding: '20px 18px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}
                >
                  <BookOpen size={20} color="var(--green)" />
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--ink)' }}>Start at A1</div>
                  <p style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                    New to {languageName} or want a clean refresher from Unit 1.
                  </p>
                  <span className="mono" style={{ marginTop: 'auto', color: 'var(--green)' }}>
                    Beginner · Instant start →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex(0);
                    setStep2View('quiz');
                  }}
                  disabled={isSavingLevel}
                  className="glass-panel-interactive"
                  style={{
                    padding: '20px 18px',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    borderColor: 'var(--ink)'
                  }}
                >
                  <ClipboardCheck size={20} color="var(--accent)" />
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--ink)' }}>Take a quick placement quiz</div>
                  <p style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                    12 short questions covering A1 to C1. Scored offline in under 3 minutes.
                  </p>
                  <span className="mono" style={{ marginTop: 'auto', color: 'var(--accent-ink)' }}>
                    Recommended · Offline →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep2View('manual')}
                  disabled={isSavingLevel}
                  className="glass-panel-interactive"
                  style={{ padding: '20px 18px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}
                >
                  <Compass size={20} color="var(--blue)" />
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--ink)' }}>Pick my level manually</div>
                  <p style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                    Already know your CEFR band? Jump directly to A1 through C2.
                  </p>
                  <span className="mono" style={{ marginTop: 'auto', color: 'var(--blue)' }}>
                    Choose A1–C2 →
                  </span>
                </button>
              </div>

              {step2Error && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    background: 'var(--accent-wash)',
                    border: '1px solid var(--accent)',
                    color: 'var(--accent-ink)',
                    fontSize: '0.85rem'
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{step2Error}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
                <button type="button" className="btn-secondary" onClick={() => setStep(1)}>
                  <ArrowLeft size={15} /> Back
                </button>
                <span className="mono" style={{ alignSelf: 'center', fontSize: '0.74rem' }}>
                  No levels are ever locked out.
                </span>
              </div>
            </div>
          )}

          {/* STEP 2: MANUAL LEVEL PICKER */}
          {step === 2 && step2View === 'manual' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <p style={{ fontSize: '0.94rem', color: 'var(--ink-2)' }}>
                Select the CEFR level that best matches your current comfort with {languageName}.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                {ALL_CEFR_LEVELS.map(item => {
                  const selected = manualLevel === item.level;
                  const color = levelColor(item.level);
                  return (
                    <button
                      key={item.level}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setManualLevel(item.level)}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 2,
                        textAlign: 'left',
                        cursor: 'pointer',
                        background: selected ? `${color}18` : 'var(--paper-raised)',
                        border: selected ? `2px solid ${color}` : '1px solid var(--rule)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color }}>
                          {item.level} · {item.name}
                        </span>
                        {selected && <Check size={14} color={color} />}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-2)' }}>{item.summary}</div>
                    </button>
                  );
                })}
              </div>

              {step2Error && (
                <div role="alert" style={{ color: 'var(--accent-ink)', fontSize: '0.85rem' }}>
                  {step2Error}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
                <button type="button" className="btn-secondary" onClick={() => setStep2View('choose')}>
                  <ArrowLeft size={15} /> Back
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={isSavingLevel}
                  onClick={() => void handleCommitLevel(manualLevel)}
                >
                  {isSavingLevel ? 'Saving...' : `Start at ${manualLevel}`} <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: INTERACTIVE OFFLINE PLACEMENT QUIZ */}
          {step === 2 && step2View === 'quiz' && currentQuestion && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span className="mono">
                  Question {quizIndex + 1} of {PLACEMENT_QUESTIONS.length} · {answeredCount} answered
                </span>
                <span
                  className="badge-level"
                  style={{ color: levelColor(currentQuestion.level) }}
                >
                  {currentQuestion.level} · {currentQuestion.skill}
                </span>
              </div>

              <div className="meter" aria-hidden="true">
                <span
                  style={{
                    display: 'block',
                    height: '100%',
                    width: `${((quizIndex + 1) / PLACEMENT_QUESTIONS.length) * 100}%`,
                    background: levelColor(currentQuestion.level),
                    transition: 'width 0.2s ease'
                  }}
                />
              </div>

              <div
                style={{
                  padding: '20px 22px',
                  background: 'var(--paper-raised)',
                  border: '1px solid var(--rule)',
                  borderRadius: 2
                }}
              >
                <div style={{ fontSize: '1.08rem', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.5, marginBottom: 16 }}>
                  {currentQuestion.prompt}
                </div>

                {currentQuestion.type === 'multiple-choice' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                    {currentQuestion.options.map((option, idx) => {
                      const selected = currentAnswer === String(idx);
                      const letter = String.fromCharCode(65 + idx);
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: String(idx) }))
                          }
                          style={{
                            padding: '12px 14px',
                            borderRadius: 2,
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            background: selected ? 'var(--ink)' : 'var(--paper)',
                            color: selected ? 'var(--paper)' : 'var(--ink)',
                            border: selected ? '1px solid var(--ink)' : '1px solid var(--rule-strong)',
                            fontSize: '0.92rem',
                            fontWeight: selected ? 600 : 400
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.76rem',
                              padding: '2px 6px',
                              border: `1px solid ${selected ? 'var(--paper)' : 'var(--rule-strong)'}`,
                              borderRadius: 2
                            }}
                          >
                            {letter}
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="placement-fill-input"
                      style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}
                    >
                      Your answer
                    </label>
                    <input
                      ref={fillInputRef}
                      id="placement-fill-input"
                      type="text"
                      value={currentAnswer}
                      placeholder={currentQuestion.placeholder}
                      onChange={e =>
                        setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: e.target.value }))
                      }
                      onKeyDown={e => {
                        if (e.key === 'Enter' && currentAnswer.trim()) {
                          e.preventDefault();
                          if (quizIndex < PLACEMENT_QUESTIONS.length - 1) {
                            setQuizIndex(i => i + 1);
                          } else {
                            handleFinishQuiz();
                          }
                        }
                      }}
                      style={{ width: '100%', padding: '11px 14px', fontSize: '0.96rem' }}
                    />
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTop: '1px solid var(--rule)',
                  gap: 12
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (quizIndex > 0) {
                      setQuizIndex(i => i - 1);
                    } else if (!isPlacementOnly) {
                      setStep2View('choose');
                    }
                  }}
                  disabled={isPlacementOnly && quizIndex === 0}
                >
                  <ArrowLeft size={15} /> Back
                </button>

                {quizIndex < PLACEMENT_QUESTIONS.length - 1 ? (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setQuizIndex(i => i + 1)}
                    disabled={!currentAnswer.trim()}
                  >
                    Next <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleFinishQuiz}
                    disabled={!currentAnswer.trim()}
                  >
                    See recommended level <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: PLACEMENT QUIZ RESULT */}
          {step === 2 && step2View === 'result' && placementResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  padding: '22px 24px',
                  background: 'var(--paper-raised)',
                  border: `1px solid ${levelColor(placementResult.recommendedLevel)}`,
                  borderLeft: `4px solid ${levelColor(placementResult.recommendedLevel)}`,
                  borderRadius: 2
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div className="mono" style={{ color: levelColor(placementResult.recommendedLevel), marginBottom: 4 }}>
                      RECOMMENDED STARTING LEVEL
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, color: 'var(--ink)' }}>
                      {placementResult.recommendedLevel} —{' '}
                      {ALL_CEFR_LEVELS.find(l => l.level === placementResult.recommendedLevel)?.name}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--ink)' }}>
                      {placementResult.totalCorrect} / {placementResult.totalQuestions}
                    </div>
                    <div className="mono">correct answers</div>
                  </div>
                </div>

                <p style={{ marginTop: 12, fontSize: '0.92rem', color: 'var(--ink-2)' }}>
                  {placementResult.summary}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  {placementResult.bands.map(band => (
                    <span
                      key={band.level}
                      className="chip"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                        borderColor: levelColor(band.level),
                        color: levelColor(band.level)
                      }}
                    >
                      {band.level}: {band.correct}/{band.total}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 8 }}>
                  Prefer to start at a different level? You can adjust now or anytime later:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                  {ALL_CEFR_LEVELS.map(item => {
                    const selected = chosenQuizLevel === item.level;
                    const color = levelColor(item.level);
                    return (
                      <button
                        key={item.level}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setChosenQuizLevel(item.level)}
                        style={{
                          padding: '9px 4px',
                          borderRadius: 2,
                          cursor: 'pointer',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600,
                          fontSize: '0.86rem',
                          background: selected ? `${color}22` : 'var(--paper-raised)',
                          border: selected ? `2px solid ${color}` : '1px solid var(--rule)',
                          color: selected ? color : 'var(--ink-2)'
                        }}
                      >
                        {item.level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {step2Error && (
                <div role="alert" style={{ color: 'var(--accent-ink)', fontSize: '0.85rem' }}>
                  {step2Error}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTop: '1px solid var(--rule)',
                  gap: 12,
                  flexWrap: 'wrap'
                }}
              >
                <button type="button" className="btn-secondary" onClick={handleRestartQuiz}>
                  <RotateCcw size={14} /> Retake quiz
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={isSavingLevel}
                  onClick={() => void handleCommitLevel(chosenQuizLevel)}
                >
                  {isSavingLevel
                    ? 'Saving level...'
                    : isPlacementOnly
                      ? `Confirm ${chosenQuizLevel} & Open Roadmap`
                      : `Confirm ${chosenQuizLevel} & Continue`}{' '}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              STEP 3: FREE OFFLINE MODES VS BYOK AI SETUP
             ============================================================ */}
          {!isPlacementOnly && step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <p style={{ fontSize: '0.94rem', color: 'var(--ink-2)' }}>
                Your core structured course works completely offline with no API key. Add a Bring-Your-Own-Key (BYOK) provider now—or later in Profile settings—to unlock live AI conversation practice.
              </p>

              {/* Free vs BYOK Comparison */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                <div
                  style={{
                    padding: '16px 18px',
                    background: 'var(--green-wash)',
                    border: '1px solid var(--green)',
                    borderRadius: 2
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--green)', marginBottom: 8 }}>
                    <CheckCircle2 size={16} />
                    Works without an API key
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {FREE_MODES.map(m => (
                      <span
                        key={m}
                        className="chip"
                        style={{ background: 'var(--paper-raised)', borderColor: 'var(--green)', color: 'var(--ink)' }}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    padding: '16px 18px',
                    background: 'var(--blue-wash)',
                    border: '1px solid var(--blue)',
                    borderRadius: 2
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--blue)', marginBottom: 8 }}>
                    <Sparkles size={16} />
                    Requires a BYOK AI provider
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {BYOK_MODES.map(m => (
                      <span
                        key={m}
                        className="chip"
                        style={{ background: 'var(--paper-raised)', borderColor: 'var(--blue)', color: 'var(--ink)' }}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional Provider Setup */}
              <div
                style={{
                  padding: '18px 20px',
                  background: 'var(--paper-raised)',
                  border: '1px solid var(--rule)',
                  borderRadius: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--ink)' }}>
                  <Key size={16} color="var(--gold)" />
                  Optional: Connect an AI provider now
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                  {AI_PROVIDERS.map(item => {
                    const selected = provider === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setProvider(item.id);
                          setConnectionResult(null);
                          setStep3Error('');
                        }}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 2,
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                          background: selected ? 'var(--ink)' : 'var(--paper)',
                          color: selected ? 'var(--paper)' : 'var(--ink-2)',
                          border: selected ? '1px solid var(--ink)' : '1px solid var(--rule-strong)'
                        }}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>

                {provider === 'custom' && (
                  <div>
                    <label
                      htmlFor="onboarding-custom-endpoint"
                      style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}
                    >
                      Local / custom endpoint URL
                    </label>
                    <input
                      id="onboarding-custom-endpoint"
                      type="text"
                      value={customEndpoint}
                      onChange={e => {
                        setCustomEndpoint(e.target.value);
                        setConnectionResult(null);
                      }}
                      placeholder="http://localhost:11434/v1"
                      style={{ width: '100%', padding: '10px 12px' }}
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="onboarding-api-key"
                    style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}
                  >
                    {provider === 'custom' ? 'API key (optional for local Ollama)' : `${activeProviderMeta.name} API key`}
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <input
                        id="onboarding-api-key"
                        type={showApiKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={e => {
                          setApiKey(e.target.value);
                          setConnectionResult(null);
                          if (step3Error) setStep3Error('');
                        }}
                        placeholder={activeProviderMeta.placeholder}
                        autoComplete="off"
                        style={{ width: '100%', padding: '10px 38px 10px 12px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(v => !v)}
                        aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                        style={{
                          position: 'absolute',
                          right: 6,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'transparent',
                          border: 0,
                          color: 'var(--ink-3)',
                          cursor: 'pointer',
                          padding: 4
                        }}
                      >
                        {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => void runConnectionTest()}
                      disabled={isTestingConnection || (provider !== 'custom' && !apiKey.trim())}
                    >
                      {isTestingConnection ? 'Testing...' : 'Verify key'}
                    </button>
                  </div>
                </div>

                {connectionResult && (
                  <div
                    role="status"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 2,
                      fontSize: '0.84rem',
                      background: connectionResult.success ? 'var(--green-wash)' : 'var(--accent-wash)',
                      border: `1px solid ${connectionResult.success ? 'var(--green)' : 'var(--accent)'}`,
                      color: connectionResult.success ? 'var(--green)' : 'var(--accent-ink)'
                    }}
                  >
                    {connectionResult.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    <span>
                      {connectionResult.message}
                      {connectionResult.success && connectionResult.latencyMs
                        ? ` (${connectionResult.latencyMs}ms · ${connectionResult.modelUsed})`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              {step3Error && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    background: 'var(--accent-wash)',
                    border: '1px solid var(--accent)',
                    color: 'var(--accent-ink)',
                    fontSize: '0.85rem'
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{step3Error}</span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTop: '1px solid var(--rule)',
                  gap: 10,
                  flexWrap: 'wrap'
                }}
              >
                <button type="button" className="btn-secondary" onClick={() => setStep(2)}>
                  <ArrowLeft size={15} /> Back
                </button>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void handleSkipAISetup()}
                    disabled={isFinishing}
                  >
                    Skip AI setup &amp; start learning
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void handleSaveAIAndFinish()}
                    disabled={isFinishing || (provider !== 'custom' && !apiKey.trim())}
                  >
                    {isFinishing
                      ? 'Finishing...'
                      : isConnectionVerified
                        ? 'Save verified key & finish'
                        : 'Verify & save key'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
