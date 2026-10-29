import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Send, 
  Volume2, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Lightbulb, 
  BookmarkPlus,
  VolumeX,
  MessageCircle,
  ArrowRight
} from 'lucide-react';
import { IChatMessage, IFeedbackItem, ILesson, CEFR } from '../types';
import { sendChatMessage, addVocab } from '../services/api';
import { speechService } from '../services/speech';

interface ChatViewProps {
  initialLesson?: ILesson | null;
  currentLevel: CEFR;
  onLessonCompleted?: (lessonId: string) => void;
  onRefreshProgress?: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  initialLesson,
  currentLevel,
  onLessonCompleted,
  onRefreshProgress
}) => {
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeLesson, setActiveLesson] = useState<ILesson | null>(initialLesson || null);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [openFeedbackIds, setOpenFeedbackIds] = useState<Set<string>>(new Set());

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Start with an empty transcript; only AI-generated messages appear as assistant replies.
  useEffect(() => {
    setMessages([]);
    setRequestError('');
  }, [activeLesson, currentLevel]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    setInputValue('');
    setRequestError('');

    const userMsg: IChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.map(m => ({ role: m.role, content: m.content })),
        mode: activeLesson ? 'lesson' : 'chat',
        contextId: activeLesson?.id,
        lessonContext: activeLesson
          ? `${activeLesson.title}. ${activeLesson.initialScenarioPrompt} Objective: ${activeLesson.objective} Grammar focus: ${activeLesson.grammarFocus}.`
          : undefined
      });

      const assistantMsg: IChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        betterAlternatives: response.betterAlternatives,
        suggestedStarters: response.suggestedStarters,
        vocabularyHighlights: response.vocabularyHighlights,
        timestamp: new Date()
      };

      setMessages(prev => [
        ...prev.map(msg => msg.id === userMsg.id
          ? { ...msg, isCorrect: !response.feedback?.length, feedback: response.feedback || [] }
          : msg),
        assistantMsg
      ]);

      // Play AI voice automatically
      speechService.speak(
        response.reply,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );

      // Check if lesson objective met
      if (activeLesson && onLessonCompleted && messages.length >= 4) {
        onLessonCompleted(activeLesson.id);
      }

      if (onRefreshProgress) {
        onRefreshProgress();
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      setRequestError(err?.message || 'The AI provider did not return a response. Check its connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      speechService.stopListening();
      setIsListening(false);
    } else {
      speechService.startListening(
        (transcript) => {
          setInputValue(transcript);
          handleSendMessage(transcript);
        },
        (listening) => setIsListening(listening),
        (err) => console.warn('Speech error:', err)
      );
    }
  };

  const handleSaveVocab = async (word: string, definition: string) => {
    try {
      await addVocab({
        word,
        definition,
        cefrLevel: currentLevel,
        exampleSentence: `Saved from chat session`
      });
      speechService.playAudioChime('success');
      setSavedWords(prev => new Set(prev).add(word));
    } catch (e) {
      console.error('Failed to save vocab:', e);
    }
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
      {/* Session Context Bar */}
      <div className="glass-panel" style={{
        padding: '12px 20px',
        marginBottom: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: '#10b981',
            boxShadow: '0 0 10px #10b981'
          }} />
          <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#ffffff' }}>
            {activeLesson ? `Lesson Practice: ${activeLesson.title}` : 'Free-Form English Conversation'}
          </span>
          <span className="badge-level" style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#a5b4fc' }}>
            {currentLevel} CEFR
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isSpeaking && (
            <button
              onClick={() => {
                speechService.stopSpeaking();
                setIsSpeaking(false);
              }}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#f43f5e' }}
            >
              <VolumeX size={14} /> Stop Audio
            </button>
          )}

          {activeLesson && (
            <button
              onClick={() => setActiveLesson(null)}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            >
              Exit Lesson
            </button>
          )}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }}>
        {messages.length === 0 && (
          <div style={{ alignSelf: 'center', maxWidth: 520, padding: '18px 22px', borderRadius: 14, background: 'rgba(30, 41, 59, 0.55)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.6 }}>
            {activeLesson
              ? <><strong>{activeLesson.title}</strong><br />{activeLesson.initialScenarioPrompt}<br /><span style={{ color: 'var(--text-muted)' }}>Objective: {activeLesson.objective}</span></>
              : 'Send a message to start a conversation with your AI tutor.'}
          </div>
        )}

        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';

          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
                gap: 8,
                maxWidth: '85%',
                alignSelf: isUser ? 'flex-end' : 'flex-start'
              }}
            >
              {/* User sentence status and message bubble */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isUser && msg.isCorrect !== undefined && (
                  msg.isCorrect ? (
                    <span
                      aria-label="Sentence is correct"
                      title="Sentence is correct"
                      style={{ width: 24, height: 24, borderRadius: '50%', background: '#059669', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                    >
                      <CheckCircle2 size={15} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={openFeedbackIds.has(msg.id) ? 'Hide grammar feedback' : 'Show grammar feedback'}
                      aria-expanded={openFeedbackIds.has(msg.id)}
                      title="Grammar & Vocabulary Feedback"
                      onClick={() => setOpenFeedbackIds(current => {
                        const next = new Set(current);
                        if (next.has(msg.id)) next.delete(msg.id);
                        else next.add(msg.id);
                        return next;
                      })}
                      style={{ width: 24, height: 24, borderRadius: '50%', border: 'none', background: '#f59e0b', color: '#ffffff', fontWeight: 800, fontSize: 15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                    >!
                    </button>
                  )
                )}

                <div
                  style={{
                  background: isUser 
                    ? 'linear-gradient(135deg, #4f46e5, #4338ca)' 
                    : 'rgba(30, 41, 59, 0.85)',
                  border: isUser ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid var(--border-subtle)',
                  borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '14px 18px',
                  color: '#ffffff',
                  fontSize: '0.98rem',
                  lineHeight: 1.6,
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.25)',
                  position: 'relative'
                }}
              >
                {!isUser && (
                  <button
                    onClick={() => speechService.speak(msg.content)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      float: 'right',
                      marginLeft: 10,
                      padding: 2
                    }}
                    title="Listen to pronunciation"
                  >
                    <Volume2 size={16} />
                  </button>
                )}
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                </div>
              </div>

              {/* Show corrections only when the user opens them from the ! marker. */}
              {isUser && !msg.isCorrect && msg.feedback && msg.feedback.length > 0 && openFeedbackIds.has(msg.id) && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: 12,
                  padding: '12px 16px',
                  width: '100%',
                  marginTop: 4
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f87171', fontWeight: 700, fontSize: '0.8rem', marginBottom: 6 }}>
                    <AlertTriangle size={14} /> Grammar & Vocabulary Feedback
                  </div>
                  {msg.feedback.map((fb, fbIdx) => (
                    <div key={fbIdx} style={{ fontSize: '0.85rem', marginBottom: 6 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ textDecoration: 'line-through', color: '#fca5a5' }}>
                          "{fb.original}"
                        </span>
                        <ArrowRight size={14} />
                        <span style={{ color: '#86efac', fontWeight: 600 }}>
                          "{fb.corrected}"
                        </span>
                        <span style={{ fontSize: '0.7rem', padding: '1px 6px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: 4, color: '#cbd5e1' }}>
                          {fb.category}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 3 }}>
                        {fb.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Better Alternatives */}
              {msg.betterAlternatives && msg.betterAlternatives.length > 0 && (
                <div style={{
                  background: 'rgba(6, 182, 212, 0.08)',
                  border: '1px solid rgba(6, 182, 212, 0.25)',
                  borderRadius: 12,
                  padding: '10px 14px',
                  width: '100%',
                  fontSize: '0.82rem',
                  color: '#e2e8f0'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#38bdf8', fontWeight: 700, fontSize: '0.75rem', marginBottom: 4 }}>
                    <Lightbulb size={13} /> Native-Sounding Alternatives
                  </div>
                  {msg.betterAlternatives.map((alt, aIdx) => (
                    <div key={aIdx} style={{ color: '#cbd5e1' }}>• {alt}</div>
                  ))}
                </div>
              )}

              {/* Vocabulary Highlights */}
              {msg.vocabularyHighlights && msg.vocabularyHighlights.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, width: '100%' }}>
                  {msg.vocabularyHighlights.map((v, vIdx) => {
                    const isSaved = savedWords.has(v.word);
                    return (
                      <div
                        key={vIdx}
                        style={{
                          background: 'rgba(15, 23, 42, 0.8)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 8,
                          padding: '6px 10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '0.78rem'
                        }}
                      >
                        <span style={{ fontWeight: 700, color: '#38bdf8' }}>{v.word}</span>
                        <span style={{ color: 'var(--text-muted)' }}>({v.level})</span>
                        <span style={{ color: '#cbd5e1' }}>— {v.definition}</span>
                        <button
                          onClick={() => handleSaveVocab(v.word, v.definition)}
                          disabled={isSaved}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: isSaved ? '#10b981' : '#a5b4fc',
                            cursor: isSaved ? 'default' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                            marginLeft: 4
                          }}
                        >
                          {isSaved ? <CheckCircle2 size={13} /> : <BookmarkPlus size={13} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Clickable Suggested Starters (Only on the latest message) */}
              {index === messages.length - 1 && msg.suggestedStarters && msg.suggestedStarters.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {msg.suggestedStarters.map((starter, sIdx) => (
                    <button
                      key={sIdx}
                      onClick={() => handleSendMessage(starter)}
                      style={{
                        background: 'rgba(99, 102, 241, 0.12)',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        borderRadius: 12,
                        padding: '6px 12px',
                        color: '#c7d2fe',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        textAlign: 'left'
                      }}
                    >
                      <MessageCircle size={14} /> {starter}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', gap: 4 }}>
              <div className="wave-bar" style={{ animationDelay: '0s' }} />
              <div className="wave-bar" style={{ animationDelay: '0.2s' }} />
              <div className="wave-bar" style={{ animationDelay: '0.4s' }} />
            </div>
            <span>AI tutor is analyzing and preparing feedback...</span>
          </div>
        )}

        {requestError && (
          <div role="alert" style={{ alignSelf: 'center', maxWidth: 640, padding: '12px 16px', borderRadius: 10, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', fontSize: '0.85rem' }}>
            AI response unavailable: {requestError}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input & Voice Controls Bar */}
      <div className="glass-panel" style={{
        padding: '12px 16px',
        marginTop: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }}>
        {/* Voice Input Mic Button */}
        <button
          onClick={toggleVoiceInput}
          className={isListening ? 'pulse-listening' : ''}
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            background: isListening 
              ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
              : 'linear-gradient(135deg, #6366f1, #06b6d4)',
            border: 'none',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: isListening 
              ? '0 0 20px rgba(239, 68, 68, 0.6)' 
              : '0 0 15px rgba(99, 102, 241, 0.4)',
            transition: 'all 0.2s ease'
          }}
          title={isListening ? 'Listening... click to stop' : 'Click to speak English'}
        >
          {isListening ? <MicOff size={22} /> : <Mic size={22} />}
        </button>

        {/* Text Input Field */}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
          placeholder={isListening ? "Listening to your voice..." : `Type or speak in English (${currentLevel})...`}
          style={{
            flex: 1,
            background: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: '12px 16px',
            color: '#ffffff',
            fontSize: '0.95rem',
            outline: 'none'
          }}
        />

        {/* Send Button */}
        <button
          onClick={() => handleSendMessage()}
          disabled={!inputValue.trim() || isLoading}
          className="btn-primary"
          style={{
            height: 48,
            padding: '0 20px',
            opacity: !inputValue.trim() || isLoading ? 0.5 : 1
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};
