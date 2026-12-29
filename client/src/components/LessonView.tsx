import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Volume2,
  Mic,
  MicOff,
  Sparkles,
  RotateCcw,
  Eye,
  Flag,
  VolumeX
} from 'lucide-react';
import { ILesson, IExercise, IEnrollment, IVocabEntry, IGrammarPoint, ISpeechFeedback } from '../types';
import { checkExercise, addToReview } from '../services/api';
import { speechService } from '../services/speech';
import { LangText } from './LangText';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';

type Step = 'vocabulary' | 'grammar' | 'exercises' | 'done';

interface LessonViewProps {
  lesson: ILesson;
  language: string;
  nativeLanguage: string;
  onProgress: (progress: IEnrollment) => void;
  onComplete: (lessonId: string) => void;
  onReviewUpdated?: () => void;
  onPractiseWithTutor: (lesson: ILesson) => void;
  onExit: () => void;
}

// Deterministic shuffle so the match column does not jump on every render.
function shuffle<T>(items: T[], seed: string): T[] {
  const copy = [...items];
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 2147483647;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    hash = (hash * 48271) % 2147483647;
    const j = hash % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stepsFor(lesson: ILesson): Step[] {
  const steps: Step[] = [];
  if (lesson.vocabulary?.length) steps.push('vocabulary');
  if (lesson.grammar?.length) steps.push('grammar');
  if (lesson.exercises?.length) steps.push('exercises');
  steps.push('done');
  return steps;
}

const STEP_LABELS: Record<Step, string> = {
  vocabulary: 'Vocabulary',
  grammar: 'Grammar',
  exercises: 'Practice',
  done: 'Finish'
};

function formatSpeechError(error: unknown): string {
  if (typeof error === 'string') {
    return error.trim() || 'Speech recognition is unavailable. Choose "Can\'t speak now" to continue.';
  }
  if (error && typeof error === 'object' && 'error' in error && typeof (error as { error?: unknown }).error === 'string') {
    const code = (error as { error: string }).error;
    switch (code) {
      case 'aborted':
        return '';
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Microphone permission was denied. Allow microphone access or choose "Can\'t speak now".';
      case 'no-speech':
        return 'No speech was detected. Try speaking clearly into your microphone.';
      case 'audio-capture':
        return 'No microphone was found. Check your audio input or choose "Can\'t speak now".';
      case 'network':
        return 'Speech recognition network error. Try again or choose "Can\'t speak now".';
      default:
        return `Speech recognition error (${code}). Try again or choose "Can't speak now".`;
    }
  }
  if (error instanceof Error) {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      return 'Microphone permission was denied. Allow microphone access or choose "Can\'t speak now".';
    }
    if (error.name === 'NotFoundError') {
      return 'No microphone was found. Check your audio input or choose "Can\'t speak now".';
    }
    return error.message || 'Could not record audio. Try again or choose "Can\'t speak now".';
  }
  return 'Speech recognition failed. Try again or choose "Can\'t speak now".';
}

