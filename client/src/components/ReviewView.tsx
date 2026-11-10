import React, { useEffect, useState } from 'react';
import { ArrowRight, Volume2, RotateCcw, CheckCircle2 } from 'lucide-react';
import { IEnrollment, IReviewItem } from '../types';
import { fetchReview, recordAttempt } from '../services/api';
import { speechService } from '../services/speech';

interface ReviewViewProps {
  language: string;
  nativeLanguage: string;
  onProgress: (progress: IEnrollment) => void;
  onDueChange: (dueCount: number) => void;
  onGoToRoadmap: () => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  language,
  nativeLanguage,
  onProgress,
  onDueChange,
  onGoToRoadmap
}) => {
  const [items, setItems] = useState<IReviewItem[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [grading, setGrading] = useState(false);

  useEffect(() => {
    void load();
  }, [language]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReview(language);
      setItems(data.items);
      setIndex(0);
      setRevealed(false);
      onDueChange(data.dueCount);
    } catch (e: any) {
      setError(e.message || 'Could not load the review queue.');
    } finally {
      setLoading(false);
    }
  };

  const current = items[index];

  const grade = async (correct: boolean) => {
    if (!current || grading) return;
    setGrading(true);
    try {
      const result = await recordAttempt({ language, kind: 'vocab', itemId: current.itemId, correct });
      onProgress(result.progress);
      const remaining = index + 1;
      setIndex(remaining);
      setRevealed(false);
      onDueChange(Math.max(0, items.length - remaining));
      speechService.playAudioChime(correct ? 'correct' : 'click');
    } catch (e: any) {
      setError(e.message || 'Could not save this review.');
    } finally {
      setGrading(false);
    }
  };

  if (loading) {
    return <div className="page page--narrow" style={{ color: 'var(--ink-3)' }}>Loading review queue…</div>;
  }

  if (error) {
    return (
      <div className="page page--narrow">
        <p style={{ color: 'var(--ink-2)' }}>{error}</p>
        <button type="button" className="btn-secondary" onClick={load}>Try again</button>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="page page--narrow">
        <div className="page-head">
          <div>
            <div className="kicker">Review</div>
            <h1 className="page-title">Nothing due</h1>
            <p className="page-lede">
              {items.length > 0
                ? 'You cleared the queue. Come back when more words are due.'
                : 'Add words to review from a lesson’s vocabulary step, then practise them here.'}
            </p>
          </div>
        </div>
        <button type="button" className="btn-primary" onClick={onGoToRoadmap}>
          Go to lessons <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const translation = current.translations?.[nativeLanguage];

  return (
    <div className="page page--narrow">
      <div className="page-head">
        <div style={{ flex: 1 }}>
          <div className="kicker">Review · {index + 1} of {items.length}</div>
          <h1 className="page-title">{current.term}</h1>
        </div>
        <button
          type="button"
          onClick={() => speechService.speak(current.term)}
          aria-label={`Listen to ${current.term}`}
          style={{
            background: 'var(--paper-2)',
            border: '1px solid var(--rule)',
            borderRadius: 4,
            padding: '8px 12px',
            cursor: 'pointer',
            color: 'var(--blue)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.85rem'
          }}
        >
          <Volume2 size={18} /> Pronounce
        </button>
      </div>

      <div className="meter" style={{ marginBottom: 26 }}>
        <span style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      {revealed ? (
        <div className="glass-panel" style={{ padding: '22px 24px' }}>
          {translation && <p style={{ fontSize: '1.1rem', marginBottom: 8 }}>{translation}</p>}
          {current.definition && (
            <p style={{ color: 'var(--ink-2)', lineHeight: 1.6, marginBottom: 10 }}>{current.definition}</p>
          )}
          {current.example && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--ink-2)', flex: 1 }}>
                “{current.example}”
              </p>
              <button
                type="button"
                onClick={() => speechService.speak(current.example!)}
                aria-label="Listen to the example"
                style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--ink-3)' }}
              >
                <Volume2 size={14} />
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={() => grade(false)} disabled={grading}>
              <RotateCcw size={15} aria-hidden="true" /> Again
            </button>
            <button type="button" className="btn-primary" onClick={() => grade(true)} disabled={grading}>
              <CheckCircle2 size={15} aria-hidden="true" /> Good
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '34px 24px', textAlign: 'center' }}>
          <p style={{ color: 'var(--ink-2)', marginBottom: 18 }}>Say the meaning out loud, then check.</p>
          <button type="button" className="btn-primary" onClick={() => setRevealed(true)}>
            Show answer
          </button>
        </div>
      )}
    </div>
  );
};
