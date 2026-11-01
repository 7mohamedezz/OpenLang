import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Scale 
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
    speechService.speakAuto(topic.initialAIOpponentMessage);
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
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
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
      speechService.speakAuto(response.reply);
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
      <div className="page page--narrow" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 118px)', paddingBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <button onClick={() => setActiveDebate(null)} className="btn-secondary" style={{ padding: '6px' }} aria-label="Back to debates">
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
        <div className="kicker">Debates</div>
        <h1 className="page-title">Take a side</h1>
        <p className="page-lede">
          Pick a motion, choose a side, and defend it against an opponent who will push back. Best for B1 and above.
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {debates.map(d => (
          <article key={d.id} style={{ padding: '24px 0', borderBottom: '1px solid var(--rule)', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 28 }}>
            <div>
              <div className="mono" style={{ marginBottom: 6 }}>{d.category} · {d.level}</div>
              <h2 style={{ fontSize: '1.32rem', fontWeight: 600, marginBottom: 12, maxWidth: '26ch' }}>
                {d.title}
              </h2>
              <div style={{ display: 'grid', gap: 4, fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <span className="mono" style={{ color: 'var(--green)', width: 40, flexShrink: 0 }}>For</span>
                  <span style={{ color: 'var(--ink-2)' }}>{d.proStance}</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <span className="mono" style={{ color: 'var(--accent-ink)', width: 40, flexShrink: 0 }}>Against</span>
                  <span style={{ color: 'var(--ink-2)' }}>{d.conStance}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'center' }}>
              <button onClick={() => startDebate(d, 'pro')} className="btn-secondary">
                Argue for the motion
              </button>
              <button onClick={() => startDebate(d, 'con')} className="btn-secondary">
                Argue against it
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
