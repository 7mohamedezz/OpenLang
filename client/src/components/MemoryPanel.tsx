import React, { useEffect, useState } from 'react';
import { Brain, Plus, Trash2, MessageSquare, BookOpen, AlertCircle, RotateCcw } from 'lucide-react';
import { ILearnerMemorySummary, IThreadSummary, ThreadMode } from '../types';
import { addMemoryNote, clearThread, deleteMemoryNote, fetchMemory } from '../services/api';

interface MemoryPanelProps {
  language: string;
}

const MODE_LABELS: Record<ThreadMode, string> = {
  chat: 'Chat',
  lesson: 'Lesson chat',
  roleplay: 'Roleplay',
  characters: 'Characters',
  debates: 'Debates'
};

export const MemoryPanel: React.FC<MemoryPanelProps> = ({ language }) => {
  const [memory, setMemory] = useState<ILearnerMemorySummary | null>(null);
  const [threads, setThreads] = useState<IThreadSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMemory(language);
      setMemory(data.memory);
      setThreads(data.threads);
    } catch (e: any) {
      setError(e?.message || 'Could not load learner memory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [language]);

  const handleAddNote = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const created = await addMemoryNote(language, trimmed);
      setNoteInput('');
      setMemory(prev => prev ? { ...prev, notes: [created, ...prev.notes] } : prev);
    } catch (e: any) {
      setError(e?.message || 'Could not save memory note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteMemoryNote(id);
      setMemory(prev => prev ? { ...prev, notes: prev.notes.filter(n => n._id !== id) } : prev);
    } catch (e: any) {
      setError(e?.message || 'Could not delete memory note.');
    }
  };

  const handleClearThread = async (mode?: ThreadMode, contextId?: string) => {
    try {
      await clearThread(language, mode, contextId);
      if (!mode) {
        setThreads([]);
      } else {
        setThreads(prev => prev.filter(t => !(t.mode === mode && (!contextId || t.contextId === contextId))));
      }
    } catch (e: any) {
      setError(e?.message || 'Could not clear saved conversation.');
    }
  };

  if (loading) {
    return <div className="glass-panel" style={{ padding: 24, color: 'var(--ink-3)' }}>Loading learner memory…</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {error && (
        <div role="alert" style={{ padding: '10px 14px', borderLeft: '2px solid var(--accent)', background: 'var(--accent-wash)', color: 'var(--accent-ink)', fontSize: '0.86rem' }}>
          {error}
        </div>
      )}

      {/* Personal Memory Notes */}
      <div className="glass-panel" style={{ padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Brain size={20} color="var(--accent)" />
          <h2 style={{ fontSize: '1.22rem', fontWeight: 600 }}>Tutor memory notes</h2>
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)', marginBottom: 18, maxWidth: '64ch' }}>
          Facts, goals, or preferences your tutor remembers across Chat, Roleplay, Characters, and Debates.
        </p>

        <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
          <input
            type="text"
            value={noteInput}
            onChange={e => setNoteInput(e.target.value)}
            maxLength={240}
            placeholder="e.g., I'm a software engineer preparing for English interviews…"
            aria-label="Add a memory note"
            style={{ flex: '1 1 280px', padding: '10px 14px' }}
          />
          <button type="submit" className="btn-primary" disabled={!noteInput.trim() || saving}>
            <Plus size={15} aria-hidden="true" /> Remember
          </button>
        </form>

        {memory?.notes.length ? (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {memory.notes.map(item => (
              <li
                key={item._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  border: '1px solid var(--rule)',
                  background: 'var(--paper-raised)'
                }}
              >
                <span style={{ fontSize: '0.9rem', color: 'var(--ink)' }}>{item.note}</span>
                <button
                  type="button"
                  onClick={() => void handleDeleteNote(item._id)}
                  aria-label={`Forget "${item.note}"`}
                  style={{ background: 'transparent', border: 0, color: 'var(--ink-3)', cursor: 'pointer', padding: 4 }}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mono">No personal notes saved yet.</p>
        )}
      </div>

      {/* Automatic Learning Memory (Review + Mistakes) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 20 }}>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <BookOpen size={18} color="var(--blue)" />
            <h3 style={{ fontSize: '1.08rem', fontWeight: 600 }}>Active review &amp; vocab</h3>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-3)', marginBottom: 14 }}>
            Your tutor weaves these words into conversations so you practise them in context.
          </p>
          {(memory?.weakReviewWords.length || memory?.learningVocab.length) ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {memory?.weakReviewWords.map(w => (
                <span key={w.itemId} className="chip">
                  <strong>{w.term}</strong>
                  <span className="mono" style={{ fontSize: '0.64rem' }}>{Math.round(w.strength * 100)}%</span>
                </span>
              ))}
              {memory?.learningVocab.map(v => (
                <span key={v.word} className="chip">
                  <strong>{v.word}</strong>
                  <span className="mono" style={{ fontSize: '0.64rem' }}>{v.cefrLevel}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mono">Add words in Lessons or Vocabulary to build active word memory.</p>
          )}
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <AlertCircle size={18} color="var(--accent)" />
            <h3 style={{ fontSize: '1.08rem', fontWeight: 600 }}>Mistakes being watched</h3>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-3)', marginBottom: 14 }}>
            Unresolved corrections from past sessions that your tutor keeps an eye on.
          </p>
          {memory?.recentMistakes.length ? (
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {memory.recentMistakes.map((m, idx) => (
                <li key={idx} style={{ fontSize: '0.84rem', borderLeft: '2px solid var(--accent)', paddingLeft: 10 }}>
                  <span style={{ textDecoration: 'line-through', color: 'var(--ink-3)' }}>{m.originalText}</span>
                  {' → '}
                  <strong style={{ color: 'var(--ink)' }}>{m.correctedText}</strong>
                  <span className="mono" style={{ marginLeft: 8, fontSize: '0.64rem' }}>{m.category}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mono">No unresolved mistakes right now.</p>
          )}
        </div>
      </div>

      {/* Saved Conversations */}
      <div className="glass-panel" style={{ padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={18} color="var(--green)" />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Saved conversations ({threads.length})</h2>
          </div>
          {threads.length > 0 && (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '5px 12px', fontSize: '0.78rem' }}
              onClick={() => void handleClearThread()}
            >
              <RotateCcw size={13} aria-hidden="true" /> Clear all history
            </button>
          )}
        </div>

        {threads.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {threads.map(t => (
              <div
                key={`${t.mode}:${t.contextId}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  border: '1px solid var(--rule)',
                  background: 'var(--paper-raised)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge-level" style={{ color: 'var(--blue)' }}>{MODE_LABELS[t.mode] || t.mode}</span>
                    <span className="mono">{t.contextId === 'free' ? 'Free conversation' : t.contextId}</span>
                    <span className="mono">· {t.messageCount} {t.messageCount === 1 ? 'message' : 'messages'}</span>
                  </div>
                  {t.lastMessage && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--ink-2)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.lastMessage}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleClearThread(t.mode, t.contextId)}
                  aria-label={`Clear ${t.mode} conversation`}
                  style={{ background: 'transparent', border: 0, color: 'var(--ink-3)', cursor: 'pointer', padding: 4, flexShrink: 0 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mono">No saved conversations yet. Your Chat, Roleplay, Characters, and Debates threads save automatically.</p>
        )}
      </div>
    </div>
  );
};
