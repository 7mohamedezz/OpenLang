import React, { useEffect, useRef, useState } from 'react';
import { 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Lightbulb,
  RotateCcw,
  Plus,
  Trash2
} from 'lucide-react';
import { ICharacter, IChatMessage, CEFR, IThreadSummary, IEnrollment } from '../types';
import {
  getErrorMessage,
  sendChatMessage,
  fetchThread,
  fetchThreadSummaries,
  saveThread,
  clearThread,
  fetchCustomCharacters,
  createCustomCharacter,
  deleteCustomCharacter
} from '../services/api';
import { speechService } from '../services/speech';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';
import { IconFromName } from './IconFromName';
import { RequestErrorBanner } from './RequestErrorBanner';

const CUSTOM_AVATARS = [
  'Sparkles',
  'Bot',
  'BookOpen',
  'Compass',
  'Feather',
  'Lightbulb',
  'Crown',
  'Coffee',
  'GraduationCap',
  'BriefcaseBusiness'
];

const CUSTOM_EMOJIS = ['🎭', '🧠', '🦊', '🚀', '📚', '☕', '💼', '🌍'];

interface CharactersViewProps {
  characters: ICharacter[];
  currentLevel: CEFR;
  language: string;
  onProgressUpdate?: (progress: IEnrollment) => void;
  onOpenSettings?: () => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({
  characters,
  currentLevel,
  language,
  onProgressUpdate,
  onOpenSettings
}) => {
  const [activeChar, setActiveChar] = useState<ICharacter | null>(null);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const [savedThreads, setSavedThreads] = useState<Record<string, IThreadSummary>>({});
  const [threadSummary, setThreadSummary] = useState('');
  const [customCharacters, setCustomCharacters] = useState<ICharacter[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [formName, setFormName] = useState('');
  const [formTagline, setFormTagline] = useState('');
  const [formEra, setFormEra] = useState('Modern Day');
  const [formAvatar, setFormAvatar] = useState('Sparkles');
  const [formPersonality, setFormPersonality] = useState('');
  const [formStyle, setFormStyle] = useState('');
  const [formOpening, setFormOpening] = useState('');
  const [formTopics, setFormTopics] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { stop: stopSpeaking } = useSpeechPlayback();
  const { announce } = useLiveAnnouncer();

  const loadSavedSummaries = () => {
    fetchThreadSummaries(language, 'characters')
      .then(list => {
        const map: Record<string, IThreadSummary> = {};
        for (const item of list) map[item.contextId] = item;
        setSavedThreads(map);
      })
      .catch(() => {});
  };

  useEffect(() => {
    setRequestError('');
    setFailedMessage(null);
    loadSavedSummaries();
    fetchCustomCharacters(language)
      .then(list => setCustomCharacters(list))
      .catch(() => setCustomCharacters([]));
  }, [language]);

  useEffect(() => {
    if (!showCreateModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowCreateModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const startDialogue = async (char: ICharacter, fresh = false) => {
    setActiveChar(char);
    setRequestError('');
    setFailedMessage(null);

    if (!fresh) {
      try {
        const saved = await fetchThread(language, 'characters', char.id);
        if (saved?.messages?.length) {
          setMessages(saved.messages);
          setThreadSummary(saved.summary || '');
          return;
        }
      } catch {
        // Fall through to fresh dialogue.
      }
    }

    setThreadSummary('');
    const initMsg: IChatMessage = {
      id: 'ai-init',
      role: 'assistant',
      content: char.initialMessage,
      suggestedStarters: char.suggestedTopics,
      timestamp: new Date()
    };
    setMessages([initMsg]);
    speechService.speakAuto(char.initialMessage);
  };

  const handleRestartDialogue = async () => {
    if (!activeChar || isLoading) return;
    stopSpeaking();
    try {
      await clearThread(language, 'characters', activeChar.id);
      loadSavedSummaries();
    } catch (e) {
      console.error(e);
    }
    void startDialogue(activeChar, true);
  };

  const handleCreateCharacter = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formName.trim() || !formPersonality.trim() || !formStyle.trim() || creating) return;
    setCreating(true);
    setCreateError('');
    try {
      const created = await createCustomCharacter({
        language,
        name: formName.trim(),
        tagline: formTagline.trim() || undefined,
        era: formEra.trim() || 'Custom',
        avatar: formAvatar,
        personality: formPersonality.trim(),
        speakingStyle: formStyle.trim(),
        initialMessage: formOpening.trim() || undefined,
        suggestedTopics: formTopics.split(',').map(t => t.trim()).filter(Boolean)
      });
      setCustomCharacters(prev => [created, ...prev]);
      setFormName('');
      setFormTagline('');
      setFormEra('Modern Day');
      setFormAvatar('Sparkles');
      setFormPersonality('');
      setFormStyle('');
      setFormOpening('');
      setFormTopics('');
      setShowCreateModal(false);
    } catch (e: any) {
      setCreateError(e?.message || 'Could not create character.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCharacter = async (id: string) => {
    try {
      await deleteCustomCharacter(id);
      setCustomCharacters(prev => prev.filter(c => c.id !== id));
      loadSavedSummaries();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeChar) return;
    speechService.unlockAudio();

    if (!textToSend) {
      setInputValue('');
    } else {
      setInputValue(prev => (prev.trim() === text ? '' : prev));
    }
    setRequestError('');
    setFailedMessage(null);
    const userMsg: IChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsLoading(true);
    announce(`${activeChar.name} is thinking`, 'polite');

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        mode: 'characters',
        language,
        contextId: activeChar.id
      });

      const assistantMsg: IChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        betterAlternatives: response.betterAlternatives,
        suggestedStarters: response.suggestedStarters,
        timestamp: new Date()
      };

      const updatedMessages: IChatMessage[] = [
        ...messages,
        { ...userMsg, isCorrect: !response.feedback?.length, feedback: response.feedback || [] },
        assistantMsg
      ];
      setMessages(updatedMessages);
      void saveThread({
        language,
        mode: 'characters',
        contextId: activeChar.id,
        messages: updatedMessages
      }).then(saved => {
        if (saved?.summary) setThreadSummary(saved.summary);
        loadSavedSummaries();
      }).catch(e => console.error(e));

      speechService.speakAuto(response.reply);

      if (response.progress) onProgressUpdate?.(response.progress);
    } catch (e) {
      console.error(e);
      setMessages(prev => prev.filter(m => m.id !== userMsg.id));
      setInputValue(prev => (prev.trim() ? prev : text));
      setFailedMessage(text);
      setRequestError(getErrorMessage(e, 'No reply from the AI provider. Check your AI settings and try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  if (activeChar) {
    return (
      <div className="page page--narrow chat-shell">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setActiveChar(null);
                setRequestError('');
                setFailedMessage(null);
              }}
              className="btn-secondary"
              style={{ padding: '6px' }}
              aria-label="Back to characters"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="kicker" style={{ marginBottom: 3 }}>{activeChar.era}</div>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconFromName name={activeChar.avatar} size={20} color="var(--accent)" />
                {activeChar.name}
              </h1>
              <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--ink-2)', marginTop: 2 }}>
                {activeChar.tagline}
              </p>
            </div>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => void handleRestartDialogue()}
              disabled={isLoading}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem', flexShrink: 0 }}
            >
              <RotateCcw size={13} aria-hidden="true" /> New chat
            </button>
          )}
        </div>

        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Character conversation transcript"
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 22, padding: '20px 2px' }}
        >
          {threadSummary && (
            <div style={{ padding: '10px 14px', borderLeft: '2px solid var(--blue)', background: 'var(--blue-wash)', fontSize: '0.82rem', color: 'var(--ink-2)' }}>
              <div className="mono" style={{ fontSize: '0.66rem', color: 'var(--blue)', marginBottom: 4 }}>Compacted memory</div>
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{threadSummary}</div>
            </div>
          )}
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '84%' }}>
                <div style={{
                  background: isUser ? 'var(--paper-2)' : 'transparent',
                  borderRight: isUser ? '2px solid var(--ink)' : 0,
                  borderLeft: isUser ? 0 : '2px solid var(--rule-strong)',
                  padding: isUser ? '10px 14px' : '0 0 0 14px'
                }}>
                  <div className="mono" style={{ fontSize: '0.64rem', marginBottom: 3, textAlign: isUser ? 'right' : 'left' }}>
                    {isUser ? 'You' : activeChar.name}
                  </div>
                  <div style={{ fontFamily: isUser ? 'var(--font-sans)' : 'var(--font-display)', fontSize: isUser ? '0.96rem' : '1.02rem', lineHeight: 1.65 }}>
                    {!isUser && (
                      <button
                        onClick={() => speechService.speak(m.content)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--ink-3)', float: 'right', cursor: 'pointer', marginLeft: 8, padding: 2 }}
                        aria-label="Listen"
                      >
                        <Volume2 size={14} />
                      </button>
                    )}
                    {m.content}
                  </div>
                </div>

                {isUser && m.feedback && m.feedback.length > 0 && (
                  <div style={{ borderLeft: '2px solid var(--accent)', padding: '4px 0 4px 12px', marginTop: 8 }}>
                    <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--accent-ink)', marginBottom: 4 }}>Correction</div>
                    {m.feedback.map((fb, fbIdx) => (
                      <div key={fbIdx} style={{ fontSize: '0.84rem', marginBottom: 6 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ textDecoration: 'line-through', color: 'var(--ink-3)' }}>{fb.original}</span>
                          <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{fb.corrected}</span>
                          <span className="mono" style={{ fontSize: '0.62rem' }}>{fb.category}</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-2)', fontStyle: 'italic', marginTop: 2 }}>{fb.explanation}</div>
                      </div>
                    ))}
                  </div>
                )}

                {idx === messages.length - 1 && m.suggestedStarters && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {m.suggestedStarters.map((s, sIdx) => (
                      <button key={sIdx} onClick={() => handleSend(s)} className="chip" style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.85rem' }}>
                        <Lightbulb size={12} aria-hidden="true" /> {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && <div className="mono">{activeChar.name} is thinking…</div>}
          <div ref={messagesEndRef} />
        </div>

        {requestError && (
          <RequestErrorBanner
            error={requestError}
            onRetry={failedMessage ? () => void handleSend(failedMessage) : undefined}
            onOpenSettings={onOpenSettings}
            disabled={isLoading}
            style={{ marginBottom: 12 }}
          />
        )}

        <div style={{ borderTop: '1px solid var(--ink)', paddingTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            onClick={() => {
              if (isListening) {
                speechService.stopListening();
                setIsListening(false);
              } else {
                speechService.startListening(
                  (txt) => {
                    setInputValue(txt);
                    handleSend(txt);
                  },
                  (listening) => setIsListening(listening)
                );
              }
            }}
            className={isListening ? 'pulse-listening' : ''}
            style={{
              width: 42, height: 42, borderRadius: 0,
              background: isListening ? 'var(--accent)' : 'transparent',
              border: '1px solid ' + (isListening ? 'var(--accent)' : 'var(--rule-strong)'),
              color: isListening ? '#fff' : 'var(--ink)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
            aria-label={isListening ? 'Stop listening' : 'Speak'}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder={`Ask ${activeChar.name} anything…`}
            aria-label="Your message"
            style={{ flex: 1, padding: '11px 14px' }}
          />

          <button onClick={() => handleSend()} disabled={!inputValue.trim() || isLoading} className="btn-primary" style={{ height: 42, padding: '0 18px' }} aria-label="Send">
            <Send size={16} />
          </button>
        </div>
      </div>
    );
  }

  const allCharacters = [...customCharacters, ...characters];

  return (
    <div className="page">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="kicker">Characters · {currentLevel}</div>
          <h1 className="page-title">People to talk to</h1>
          <p className="page-lede">
            Philosophers, detectives, novelists, engineers — or create your own character with a custom personality and speaking style.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={15} aria-hidden="true" /> Create character
        </button>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {allCharacters.map(char => (
          <article
            key={char.id}
            className="split-row"
            style={{
              padding: '24px 0',
              borderBottom: '1px solid var(--rule)'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                <IconFromName name={char.avatar} size={18} color="var(--accent)" />
                <h2 style={{ fontSize: '1.35rem', fontWeight: 600 }}>{char.name}</h2>
                <span className="mono" style={{ fontSize: '0.68rem' }}>{char.era}</span>
                {char.isCustom && (
                  <span className="badge-level" style={{ color: 'var(--blue)' }}>Custom</span>
                )}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--accent-ink)', marginBottom: 8 }}>
                {char.tagline}
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)', maxWidth: '62ch', lineHeight: 1.6 }}>
                {char.personality}
              </p>
              <p className="mono" style={{ marginTop: 8 }}>
                Speaks like · {char.speakingStyle}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className={savedThreads[char.id]?.messageCount ? 'btn-primary' : 'btn-secondary'} style={{ flex: 1 }} onClick={() => void startDialogue(char)}>
                <MessageSquare size={15} /> {savedThreads[char.id]?.messageCount ? `Continue (${savedThreads[char.id].messageCount})` : `Talk to ${(() => {
                  const parts = char.name.split(' ');
                  return parts[0].endsWith('.') && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0];
                })()}`}
              </button>
              {char.isCustom && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '10px' }}
                  aria-label={`Delete ${char.name}`}
                  onClick={() => void handleDeleteCharacter(char.id)}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {showCreateModal && (
        <div
          onClick={event => {
            if (event.target === event.currentTarget) setShowCreateModal(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(25, 28, 25, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
            overflowY: 'auto'
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="create-char-title" style={{ width: '100%', maxWidth: 540, padding: 28, background: 'var(--paper)', border: '1px solid var(--ink)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 id="create-char-title" style={{ fontSize: '1.45rem', marginBottom: 4 }}>Create a character</h2>
            <p className="mono" style={{ marginBottom: 18 }}>Define who they are and how they respond to you.</p>

            {createError && (
              <div role="alert" style={{ marginBottom: 14, padding: '8px 12px', borderLeft: '2px solid var(--accent)', background: 'var(--accent-wash)', color: 'var(--accent-ink)', fontSize: '0.84rem' }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateCharacter} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label htmlFor="char-name" className="mono" style={{ display: 'block', marginBottom: 5 }}>Name *</label>
                  <input id="char-name" type="text" required autoFocus value={formName} onChange={e => setFormName(e.target.value)} placeholder="Dr. Maya Lin" style={{ width: '100%', padding: '9px 12px' }} />
                </div>
                <div>
                  <label htmlFor="char-era" className="mono" style={{ display: 'block', marginBottom: 5 }}>Setting / Era</label>
                  <input id="char-era" type="text" value={formEra} onChange={e => setFormEra(e.target.value)} placeholder="Modern Day / London 1890" style={{ width: '100%', padding: '9px 12px' }} />
                </div>
              </div>

              <div>
                <label htmlFor="char-tagline" className="mono" style={{ display: 'block', marginBottom: 5 }}>Short role / tagline</label>
                <input id="char-tagline" type="text" value={formTagline} onChange={e => setFormTagline(e.target.value)} placeholder="Strict startup interviewer who asks sharp follow-ups" style={{ width: '100%', padding: '9px 12px' }} />
              </div>

              <div>
                <label htmlFor="char-personality" className="mono" style={{ display: 'block', marginBottom: 5 }}>Personality &amp; background *</label>
                <textarea id="char-personality" required rows={2} value={formPersonality} onChange={e => setFormPersonality(e.target.value)} placeholder="Experienced tech lead, curious, patient, challenges vague answers…" style={{ width: '100%', padding: '9px 12px', resize: 'vertical' }} />
              </div>

              <div>
                <label htmlFor="char-style" className="mono" style={{ display: 'block', marginBottom: 5 }}>How they respond (speaking style) *</label>
                <textarea id="char-style" required rows={2} value={formStyle} onChange={e => setFormStyle(e.target.value)} placeholder="Short, direct sentences; uses natural idioms; asks one follow-up question each turn." style={{ width: '100%', padding: '9px 12px', resize: 'vertical' }} />
              </div>

              <div>
                <label htmlFor="char-opening" className="mono" style={{ display: 'block', marginBottom: 5 }}>Opening message (optional)</label>
                <input id="char-opening" type="text" value={formOpening} onChange={e => setFormOpening(e.target.value)} placeholder="Welcome! Tell me about a project you're proud of." style={{ width: '100%', padding: '9px 12px' }} />
              </div>

              <div>
                <label htmlFor="char-topics" className="mono" style={{ display: 'block', marginBottom: 5 }}>Starter topics (comma-separated, optional)</label>
                <input id="char-topics" type="text" value={formTopics} onChange={e => setFormTopics(e.target.value)} placeholder="Tell me about yourself, What's your biggest challenge?" style={{ width: '100%', padding: '9px 12px' }} />
              </div>

              <div>
                <span className="mono" style={{ display: 'block', marginBottom: 6 }}>Icon or emoji</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  {CUSTOM_AVATARS.map(iconName => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setFormAvatar(iconName)}
                      aria-label={`Choose ${iconName} icon`}
                      aria-pressed={formAvatar === iconName}
                      style={{
                        width: 38,
                        height: 38,
                        border: formAvatar === iconName ? '2px solid var(--ink)' : '1px solid var(--rule)',
                        background: formAvatar === iconName ? 'var(--paper-2)' : 'transparent',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <IconFromName name={iconName} size={17} color={formAvatar === iconName ? 'var(--accent)' : 'var(--ink-2)'} />
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {CUSTOM_EMOJIS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setFormAvatar(emoji)}
                      aria-label={`Choose ${emoji} emoji`}
                      aria-pressed={formAvatar === emoji}
                      style={{
                        width: 38,
                        height: 38,
                        border: formAvatar === emoji ? '2px solid var(--ink)' : '1px solid var(--rule)',
                        background: formAvatar === emoji ? 'var(--paper-2)' : 'transparent',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.05rem'
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                  <input
                    type="text"
                    value={CUSTOM_AVATARS.includes(formAvatar) ? '' : formAvatar}
                    onChange={e => setFormAvatar(e.target.value.trim() || 'Sparkles')}
                    maxLength={8}
                    placeholder="Or paste emoji…"
                    aria-label="Custom emoji"
                    style={{ width: 135, padding: '7px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creating…' : 'Create character'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