export const LessonView: React.FC<LessonViewProps> = ({
  lesson,
  language,
  nativeLanguage,
  onProgress,
  onComplete,
  onReviewUpdated,
  onPractiseWithTutor,
  onExit
}) => {
  const steps = stepsFor(lesson);
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const exercises = lesson.exercises ?? [];
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const exercise = step === 'exercises' ? exercises[exerciseIndex] : undefined;

  const [text, setText] = useState('');
  const [option, setOption] = useState<number | null>(null);
  const [pool, setPool] = useState<number[]>([]);
  const [built, setBuilt] = useState<number[]>([]);
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [result, setResult] = useState<{
    correct: boolean;
    explanation?: string;
    speechFeedback?: ISpeechFeedback;
  } | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [score, setScore] = useState(0);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  useSpeechPlayback();
  const { announce } = useLiveAnnouncer();

  const handleAddToReview = async (itemId: string) => {
    try {
      await addToReview(language, itemId);
      setAddedIds(current => (current.includes(itemId) ? current : [...current, itemId]));
      onReviewUpdated?.();
    } catch (error) {
      console.error(error);
    }
  };

  // A new exercise starts from a clean slate.
  // shortcut: the reset lands one frame after the new exercise renders, so a stale
  // token chip can flash once; move the answer state into a keyed child if that ever shows.
  useEffect(() => {
    speechService.stopListening();
    setListening(false);
    setSpeechError('');
    setText('');
    setOption(null);
    setResult(null);
    setCheckError('');
    setShowAnswer(false);
    setHeard('');
    setBuilt([]);
    setPickedLeft(null);
    setPairs([]);
    setPool(exercise?.type === 'order-words' ? exercise.tokens.map((_, index) => index) : []);
    return () => {
      speechService.stopListening();
    };
  }, [exercise?.id]);

  const answerFor = (item: IExercise): string => {
    switch (item.type) {
      case 'multiple-choice':
        return String(option ?? -1);
      case 'order-words':
        return built.map(index => item.tokens[index]).join(' ');
      case 'match':
        return JSON.stringify(pairs);
      case 'speak':
        return heard.trim();
      default:
        return text;
    }
  };

  const ready = (() => {
    if (!exercise) return false;
    switch (exercise.type) {
      case 'multiple-choice':
        return option !== null;
      case 'order-words':
        return built.length === exercise.tokens.length;
      case 'match':
        return pairs.length === exercise.pairs.length;
      case 'speak':
        return heard.trim().length > 0 && !listening;
      default:
        return text.trim().length > 0;
    }
  })();

  const goNextStep = () => {
    setStepIndex(index => Math.min(index + 1, steps.length - 1));
    setExerciseIndex(0);
  };

  const finish = () => {
    // Automatically enqueue all vocabulary from completed lesson into SRS review queue
    if (lesson.vocabulary?.length) {
      lesson.vocabulary.forEach(vocab => {
        void handleAddToReview(vocab.id);
      });
    }
    setStepIndex(steps.length - 1);
    onComplete(lesson.id);
  };

  const handleCheck = async () => {
    if (!exercise) return;
    setChecking(true);
    setCheckError('');
    try {
      const response = await checkExercise({
        language,
        lessonId: lesson.id,
        exerciseId: exercise.id,
        answer: answerFor(exercise)
      });
      setResult({
        correct: response.correct,
        explanation: response.explanation,
        speechFeedback: response.speechFeedback
      });
      if (response.correct) setScore(value => value + 1);
      onProgress(response.progress);
      speechService.playAudioChime(response.correct ? 'correct' : 'error');
      const statusPrefix = response.correct ? 'Correct.' : 'Not quite.';
      announce(
        response.explanation ? `${statusPrefix} ${response.explanation}` : statusPrefix,
        'polite'
      );
    } catch (error) {
      console.error(error);
      const errMsg = error instanceof Error ? error.message : 'Could not check your answer. Please try again.';
      setCheckError(errMsg);
      announce(errMsg, 'assertive');
    } finally {
      setChecking(false);
    }
  };

  const handleNextExercise = () => {
    if (exerciseIndex + 1 < exercises.length) {
      setExerciseIndex(index => index + 1);
      return;
    }
    finish();
  };

  const handleRetry = () => {
    speechService.stopListening();
    setListening(false);
    setSpeechError('');
    setResult(null);
    setShowAnswer(false);
    setText('');
    setOption(null);
    setBuilt([]);
    setPool(exercise?.type === 'order-words' ? exercise.tokens.map((_, tokenIndex) => tokenIndex) : []);
    setPickedLeft(null);
    setPairs([]);
    setHeard('');
  };

  const handleSkipSpeaking = () => {
    speechService.stopListening();
    setListening(false);
    setSpeechError('');
    handleNextExercise();
  };

  const correctAnswer = exercise
    ? exercise.type === 'multiple-choice'
      ? exercise.options[exercise.answerIndex]
      : exercise.type === 'order-words'
        ? exercise.answer
        : exercise.type === 'match'
          ? exercise.pairs.map(pair => `${pair.left} → ${pair.right}`).join(' · ')
          : exercise.type === 'speak'
            ? exercise.targetText
            : exercise.answers[0]
    : '';

  const toggleListening = () => {
    if (listening) {
      speechService.stopListening();
      setListening(false);
      return;
    }
    setSpeechError('');
    speechService.startListening(
      transcript => {
        setHeard(transcript);
        setSpeechError('');
        announce(`Heard: ${transcript}`, 'polite');
      },
      state => setListening(state),
      error => {
        setListening(false);
        const message = formatSpeechError(error);
        if (message) setSpeechError(message);
      }
    );
  };

  return (
    <div className="page page--narrow">
      <div className="page-head">
        <div>
          <button type="button" className="mono" onClick={onExit} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
            <ArrowLeft size={13} aria-hidden="true" /> Back to roadmap
          </button>
          <div className="kicker" style={{ marginTop: 10 }}>{lesson.level} · Unit {lesson.unit} · Lesson {lesson.order}</div>
          <h1 className="page-title">{lesson.title}</h1>
          <p className="page-lede">{lesson.objective}</p>
        </div>
      </div>

      <nav aria-label="Lesson steps" style={{ display: 'flex', gap: 18, borderBottom: '1px solid var(--rule)', paddingBottom: 10, marginBottom: 28, flexWrap: 'wrap' }}>
        {steps.map((item, index) => {
          const isCurrent = index === stepIndex;
          const isLocked = item === 'done' && stepIndex < steps.length - 1;
          return (
            <button
              key={item}
              type="button"
              className="lesson-step-btn"
              aria-current={isCurrent ? 'step' : undefined}
              disabled={isLocked}
              onClick={() => setStepIndex(index)}
            >
              {index < stepIndex && <CheckCircle2 size={12} color="var(--green)" aria-hidden="true" />}
              {index + 1}. {STEP_LABELS[item]}
            </button>
          );
        })}
      </nav>

      {step === 'vocabulary' && (
        <section>
          <div className="section-head">
            <h2 className="section-title">Vocabulary</h2>
            <span className="mono">{lesson.vocabulary?.length} words</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))', gap: 14 }}>
            {(lesson.vocabulary ?? []).map(entry => (
              <VocabCard
                key={entry.id}
                entry={entry}
                language={language}
                nativeLanguage={nativeLanguage}
                added={addedIds.includes(entry.id)}
                onAdd={() => handleAddToReview(entry.id)}
              />
            ))}
          </div>
          <StepNav onNext={goNextStep} nextLabel={steps[stepIndex + 1] ? STEP_LABELS[steps[stepIndex + 1]] : 'Finish'} />
        </section>
      )}

      {step === 'grammar' && (
        <section>
          <div className="section-head">
            <h2 className="section-title">Grammar</h2>
            <span className="mono">{lesson.grammar?.length} point{(lesson.grammar?.length ?? 0) === 1 ? '' : 's'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {(lesson.grammar ?? []).map(point => (
              <GrammarCard key={point.id} point={point} language={language} nativeLanguage={nativeLanguage} />
            ))}
          </div>
          <StepNav
            onBack={stepIndex > 0 ? () => setStepIndex(index => Math.max(0, index - 1)) : undefined}
            onNext={goNextStep}
            nextLabel={steps[stepIndex + 1] ? STEP_LABELS[steps[stepIndex + 1]] : 'Finish'}
          />
        </section>
      )}

      {step === 'exercises' && exercise && (
        <section>
          <div className="section-head">
            <h2 className="section-title">Practice</h2>
            <span className="mono">{exerciseIndex + 1} / {exercises.length}</span>
          </div>
          <div className="meter" style={{ marginBottom: 20 }}>
            <span style={{ width: `${((exerciseIndex + (result?.correct ? 1 : 0)) / Math.max(1, exercises.length)) * 100}%`, background: 'var(--accent)' }} />
          </div>

          <div className="glass-panel" style={{ padding: '22px 24px' }}>
            <p style={{ fontSize: '1.02rem', lineHeight: 1.6, marginBottom: 18 }}>
              {'prompt' in exercise ? exercise.prompt : exercise.type === 'speak' ? 'Say this out loud:' : ''}
            </p>

            {exercise.type === 'multiple-choice' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {exercise.options.map((choice, index) => {
                  const selected = option === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setOption(index)}
                      disabled={result !== null}
                      className={selected ? 'btn-primary' : 'btn-secondary'}
                      style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '11px 14px' }}
                    >
                      <LangText lang={language}>{choice}</LangText>
                    </button>
                  );
                })}
              </div>
            )}

            {exercise.type === 'order-words' && (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minHeight: 46, borderBottom: '1px solid var(--rule)', paddingBottom: 12, marginBottom: 14 }}>
                  {built.map((tokenIndex, position) => (
                    <button
                      key={`${tokenIndex}-${position}`}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setBuilt(current => current.filter((_, index) => index !== position));
                        setPool(current => [...current, tokenIndex]);
                      }}
                      disabled={result !== null}
                    >
                      <LangText lang={language}>{exercise.tokens[tokenIndex]}</LangText>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {pool.map(tokenIndex => (
                    <button
                      key={tokenIndex}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setPool(current => current.filter(index => index !== tokenIndex));
                        setBuilt(current => [...current, tokenIndex]);
                      }}
                      disabled={result !== null}
                    >
                      <LangText lang={language}>{exercise.tokens[tokenIndex]}</LangText>
                    </button>
                  ))}
                </div>
              </>
            )}

            {exercise.type === 'match' && (
              <div className="exercise-match-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {exercise.pairs.map(pair => {
                    const used = pairs.some(([left]) => left === pair.left);
                    return (
                      <button
                        key={pair.left}
                        type="button"
                        onClick={() => setPickedLeft(pair.left)}
                        disabled={used || result !== null}
                        className={pickedLeft === pair.left ? 'btn-primary' : 'btn-secondary'}
                        style={{ justifyContent: 'flex-start' }}
                      >
                        <LangText lang={language}>{pair.left}</LangText>
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {shuffle(exercise.pairs.map(pair => pair.right), exercise.id).map(right => {
                    const used = pairs.some(([, value]) => value === right);
                    return (
                      <button
                        key={right}
                        type="button"
                        onClick={() => {
                          if (!pickedLeft) return;
                          setPairs(current => [...current, [pickedLeft, right]]);
                          setPickedLeft(null);
                        }}
                        disabled={used || !pickedLeft || result !== null}
                        className="btn-secondary"
                        style={{ justifyContent: 'flex-start' }}
                      >
                        {right}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(exercise.type === 'fill-blank' || exercise.type === 'translate') && (
              <input
                type="text"
                value={text}
                onChange={event => setText(event.target.value)}
                disabled={result !== null}
                placeholder="Type your answer…"
                aria-label="Your answer"
                style={{ width: '100%', padding: '11px 14px' }}
                onKeyDown={event => {
                  if (event.key === 'Enter' && ready && !result) void handleCheck();
                }}
              />
            )}

            {exercise.type === 'listen-type' && (
              <>
                <button type="button" className="btn-secondary" onClick={() => speechService.speak(exercise.audioText)} style={{ marginBottom: 14 }}>
                  <Volume2 size={15} aria-hidden="true" /> Play audio
                </button>
                <input
                  type="text"
                  value={text}
                  onChange={event => setText(event.target.value)}
                  disabled={result !== null}
                  placeholder="Type what you heard…"
                  aria-label="What you heard"
                  style={{ width: '100%', padding: '11px 14px' }}
                  onKeyDown={event => {
                    if (event.key === 'Enter' && ready && !result) void handleCheck();
                  }}
                />
              </>
            )}

            {exercise.type === 'speak' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  {result?.speechFeedback?.words.length ? (
                    <LangText
                      lang={language}
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.15rem',
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        gap: '4px 6px',
                        lineHeight: 1.5
                      }}
                      aria-label={exercise.targetText}
                    >
                      {result.speechFeedback.words.map((item, idx) => (
                        <span
                          key={`${item.word}-${idx}`}
                          style={{
                            padding: '1px 5px',
                            borderRadius: 'var(--radius-sm)',
                            background: item.matched ? 'var(--green-wash)' : 'var(--accent-wash)',
                            color: item.matched ? 'var(--green)' : 'var(--accent-ink)',
                            borderBottom: item.matched ? '2px solid var(--green)' : '2px dashed var(--accent)'
                          }}
                        >
                          {item.word}
                        </span>
                      ))}
                    </LangText>
                  ) : (
                    <LangText lang={language} style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>{exercise.targetText}</LangText>
                  )}
                  <button type="button" onClick={() => speechService.speak(exercise.targetText)} aria-label="Listen to the sentence" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--blue)' }}>
                    <Volume2 size={16} />
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={listening ? 'btn-primary' : 'btn-secondary'}
                    onClick={toggleListening}
                    disabled={result !== null}
                  >
                    {listening ? <MicOff size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
                    {listening ? 'Stop' : 'Record yourself'}
                  </button>
                  {!result?.correct && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleSkipSpeaking}
                      disabled={checking}
                    >
                      <VolumeX size={15} aria-hidden="true" />
                      Can&apos;t speak now
                    </button>
                  )}
                  {heard && <span className="mono">heard: <LangText lang={language}>{heard}</LangText></span>}
                </div>
                {speechError && (
                  <div
                    role="alert"
                    style={{
                      padding: '10px 14px',
                      borderLeft: '3px solid var(--accent)',
                      background: 'var(--accent-wash)',
                      color: 'var(--accent-ink)',
                      fontSize: '0.86rem'
                    }}
                  >
                    {speechError}
                  </div>
                )}
                {exercise.translations?.[nativeLanguage] && (
                  <span className="mono">means: <LangText lang={nativeLanguage}>{exercise.translations[nativeLanguage]}</LangText></span>
                )}
              </div>
            )}

            {checkError && (
              <div
                role="alert"
                style={{
                  marginTop: 16,
                  padding: '10px 14px',
                  borderLeft: '3px solid var(--accent)',
                  background: 'var(--accent-wash)',
                  color: 'var(--accent-ink)',
                  fontSize: '0.86rem'
                }}
              >
                {checkError}
              </div>
            )}

            {result && (
              <div
                style={{
                  display: 'flex',
                  gap: 9,
                  alignItems: 'flex-start',
                  marginTop: 18,
                  padding: '12px 14px',
                  borderLeft: `3px solid ${result.correct ? 'var(--green)' : 'var(--accent)'}`,
                  background: 'var(--paper-2)'
                }}
              >
                {result.correct
                  ? <CheckCircle2 size={16} style={{ color: 'var(--green)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  : <XCircle size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />}
                <div>
                  <div style={{ fontWeight: 600 }}>{result.correct ? 'Correct' : 'Not quite'}</div>
                  {result.speechFeedback && (
                    <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)', marginTop: 3 }}>
                      Matched {result.speechFeedback.matchedCount} of {result.speechFeedback.totalCount} words ({Math.round(result.speechFeedback.score * 100)}%).
                      {!result.correct && ' Highlighted red words were missed or unclear.'}
                    </p>
                  )}
                  {result.explanation && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)', marginTop: 3 }}>{result.explanation}</p>
                  )}
                </div>
              </div>
            )}

            {result && !result.correct && showAnswer && (
              <div style={{ marginTop: 12, padding: '11px 14px', borderLeft: '3px solid var(--blue)', background: 'var(--paper-2)' }}>
                <div className="mono" style={{ color: 'var(--blue)', marginBottom: 4 }}>Correct answer</div>
                <LangText
                  as="div"
                  lang={exercise.type === 'translate' && exercise.direction === 'to-native' ? nativeLanguage : language}
                  style={{ color: 'var(--ink-2)', lineHeight: 1.5 }}
                >
                  {correctAnswer}
                </LangText>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}>
              <a
                href={`https://github.com/7mohamedezz/OpenLang/issues/new?template=lesson-feedback.yml&lesson=${encodeURIComponent(lesson.id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.75rem',
                  color: 'var(--ink-3)',
                  textDecoration: 'none'
                }}
              >
                <Flag size={13} aria-hidden="true" /> Report issue
              </a>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {result ? (
                  result.correct ? (
                    <button type="button" className="btn-primary" onClick={handleNextExercise}>
                      {exerciseIndex + 1 < exercises.length ? 'Next exercise' : 'Finish lesson'}
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {!showAnswer && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            setShowAnswer(true);
                            announce(`Correct answer: ${correctAnswer}`, 'polite');
                          }}
                        >
                          <Eye size={15} aria-hidden="true" /> Reveal answer
                        </button>
                      )}
                      <button type="button" className="btn-secondary" onClick={handleRetry}>
                        <RotateCcw size={15} aria-hidden="true" /> Try again
                      </button>
                    </div>
                  )
                ) : (
                  <button type="button" className="btn-primary" onClick={handleCheck} disabled={!ready || checking}>
                    {checking ? 'Checking…' : 'Check answer'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {step === 'done' && (
        <section>
          <div className="glass-panel" style={{ padding: '28px 26px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Sparkles size={20} style={{ color: 'var(--gold)' }} aria-hidden="true" />
              <h2 className="section-title" style={{ margin: 0 }}>{lesson.title}</h2>
            </div>

            {exercises.length > 0 ? (
              <p style={{ color: 'var(--ink-2)', marginBottom: 18 }}>
                {score} of {exercises.length} correct · +{lesson.xpReward} XP on first completion
              </p>
            ) : (
              <p style={{ color: 'var(--ink-2)', marginBottom: 18 }}>
                This lesson has no written exercises yet. Practise it in conversation with the tutor.
              </p>
            )}

            {lesson.grammarFocus && (
              <div style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 10, marginBottom: 18 }}>
                <div className="mono" style={{ fontSize: '0.64rem', color: 'var(--accent-ink)' }}>Grammar</div>
                <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--ink-2)' }}>
                  {lesson.grammarFocus}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary" onClick={() => onPractiseWithTutor(lesson)}>
                Practise with tutor <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button type="button" className="btn-secondary" onClick={onExit}>
                Back to roadmap
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

const StepNav: React.FC<{ onBack?: () => void; onNext: () => void; nextLabel: string }> = ({ onBack, onNext, nextLabel }) => (
  <div style={{ display: 'flex', justifyContent: onBack ? 'space-between' : 'flex-end', gap: 10, marginTop: 26, flexWrap: 'wrap' }}>
    {onBack && (
      <button type="button" className="btn-secondary" onClick={onBack}>
        <ArrowLeft size={15} aria-hidden="true" /> Previous step
      </button>
    )}
    <button type="button" className="btn-primary" onClick={onNext}>
      {nextLabel} <ArrowRight size={15} aria-hidden="true" />
    </button>
  </div>
);

const VocabCard: React.FC<{
  entry: IVocabEntry;
  language: string;
  nativeLanguage: string;
  added: boolean;
  onAdd: () => void;
}> = ({ entry, language, nativeLanguage, added, onAdd }) => {
  const translation = entry.translations?.[nativeLanguage];
  return (
    <article className="glass-panel" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <LangText as="h3" lang={language} style={{ fontSize: '1.05rem', fontWeight: 600 }}>{entry.term}</LangText>
        <button
          type="button"
          onClick={() => speechService.speak(entry.term)}
          aria-label={`Listen to ${entry.term}`}
          style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--blue)' }}
        >
          <Volume2 size={15} />
        </button>
      </div>
      {translation && <LangText as="div" lang={nativeLanguage} className="mono" style={{ marginTop: 2 }}>{translation}</LangText>}
      {entry.definition && <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)', marginTop: 8, lineHeight: 1.5 }}>{entry.definition}</p>}
      {entry.example && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginTop: 10 }}>
          <LangText as="p" lang={language} style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.9rem', color: 'var(--ink-2)', flex: 1 }}>
            “{entry.example}”
          </LangText>
          <button
            type="button"
            onClick={() => speechService.speak(entry.example!)}
            aria-label="Listen to the example"
            style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--ink-3)' }}
          >
            <Volume2 size={13} />
          </button>
        </div>
      )}
      <button
        type="button"
        className="mono"
        onClick={onAdd}
        disabled={added}
        style={{
          marginTop: 'auto',
          paddingTop: 12,
          background: 'none',
          border: 0,
          cursor: added ? 'default' : 'pointer',
          color: added ? 'var(--green)' : 'var(--blue)',
          textAlign: 'left',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.7rem'
        }}
      >
        {added ? '✓ in review' : '+ add to review'}
      </button>
    </article>
  );
};

const GrammarCard: React.FC<{ point: IGrammarPoint; language: string; nativeLanguage: string }> = ({ point, language, nativeLanguage }) => (
  <article className="glass-panel" style={{ padding: '18px 20px' }}>
    <h3 style={{ fontSize: '1.08rem', fontWeight: 600, marginBottom: 8 }}>{point.title}</h3>
    <p style={{ fontSize: '0.92rem', color: 'var(--ink-2)', lineHeight: 1.6, marginBottom: 12 }}>{point.explanation}</p>

    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {point.examples.map((example, index) => (
        <li key={index} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <button
            type="button"
            onClick={() => speechService.speak(example.target)}
            aria-label="Listen to the example"
            style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--blue)', padding: 0 }}
          >
            <Volume2 size={13} />
          </button>
          <LangText lang={language} style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>{example.target}</LangText>
          {example.translations?.[nativeLanguage] && (
            <LangText lang={nativeLanguage} className="mono">{example.translations[nativeLanguage]}</LangText>
          )}
        </li>
      ))}
    </ul>

    {point.commonMistakes?.length ? (
      <div style={{ marginTop: 14, borderTop: '1px solid var(--rule)', paddingTop: 10 }}>
        <div className="mono" style={{ marginBottom: 4 }}>Watch out</div>
        {point.commonMistakes.map((mistake, index) => (
          <p key={index} style={{ fontSize: '0.86rem', color: 'var(--ink-2)' }}>{mistake}</p>
        ))}
      </div>
    ) : null}
  </article>
);
