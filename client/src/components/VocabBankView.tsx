import React, { useState, useEffect } from 'react';
import { 
  Bookmark, 
  Volume2, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  Search,
  Repeat
} from 'lucide-react';
import { IVocabItem, CEFR } from '../types';
import { fetchVocabBank, addVocab, updateVocabMastery, deleteVocab } from '../services/api';
import { speechService } from '../services/speech';

interface VocabBankViewProps {
  currentLevel: CEFR;
  language: string;
  onRefreshProgress?: () => void;
  onReviewUpdated?: () => void;
  onOpenReview?: () => void;
}

export const VocabBankView: React.FC<VocabBankViewProps> = ({
  currentLevel,
  language,
  onRefreshProgress,
  onReviewUpdated,
  onOpenReview
}) => {
  const [items, setItems] = useState<IVocabItem[]>([]);
  const [savedDueCount, setSavedDueCount] = useState(0);
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newDef, setNewDef] = useState('');
  const [newEx, setNewEx] = useState('');

  const loadVocab = async () => {
    try {
      const data = await fetchVocabBank(language);
      setItems(data.items);
      setSavedDueCount(data.dueCount);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    void loadVocab();
  }, [language]);

  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  const handleUpdateMastery = async (id: string, current: 'learning' | 'reviewing' | 'mastered') => {
    const nextMap: Record<string, 'learning' | 'reviewing' | 'mastered'> = {
      learning: 'reviewing',
      reviewing: 'mastered',
      mastered: 'learning'
    };
    const next = nextMap[current];
    try {
      await updateVocabMastery(id, next);
      setItems(prev => prev.map(i => i._id === id ? { ...i, masteryLevel: next } : i));
      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    const target = items.find(i => i._id === id);
    try {
      await deleteVocab(id);
      setItems(prev => prev.filter(i => i._id !== id));
      if (target?.isDue) {
        setSavedDueCount(prev => Math.max(0, prev - 1));
      }
      if (onReviewUpdated) onReviewUpdated();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newDef.trim()) return;

    try {
      const item = await addVocab({
        language,
        word: newWord.trim(),
        definition: newDef.trim(),
        exampleSentence: newEx.trim(),
        cefrLevel: currentLevel
      });
      const alreadyExisted = items.some(i => i._id === item._id);
      setItems(prev => (
        alreadyExisted ? prev.map(i => i._id === item._id ? item : i) : [item, ...prev]
      ));
      if (!alreadyExisted && item.isDue) {
        setSavedDueCount(prev => prev + 1);
      }
      setNewWord('');
      setNewDef('');
      setNewEx('');
      setShowAddModal(false);
      if (onReviewUpdated) onReviewUpdated();
      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesLevel = filterLevel === 'all' || item.cefrLevel === filterLevel;
    const matchesSearch = item.word.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.definition.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const masteryStyle = (level: string) => {
    if (level === 'mastered') return { color: 'var(--green)', borderColor: 'var(--green)' };
    if (level === 'reviewing') return { color: 'var(--blue)', borderColor: 'var(--blue)' };
    return { color: 'var(--gold)', borderColor: 'var(--gold)' };
  };

  return (
    <div className="page">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="kicker">
            Vocabulary{items.length > 0 ? ` · ${savedDueCount} ${savedDueCount === 1 ? 'word' : 'words'} due for review` : ''}
          </div>
          <h1 className="page-title">Your word list</h1>
          <p className="page-lede">
            Words you saved while talking, plus anything you add yourself. Every saved word is scheduled for spaced repetition in Review, and you can override its mastery stage anytime.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {onOpenReview && (
            <button type="button" onClick={onOpenReview} className="btn-secondary">
              <Repeat size={15} aria-hidden="true" />
              Practice due words{savedDueCount > 0 ? ` (${savedDueCount})` : ''}
            </button>
          )}
          <button type="button" onClick={() => setShowAddModal(true)} className="btn-primary">
            <Plus size={16} aria-hidden="true" /> Add a word
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', paddingBottom: 18, borderBottom: '1px solid var(--ink)', marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220, borderBottom: '1px solid var(--rule-strong)', paddingBottom: 4 }}>
          <Search size={15} color="var(--ink-3)" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search a word or meaning"
            aria-label="Search vocabulary"
            style={{ background: 'transparent', border: 0, padding: 0, width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="mono">
            {filteredItems.length} of {items.length} {items.length === 1 ? 'word' : 'words'}
          </span>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(lvl => {
              const active = filterLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setFilterLevel(lvl)}
                  aria-pressed={active}
                  style={{
                    background: active ? 'var(--ink)' : 'transparent',
                    color: active ? 'var(--paper)' : 'var(--ink-3)',
                    border: '1px solid ' + (active ? 'var(--ink)' : 'var(--rule)'),
                    borderRadius: 2,
                    padding: '4px 9px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  {lvl === 'all' ? 'All' : lvl}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div style={{ padding: '64px 0', textAlign: 'left', borderBottom: '1px solid var(--rule)' }}>
          <Bookmark size={22} color="var(--ink-4)" aria-hidden="true" />
          <h2 style={{ fontSize: '1.35rem', margin: '12px 0 6px' }}>Nothing here yet</h2>
          <p style={{ color: 'var(--ink-2)', maxWidth: '52ch' }}>
            Save a word from a chat, or add one now. Words you keep will show up here with their level and example.
          </p>
          <button onClick={() => setShowAddModal(true)} className="btn-secondary" style={{ marginTop: 16 }}>
            <Plus size={15} /> Add your first word
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))', borderLeft: '1px solid var(--rule)' }}>
          {filteredItems.map(item => (
            <article
              key={item._id}
              style={{
                padding: '20px 22px',
                borderRight: '1px solid var(--rule)',
                borderBottom: '1px solid var(--rule)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 190
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 600 }}>
                      {item.word}
                    </h2>
                    <button
                      onClick={() => speechService.speak(item.word)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--ink-3)', cursor: 'pointer', padding: 1 }}
                      aria-label={`Hear ${item.word}`}
                    >
                      <Volume2 size={14} />
                    </button>
                  </div>
                  <span className="badge-level" style={{ color: 'var(--ink-3)' }}>{item.cefrLevel}</span>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)', marginBottom: 8 }}>
                  {item.definition}
                </p>

                {item.exampleSentence && (
                  <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.88rem', color: 'var(--ink-3)', borderLeft: '1px solid var(--rule-strong)', paddingLeft: 9 }}>
                    {item.exampleSentence}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 12, borderTop: '1px solid var(--rule)' }}>
                <button
                  onClick={() => handleUpdateMastery(item._id, item.masteryLevel)}
                  style={{
                    background: 'transparent',
                    border: '1px solid ' + masteryStyle(item.masteryLevel).borderColor,
                    color: masteryStyle(item.masteryLevel).color,
                    padding: '3px 9px',
                    borderRadius: 2,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                  title="Move to the next stage"
                >
                  <CheckCircle2 size={11} />
                  {item.masteryLevel}
                </button>

                <button
                  onClick={() => handleDelete(item._id)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--ink-4)', cursor: 'pointer', padding: 2 }}
                  aria-label={`Delete ${item.word}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add word */}
      {showAddModal && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowAddModal(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(25, 28, 25, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="add-word-title" style={{ width: '100%', maxWidth: 460, padding: 28, background: 'var(--paper)', border: '1px solid var(--ink)' }}>
            <h2 id="add-word-title" style={{ fontSize: '1.4rem', marginBottom: 4 }}>Add a word</h2>
            <p className="mono" style={{ marginBottom: 18 }}>Saved at level {currentLevel}</p>

            <form onSubmit={handleAddNew}>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="new-word" className="mono" style={{ display: 'block', marginBottom: 5 }}>
                  Word or phrase
                </label>
                <input
                  id="new-word"
                  type="text"
                  required
                  autoFocus
                  value={newWord}
                  onChange={e => setNewWord(e.target.value)}
                  placeholder="ephemeral"
                  style={{ width: '100%', padding: '10px 12px' }}
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label htmlFor="new-def" className="mono" style={{ display: 'block', marginBottom: 5 }}>
                  Meaning
                </label>
                <input
                  id="new-def"
                  type="text"
                  required
                  value={newDef}
                  onChange={e => setNewDef(e.target.value)}
                  placeholder="lasting for a very short time"
                  style={{ width: '100%', padding: '10px 12px' }}
                />
              </div>

              <div style={{ marginBottom: 22 }}>
                <label htmlFor="new-ex" className="mono" style={{ display: 'block', marginBottom: 5 }}>
                  Example sentence
                </label>
                <input
                  id="new-ex"
                  type="text"
                  value={newEx}
                  onChange={e => setNewEx(e.target.value)}
                  placeholder="Fashions are ephemeral; style endures."
                  style={{ width: '100%', padding: '10px 12px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save word
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
