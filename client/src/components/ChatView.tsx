import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Send, 
  Volume2, 
  CheckCircle2, 
  AlertTriangle, 
  Lightbulb, 
  BookmarkPlus,
  VolumeX,
  MessageCircle,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { IChatMessage, ILesson, CEFR, IEnrollment } from '../types';
import { getErrorMessage, sendChatMessage, addVocab, fetchThread, saveThread, clearThread } from '../services/api';
import { speechService } from '../services/speech';
import { RequestErrorBanner } from './RequestErrorBanner';
import { IconButton } from './ui';
import { LangText } from './LangText';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';

interface ChatViewProps {
  initialLesson?: ILesson | null;
  currentLevel: CEFR;
  language: string;
  languageName: string;
  onLessonCompleted?: (lessonId: string) => void;
  onLessonClosed?: () => void;
  onProgressUpdate?: (progress: IEnrollment) => void;
  onReviewUpdated?: () => void;
  onOpenSettings?: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  initialLesson,
  currentLevel,
  language,
  languageName,
  onLessonCompleted,
  onLessonClosed,
  onProgressUpdate,
  onReviewUpdated,
  onOpenSettings
}) => {
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const { isSpeaking, stop: stopSpeaking } = useSpeechPlayback();
  const { announce } = useLiveAnnouncer();
  const [activeLesson, setActiveLesson] = useState<ILesson | null>(initialLesson || null);
  const [lessonCompleted, setLessonCompleted] = useState(false);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [openFeedbackIds, setOpenFeedbackIds] = useState<Set<string>>(new Set());
  const [threadSummary, setThreadSummary] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const threadMode = activeLesson ? 'lesson' : 'chat';
  const threadContextId = activeLesson?.id || 'free';

  useEffect(() => {
    let cancelled = false;
    setRequestError('');
    setFailedMessage(null);
    setLessonCompleted(false);
    fetchThread(language, threadMode, threadContextId)
      .then(thread => {
        if (cancelled) return;
        setMessages(thread?.messages?.length ? thread.messages : []);
        setThreadSummary(thread?.summary || '');
      })
      .catch(() => {
        if (!cancelled) {
          setMessages([]);
          setThreadSummary('');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [language, threadMode, threadContextId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleClearThread = async () => {
    if (isLoading) return;
    stopSpeaking();
    setMessages([]);
    setThreadSummary('');
    setRequestError('');
    setFailedMessage(null);
    setOpenFeedbackIds(new Set());
    try {
      await clearThread(language, threadMode, threadContextId);
    } catch (e) {
      console.error('Failed to clear chat thread:', e);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;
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

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    announce('Tutor is reading your answer', 'polite');

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        mode: activeLesson ? 'lesson' : 'chat',
        language,
        contextId: activeLesson?.id,
        lessonContext: activeLesson
          ? `${activeLesson.title}. ${activeLesson.scenario?.prompt ?? ''} Objective: ${activeLesson.objective} Grammar focus: ${activeLesson.grammarFocus}.`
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

      const updatedMessages: IChatMessage[] = [
        ...messages,
        { ...userMsg, isCorrect: !response.feedback?.length, feedback: response.feedback || [] },
        assistantMsg
      ];
      setMessages(updatedMessages);
      saveThread({
        language,
        mode: threadMode,
        contextId: threadContextId,
        messages: updatedMessages
      }).then(saved => {
        if (saved?.summary) setThreadSummary(saved.summary);
      }).catch(e => console.error('Failed to save chat thread:', e));

      speechService.speakAuto(response.reply);

      if (response.progress) {
        onProgressUpdate?.(response.progress);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages(prev => prev.filter(m => m.id !== userMsg.id));
      setInputValue(prev => (prev.trim() ? prev : text));
      setFailedMessage(text);
      setRequestError(getErrorMessage(err, 'The AI provider did not return a response. Check its connection and try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkLessonComplete = () => {
    if (!activeLesson || !onLessonCompleted) return;
    onLessonCompleted(activeLesson.id);
    setLessonCompleted(true);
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
      const { progress } = await addVocab({
        language,
        word,
        definition,
        cefrLevel: currentLevel,
        exampleSentence: `Saved from chat session`
      });
      if (progress) onProgressUpdate?.(progress);
      speechService.playAudioChime('success');
      setSavedWords(prev => new Set(prev).add(word));
      if (onReviewUpdated) onReviewUpdated();
    } catch (e) {
      console.error('Failed to save vocab:', e);
    }
  };

  return (
    <div className="page page--narrow chat-shell">
      {/* Session header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ink)', marginBottom: 4 }}>
        <div>
          <div className="kicker" style={{ marginBottom: 3 }}>
            {activeLesson ? 'Lesson practice' : 'Free conversation'}
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            {activeLesson ? activeLesson.title : 'Speak with your tutor'}
          </h1>
          {activeLesson && (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-2)', marginTop: 4, maxWidth: '60ch' }}>
              {activeLesson.objective}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge-level" style={{ color: 'var(--blue)' }}>{currentLevel}</span>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void handleClearThread()}
              disabled={isLoading}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
              title="Delete this chat and start fresh"
            >
              <RotateCcw size={13} aria-hidden="true" /> New chat
            </button>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
            >
              <VolumeX size={13} aria-hidden="true" /> Stop audio
            </button>
          )}

          {activeLesson && (
            <button
              onClick={() => {
                if (!lessonCompleted) handleMarkLessonComplete();
              }}
              disabled={lessonCompleted}
              className={lessonCompleted ? 'btn-secondary' : 'btn-primary'}
              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
            >
              <CheckCircle2 size={13} /> {lessonCompleted ? 'Lesson complete' : 'Mark complete'}
            </button>
          )}

          {activeLesson && (
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setActiveLesson(null);
                onLessonClosed?.();
              }}
              className="btn-secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
            >
              Exit lesson
            </button>
          )}
        </div>
      </div>

      {/* Transcript */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Conversation transcript"
        style={{ flex: 1, overflowY: 'auto', padding: '22px 2px', display: 'flex', flexDirection: 'column', gap: 26 }}
      >
        {threadSummary && (
          <div style={{ padding: '10px 14px', borderLeft: '2px solid var(--blue)', background: 'var(--blue-wash)', fontSize: '0.82rem', color: 'var(--ink-2)' }}>
            <div className="mono" style={{ fontSize: '0.66rem', color: 'var(--blue)', marginBottom: 4 }}>Compacted memory</div>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{threadSummary}</div>
          </div>
        )}

        {messages.length === 0 && (
          <div style={{ alignSelf: 'flex-start', maxWidth: 540, paddingLeft: 14, borderLeft: '2px solid var(--rule-strong)' }}>
            <div className="mono" style={{ marginBottom: 5 }}>Tutor</div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.06rem', lineHeight: 1.65, color: 'var(--ink-2)' }}>
              {activeLesson
                ? <>{activeLesson.scenario?.prompt}</>
                : `Write or speak in ${languageName}. Your tutor replies and marks anything worth correcting.`}
            </p>
            {activeLesson && (
              <p className="mono" style={{ marginTop: 8 }}>
                Grammar focus · {activeLesson.grammarFocus}
              </p>
            )}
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
                maxWidth: '86%',
                alignSelf: isUser ? 'flex-end' : 'flex-start'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flexDirection: isUser ? 'row-reverse' : 'row' }}>
                {isUser && msg.isCorrect !== undefined && (
                  msg.isCorrect ? (
                    <span
                      aria-label="Sentence is correct"
                      title="Sentence is correct"
                      style={{ width: 18, height: 18, color: 'var(--green)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 5 }}
                    >
                      <CheckCircle2 size={15} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={openFeedbackIds.has(msg.id) ? 'Hide grammar feedback' : 'Show grammar feedback'}
                      aria-expanded={openFeedbackIds.has(msg.id)}
                      title="Show correction"
                      onClick={() => setOpenFeedbackIds(current => {
                        const next = new Set(current);
                        if (next.has(msg.id)) next.delete(msg.id);
                        else next.add(msg.id);
                        return next;
                      })}
                      style={{ width: 18, height: 18, borderRadius: 0, border: '1px solid var(--accent)', background: 'transparent', color: 'var(--accent-ink)', fontFamily: 'var(--font-mono)', fontSize: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, marginTop: 5 }}
                    >
                      !
                    </button>
                  )
                )}

                <div
                  style={{
                    background: isUser ? 'var(--paper-2)' : 'transparent',
                    border: 0,
                    borderRight: isUser ? '2px solid var(--ink)' : 0,
                    borderLeft: isUser ? 0 : '2px solid var(--rule-strong)',
                    padding: isUser ? '10px 14px' : '0 0 0 14px',
                    color: 'var(--ink)',
                    fontSize: isUser ? '0.98rem' : '1.04rem',
                    fontFamily: isUser ? 'var(--font-sans)' : 'var(--font-display)',
                    lineHeight: 1.65
                  }}
                >
                  <div className="mono" style={{ fontSize: '0.64rem', marginBottom: 3, textAlign: isUser ? 'right' : 'left' }}>
                    {isUser ? 'You' : 'Tutor'}
                  </div>
                  {!isUser && (
                    <IconButton
                      label="Listen to pronunciation"
                      title="Listen to pronunciation"
                      onClick={() => speechService.speak(msg.content)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--ink-3)', cursor: 'pointer', float: 'right', marginLeft: 10, padding: 2 }}
                    >
                      <Volume2 size={15} />
                    </IconButton>
                  )}
                  <LangText as="div" lang={language} style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</LangText>
                </div>
              </div>

              {/* Correction */}
              {isUser && !msg.isCorrect && msg.feedback && msg.feedback.length > 0 && openFeedbackIds.has(msg.id) && (
                <div style={{ borderLeft: '2px solid var(--accent)', padding: '4px 0 4px 12px', width: '100%', marginTop: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-ink)', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginBottom: 6 }}>
                    <AlertTriangle size={12} /> Correction
                  </div>
                  {msg.feedback.map((fb, fbIdx) => (
                    <div key={fbIdx} style={{ fontSize: '0.86rem', marginBottom: 7 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <LangText lang={language} style={{ textDecoration: 'line-through', color: 'var(--ink-3)' }}>
                          {fb.original}
                        </LangText>
                        <ArrowRight size={12} color="var(--accent)" />
                        <LangText lang={language} style={{ color: 'var(--ink)', fontWeight: 600 }}>
                          {fb.corrected}
                        </LangText>
                        <span className="mono" style={{ fontSize: '0.64rem' }}>{fb.category}</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-2)', fontStyle: 'italic', marginTop: 2 }}>
                        {fb.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {msg.betterAlternatives && msg.betterAlternatives.length > 0 && (
                <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 8, width: '100%', fontSize: '0.84rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ink-3)', fontFamily: 'var(--font-mono)', fontSize: '0.66rem', marginBottom: 3 }}>
                    <Lightbulb size={12} /> A more natural way to say it
                  </div>
                  {msg.betterAlternatives.map((alt, aIdx) => (
                    <LangText as="div" key={aIdx} lang={language} style={{ color: 'var(--ink-2)', fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>{alt}</LangText>
                  ))}
                </div>
              )}

              {msg.vocabularyHighlights && msg.vocabularyHighlights.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, width: '100%' }}>
                  {msg.vocabularyHighlights.map((v, vIdx) => {
                    const isSaved = savedWords.has(v.word);
                    return (
                      <div key={vIdx} className="chip" style={{ gap: 7, fontSize: '0.76rem' }}>
                        <LangText lang={language} style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.9rem' }}>{v.word}</LangText>
                        <span className="mono" style={{ fontSize: '0.62rem' }}>{v.level}</span>
                        <span style={{ color: 'var(--ink-2)' }}>{v.definition}</span>
                        <IconButton
                          label={isSaved ? 'Saved to vocabulary' : `Save ${v.word} to vocabulary`}
                          onClick={() => handleSaveVocab(v.word, v.definition)}
                          disabled={isSaved}
                          style={{ background: 'transparent', border: 'none', color: isSaved ? 'var(--green)' : 'var(--ink-3)', cursor: isSaved ? 'default' : 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}
                        >
                          {isSaved ? <CheckCircle2 size={12} /> : <BookmarkPlus size={12} />}
                        </IconButton>
                      </div>
                    );
                  })}
                </div>
              )}

              {index === messages.length - 1 && msg.suggestedStarters && msg.suggestedStarters.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                  {msg.suggestedStarters.map((starter, sIdx) => (
                    <button
                      key={sIdx}
                      onClick={() => handleSendMessage(starter)}
                      className="chip"
                      style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '0.86rem', textAlign: 'left' }}
                    >
                      <MessageCircle size={12} aria-hidden="true" /> <LangText lang={language}>{starter}</LangText>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink-3)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 26 }} aria-hidden="true">
              <div className="wave-bar" style={{ animationDelay: '0s' }} />
              <div className="wave-bar" style={{ animationDelay: '0.2s' }} />
              <div className="wave-bar" style={{ animationDelay: '0.4s' }} />
            </div>
            <span>Tutor is reading your answer</span>
          </div>
        )}

        {requestError && (
          <RequestErrorBanner
            error={requestError}
            onRetry={failedMessage ? () => void handleSendMessage(failedMessage) : undefined}
            onOpenSettings={onOpenSettings}
            disabled={isLoading}
            style={{ alignSelf: 'flex-start', maxWidth: 640 }}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div style={{ borderTop: '1px solid var(--ink)', paddingTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <IconButton
          label={isListening ? 'Stop listening' : 'Start voice input'}
          title={isListening ? 'Listening — click to stop' : 'Speak your answer'}
          pressed={isListening}
          onClick={toggleVoiceInput}
          className={isListening ? 'pulse-listening' : ''}
          style={{
            width: 42,
            height: 42,
            borderRadius: 0,
            background: isListening ? 'var(--accent)' : 'transparent',
            border: '1px solid ' + (isListening ? 'var(--accent)' : 'var(--rule-strong)'),
            color: isListening ? '#fff' : 'var(--ink)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        </IconButton>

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
          placeholder={isListening ? 'Listening…' : `Write in ${languageName} (${currentLevel})…`}
          aria-label="Your message"
          style={{ flex: 1, padding: '11px 14px' }}
        />

        <IconButton
          label="Send message"
          onClick={() => handleSendMessage()}
          disabled={!inputValue.trim() || isLoading}
          className="btn-primary"
          style={{ height: 42, width: 46, padding: 0, flexShrink: 0 }}
        >
          <Send size={16} />
        </IconButton>
      </div>
    </div>
  );
};
