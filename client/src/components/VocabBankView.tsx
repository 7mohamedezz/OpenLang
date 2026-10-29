import React, { useState, useEffect } from 'react';
import { 
  Bookmark, 
  Volume2, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  Search, 
  Sparkles,
  Layers
} from 'lucide-react';
import { IVocabItem, CEFR } from '../types';
import { fetchVocab, addVocab, updateVocabMastery, deleteVocab } from '../services/api';
import { speechService } from '../services/speech';

interface VocabBankViewProps {
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
}

export const VocabBankView: React.FC<VocabBankViewProps> = ({
  currentLevel,
  onRefreshProgress
}) => {
  const [items, setItems] = useState<IVocabItem[]>([]);
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newDef, setNewDef] = useState('');
  const [newEx, setNewEx] = useState('');

  useEffect(() => {
    loadVocab();
  }, []);

  const loadVocab = async () => {
    try {
      const data = await fetchVocab();
      setItems(data);
    } catch (e) {
      console.error(e);
    }
  };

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
    try {
      await deleteVocab(id);
      setItems(prev => prev.filter(i => i._id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newDef.trim()) return;

    try {
      const item = await addVocab({
        word: newWord.trim(),
        definition: newDef.trim(),
        exampleSentence: newEx.trim(),
        cefrLevel: currentLevel
      });
      setItems(prev => [item, ...prev]);
      setNewWord('');
      setNewDef('');
      setNewEx('');
      setShowAddModal(false);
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

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
            Personal Vocabulary Bank
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Curate, review, and master target idioms, vocabulary, and phrasal verbs encountered across your sessions.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary"
        >
          <Plus size={18} /> Add New Word
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 240 }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search words or definitions..."
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              fontSize: '0.9rem',
              outline: 'none',
              width: '100%'
            }}
          />
        </div>

        {/* Level Filters */}
        <div style={{ display: 'flex', gap: 6 }}>
          {['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(lvl => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              style={{
                background: filterLevel === lvl ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                color: filterLevel === lvl ? '#ffffff' : 'var(--text-secondary)',
                border: filterLevel === lvl ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: '5px 10px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {lvl.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Vocab Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Bookmark size={36} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
          <p>No saved vocabulary words match your filter yet.</p>
          <p style={{ fontSize: '0.85rem', marginTop: 4 }}>Words saved during Chat or added manually will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {filteredItems.map(item => {
            const masteryColor = item.masteryLevel === 'mastered' ? '#10b981' : item.masteryLevel === 'reviewing' ? '#38bdf8' : '#f59e0b';

            return (
              <div key={item._id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                        {item.word}
                      </h3>
                      <button
                        onClick={() => speechService.speak(item.word)}
                        style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                        title="Listen"
                      >
                        <Volume2 size={16} />
                      </button>
                    </div>

                    <span className="badge-level" style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1' }}>
                      {item.cefrLevel}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.9rem', color: '#e2e8f0', marginBottom: 10 }}>
                    {item.definition}
                  </p>

                  {item.exampleSentence && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: 14 }}>
                      "{item.exampleSentence}"
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                  <button
                    onClick={() => handleUpdateMastery(item._id, item.masteryLevel)}
                    style={{
                      background: `${masteryColor}18`,
                      border: `1px solid ${masteryColor}40`,
                      color: masteryColor,
                      padding: '4px 10px',
                      borderRadius: 8,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <CheckCircle2 size={13} />
                    {item.masteryLevel.toUpperCase()}
                  </button>

                  <button
                    onClick={() => handleDelete(item._id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                    title="Delete Word"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Word Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: 480, padding: 28, background: '#0f172a' }}>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
              Add Word to Vocabulary Bank
            </h3>

            <form onSubmit={handleAddNew}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Word or Phrasal Verb
                </label>
                <input
                  type="text"
                  required
                  value={newWord}
                  onChange={e => setNewWord(e.target.value)}
                  placeholder="e.g. Ephemeral"
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, color: '#ffffff' }}
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Definition
                </label>
                <input
                  type="text"
                  required
                  value={newDef}
                  onChange={e => setNewDef(e.target.value)}
                  placeholder="e.g. Lasting for a very short time"
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, color: '#ffffff' }}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Example Sentence (Optional)
                </label>
                <input
                  type="text"
                  value={newEx}
                  onChange={e => setNewEx(e.target.value)}
                  placeholder="e.g. Fashions are ephemeral, but style endures."
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, color: '#ffffff' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Save Word
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
