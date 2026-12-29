import React, { useState, useEffect, useRef } from 'react';
import { 
  Phone, 
  PhoneOff, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Award
} from 'lucide-react';
import { ICallContact, CEFR, IEnrollment } from '../types';
import { getErrorMessage, sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';
import { IconFromName } from './IconFromName';
import { RequestErrorBanner } from './RequestErrorBanner';

interface CallViewProps {
  contacts: ICallContact[];
  currentLevel: CEFR;
  onProgressUpdate?: (progress: IEnrollment) => void;
  onOpenSettings?: () => void;
}

export const CallView: React.FC<CallViewProps> = ({
  contacts,
  currentLevel,
  onProgressUpdate,
  onOpenSettings
}) => {
  const [activeContact, setActiveContact] = useState<ICallContact | null>(null);
  const [callState, setCallState] = useState<'idle' | 'calling' | 'connected' | 'ended'>('idle');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isPartnerSpeaking, setIsPartnerSpeaking] = useState(false);
  const [transcriptLog, setTranscriptLog] = useState<{ id: string; speaker: string; text: string }[]>([]);
  const [callError, setCallError] = useState('');
  const [failedTurnText, setFailedTurnText] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const timerRef = useRef<any>(null);
  const connectTimerRef = useRef<number | null>(null);
  const isCallActive = useRef(false);
  const isMutedRef = useRef(false);
  const transcriptLogRef = useRef<{ id: string; speaker: string; text: string }[]>([]);
  const isSpeakerOnRef = useRef(true);
  const { stop: stopSpeaking } = useSpeechPlayback();
  const { announce } = useLiveAnnouncer();

  useEffect(() => {
    return () => {
      isCallActive.current = false;
      if (connectTimerRef.current !== null) {
        window.clearTimeout(connectTimerRef.current);
        connectTimerRef.current = null;
      }
      speechService.stopListening();
    };
  }, []);

  useEffect(() => {
    if (callState === 'connected') {
      timerRef.current = setInterval(() => {
        setCallDuration(d => d + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  const startCall = (contact: ICallContact) => {
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
    setActiveContact(contact);
    setCallState('calling');
    setCallDuration(0);
    setTranscriptLog([]);
    transcriptLogRef.current = [];
    setCallError('');
    setFailedTurnText(null);
    setIsRetrying(false);
    isCallActive.current = true;
    isMutedRef.current = false;
    setIsMuted(false);
    announce(`Calling ${contact.name}`, 'polite');

    connectTimerRef.current = window.setTimeout(() => {
      connectTimerRef.current = null;
      if (!isCallActive.current) return;
      setCallState('connected');
      announce(`Connected to ${contact.name}`, 'polite');
      const initGreeting = contact.initialCallMessage;
      const initialLog = [{ id: 'init', speaker: contact.name, text: initGreeting }];
      transcriptLogRef.current = initialLog;
      setTranscriptLog(initialLog);

      if (isSpeakerOnRef.current) {
        setIsPartnerSpeaking(true);
        speechService.speak(
          initGreeting,
          () => setIsPartnerSpeaking(true),
          () => {
            setIsPartnerSpeaking(false);
            listenForUserSpeech(contact);
          }
        );
      } else {
        setIsPartnerSpeaking(false);
        listenForUserSpeech(contact);
      }
    }, 2200);
  };

  const listenForUserSpeech = (contact: ICallContact) => {
    if (!isCallActive.current || isMutedRef.current) return;
    speechService.startListening(
      (transcript) => {
        processUserTurn(transcript, contact);
      },
      undefined,
      (err) => console.warn('Call speech error:', err)
    );
  };

  const processUserTurn = async (userText: string, contact: ICallContact) => {
    if (!isCallActive.current) return;
    setCallError('');
    setFailedTurnText(null);

    const historySnapshot = transcriptLogRef.current.slice(-6).map(t => ({
      role: (t.speaker === 'You' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: t.text
    }));
    const entryId = `user-${Date.now()}`;
    setTranscriptLog(prev => {
      const next = [...prev, { id: entryId, speaker: 'You', text: userText }];
      transcriptLogRef.current = next;
      return next;
    });

    try {
      const response = await sendChatMessage({
        message: userText,
        history: historySnapshot,
        mode: 'call',
        contextId: contact.id
      });

      if (response.progress) onProgressUpdate?.(response.progress);
      if (!isCallActive.current) return;
      setTranscriptLog(prev => {
        const next = [...prev, { id: `ai-${Date.now()}`, speaker: contact.name, text: response.reply }];
        transcriptLogRef.current = next;
        return next;
      });

      if (isSpeakerOnRef.current) {
        setIsPartnerSpeaking(true);
        speechService.speak(
          response.reply,
          () => setIsPartnerSpeaking(true),
          () => {
            setIsPartnerSpeaking(false);
            listenForUserSpeech(contact);
          }
        );
      } else {
        setIsPartnerSpeaking(false);
        listenForUserSpeech(contact);
      }
    } catch (e) {
      console.error(e);
      if (isCallActive.current) {
        setTranscriptLog(prev => {
          const next = prev.filter(entry => entry.id !== entryId);
          transcriptLogRef.current = next;
          return next;
        });
        setFailedTurnText(userText);
        setCallError(getErrorMessage(e, 'No reply from the AI provider. Check your AI settings and try again.'));
      }
    }
  };

  const handleRetryTurn = async () => {
    if (!isCallActive.current || !activeContact || !failedTurnText || isRetrying) return;
    const textToRetry = failedTurnText;
    setIsRetrying(true);
    try {
      await processUserTurn(textToRetry, activeContact);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleResumeListening = () => {
    if (!isCallActive.current || !activeContact || isRetrying) return;
    setCallError('');
    setFailedTurnText(null);
    if (!isMutedRef.current) {
      listenForUserSpeech(activeContact);
    }
  };

  const endCall = () => {
    isCallActive.current = false;
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
    speechService.stopListening();
    stopSpeaking();
    setIsPartnerSpeaking(false);
    setCallError('');
    setFailedTurnText(null);
    setIsRetrying(false);
    setCallState('ended');
    announce(activeContact ? `Call ended with ${activeContact.name}` : 'Call ended', 'polite');
  };

  const toggleSpeaker = () => {
    const next = !isSpeakerOnRef.current;
    isSpeakerOnRef.current = next;
    setIsSpeakerOn(next);
    if (!next) {
      stopSpeaking();
      setIsPartnerSpeaking(false);
      if (callState === 'connected' && activeContact && !isMutedRef.current) {
        listenForUserSpeech(activeContact);
      }
    }
    announce(next ? 'Speaker turned on' : 'Speaker turned off', 'polite');
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    isMutedRef.current = next;
    if (next) {
      speechService.stopListening();
    } else if (callState === 'connected' && activeContact) {
      listenForUserSpeech(activeContact);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Calling / connected
  if (activeContact && (callState === 'calling' || callState === 'connected')) {
    return (
      <div className="page" style={{ maxWidth: 560, paddingTop: 28, paddingBottom: 32 }}>
        <div style={{ border: '1px solid var(--ink)', padding: '28px 28px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 450, justifyContent: 'space-between', background: 'var(--paper-raised)' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 68, height: 68, borderRadius: '50%',
              background: 'var(--paper-2)', border: '1px solid var(--rule-strong)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px'
            }}>
              <IconFromName name={activeContact.avatar} size={26} color="var(--ink)" />
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 600, marginBottom: 4 }}>
              {activeContact.name}
            </h1>
            <div className="mono" style={{ marginBottom: 8 }}>{activeContact.role}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: callState === 'connected' ? 'var(--green)' : 'var(--gold)' }}>
              <span role="status">
                {callState === 'calling' ? 'Calling…' : 'On the call'}
              </span>
              {callState === 'connected' && <span> · {formatTime(callDuration)}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, height: 42, margin: '16px 0' }} aria-hidden="true">
            {[...Array(11)].map((_, i) => (
              <div
                key={i}
                className="wave-bar"
                style={{
                  width: 3,
                  background: isPartnerSpeaking ? 'var(--accent)' : 'var(--ink-3)',
                  animationPlayState: isPartnerSpeaking ? 'running' : 'paused',
                  animationDelay: `${i * 0.12}s`
                }}
              />
            ))}
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Call transcript"
            style={{
              borderTop: '1px solid var(--rule)',
              borderBottom: '1px solid var(--rule)',
              padding: '14px 4px',
              width: '100%',
              minHeight: 76,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              fontFamily: 'var(--font-display)',
              fontStyle: 'italic',
              fontSize: '1rem',
              color: 'var(--ink-2)'
            }}
          >
            {transcriptLog.length > 0 ? (
              <span key={transcriptLog.length}>{transcriptLog[transcriptLog.length - 1].text}</span>
            ) : (
              <span>Connecting…</span>
            )}
          </div>

          {callError && (
            <RequestErrorBanner
              error={callError}
              onRetry={failedTurnText ? () => void handleRetryTurn() : undefined}
              onResumeListening={handleResumeListening}
              onOpenSettings={onOpenSettings}
              disabled={isRetrying}
              style={{ marginTop: 16, width: '100%', textAlign: 'left' }}
            />
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 28 }}>
            <button
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              style={{
                width: 50, height: 50, borderRadius: '50%',
                background: isMuted ? 'var(--accent)' : 'transparent',
                border: `1px solid ${isMuted ? 'var(--accent)' : 'var(--rule-strong)'}`,
                color: isMuted ? '#fff' : 'var(--ink)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
              }}
            >
              {isMuted ? <MicOff size={19} /> : <Mic size={19} />}
            </button>

            <button
              onClick={endCall}
              aria-label="End call"
              style={{
                width: 62, height: 62, borderRadius: '50%',
                background: 'var(--accent)', border: '1px solid var(--accent)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
              }}
            >
              <PhoneOff size={24} />
            </button>

            <button
              type="button"
              onClick={toggleSpeaker}
              aria-pressed={isSpeakerOn}
              aria-label={isSpeakerOn ? 'Turn speaker off' : 'Turn speaker on'}
              style={{
                width: 50, height: 50, borderRadius: '50%',
                background: 'transparent',
                border: `1px solid ${isSpeakerOn ? 'var(--ink)' : 'var(--rule-strong)'}`,
                color: isSpeakerOn ? 'var(--ink)' : 'var(--ink-3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
              }}
            >
              {isSpeakerOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Summary
  if (callState === 'ended' && activeContact) {
    return (
      <div className="page" style={{ maxWidth: 720 }}>
        <div className="page-head" style={{ textAlign: 'left' }}>
          <div className="kicker">Call ended</div>
          <h1 className="page-title" style={{ fontSize: '2rem' }}>How the call went</h1>
          <p className="page-lede">A transcript of your conversation with {activeContact.name}, kept for review.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', border: '1px solid var(--rule)', marginBottom: 28 }}>
          <div style={{ padding: '18px 20px', borderRight: '1px solid var(--rule)' }}>
            <div className="mono">Duration</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', marginTop: 2 }}>{formatTime(callDuration)}</div>
          </div>
          <div style={{ padding: '18px 20px' }}>
            <div className="mono">Turns exchanged</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', marginTop: 2 }}>{transcriptLog.length}</div>
          </div>
        </div>

        <div style={{ marginBottom: 28 }}>
          <div className="section-head">
            <h2 className="section-title">Transcript</h2>
            <Award size={16} color="var(--accent)" aria-hidden="true" />
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            {transcriptLog.map((t, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--rule)' }}>
                <span className="mono" style={{ width: 110, flexShrink: 0, color: t.speaker === 'You' ? 'var(--blue)' : 'var(--ink-3)' }}>{t.speaker}</span>
                <span style={{ fontSize: '0.88rem', color: 'var(--ink-2)' }}>{t.text}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            setCallState('idle');
            setActiveContact(null);
          }}
          className="btn-primary"
          style={{ width: '100%' }}
        >
          Back to contacts
        </button>
      </div>
    );
  }

  // 3. Directory
  return (
    <div className="page">
      <div className="page-head">
        <div className="kicker">Phone calls · {currentLevel}</div>
        <h1 className="page-title">Call someone</h1>
        <p className="page-lede">
          A voice-only conversation with no text to fall back on. Each contact answers the phone already in character.
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {contacts.map(c => (
          <article key={c.id} className="split-row" style={{ padding: '20px 0', borderBottom: '1px solid var(--rule)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                border: '1px solid var(--rule-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <IconFromName name={c.avatar} size={19} color="var(--ink-2)" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{c.name}</h2>
                  <span className="mono">{c.role}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--green)' }}>{c.phoneStatus}</span>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-2)', marginTop: 4, maxWidth: '64ch' }}>
                  {c.scenario}
                </p>
              </div>
            </div>

            <button type="button" onClick={() => startCall(c)} className="btn-secondary">
              <Phone size={15} /> Call {c.name.split(' - ')[0]}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
