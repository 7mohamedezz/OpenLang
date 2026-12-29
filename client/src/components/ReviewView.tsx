import React, { useEffect, useState } from 'react';
import { ArrowRight, Volume2, RotateCcw, CheckCircle2 } from 'lucide-react';
import { IEnrollment, IReviewItem } from '../types';
import { fetchReview, recordAttempt } from '../services/api';
import { speechService } from '../services/speech';
import { LangText } from './LangText';

interface ReviewViewProps {
  language: string;
  nativeLanguage: string;
  onProgress: (progress: IEnrollment) => void;
  onDueChange: (dueCount: number) => void;
  onGoToRoadmap: () => void;
  onGoToVocab?: () => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  language,
  nativeLanguage,
  onProgress,
  onDueChange,
  onGoToRoadmap,
  onGoToVocab
}) => {
  const [items, setItems] = useState<IReviewItem[]>([]);
  const [dueTotal, setDueTotal] = useState(0);
  const [trackedCount, setTrackedCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [grading, setGrading] = useState(false);
  const [goodCount, setGoodCount] = useState(0);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReview(language);
      setItems(data.items);
      setDueTotal(data.dueCount);
      setTrackedCount(data.trackedCount);
      setIndex(0);
      setGoodCount(0);
      setRevealed(false);
      onDueChange(data.dueCount);
    } catch (e: any) {
      setError(e.message || 'Could not load the review queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [language]);

  const current = items[index];

  const grade = async (correct: boolean) => {
    if (!current || grading) return;
    setGrading(true);
    try {
      const result = await recordAttempt({ language, kind: 'vocab', itemId: current.itemId, correct });
      onProgress(result.progress);
      if (correct) setGoodCount(count => count + 1);
      const remaining = index + 1;
      setIndex(remaining);
      setRevealed(false);
      onDueChange(Math.max(0, dueTotal - remaining));
      speechService.playAudioChime(correct ? 'correct' : 'click');
    } catch (e: any) {
      setError(e.message || 'Could not save this review.');
    } finally {
      setGrading(false);
    }
  };

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      if (!revealed && (event.code === 'Space' || event.key === 'Enter')) {
        event.preventDefault();
        setRevealed(true);
      } else if (revealed && !grading) {
        if (event.key === '1') {
          event.preventDefault();
          void grade(false);
        } else if (event.key === '2' || event.key === 'Enter') {
          event.preventDefault();
          void grade(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, revealed, grading]);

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
    const remainingDue = Math.max(0, dueTotal - items.length);
    return (
      <div className="page page--narrow">
        <div className="page-head">
          <div>
            <div className="kicker">Review{trackedCount > 0 ? ` · ${trackedCount} ${trackedCount === 1 ? 'word' : 'words'} in memory` : ''}</div>
            <h1 className="page-title">{remainingDue > 0 ? 'Batch complete' : 'Nothing due'}</h1>
            <p className="page-lede">
              {items.length > 0 && remainingDue > 0
                ? `You cleared ${items.length} ${items.length === 1 ? 'card' : 'cards'} (${goodCount} recalled). ${remainingDue} more ${remainingDue === 1 ? 'word is' : 'words are'} still due.`
                : items.length > 0
                  ? `You cleared ${items.length} ${items.length === 1 ? 'card' : 'cards'} (${goodCount} recalled). Come back when more words are due.`
                  : trackedCount > 0
                    ? 'All tracked words are scheduled for later. Your tutor still remembers them during conversations.'
                    : 'Add words from a lesson’s vocabulary step, save them during AI chats, or add custom words in your vocabulary bank to practise them here.'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {remainingDue > 0 ? (
            <button type="button" className="btn-primary" onClick={load}>
              Review next batch <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={onGoToRoadmap}>
              Go to lessons <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
          {onGoToVocab && (
            <button type="button" className="btn-secondary" onClick={onGoToVocab}>
              Open vocabulary bank
            </button>
          )}
        </div>
      </div>
    );
  }

  const translation = current.translations?.[nativeLanguage] || current.translation;
  const strengthPct = Math.round((current.strength ?? 0) * 100);
  const memoryLabel = !current.attempts
    ? 'New'
    : strengthPct >= 75
      ? 'Strong memory'
      : strengthPct >= 40
        ? 'Familiar'
        : 'Building memory';

  return (
    <div className="page page--narrow">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <div className="kicker">
            Review · {index + 1} of {items.length}{current.source === 'saved' ? ' · Saved word' : ''}{trackedCount > 0 ? ` · ${trackedCount} in memory` : ''}
          </div>
          <LangText as="h1" lang={language} className="page-title">{current.term}</LangText>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
            <span className="badge-level" style={{ color: strengthPct >= 75 ? 'var(--green)' : strengthPct >= 40 ? 'var(--blue)' : 'var(--gold)' }}>
              {memoryLabel} · {strengthPct}%
            </span>
            {typeof current.attempts === 'number' && current.attempts > 0 && (
              <span className="mono">
                {current.correct ?? 0}/{current.attempts} recalled
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => speechService.speak(current.term)}
          aria-label={`Pronounce ${current.term}`}
          style={{ padding: '8px 13px', fontSize: '0.84rem' }}
        >
          <Volume2 size={16} aria-hidden="true" /> Pronounce
        </button>
      </div>

      <div className="meter" style={{ marginBottom: 26 }}>
        <span style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      {revealed ? (
        <div className="glass-panel" style={{ padding: '22px 24px' }}>
          {translation && <LangText as="p" lang={nativeLanguage} style={{ fontSize: '1.1rem', marginBottom: 8 }}>{translation}</LangText>}
          {current.definition && (
            <p style={{ color: 'var(--ink-2)', lineHeight: 1.6, marginBottom: 10 }}>{current.definition}</p>
          )}
          {current.example && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <LangText as="p" lang={language} style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--ink-2)', flex: 1 }}>
                “{current.example}”
              </LangText>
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

          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn-secondary" onClick={() => grade(false)} disabled={grading}>
              <RotateCcw size={15} aria-hidden="true" /> Again <span className="kbd-hint">1</span>
            </button>
            <button type="button" className="btn-primary" onClick={() => grade(true)} disabled={grading}>
              <CheckCircle2 size={15} aria-hidden="true" /> Good <span className="kbd-hint" style={{ background: 'rgba(255,255,255,0.16)', color: 'inherit', borderColor: 'rgba(255,255,255,0.3)' }}>2</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '34px 24px', textAlign: 'center' }}>
          <p style={{ color: 'var(--ink-2)', marginBottom: 18 }}>Say the meaning out loud, then check.</p>
          <button type="button" className="btn-primary" onClick={() => setRevealed(true)}>
            Show answer <span className="kbd-hint" style={{ background: 'rgba(255,255,255,0.16)', color: 'inherit', borderColor: 'rgba(255,255,255,0.3)' }}>Space</span>
          </button>
        </div>
      )}
    </div>
  );
};
