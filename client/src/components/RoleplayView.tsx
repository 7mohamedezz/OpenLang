import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  MessageCircle
} from 'lucide-react';
import { IRoleplayScenario, IChatMessage, CEFR } from '../types';
import { sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';
import { IconFromName } from './IconFromName';

interface RoleplayViewProps {
  scenarios: IRoleplayScenario[];
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
}

export const RoleplayView: React.FC<RoleplayViewProps> = ({
  scenarios,
  currentLevel,
  onRefreshProgress
}) => {
  const [activeScenario, setActiveScenario] = useState<IRoleplayScenario | null>(null);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [completedGoals, setCompletedGoals] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const startScenario = (scenario: IRoleplayScenario) => {
    setActiveScenario(scenario);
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

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeScenario) return;

    setInputValue('');
    const userMsg: IChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        mode: 'roleplay',
        contextId: activeScenario.id
      });

      const assistantMsg: IChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        feedback: response.feedback,
        betterAlternatives: response.betterAlternatives,
        suggestedStarters: response.suggestedStarters,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMsg]);
      speechService.speakAuto(response.reply);

      const goalToComplete = Math.min(Math.floor(newHistory.length / 2), activeScenario.goals.length - 1);
      if (goalToComplete >= 0) {
        setCompletedGoals(prev => new Set(prev).add(goalToComplete));
      }

      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  if (activeScenario) {
    return (
      <div className="page page--narrow" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 118px)', paddingBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <button onClick={() => setActiveScenario(null)} className="btn-secondary" style={{ padding: '6px' }} aria-label="Back to scenarios">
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

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 22, padding: '20px 2px' }}>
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
        </div>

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
        <div className="kicker">Roleplay</div>
        <h1 className="page-title">Situations to practise</h1>
        <p className="page-lede">
          Everyday, travel and workplace scenes with a partner who answers whatever you say. Each scene lists what you need to achieve before it ends.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(330px, 100%), 1fr))', gap: 0, borderTop: '1px solid var(--rule)' }}>
        {scenarios.map((sc, i) => (
          <div
            key={sc.id}
            style={{
              padding: '22px 24px 20px',
              borderBottom: '1px solid var(--rule)',
              borderRight: '1px solid var(--rule)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background: i % 2 === 0 ? 'transparent' : 'var(--paper-2)'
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

            <button className="btn-secondary" style={{ width: '100%' }} onClick={() => startScenario(sc)}>
              <MessageSquare size={15} /> Enter scene
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
