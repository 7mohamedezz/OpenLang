import React, { useEffect, useRef, useState } from 'react';
import { 
  ArrowLeft, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Scale,
  RotateCcw
} from 'lucide-react';
import { IDebateTopic, IChatMessage, CEFR, IThreadSummary, IEnrollment } from '../types';
import { getErrorMessage, sendChatMessage, fetchThread, fetchThreadSummaries, saveThread, clearThread } from '../services/api';
import { speechService } from '../services/speech';
import { RequestErrorBanner } from './RequestErrorBanner';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';

interface DebatesViewProps {
  debates: IDebateTopic[];
  currentLevel: CEFR;
  language: string;
  onProgressUpdate?: (progress: IEnrollment) => void;
  onOpenSettings?: () => void;
}

export const DebatesView: React.FC<DebatesViewProps> = ({
  debates,
  currentLevel,
  language,
  onProgressUpdate,
  onOpenSettings
}) => {
  const [activeDebate, setActiveDebate] = useState<IDebateTopic | null>(null);
  const [userStance, setUserStance] = useState<'pro' | 'con'>('pro');
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [round, setRound] = useState(1);
  const [requestError, setRequestError] = useState('');
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const [savedThreads, setSavedThreads] = useState<Record<string, IThreadSummary>>({});
  const [threadSummary, setThreadSummary] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { stop: stopSpeaking } = useSpeechPlayback();
  const { announce } = useLiveAnnouncer();

  const loadSavedSummaries = () => {
    fetchThreadSummaries(language, 'debates')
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
  }, [language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const startDebate = async (topic: IDebateTopic, stance: 'pro' | 'con', fresh = false) => {
    setActiveDebate(topic);
    setRequestError('');
    setFailedMessage(null);

    if (!fresh) {
      try {
        const saved = await fetchThread(language, 'debates', topic.id);
        if (saved?.messages?.length && (!saved.metadata?.userStance || saved.metadata.userStance === stance)) {
          setMessages(saved.messages);
          setThreadSummary(saved.summary || '');
          setUserStance(saved.metadata?.userStance || stance);
          setRound(saved.metadata?.round || Math.max(1, Math.ceil(saved.messages.length / 2)));
          return;
        }
      } catch {
        // Fall through to fresh debate.
      }
    }

    setThreadSummary('');
    setUserStance(stance);
    setRound(1);

    const initMsg: IChatMessage = {
      id: 'ai-init',
      role: 'assistant',
      content: topic.initialAIOpponentMessage,
      suggestedStarters: topic.suggestedPoints,
      timestamp: new Date()
    };
    setMessages([initMsg]);
    speechService.speakAuto(topic.initialAIOpponentMessage);
  };

  const handleRestartDebate = async () => {
    if (!activeDebate || isLoading) return;
    stopSpeaking();
    try {
      await clearThread(language, 'debates', activeDebate.id);
      loadSavedSummaries();
    } catch (e) {
      console.error(e);
    }
    void startDebate(activeDebate, userStance, true);
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeDebate) return;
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
    announce('The opponent is preparing a reply', 'polite');

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        mode: 'debates',
        language,
        contextId: activeDebate.id,
        userStance
      });

      const assistantMsg: IChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        betterAlternatives: response.betterAlternatives,
        suggestedStarters: response.suggestedStarters,
        timestamp: new Date()
      };

      const nextRound = round + 1;
      const updatedMessages: IChatMessage[] = [
        ...messages,
        { ...userMsg, isCorrect: !response.feedback?.length, feedback: response.feedback || [] },
        assistantMsg
      ];
      setMessages(updatedMessages);
      setRound(nextRound);
      void saveThread({
        language,
        mode: 'debates',
        contextId: activeDebate.id,
        messages: updatedMessages,
        metadata: { userStance, round: nextRound }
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

  if (activeDebate) {
    return (
      <div className="page page--narrow chat-shell">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setActiveDebate(null);
              setRequestError('');
              setFailedMessage(null);
            }}
            className="btn-secondary"
            style={{ padding: '6px' }}
            aria-label="Back to debates"
          >
            <ArrowLeft size={16} />
          </button>
          <div style={{ flex: 1 }}>
            <div className="kicker" style={{ marginBottom: 3 }}>
              {activeDebate.category} · round {round}
            </div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 9 }}>
              <Scale size={18} color="var(--accent)" />
              {activeDebate.title}
            </h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-2)', marginTop: 4 }}>
              You argue <strong style={{ color: userStance === 'pro' ? 'var(--green)' : 'var(--accent-ink)' }}>{userStance === 'pro' ? 'for' : 'against'}</strong> the motion. The opponent takes the other side.
            </p>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => void handleRestartDebate()}
              disabled={isLoading}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem', flexShrink: 0 }}
            >
              <RotateCcw size={13} aria-hidden="true" /> Restart
            </button>
          )}
        </div>

        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Debate transcript"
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
                    {isUser ? 'You' : 'Opponent'}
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
                      <button key={sIdx} onClick={() => handleSend(s)} className="chip" style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.85rem', textAlign: 'left' }}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && <div className="mono">The opponent is preparing a reply…</div>}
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
            placeholder="Make your argument…"
            aria-label="Your argument"
            style={{ flex: 1, padding: '11px 14px' }}
          />

          <button onClick={() => handleSend()} disabled={!inputValue.trim() || isLoading} className="btn-primary" style={{ height: 42, padding: '0 18px' }} aria-label="Send">
            <Send size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div className="kicker">Debates · {currentLevel}</div>
        <h1 className="page-title">Take a side</h1>
        <p className="page-lede">
          Pick a motion, choose a side, and defend it against an opponent who will push back. Best for B1 and above.
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {debates.map(d => (
          <article key={d.id} className="split-row--wide" style={{ padding: '24px 0', borderBottom: '1px solid var(--rule)' }}>
            <div>
              <div className="mono" style={{ marginBottom: 6 }}>{d.category} · {d.level}</div>
              <h2 style={{ fontSize: '1.32rem', fontWeight: 600, marginBottom: 12, maxWidth: '26ch' }}>
                {d.title}
              </h2>
              <div style={{ display: 'grid', gap: 4, fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <span className="mono" style={{ color: 'var(--green)', width: 64, flexShrink: 0 }}>For</span>
                  <span style={{ color: 'var(--ink-2)' }}>{d.proStance}</span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <span className="mono" style={{ color: 'var(--accent-ink)', width: 64, flexShrink: 0 }}>Against</span>
                  <span style={{ color: 'var(--ink-2)' }}>{d.conStance}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'center' }}>
              {savedThreads[d.id]?.messageCount ? (
                <button
                  type="button"
                  onClick={() => void startDebate(d, savedThreads[d.id].metadata?.userStance || 'pro')}
                  className="btn-primary"
                >
                  Continue debate (Round {savedThreads[d.id].metadata?.round || 1})
                </button>
              ) : null}
              <button type="button" onClick={() => void startDebate(d, 'pro', Boolean(savedThreads[d.id]?.messageCount))} className="btn-secondary">
                Argue for the motion
              </button>
              <button type="button" onClick={() => void startDebate(d, 'con', Boolean(savedThreads[d.id]?.messageCount))} className="btn-secondary">
                Argue against it
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
