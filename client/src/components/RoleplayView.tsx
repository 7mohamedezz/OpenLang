import React, { useState } from 'react';
import { 
  Users, 
  CheckCircle2, 
  Circle, 
  ArrowLeft, 
  Sparkles, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Target,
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
    speechService.speak(scenario.initialMessage);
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
        history: newHistory.map(m => ({ role: m.role, content: m.content })),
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
      speechService.speak(response.reply);

      // Auto check off goals as conversation progresses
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

  // If active scenario is underway
  if (activeScenario) {
    return (
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
        {/* Scenario Header */}
        <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => setActiveScenario(null)}
              className="btn-secondary"
              style={{ padding: '8px' }}
              title="Return to Scenarios"
            >
              <ArrowLeft size={18} />
            </button>
            <IconFromName name={activeScenario.icon} size={28} color="#a5b4fc" />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                  {activeScenario.title}
                </h3>
                <span className="badge-level" style={{ background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
                  {activeScenario.difficulty}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                You: <strong style={{ color: '#38bdf8' }}>{activeScenario.userRole}</strong> • Partner: <strong style={{ color: '#a7f3d0' }}>{activeScenario.partnerRole}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Goals Checklist Card */}
        <div className="glass-panel" style={{ padding: '14px 20px', marginBottom: 16, background: 'rgba(15, 23, 42, 0.75)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, color: '#fbbf24', marginBottom: 8 }}>
            <Target size={15} /> SCENARIO OBJECTIVES ({completedGoals.size}/{activeScenario.goals.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
            {activeScenario.goals.map((goal, idx) => {
              const isDone = completedGoals.has(idx);
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: isDone ? '#4ade80' : 'var(--text-secondary)' }}>
                  {isDone ? <CheckCircle2 size={16} color="#4ade80" /> : <Circle size={16} color="var(--text-muted)" />}
                  <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>{goal}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat Stream */}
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
                  lineHeight: 1.5,
                  fontSize: '0.95rem'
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

                {/* Suggestions if latest */}
                {idx === messages.length - 1 && m.suggestedStarters && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {m.suggestedStarters.map((s, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleSend(s)}
                        style={{
                          background: 'rgba(99, 102, 241, 0.15)',
                          border: '1px solid rgba(99, 102, 241, 0.3)',
                          borderRadius: 10,
                          padding: '5px 10px',
                          color: '#c7d2fe',
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        <MessageCircle size={14} /> {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Partner is replying...</div>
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
              background: isListening ? '#ef4444' : '#6366f1',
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
            placeholder="Respond in character..."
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
            style={{ height: 44, padding: '0 18px' }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    );
  }

  // Scenarios Selector Grid
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
          Immersive Roleplay Scenarios
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Practice real-world situations with AI characters who respond naturally to your choices.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 20 }}>
        {scenarios.map(sc => (
          <div
            key={sc.id}
            className="glass-panel-interactive"
            onClick={() => startScenario(sc)}
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <IconFromName name={sc.icon} size={34} color="#a5b4fc" />
                <span className="badge-level" style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
                  {sc.category} • {sc.difficulty}
                </span>
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: 6 }}>
                {sc.title}
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
                {sc.description}
              </p>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                <div>Partner: <strong style={{ color: '#cbd5e1' }}>{sc.partnerRole}</strong></div>
                <div>Your Role: <strong style={{ color: '#38bdf8' }}>{sc.userRole}</strong></div>
              </div>
            </div>

            <button className="btn-primary" style={{ width: '100%' }}>
              <MessageSquare size={16} /> Enter Scenario
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
