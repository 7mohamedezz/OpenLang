import React, { useState } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  ArrowRight 
} from 'lucide-react';
import { ISentenceExercise, CEFR } from '../types';
import { speechService } from '../services/speech';

interface SentenceMasterViewProps {
  exercises: ISentenceExercise[];
  currentLevel: CEFR;
  solvedIds: string[];
  onAttempt?: (itemId: string, correct: boolean) => void;
}

export const SentenceMasterView: React.FC<SentenceMasterViewProps> = ({
  exercises,
  currentLevel,
  solvedIds,
  onAttempt
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [jumbleConstructed, setJumbleConstructed] = useState<string[]>([]);
  const [score, setScore] = useState(0);

  const currentExercise = exercises[currentIndex] || exercises[0];

  if (!currentExercise) {
    return <div className="page" style={{ color: 'var(--ink-3)' }}>Loading exercises…</div>;
  }

  const handleSelectOption = (opt: string) => {
    if (isAnswerChecked) return;
    setSelectedAnswer(opt);
  };

  const handleJumbleWordClick = (word: string, fromConstructed: boolean) => {
    if (isAnswerChecked) return;
    if (fromConstructed) {
      setJumbleConstructed(prev => prev.filter((_, i) => i !== prev.indexOf(word)));
    } else {
      setJumbleConstructed(prev => [...prev, word]);
    }
  };

  const checkAnswer = () => {
    setIsAnswerChecked(true);
    let isCorrect = false;

    if (currentExercise.type === 'jumble') {
      const userConstructedStr = jumbleConstructed.join(' ').trim().toLowerCase();
      isCorrect = userConstructedStr === currentExercise.correctAnswer.toLowerCase();
    } else {
      isCorrect = selectedAnswer === currentExercise.correctAnswer;
    }

    if (isCorrect) {
      setScore(s => s + 1);
      speechService.playAudioChime('correct');
    } else {
      speechService.playAudioChime('error');
    }

    if (onAttempt) onAttempt(currentExercise.id, isCorrect);
  };

  const nextExercise = () => {
    setIsAnswerChecked(false);
    setSelectedAnswer(null);
    setJumbleConstructed([]);
    setCurrentIndex(i => (i + 1) % exercises.length);
  };

  const isCurrentCorrect = currentExercise.type === 'jumble' 
    ? jumbleConstructed.join(' ').trim().toLowerCase() === currentExercise.correctAnswer.toLowerCase()
    : selectedAnswer === currentExercise.correctAnswer;

  return (
    <div className="page page--narrow">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="kicker">Grammar lab</div>
          <h1 className="page-title">Sentence exercises</h1>
          <p className="page-lede">Word order, gaps and corrections. Read the rule after each answer.</p>
        </div>
        <div className="mono" style={{ textAlign: 'right', lineHeight: 1.8 }}>
          <div>Exercise {currentIndex + 1} of {exercises.length}</div>
          <div>{solvedIds.length} of {exercises.length} solved</div>
        </div>
      </div>

      <div style={{ border: '1px solid var(--ink)', padding: '28px 30px 26px', background: 'var(--paper-raised)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <span className="mono">
            {currentExercise.level} · {currentExercise.type}
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: solvedIds.includes(currentExercise.id) ? 'var(--green)' : 'var(--gold)' }}>
            {solvedIds.includes(currentExercise.id) ? 'solved' : '+25 XP'}
          </span>
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 500, lineHeight: 1.4, marginBottom: 26, maxWidth: '40ch' }}>
          {currentExercise.question}
        </h2>

        {currentExercise.type === 'jumble' && (
          <div style={{ marginBottom: 26 }}>
            <div style={{
              minHeight: 54,
              background: 'var(--paper)',
              border: '1px dashed var(--rule-strong)',
              padding: '10px 14px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 7,
              alignItems: 'center',
              marginBottom: 16
            }}>
              {jumbleConstructed.length === 0 ? (
                <span className="mono">Click the words below in order</span>
              ) : (
                jumbleConstructed.map((w, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleJumbleWordClick(w, true)}
                    style={{
                      background: 'var(--ink)',
                      color: 'var(--paper)',
                      border: '1px solid var(--ink)',
                      padding: '5px 11px',
                      borderRadius: 2,
                      fontFamily: 'var(--font-sans)',
                      fontWeight: 500,
                      fontSize: '0.9rem',
                      cursor: isAnswerChecked ? 'default' : 'pointer'
                    }}
                  >
                    {w}
                  </button>
                ))
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {currentExercise.jumbledWords?.map((w, idx) => {
                const countInConstructed = jumbleConstructed.filter(x => x === w).length;
                const countInOriginal = (currentExercise.jumbledWords || []).filter(x => x === w).length;
                const isUsed = countInConstructed >= countInOriginal;

                return (
                  <button
                    key={idx}
                    disabled={isUsed || isAnswerChecked}
                    onClick={() => handleJumbleWordClick(w, false)}
                    style={{
                      background: isUsed ? 'transparent' : 'var(--paper)',
                      color: isUsed ? 'var(--ink-4)' : 'var(--ink)',
                      border: '1px solid var(--rule-strong)',
                      padding: '7px 13px',
                      borderRadius: 2,
                      fontFamily: 'var(--font-sans)',
                      fontWeight: 500,
                      fontSize: '0.9rem',
                      cursor: isUsed || isAnswerChecked ? 'default' : 'pointer'
                    }}
                  >
                    {w}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(currentExercise.type === 'cloze' || currentExercise.type === 'correction') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 26 }}>
            {currentExercise.options?.map((opt, idx) => {
              const isSelected = selectedAnswer === opt;
              let bg = 'transparent';
              let border = 'var(--rule)';
              let color = 'var(--ink)';

              if (isAnswerChecked) {
                if (opt === currentExercise.correctAnswer) {
                  bg = 'var(--green-wash)';
                  border = 'var(--green)';
                  color = 'var(--green)';
                } else if (isSelected) {
                  bg = 'var(--accent-wash)';
                  border = 'var(--accent)';
                  color = 'var(--accent-ink)';
                }
              } else if (isSelected) {
                bg = 'var(--paper-2)';
                border = 'var(--ink)';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(opt)}
                  disabled={isAnswerChecked}
                  style={{
                    background: bg,
                    border: `1px solid ${border}`,
                    padding: '12px 16px',
                    borderRadius: 2,
                    color,
                    fontSize: '0.94rem',
                    textAlign: 'left',
                    cursor: isAnswerChecked ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12
                  }}
                >
                  <span>{opt}</span>
                  {isAnswerChecked && opt === currentExercise.correctAnswer && (
                    <CheckCircle2 size={16} color="var(--green)" aria-label="Correct answer" />
                  )}
                  {isAnswerChecked && isSelected && opt !== currentExercise.correctAnswer && (
                    <XCircle size={16} color="var(--accent)" aria-label="Your answer, incorrect" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {isAnswerChecked && (
          <div style={{ borderLeft: '2px solid ' + (isCurrentCorrect ? 'var(--green)' : 'var(--accent)'), padding: '2px 0 2px 14px', marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, color: isCurrentCorrect ? 'var(--green)' : 'var(--accent-ink)', marginBottom: 3 }}>
              {isCurrentCorrect ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
              <span>{isCurrentCorrect ? 'Correct' : 'Not quite'}</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)', fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>
              {currentExercise.explanation}
            </p>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--rule)', paddingTop: 18 }}>
          {!isAnswerChecked ? (
            <button
              onClick={checkAnswer}
              disabled={currentExercise.type === 'jumble' ? jumbleConstructed.length === 0 : !selectedAnswer}
              className="btn-primary"
              style={{ padding: '11px 26px' }}
            >
              Check answer
            </button>
          ) : (
            <button onClick={nextExercise} className="btn-primary" style={{ padding: '11px 26px' }}>
              Next exercise <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
