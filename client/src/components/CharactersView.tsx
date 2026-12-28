import React, { useEffect, useRef, useState } from 'react';
import { 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Lightbulb
} from 'lucide-react';
import { ICharacter, IChatMessage, CEFR } from '../types';
import { getErrorMessage, sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';
import { IconFromName } from './IconFromName';

interface CharactersViewProps {
  characters: ICharacter[];
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
  onOpenSettings?: () => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({
  characters,
  currentLevel,
  onRefreshProgress,
  onOpenSettings
}) => {
  const [activeChar, setActiveChar] = useState<ICharacter | null>(null);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [requestError, setRequestError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const startDialogue = (char: ICharacter) => {
    setActiveChar(char);
    setRequestError('');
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

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading || !activeChar) return;

    setInputValue('');
    setRequestError('');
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
        mode: 'characters',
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

      setMessages(prev => [
        ...prev.map(m => m.id === userMsg.id
          ? { ...m, isCorrect: !response.feedback?.length, feedback: response.feedback || [] }
          : m),
        assistantMsg
      ]);
      speechService.speakAuto(response.reply);

      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
      setRequestError(getErrorMessage(e, 'No reply from the AI provider. Check your AI settings and try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  if (activeChar) {
    return (
      <div className="page page--narrow chat-shell">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)' }}>
          <button onClick={() => setActiveChar(null)} className="btn-secondary" style={{ padding: '6px' }} aria-label="Back to characters">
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
          <div role="alert" style={{ marginBottom: 12, padding: '10px 14px', borderLeft: '2px solid var(--accent)', background: 'var(--accent-wash)', color: 'var(--accent-ink)', fontSize: '0.86rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <span>No reply from the AI provider. {requestError}</span>
            {onOpenSettings && (
              <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: '0.76rem' }} onClick={onOpenSettings}>
                Configure AI
              </button>
            )}
          </div>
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

  return (
    <div className="page">
      <div className="page-head">
        <div className="kicker">Characters · {currentLevel}</div>
        <h1 className="page-title">People to talk to</h1>
        <p className="page-lede">
          Philosophers, detectives, novelists and engineers, each with a voice of their own. Good for stretching your vocabulary past everyday small talk.
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {characters.map(char => (
          <article
            key={char.id}
            className="split-row"
            style={{
              padding: '24px 0',
              borderBottom: '1px solid var(--rule)'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                <IconFromName name={char.avatar} size={18} color="var(--accent)" />
                <h2 style={{ fontSize: '1.35rem', fontWeight: 600 }}>{char.name}</h2>
                <span className="mono" style={{ fontSize: '0.68rem' }}>{char.era}</span>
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

            <button type="button" className="btn-secondary" style={{ alignSelf: 'center' }} onClick={() => startDialogue(char)}>
              <MessageSquare size={15} /> Talk to {(() => {
                const parts = char.name.split(' ');
                return parts[0].endsWith('.') && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0];
              })()}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
