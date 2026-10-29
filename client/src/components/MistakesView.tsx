import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  Filter, 
  BookOpen, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { IMistakeItem } from '../types';
import { fetchMistakes, resolveMistake } from '../services/api';
import { speechService } from '../services/speech';

export const MistakesView: React.FC = () => {
  const [mistakes, setMistakes] = useState<IMistakeItem[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unresolved' | 'resolved'>('unresolved');

  useEffect(() => {
    loadMistakes();
  }, []);

  const loadMistakes = async () => {
    try {
      const data = await fetchMistakes();
      setMistakes(data);
    } catch (e) {
      console.error(e);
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
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 20px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
            Grammar Mistake Tracker
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Every mistake you make during voice or text sessions is captured here with targeted explanations to eliminate recurring errors.
          </p>
        </div>

        <div style={{
          background: unresolvedCount > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          padding: '8px 16px',
          borderRadius: 12,
          border: `1px solid ${unresolvedCount > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
          color: unresolvedCount > 0 ? '#f87171' : '#4ade80',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}>
          {unresolvedCount > 0 ? <AlertCircle size={18} /> : <ShieldCheck size={18} />}
          <span>{unresolvedCount} Points to Review</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="glass-panel" style={{ padding: '14px 20px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all', 'grammar', 'tense', 'preposition', 'vocabulary'].map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              style={{
                background: filterCategory === cat ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                color: filterCategory === cat ? '#ffffff' : 'var(--text-secondary)',
                border: filterCategory === cat ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {(['unresolved', 'resolved', 'all'] as const).map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              style={{
                background: filterStatus === st ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                color: filterStatus === st ? '#ffffff' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 6,
                padding: '4px 10px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Mistakes List */}
      {filteredMistakes.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ShieldCheck size={40} color="#10b981" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ color: '#ffffff', marginBottom: 6 }}>No errors in this filter</h3>
          <p style={{ fontSize: '0.85rem' }}>Either you haven't made any mistakes yet or all items are resolved. Keep speaking!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredMistakes.map(m => (
            <div
              key={m._id}
              className="glass-panel"
              style={{
                padding: '20px 24px',
                borderLeft: m.resolved ? '4px solid #10b981' : '4px solid #ef4444'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="badge-level" style={{
                    background: m.category === 'tense' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                    color: m.category === 'tense' ? '#fbbf24' : '#818cf8'
                  }}>
                    {m.category.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Mode: {m.contextMode}
                  </span>
                </div>

                {!m.resolved ? (
                  <button
                    onClick={() => handleResolve(m._id)}
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#34d399' }}
                  >
                    <CheckCircle2 size={14} /> Mark as Mastered
                  </button>
                ) : (
                  <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700 }}>
                    <CheckCircle2 size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} /> MASTERED
                  </span>
                )}
              </div>

              {/* Comparison */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                <div style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  padding: '6px 12px',
                  borderRadius: 8,
                  color: '#fca5a5',
                  textDecoration: 'line-through',
                  fontSize: '0.9rem'
                }}>
                  "{m.originalText}"
                </div>
                <ArrowRight size={16} color="var(--text-muted)" />
                <div style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  padding: '6px 12px',
                  borderRadius: 8,
                  color: '#86efac',
                  fontWeight: 600,
                  fontSize: '0.9rem'
                }}>
                  "{m.correctedText}"
                </div>
              </div>

              {/* Rule Explanation */}
              <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                {m.explanation}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
