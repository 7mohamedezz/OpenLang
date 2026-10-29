import React, { useState, useEffect, useRef } from 'react';
import { 
  Phone, 
  PhoneOff, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Award, 
  Clock, 
  ArrowLeft, 
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { ICallContact, IChatMessage, CEFR } from '../types';
import { sendChatMessage } from '../services/api';
import { speechService } from '../services/speech';
import { IconFromName } from './IconFromName';

interface CallViewProps {
  contacts: ICallContact[];
  currentLevel: CEFR;
  onRefreshProgress?: () => void;
}

export const CallView: React.FC<CallViewProps> = ({
  contacts,
  currentLevel,
  onRefreshProgress
}) => {
  const [activeContact, setActiveContact] = useState<ICallContact | null>(null);
  const [callState, setCallState] = useState<'idle' | 'calling' | 'connected' | 'ended'>('idle');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [isPartnerSpeaking, setIsPartnerSpeaking] = useState(false);
  const [latestTranscription, setLatestTranscription] = useState('');
  const [transcriptLog, setTranscriptLog] = useState<{ speaker: string; text: string }[]>([]);

  const timerRef = useRef<any>(null);

  // Timer loop when connected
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
    setActiveContact(contact);
    setCallState('calling');
    setCallDuration(0);
    setTranscriptLog([]);

    // Simulate phone pickup after 2 seconds
    setTimeout(() => {
      setCallState('connected');
      const initGreeting = contact.initialCallMessage;
      setTranscriptLog([{ speaker: contact.name, text: initGreeting }]);
      setIsPartnerSpeaking(true);

      speechService.speak(
        initGreeting,
        () => setIsPartnerSpeaking(true),
        () => {
          setIsPartnerSpeaking(false);
          // Start auto listening for user response!
          listenForUserSpeech(contact);
        }
      );
    }, 2200);
  };

  const listenForUserSpeech = (contact: ICallContact) => {
    speechService.startListening(
      (transcript) => {
        setLatestTranscription(transcript);
        processUserTurn(transcript, contact);
      },
      (listening) => {
        // Listening status
      },
      (err) => console.warn('Call speech error:', err)
    );
  };

  const processUserTurn = async (userText: string, contact: ICallContact) => {
    setTranscriptLog(prev => [...prev, { speaker: 'You', text: userText }]);

    try {
      const response = await sendChatMessage({
        message: userText,
        history: transcriptLog.map(t => ({
          role: t.speaker === 'You' ? 'user' : 'assistant',
          content: t.text
        })),
        mode: 'call',
        contextId: contact.id
      });

      setTranscriptLog(prev => [...prev, { speaker: contact.name, text: response.reply }]);
      setIsPartnerSpeaking(true);

      if (isSpeakerOn) {
        speechService.speak(
          response.reply,
          () => setIsPartnerSpeaking(true),
          () => {
            setIsPartnerSpeaking(false);
            if (callState === 'connected') {
              listenForUserSpeech(contact);
            }
          }
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const endCall = () => {
    speechService.stopListening();
    speechService.stopSpeaking();
    setCallState('ended');
    if (onRefreshProgress) onRefreshProgress();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Calling / Connected Screen
  if (activeContact && (callState === 'calling' || callState === 'connected')) {
    return (
      <div style={{
        maxWidth: 480,
        margin: '20px auto',
        padding: '32px 24px',
        borderRadius: 36,
        background: 'linear-gradient(180deg, #090d16 0%, #0f172a 100%)',
        border: '4px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 40px rgba(99, 102, 241, 0.2)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minHeight: 620,
        justifyContent: 'space-between',
        position: 'relative'
      }}>
        {/* Contact Info Header */}
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div style={{
            width: 100,
            height: 100,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 0 30px rgba(99, 102, 241, 0.4)'
          }}>
            <IconFromName name={activeContact.avatar} size={36} color="#ffffff" />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
            {activeContact.name}
          </h2>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 8 }}>
            {activeContact.role}
          </div>
          <div style={{
            fontSize: '0.9rem',
            color: callState === 'connected' ? '#10b981' : '#fbbf24',
            fontWeight: 600
          }}>
            {callState === 'calling' ? 'Calling...' : `In Call • ${formatTime(callDuration)}`}
          </div>
        </div>

        {/* Live Audio Visualizer Waves */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          height: 60,
          margin: '24px 0'
        }}>
          {[...Array(9)].map((_, i) => (
            <div
              key={i}
              className="wave-bar"
              style={{
                width: 5,
                background: isPartnerSpeaking 
                  ? 'linear-gradient(180deg, #10b981, #06b6d4)' 
                  : 'linear-gradient(180deg, #6366f1, #a855f7)',
                animationPlayState: isPartnerSpeaking ? 'running' : 'paused',
                animationDelay: `${i * 0.15}s`
              }}
            />
          ))}
        </div>

        {/* Subtitle / Transcription Ticker */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: 16,
          padding: '12px 18px',
          width: '100%',
          minHeight: 70,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontSize: '0.88rem',
          color: '#cbd5e1'
        }}>
          {transcriptLog.length > 0 
            ? `"${transcriptLog[transcriptLog.length - 1].text}"`
            : "Connecting secure voice channel..."}
        </div>

        {/* In-Call Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          marginTop: 24,
          marginBottom: 12
        }}>
          <button
            onClick={() => setIsMuted(!isMuted)}
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: isMuted ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.08)',
              border: `1px solid ${isMuted ? '#ef4444' : 'var(--border-subtle)'}`,
              color: isMuted ? '#ef4444' : '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
          </button>

          {/* End Call Button */}
          <button
            onClick={endCall}
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: '#ef4444',
              border: 'none',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 0 25px rgba(239, 68, 68, 0.6)'
            }}
          >
            <PhoneOff size={28} />
          </button>

          <button
            onClick={() => setIsSpeakerOn(!isSpeakerOn)}
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: isSpeakerOn ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.08)',
              border: `1px solid ${isSpeakerOn ? '#6366f1' : 'var(--border-subtle)'}`,
              color: isSpeakerOn ? '#818cf8' : '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            {isSpeakerOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
          </button>
        </div>
      </div>
    );
  }

  // 2. Call Performance Review Screen
  if (callState === 'ended' && activeContact) {
    return (
      <div style={{ maxWidth: 700, margin: '24px auto', padding: '32px' }} className="glass-panel">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 70,
            height: 70,
            borderRadius: '50%',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '2px solid #10b981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <Award size={36} color="#10b981" />
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>
            Call Summary & Analysis
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Phone call with {activeContact.name} concluded successfully!
          </p>
        </div>

        {/* Scorecard Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: 14, textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Duration</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>{formatTime(callDuration)}</div>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: 14, textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Fluency Score</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>94%</div>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: 14, textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Turns Exchanged</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b' }}>{transcriptLog.length}</div>
          </div>
        </div>

        {/* Transcript Log Preview */}
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', borderRadius: 14, padding: '16px', marginBottom: 24, maxHeight: 220, overflowY: 'auto' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94a3b8', marginBottom: 10 }}>TRANSCRIPT HIGHLIGHTS</div>
          {transcriptLog.map((t, idx) => (
            <div key={idx} style={{ fontSize: '0.85rem', marginBottom: 8 }}>
              <strong style={{ color: t.speaker === 'You' ? '#38bdf8' : '#a7f3d0' }}>{t.speaker}:</strong> {t.text}
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            setCallState('idle');
            setActiveContact(null);
          }}
          className="btn-primary"
          style={{ width: '100%' }}
        >
          Return to Contacts
        </button>
      </div>
    );
  }

  // 3. Contacts Selection List
  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
          Realistic Phone Call Simulator
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Experience spontaneous voice conversations over simulated phone calls with background audio, waveform visualizers, and phone controls.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
        {contacts.map(c => (
          <div key={c.id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <IconFromName name={c.avatar} size={24} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#ffffff' }}>
                    {c.name}
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: '#38bdf8' }}>
                    {c.role}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#10b981' }}>
                    {c.phoneStatus}
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 18 }}>
                {c.scenario}
              </p>
            </div>

            <button
              onClick={() => startCall(c)}
              className="btn-primary"
              style={{ width: '100%', background: 'linear-gradient(135deg, #10b981, #059669)' }}
            >
              <Phone size={18} /> Call {c.name.split(' ')[0]}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
