import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ArrowLeft, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Award, 
  Flame, 
  Scale, 
  Check, 
  ChevronRight 
} from 'lucide-react';
import { IDebateTopic, IChatMessage, CEFR } from '../types';
import { sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';

interface DebatesViewProps {
  debates: IDebateTopic[];
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
}

export const DebatesView: React.FC<DebatesViewProps> = ({
  debates,
  currentLevel,
  onRefreshProgress
}) => {
  const [activeDebate, setActiveDebate] = useState<IDebateTopic | null>(null);
  const [userStance, setUserStance] = useState<'pro' | 'con'>('pro');
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [round, setRound] = useState(1);

  const startDebate = (topic: IDebateTopic, stance: 'pro' | 'con') => {
    setActiveDebate(topic);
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
    speechService.speak(topic.initialAIOpponentMessage);
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeDebate) return;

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
        history: newHistory.map(m => ({ role: m.role, content: m.content })),
        mode: 'debates',
        contextId: activeDebate.id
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
      speechService.speak(response.reply);
      setRound(prev => prev + 1);

      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  if (activeDebate) {
    return (
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
        {/* Debate Header */}
        <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => setActiveDebate(null)} className="btn-secondary" style={{ padding: '8px' }}>
              <ArrowLeft size={18} />
            </button>
            <Scale size={24} color="#8b5cf6" />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                  {activeDebate.title}
                </h3>
                <span className="badge-level" style={{ background: 'rgba(139, 92, 246, 0.2)', color: '#c4b5fd' }}>
                  Round {round}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Your Stance: <strong style={{ color: userStance === 'pro' ? '#4ade80' : '#f87171' }}>{userStance.toUpperCase()}</strong> • AI Opponent: <strong style={{ color: userStance === 'pro' ? '#f87171' : '#4ade80' }}>{userStance === 'pro' ? 'CON' : 'PRO'}</strong>
              </div>
            </div>
          </div>

          {/* Argument Score Card */}
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Logic</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#38bdf8' }}>92%</div>
            </div>
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Vocab</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#c084fc' }}>88%</div>
            </div>
          </div>
        </div>

        {/* Debate Message Log */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16, padding: '8px' }}>
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                <div style={{
                  background: isUser ? 'linear-gradient(135deg, #4f46e5, #4338ca)' : 'rgba(30, 41, 59, 0.85)',
                  border: isUser ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid var(--border-subtle)',
                  borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '14px 18px',
                  color: '#ffffff',
                  fontSize: '0.95rem',
                  lineHeight: 1.6
                }}>
                  {!isUser && (
                    <button
                      onClick={() => speechService.speak(m.content)}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', float: 'right', cursor: 'pointer', marginLeft: 8 }}
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                  {m.content}
                </div>

                {idx === messages.length - 1 && m.suggestedStarters && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {m.suggestedStarters.map((s, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleSend(s)}
                        style={{
                          background: 'rgba(139, 92, 246, 0.15)',
                          border: '1px solid rgba(139, 92, 246, 0.3)',
                          borderRadius: 10,
                          padding: '5px 10px',
                          color: '#ddd6fe',
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        <Scale size={14} /> {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>AI Opponent is preparing counter-argument...</div>
          )}
        </div>

        {/* Input Bar */}
        <div className="glass-panel" style={{ padding: '12px 16px', marginTop: 12, display: 'flex', gap: 10, alignItems: 'center' }}>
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
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: isListening ? '#ef4444' : '#8b5cf6',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isListening ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Present your counter-argument with evidence..."
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              padding: '12px 16px',
              color: '#ffffff',
              outline: 'none'
            }}
          />

          <button
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || isLoading}
            className="btn-primary"
            style={{ height: 44, padding: '0 18px', background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
          Oxford-Style AI Debates Arena
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Hone advanced argumentation, evidence presentation, and persuasive rhetoric by challenging an AI debater.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
        {debates.map(d => (
          <div key={d.id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="badge-level" style={{ backgroundColor: 'rgba(139, 92, 246, 0.15)', color: '#c4b5fd' }}>
                  {d.category}
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{d.level}</span>
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: 14 }}>
                {d.title}
              </h3>

              <div style={{ background: 'rgba(15, 23, 42, 0.7)', padding: '12px', borderRadius: 10, border: '1px solid var(--border-subtle)', marginBottom: 16 }}>
                <div style={{ fontSize: '0.8rem', color: '#4ade80', marginBottom: 6 }}>
                  <strong>PRO:</strong> {d.proStance}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#f87171' }}>
                  <strong>CON:</strong> {d.conStance}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button
                onClick={() => startDebate(d, 'pro')}
                className="btn-primary"
                style={{ flex: 1, background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '0.88rem' }}
              >
                Defend PRO
              </button>
              <button
                onClick={() => startDebate(d, 'con')}
                className="btn-primary"
                style={{ flex: 1, background: 'linear-gradient(135deg, #ef4444, #b91c1c)', fontSize: '0.88rem' }}
              >
                Defend CON
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
