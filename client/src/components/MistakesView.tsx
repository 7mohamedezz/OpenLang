import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { IMistakeItem } from '../types';
import { fetchMistakes, getErrorMessage, resolveMistake } from '../services/api';
import { speechService } from '../services/speech';
import { LangText } from './LangText';

export const MistakesView: React.FC<{ language: string }> = ({ language }) => {
  const [mistakes, setMistakes] = useState<IMistakeItem[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unresolved' | 'resolved'>('unresolved');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    loadMistakes();
  }, [language]);

  const loadMistakes = async () => {
    setLoadError('');
    try {
      const data = await fetchMistakes(language);
      setMistakes(data);
    } catch (e) {
      console.error(e);
      setLoadError(getErrorMessage(e, 'Could not load your mistakes.'));
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await resolveMistake(id);
      speechService.playAudioChime('success');
      setMistakes(prev => prev.map(m => m._id === id ? { ...m, resolved: true } : m));
    } catch (e) {
      console.error(e);
    }
  };

  const filteredMistakes = mistakes.filter(m => {
    const matchesCat = filterCategory === 'all' || m.category === filterCategory;
    const matchesStatus = filterStatus === 'all' 
      ? true 
      : filterStatus === 'resolved' ? m.resolved : !m.resolved;
    return matchesCat && matchesStatus;
  });

  const unresolvedCount = mistakes.filter(m => !m.resolved).length;

  return (
    <div className="page page--narrow">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="kicker">Corrections</div>
          <h1 className="page-title">Your mistake log</h1>
          <p className="page-lede">
            Every correction from a chat or call, kept in one place. Mark one as mastered once you can use the rule without thinking.
          </p>
        </div>

        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', textAlign: 'right', color: unresolvedCount > 0 ? 'var(--accent-ink)' : 'var(--green)' }}>
          {unresolvedCount > 0 ? <>{unresolvedCount} to review</> : <>All clear</>}
        </div>
      </div>

      {loadError && (
        <div role="alert" style={{ marginTop: 16, padding: '10px 14px', borderLeft: '2px solid var(--accent)', background: 'var(--accent-wash)', color: 'var(--accent-ink)', fontSize: '0.86rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <span>Could not load your mistakes. {loadError}</span>
          <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={() => void loadMistakes()}>
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {['all', 'grammar', 'tense', 'preposition', 'vocabulary'].map(cat => {
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                aria-pressed={active}
                style={{
                  background: active ? 'var(--ink)' : 'transparent',
                  color: active ? 'var(--paper)' : 'var(--ink-3)',
                  border: '1px solid ' + (active ? 'var(--ink)' : 'var(--border-control)'),
                  borderRadius: 2,
                  padding: '4px 9px',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textTransform: 'capitalize'
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 14 }}>
          {(['unresolved', 'resolved', 'all'] as const).map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              aria-pressed={filterStatus === st}
              style={{
                background: 'transparent',
                border: 0,
                borderBottom: filterStatus === st ? '1px solid var(--ink)' : '1px solid transparent',
                color: filterStatus === st ? 'var(--ink)' : 'var(--ink-3)',
                padding: '3px 0',
                fontSize: '0.78rem',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {!loadError && (filteredMistakes.length === 0 ? (
        <div style={{ padding: '64px 0' }}>
          <ShieldCheck size={22} color="var(--green)" aria-hidden="true" />
          <h2 style={{ fontSize: '1.35rem', margin: '12px 0 6px' }}>Nothing to correct here</h2>
          <p style={{ color: 'var(--ink-2)', maxWidth: '52ch' }}>
            {filterStatus === 'unresolved'
              ? 'No open corrections. New ones appear as soon as you make them in a session.'
              : 'No corrections match this filter. Try a different category.'}
          </p>
        </div>
      ) : (
        <div>
          {filteredMistakes.map(m => (
            <article
              key={m._id}
              style={{
                padding: '20px 0',
                borderBottom: '1px solid var(--rule)',
                borderLeft: `2px solid ${m.resolved ? 'var(--green)' : 'var(--accent)'}`,
                paddingLeft: 16
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="mono" style={{ color: m.category === 'tense' ? 'var(--gold)' : 'var(--ink-3)' }}>
                    {m.category}
                  </span>
                  <span className="mono">from {m.contextMode}</span>
                </div>

                {!m.resolved ? (
                  <button
                    onClick={() => handleResolve(m._id)}
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  >
                    <CheckCircle2 size={13} /> Mark as mastered
                  </button>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--green)' }}>
                    <CheckCircle2 size={13} /> mastered
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <LangText lang={m.language || language} style={{ textDecoration: 'line-through', color: 'var(--ink-3)', fontSize: '0.94rem' }}>
                  {m.originalText}
                </LangText>
                <ArrowRight size={13} color="var(--accent)" aria-label="becomes" />
                <LangText lang={m.language || language} style={{ color: 'var(--ink)', fontWeight: 600, fontSize: '0.94rem' }}>
                  {m.correctedText}
                </LangText>
              </div>

              <p style={{ fontSize: '0.86rem', color: 'var(--ink-2)', fontFamily: 'var(--font-display)', fontStyle: 'italic', maxWidth: '68ch' }}>
                {m.explanation}
              </p>
            </article>
          ))}
        </div>
      ))}
    </div>
  );
};
