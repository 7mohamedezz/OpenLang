import React, { useEffect, useRef, useState } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  MessageCircle,
  RotateCcw
} from 'lucide-react';
import { IRoleplayScenario, IChatMessage, CEFR, IThreadSummary, IEnrollment } from '../types';
import { getErrorMessage, sendChatMessage, fetchThread, fetchThreadSummaries, saveThread, clearThread } from '../services/api';
import { speechService } from '../services/speech';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';
import { IconFromName } from './IconFromName';
import { RequestErrorBanner } from './RequestErrorBanner';

interface RoleplayViewProps {
  scenarios: IRoleplayScenario[];
  currentLevel: CEFR;
  language: string;
  onProgressUpdate?: (progress: IEnrollment) => void;
  onOpenSettings?: () => void;
}

export const RoleplayView: React.FC<RoleplayViewProps> = ({
  scenarios,
  currentLevel,
  language,
  onProgressUpdate,
  onOpenSettings
}) => {
  const [activeScenario, setActiveScenario] = useState<IRoleplayScenario | null>(null);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [completedGoals, setCompletedGoals] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const [savedThreads, setSavedThreads] = useState<Record<string, IThreadSummary>>({});
  const [threadSummary, setThreadSummary] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { stop: stopSpeaking } = useSpeechPlayback();
  const { announce } = useLiveAnnouncer();

  const loadSavedSummaries = () => {
    fetchThreadSummaries(language, 'roleplay')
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

  const startScenario = async (scenario: IRoleplayScenario, fresh = false) => {
    setActiveScenario(scenario);
    setRequestError('');
    setFailedMessage(null);

    if (!fresh) {
      try {
        const saved = await fetchThread(language, 'roleplay', scenario.id);
        if (saved?.messages?.length) {
          setMessages(saved.messages);
          setThreadSummary(saved.summary || '');
          setCompletedGoals(new Set(saved.metadata?.completedGoals ?? []));
          return;
        }
      } catch {
        // Fall through to fresh scenario start.
      }
    }

    setThreadSummary('');
    setCompletedGoals(new Set());
    const initMsg: IChatMessage = {
      id: `ai-init`,
      role: 'assistant',
      content: scenario.initialMessage,
      timestamp: new Date()
    };
    setMessages([initMsg]);
    speechService.speakAuto(scenario.initialMessage);
  };

  const handleRestartScenario = async () => {
    if (!activeScenario || isLoading) return;
    stopSpeaking();
    try {
      await clearThread(language, 'roleplay', activeScenario.id);
      loadSavedSummaries();
    } catch (e) {
      console.error(e);
    }
    void startScenario(activeScenario, true);
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeScenario) return;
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
    announce('The partner is replying', 'polite');

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        mode: 'roleplay',
        language,
        contextId: activeScenario.id
      });

      const assistantMsg: IChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        betterAlternatives: response.betterAlternatives,
        suggestedStarters: response.suggestedStarters,
        timestamp: new Date()
      };

      const nextGoals = new Set(completedGoals);
      const goalToComplete = Math.min(Math.floor(newHistory.length / 2), activeScenario.goals.length - 1);
      if (goalToComplete >= 0) nextGoals.add(goalToComplete);
      setCompletedGoals(nextGoals);

      const updatedMessages: IChatMessage[] = [
        ...messages,
        { ...userMsg, isCorrect: !response.feedback?.length, feedback: response.feedback || [] },
        assistantMsg
      ];
      setMessages(updatedMessages);
      void saveThread({
        language,
        mode: 'roleplay',
        contextId: activeScenario.id,
        messages: updatedMessages,
        metadata: { completedGoals: Array.from(nextGoals) }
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

  if (activeScenario) {
    return (
      <div className="page page--narrow chat-shell">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setActiveScenario(null);
                setRequestError('');
                setFailedMessage(null);
              }}
              className="btn-secondary"
              style={{ padding: '6px' }}
              aria-label="Back to scenarios"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="kicker" style={{ marginBottom: 3 }}>{activeScenario.category} · {activeScenario.difficulty}</div>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconFromName name={activeScenario.icon} size={20} color="var(--accent)" />
                {activeScenario.title}
              </h1>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-2)', marginTop: 4 }}>
                Your part: <strong style={{ color: 'var(--blue)' }}>{activeScenario.userRole}</strong>. Their part: <strong>{activeScenario.partnerRole}</strong>.
              </p>
            </div>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => void handleRestartScenario()}
              disabled={isLoading}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem', flexShrink: 0 }}
            >
              <RotateCcw size={13} aria-hidden="true" /> Restart
            </button>
          )}
        </div>

        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--rule)' }}>
          <div className="mono" style={{ marginBottom: 6 }}>
            Objectives · {completedGoals.size} of {activeScenario.goals.length} met
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '4px 20px' }}>
            {activeScenario.goals.map((goal, idx) => {
              const isDone = completedGoals.has(idx);
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: isDone ? 'var(--green)' : 'var(--ink-2)' }}>
                  {isDone ? <CheckCircle2 size={14} aria-hidden="true" /> : <Circle size={14} color="var(--rule-strong)" aria-hidden="true" />}
                  <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>{goal}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Roleplay transcript"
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
                    {isUser ? 'You' : activeScenario.partnerRole}
                  </div>
                  <div style={{ fontFamily: isUser ? 'var(--font-sans)' : 'var(--font-display)', fontSize: isUser ? '0.96rem' : '1.02rem', lineHeight: 1.65, color: 'var(--ink)' }}>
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
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
                    {m.suggestedStarters.map((s, sIdx) => (
                      <button key={sIdx} onClick={() => handleSend(s)} className="chip" style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.85rem' }}>
                        <MessageCircle size={12} aria-hidden="true" /> {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && <div className="mono">The partner is replying…</div>}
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
            placeholder="Answer in character…"
            aria-label="Your reply"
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
        <div className="kicker">Roleplay · {currentLevel}</div>
        <h1 className="page-title">Situations to practise</h1>
        <p className="page-lede">
          Everyday, travel and workplace scenes with a partner who answers whatever you say. Each scene lists what you need to achieve before it ends.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(330px, 100%), 1fr))', gap: 18 }}>
        {scenarios.map((sc) => (
          <article
            key={sc.id}
            className="glass-panel-interactive"
            style={{
              padding: '22px 24px 20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'default'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <IconFromName name={sc.icon} size={22} color="var(--accent)" />
                <span className="mono" style={{ fontSize: '0.68rem' }}>{sc.category} · {sc.difficulty}</span>
              </div>
              <h2 style={{ fontSize: '1.28rem', fontWeight: 600, marginBottom: 6 }}>{sc.title}</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)', lineHeight: 1.55, marginBottom: 16 }}>
                {sc.description}
              </p>

              <dl style={{ fontSize: '0.8rem', marginBottom: 18 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 3 }}>
                  <dt className="mono" style={{ width: 70, flexShrink: 0 }}>Partner</dt>
                  <dd style={{ color: 'var(--ink-2)' }}>{sc.partnerRole}</dd>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <dt className="mono" style={{ width: 70, flexShrink: 0 }}>Your role</dt>
                  <dd style={{ color: 'var(--blue)' }}>{sc.userRole}</dd>
                </div>
              </dl>
            </div>

            <button type="button" className={savedThreads[sc.id]?.messageCount ? 'btn-primary' : 'btn-secondary'} style={{ width: '100%' }} onClick={() => void startScenario(sc)}>
              <MessageSquare size={15} /> {savedThreads[sc.id]?.messageCount ? `Continue scene (${savedThreads[sc.id].messageCount} msgs)` : 'Enter scene'}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
