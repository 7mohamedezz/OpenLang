import React, { useState } from 'react';
import { 
  GraduationCap, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  ArrowRight, 
  Sparkles, 
  RefreshCw 
} from 'lucide-react';
import { ISentenceExercise, CEFR } from '../types';
import { speechService } from '../services/speech';

interface SentenceMasterViewProps {
  exercises: ISentenceExercise[];
  currentLevel: CEFR;
  onExerciseCompleted?: (xp: number) => void;
}

export const SentenceMasterView: React.FC<SentenceMasterViewProps> = ({
  exercises,
  currentLevel,
  onExerciseCompleted
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [jumbleConstructed, setJumbleConstructed] = useState<string[]>([]);
  const [score, setScore] = useState(0);

  const currentExercise = exercises[currentIndex] || exercises[0];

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
      if (onExerciseCompleted) onExerciseCompleted(25);
    } else {
      speechService.playAudioChime('error');
    }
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
    <div style={{ maxWidth: 850, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
            Grammar Lab & Sentence Master
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Strengthen syntax, eliminate common ESL errors, and master native sentence rhythm.
          </p>
        </div>

        <div style={{
          background: 'rgba(99, 102, 241, 0.15)',
          padding: '8px 16px',
          borderRadius: 12,
          border: '1px solid rgba(99, 102, 241, 0.3)',
          color: '#a5b4fc',
          fontWeight: 700
        }}>
          Exercise {currentIndex + 1} of {exercises.length}
        </div>
      </div>

      {/* Main Exercise Card */}
      <div className="glass-panel" style={{ padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <span className="badge-level" style={{ background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
            CEFR {currentExercise.level} • {currentExercise.type.toUpperCase()}
          </span>
          <span style={{ fontSize: '0.85rem', color: '#fbbf24', fontWeight: 700 }}>
            +25 XP
          </span>
        </div>

        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: 24, lineHeight: 1.5 }}>
          {currentExercise.question}
        </h3>

        {/* 1. Jumble Type */}
        {currentExercise.type === 'jumble' && (
          <div style={{ marginBottom: 24 }}>
            {/* User Construction Box */}
            <div style={{
              minHeight: 56,
              background: 'rgba(15, 23, 42, 0.8)',
              border: '2px dashed var(--border-subtle)',
              borderRadius: 12,
              padding: '12px 16px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
              marginBottom: 16
            }}>
              {jumbleConstructed.length === 0 ? (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Click words below in correct order...
                </span>
              ) : (
                jumbleConstructed.map((w, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleJumbleWordClick(w, true)}
                    style={{
                      background: '#6366f1',
                      color: '#ffffff',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: 8,
                      fontWeight: 600,
                      cursor: isAnswerChecked ? 'default' : 'pointer'
                    }}
                  >
                    {w}
                  </button>
                ))
              )}
            </div>

            {/* Word bank */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
                      background: isUsed ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.1)',
                      color: isUsed ? 'var(--text-muted)' : '#ffffff',
                      border: '1px solid var(--border-subtle)',
                      padding: '8px 14px',
                      borderRadius: 8,
                      fontWeight: 600,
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

        {/* 2. Cloze / Multiple Choice Type */}
        {(currentExercise.type === 'cloze' || currentExercise.type === 'correction') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {currentExercise.options?.map((opt, idx) => {
              const isSelected = selectedAnswer === opt;
              let btnBg = 'rgba(255, 255, 255, 0.04)';
              let borderCol = 'var(--border-subtle)';

              if (isAnswerChecked) {
                if (opt === currentExercise.correctAnswer) {
                  btnBg = 'rgba(16, 185, 129, 0.2)';
                  borderCol = '#10b981';
                } else if (isSelected) {
                  btnBg = 'rgba(239, 68, 68, 0.2)';
                  borderCol = '#ef4444';
                }
              } else if (isSelected) {
                btnBg = 'rgba(99, 102, 241, 0.25)';
                borderCol = '#6366f1';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(opt)}
                  disabled={isAnswerChecked}
                  style={{
                    background: btnBg,
                    border: `1px solid ${borderCol}`,
                    padding: '14px 18px',
                    borderRadius: 12,
                    color: '#ffffff',
                    fontSize: '0.95rem',
                    textAlign: 'left',
                    cursor: isAnswerChecked ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{opt}</span>
                  {isAnswerChecked && opt === currentExercise.correctAnswer && (
                    <CheckCircle2 size={18} color="#10b981" />
                  )}
                  {isAnswerChecked && isSelected && opt !== currentExercise.correctAnswer && (
                    <XCircle size={18} color="#ef4444" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Feedback & Explanation Card */}
        {isAnswerChecked && (
          <div style={{
            background: isCurrentCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${isCurrentCorrect ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 20
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: isCurrentCorrect ? '#4ade80' : '#f87171', marginBottom: 4 }}>
              {isCurrentCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
              <span>{isCurrentCorrect ? 'Excellent! Correct formulation.' : 'Not quite. Here is the rule:'}</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>
              {currentExercise.explanation}
            </p>
          </div>
        )}

        {/* Action Controls */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          {!isAnswerChecked ? (
            <button
              onClick={checkAnswer}
              disabled={
                currentExercise.type === 'jumble' 
                  ? jumbleConstructed.length === 0 
                  : !selectedAnswer
              }
              className="btn-primary"
              style={{
                padding: '12px 28px',
                opacity: (currentExercise.type === 'jumble' ? jumbleConstructed.length === 0 : !selectedAnswer) ? 0.5 : 1
              }}
            >
              Check Answer
            </button>
          ) : (
            <button
              onClick={nextExercise}
              className="btn-primary"
              style={{ padding: '12px 28px', background: 'linear-gradient(135deg, #10b981, #059669)' }}
            >
              Next Exercise <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
