import React, { useState } from 'react';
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
    speechService.speakAuto(char.initialMessage);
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
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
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
      speechService.speakAuto(response.reply);

      if (onRefreshProgress) onRefreshProgress();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  if (activeChar) {
    return (
      <div className="page page--narrow" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 118px)', paddingBottom: 24 }}>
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
        <div className="kicker">Characters</div>
        <h1 className="page-title">People to talk to</h1>
        <p className="page-lede">
          Philosophers, detectives, novelists and engineers, each with a voice of their own. Good for stretching your vocabulary past everyday small talk.
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {characters.map(char => (
          <article
            key={char.id}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 220px',
              gap: 28,
              padding: '24px 0',
              borderBottom: '1px solid var(--rule)',
              alignItems: 'start'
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

            <button className="btn-secondary" style={{ alignSelf: 'center' }} onClick={() => startDialogue(char)}>
              <MessageSquare size={15} /> Talk to {char.name.split(' ')[0]}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
