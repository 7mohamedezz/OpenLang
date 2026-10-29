import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Compass, 
  BookOpen,
  Lightbulb
} from 'lucide-react';
import { ICharacter, IChatMessage, CEFR } from '../types';
import { sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';
import { IconFromName } from './IconFromName';

interface CharactersViewProps {
  characters: ICharacter[];
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({
  characters,
  currentLevel,
  onRefreshProgress
}) => {
  const [activeChar, setActiveChar] = useState<ICharacter | null>(null);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const startDialogue = (char: ICharacter) => {
    setActiveChar(char);
    const initMsg: IChatMessage = {
      id: 'ai-init',
      role: 'assistant',
      content: char.initialMessage,
      suggestedStarters: char.suggestedTopics,
      timestamp: new Date()
    };
    setMessages([initMsg]);
    speechService.speak(char.initialMessage);
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeChar) return;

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
        mode: 'characters',
        contextId: activeChar.id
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

      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  if (activeChar) {
    return (
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
        {/* Character Header */}
        <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button onClick={() => setActiveChar(null)} className="btn-secondary" style={{ padding: '8px' }}>
              <ArrowLeft size={18} />
            </button>
            <IconFromName name={activeChar.avatar} size={30} color="#fbbf24" />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                  {activeChar.name}
                </h3>
                <span className="badge-level" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>
                  {activeChar.era}
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {activeChar.tagline}
              </div>
            </div>
          </div>
        </div>

        {/* Message Stream */}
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

                {/* Suggestions */}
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
                        <Lightbulb size={14} /> {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isLoading && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{activeChar.name} is formulating a thought...</div>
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
            placeholder={`Ask ${activeChar.name} anything...`}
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

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
          Converse with Legendary Figures
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Engage in thought-provoking dialogue with philosophers, detectives, authors, innovators, and expert linguists.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 20 }}>
        {characters.map(char => (
          <div
            key={char.id}
            className="glass-panel-interactive"
            onClick={() => startDialogue(char)}
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <IconFromName name={char.avatar} size={36} color="#fbbf24" />
                <span className="badge-level" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>
                  {char.era}
                </span>
              </div>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
                {char.name}
              </h3>
              <div style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 600, marginBottom: 10 }}>
                {char.tagline}
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 14 }}>
                {char.personality}
              </p>

              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                marginBottom: 16
              }}>
                <strong>Style:</strong> {char.speakingStyle}
              </div>
            </div>

            <button className="btn-primary" style={{ width: '100%' }}>
              <MessageSquare size={16} /> Speak with {char.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
