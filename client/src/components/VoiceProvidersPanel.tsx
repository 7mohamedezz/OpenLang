import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Key,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Volume2
} from 'lucide-react';
import { ILanguage } from '../types';
import {
  VoiceAdminStatus,
  VoiceConnectionTestResult,
  VoiceOption,
  VoiceProviderStatus,
  VoiceTranscriptionResponse,
  fetchVoiceAdminStatus,
  fetchVoiceProviderVoices,
  removeVoiceProviderKey,
  saveVoiceProviderKey,
  testVoiceProviderConnection,
  testVoiceProviderTranscription,
  testVoiceProviderTts,
  updateVoiceDefaults,
  updateVoiceProviderConfig
} from '../services/voice';

interface VoiceProvidersPanelProps {
  language?: ILanguage;
}

interface Notice {
  type: 'success' | 'error' | 'info';
  text: string;
}

const FALLBACK_VARIANTS = [
  { code: 'en-US', label: 'American English' },
  { code: 'en-GB', label: 'British English' }
];

const DEFAULT_SAMPLE = 'Hello! This is a sample of my AI voice. How does it sound?';

function variantsFor(language?: ILanguage) {
  if (language?.variants?.length) return language.variants;
  return FALLBACK_VARIANTS;
}

function NoticeLine({ notice }: { notice: Notice }) {
  const color = notice.type === 'success' ? 'var(--green)' : notice.type === 'error' ? 'var(--accent-ink)' : 'var(--blue)';
  const background = notice.type === 'success' ? 'var(--green-wash)' : notice.type === 'error' ? 'var(--accent-wash)' : 'var(--blue-wash)';
  const Icon = notice.type === 'success' ? CheckCircle2 : notice.type === 'info' ? ShieldCheck : AlertCircle;
  return (
    <div
      role={notice.type === 'error' ? 'alert' : 'status'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 12px',
        border: `1px solid ${color}`,
        background,
        color: 'var(--ink)',
        borderRadius: 2,
        fontSize: '0.84rem'
      }}
    >
      <Icon size={16} color={color} aria-hidden="true" />
      <span>{notice.text}</span>
    </div>
  );
}

function ProviderCard({
  provider,
  language,
  onStatusChange
}: {
  provider: VoiceProviderStatus;
  language?: ILanguage;
  onStatusChange: (status: VoiceAdminStatus) => void;
}) {
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState<null | 'connect' | 'remove' | 'config'>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [connection, setConnection] = useState<VoiceConnectionTestResult | null>(null);

  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [voicesError, setVoicesError] = useState('');
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  const [selectedVariant, setSelectedVariant] = useState(
    language?.defaultVariant || variantsFor(language)[0]?.code || 'en-US'
  );
  const [sampleText, setSampleText] = useState(DEFAULT_SAMPLE);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [ttsLatencyMs, setTtsLatencyMs] = useState<number | null>(null);
  const [ttsError, setTtsError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsRequestId = useRef(0);

  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcription, setTranscription] = useState<VoiceTranscriptionResponse | null>(null);
  const [transcribeError, setTranscribeError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const variants = variantsFor(language);
  const languageCode = selectedVariant.split('-')[0];
  const currentVoiceId = provider.ttsVoiceId || provider.defaultVoiceId || '';
  const currentTtsModel = provider.ttsModel || provider.defaultTtsModel;
  const currentSttModel = provider.sttModel || provider.defaultSttModel;

  useEffect(() => {
    setSelectedVariant(language?.defaultVariant || variantsFor(language)[0]?.code || 'en-US');
  }, [language]);

  const releaseAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
      } catch {
        // Ignore cleanup failures.
      }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setHasAudio(false);
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      ttsRequestId.current += 1;
      const audio = audioRef.current;
      if (audio) {
        audio.onended = null;
        audio.onerror = null;
        try {
          audio.pause();
        } catch {
          // Ignore cleanup failures.
        }
        audioRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Ignore cleanup failures.
          }
        }
      }
      micStreamRef.current?.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    };
  }, []);

  const loadVoices = async () => {
    setVoicesLoading(true);
    setVoicesError('');
    try {
      const list = await fetchVoiceProviderVoices(provider.id);
      setVoices(list);
      setVoicesLoaded(true);
    } catch (error: any) {
      setVoicesError(error?.message || 'Could not load voices.');
      setVoicesLoaded(false);
    } finally {
      setVoicesLoading(false);
    }
  };

  useEffect(() => {
    if (provider.configured && provider.capabilities.includes('tts') && !voicesLoaded && !voicesLoading) {
      void loadVoices();
    }
    // Reload when the provider key source changes (for example after saving/removing a key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider.id, provider.configured, provider.keySource]);

  const handleConnect = async () => {
    setBusy('connect');
    setNotice(null);
    setConnection(null);
    try {
      const typedKey = keyInput.trim();
      if (typedKey) {
        const nextStatus = await saveVoiceProviderKey(provider.id, typedKey);
        onStatusChange(nextStatus);
        setKeyInput('');
      } else if (!provider.configured) {
        throw new Error('Enter an API key first, then connect.');
      }
      const result = await testVoiceProviderConnection(provider.id);
      setConnection(result);
      if (result.success) {
        setNotice({ type: 'success', text: 'Connection test passed.' });
        void loadVoices();
      }
    } catch (error: any) {
      setNotice({ type: 'error', text: error?.message || 'Connection test failed.' });
    } finally {
      setBusy(null);
    }
  };

  const handleRemoveKey = async () => {
    setBusy('remove');
    setNotice(null);
    setConnection(null);
    try {
      const nextStatus = await removeVoiceProviderKey(provider.id);
      onStatusChange(nextStatus);
      setVoices([]);
      setVoicesLoaded(false);
      setKeyInput('');
      ttsRequestId.current += 1;
      setTtsLoading(false);
      releaseAudio();
      setNotice({ type: 'info', text: 'Stored API key removed. Browser voice is used when no provider is configured.' });
    } catch (error: any) {
      setNotice({ type: 'error', text: error?.message || 'Could not remove API key.' });
    } finally {
      setBusy(null);
    }
  };

  const saveConfig = async (patch: { ttsVoiceId?: string; ttsModel?: string; sttModel?: string }) => {
    setBusy('config');
    setNotice(null);
    try {
      const nextStatus = await updateVoiceProviderConfig(provider.id, patch);
      onStatusChange(nextStatus);
      setNotice({ type: 'success', text: 'Voice settings saved.' });
    } catch (error: any) {
      setNotice({ type: 'error', text: error?.message || 'Could not save voice settings.' });
    } finally {
      setBusy(null);
    }
  };

  const handleTestVoice = async () => {
    const text = sampleText.trim();
    if (!text) {
      setTtsError('Enter a sample sentence to test the voice.');
      return;
    }
    const requestId = ++ttsRequestId.current;
    releaseAudio();
    setTtsError('');
    setTtsLatencyMs(null);
    setTtsLoading(true);
    try {
      const result = await testVoiceProviderTts(provider.id, {
        text,
        voiceId: currentVoiceId || voices[0]?.id,
        model: currentTtsModel,
        language: languageCode,
        variant: selectedVariant,
        speed: 1
      });
      if (requestId !== ttsRequestId.current) return;
      const url = URL.createObjectURL(result.blob);
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      setHasAudio(true);
      setTtsLatencyMs(result.latencyMs);
      audio.onended = () => {
        if (audioRef.current === audio) setIsPlaying(false);
      };
      audio.onerror = () => {
        if (audioRef.current === audio) {
          setIsPlaying(false);
          setTtsError('Generated audio could not be played in this browser.');
        }
      };
      try {
        await audio.play();
        if (requestId === ttsRequestId.current && audioRef.current === audio) setIsPlaying(true);
      } catch {
        if (requestId === ttsRequestId.current && audioRef.current === audio) {
          setIsPlaying(false);
          setTtsError('Audio was generated but playback was blocked. Click Replay.');
        }
      }
    } catch (error: any) {
      if (requestId === ttsRequestId.current) {
        setTtsError(error?.message || 'Voice test failed.');
      }
    } finally {
      if (requestId === ttsRequestId.current) setTtsLoading(false);
    }
  };

  const handleStopVoice = () => {
    ttsRequestId.current += 1;
    setTtsLoading(false);
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
  };

  const handleReplayVoice = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      await audio.play();
      setIsPlaying(true);
      setTtsError('');
    } catch {
      setIsPlaying(false);
      setTtsError('Replay was blocked. Click Test voice again.');
    }
  };

  const handleStartRecording = async () => {
    setTranscribeError('');
    setTranscription(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setTranscribeError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const chunks = chunksRef.current.slice();
        const mimeType = recorder.mimeType || 'audio/webm';
        recorder.ondataavailable = null;
        mediaRecorderRef.current = null;
        micStreamRef.current?.getTracks().forEach(track => track.stop());
        micStreamRef.current = null;
        chunksRef.current = [];
        setIsRecording(false);
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size) {
          setTranscribeError('No audio was recorded. Try again.');
          return;
        }
        setTranscribing(true);
        testVoiceProviderTranscription(provider.id, blob, {
          language: languageCode,
          model: currentSttModel
        }).then(result => {
          setTranscription(result);
        }).catch((error: any) => {
          setTranscribeError(error?.message || 'Transcription test failed.');
        }).finally(() => {
          setTranscribing(false);
        });
      };
      recorder.start();
      setIsRecording(true);
    } catch (error: any) {
      micStreamRef.current?.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
      setTranscribeError(error?.message || 'Could not start microphone recording. Check microphone permission.');
    }
  };

  const handleStopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch (error: any) {
        setTranscribeError(error?.message || 'Could not stop recording.');
        setIsRecording(false);
      }
    }
  };

  const configured = provider.configured;
  const supportedCaps = provider.capabilities.map(capability => capability.toUpperCase()).join(' + ');
  const pillText = connection?.success
    ? 'Connected'
    : connection && !connection.success
      ? 'Connection failed'
      : configured
        ? 'Key configured'
        : 'Not configured';
  const pillColor = connection?.success || (configured && !connection)
    ? 'var(--green)'
    : connection && !connection.success
      ? 'var(--accent-ink)'
      : 'var(--ink-3)';
  const pillBg = connection?.success || (configured && !connection)
    ? 'var(--green-wash)'
    : connection && !connection.success
      ? 'var(--accent-wash)'
      : 'var(--paper-2)';

  const voiceOptions: { id: string; label: string }[] = voices.map(voice => ({
    id: voice.id,
    label: `${voice.name}${voice.category ? ` · ${voice.category}` : ''}${voice.labels?.accent ? ` · ${voice.labels.accent}` : ''}`
  }));
  if (currentVoiceId && !voiceOptions.some(option => option.id === currentVoiceId)) {
    voiceOptions.unshift({ id: currentVoiceId, label: `${currentVoiceId} (default voice)` });
  }

  return (
    <section className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>{provider.name}</h3>
            <span style={{
              padding: '3px 9px',
              borderRadius: 999,
              border: `1px solid ${pillColor}`,
              background: pillBg,
              color: pillColor,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.02em'
            }}>
              {pillText}
            </span>
          </div>
          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {supportedCaps} · {provider.keySource === 'db'
              ? `Stored key ${provider.maskedKey || '(unreadable; check local voice key storage)'}`
              : 'No API key stored'}
          </div>
        </div>
        {configured && (
          <button
            type="button"
            onClick={handleRemoveKey}
            disabled={busy !== null}
            className="btn-danger"
            style={{ padding: '7px 12px', fontSize: '0.8rem' }}
          >
            {busy === 'remove' ? <Loader2 size={14} /> : <Trash2 size={14} />}
            Remove key
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 220 }}>
          <input
            type={showKey ? 'text' : 'password'}
            value={keyInput}
            onChange={event => setKeyInput(event.target.value)}
            disabled={busy !== null}
            autoComplete="off"
            spellCheck={false}
            aria-label={`${provider.name} API key`}
            placeholder={configured
              ? `Saved (${provider.maskedKey || 'encrypted'}) — paste a new key to replace`
              : 'Paste API key'}
            style={{ width: '100%', paddingRight: 40 }}
          />
          <button
            type="button"
            onClick={() => setShowKey(current => !current)}
            aria-label={showKey ? 'Hide API key input' : 'Show API key input'}
            style={{
              position: 'absolute',
              right: 6,
              top: '50%',
              transform: 'translateY(-50%)',
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-3)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex'
            }}
          >
            {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <button
          type="button"
          onClick={handleConnect}
          disabled={busy !== null || (!configured && !keyInput.trim())}
          className="btn-primary"
          style={{ padding: '9px 16px', fontSize: '0.84rem' }}
        >
          {busy === 'connect' ? <Loader2 size={15} /> : <Key size={15} />}
          {busy === 'connect' ? 'Connecting…' : 'Connect / Test'}
        </button>
      </div>

      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
        Keys are sent to the local server, encrypted at rest, and never returned to the browser.
      </div>

      {connection && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.84rem',
            color: connection.success ? 'var(--green)' : 'var(--accent-ink)'
          }}
        >
          {connection.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>
            {connection.success ? 'Connection test passed' : 'Connection test failed'} in {connection.latencyMs} ms
            {connection.message ? ` — ${connection.message}` : ''}
          </span>
        </div>
      )}
      {notice && <NoticeLine notice={notice} />}

      {configured && provider.capabilities.includes('tts') && (
        <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
              TTS voice
              <select
                value={currentVoiceId}
                disabled={busy !== null || voicesLoading || !voiceOptions.length}
                onChange={event => void saveConfig({ ttsVoiceId: event.target.value })}
              >
                {!voiceOptions.length && <option value="">{voicesLoading ? 'Loading voices…' : 'No voices available'}</option>}
                {voiceOptions.map(option => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
              TTS model
              <select
                value={currentTtsModel}
                disabled={busy !== null}
                onChange={event => void saveConfig({ ttsModel: event.target.value })}
              >
                {provider.ttsModels.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.label}{model.maxChars ? ` · ${model.maxChars.toLocaleString()} chars` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
              Language / accent
              <select
                value={selectedVariant}
                onChange={event => setSelectedVariant(event.target.value)}
              >
                {variants.map(variant => (
                  <option key={variant.code} value={variant.code}>
                    {variant.label} ({variant.code})
                  </option>
                ))}
              </select>
            </label>
          </div>
          {voicesLoading && (
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Loader2 size={13} /> Loading {provider.name} voices…
            </div>
          )}
          {voicesError && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--accent-ink)' }}>
              <AlertCircle size={15} /> {voicesError}
              <button
                type="button"
                onClick={() => void loadVoices()}
                disabled={voicesLoading}
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                <RefreshCw size={12} /> Retry voices
              </button>
            </div>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
            Sample sentence
            <textarea
              value={sampleText}
              onChange={event => setSampleText(event.target.value)}
              rows={2}
              style={{ resize: 'vertical', minHeight: 64 }}
              placeholder="Type a sentence to test the voice"
            />
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => void handleTestVoice()}
              disabled={ttsLoading || !sampleText.trim()}
              className="btn-primary"
              style={{ padding: '9px 16px', fontSize: '0.84rem' }}
            >
              {ttsLoading ? <Loader2 size={15} /> : <Volume2 size={15} />}
              {ttsLoading ? 'Generating…' : 'Test voice'}
            </button>
            <button
              type="button"
              onClick={handleStopVoice}
              disabled={!ttsLoading && !isPlaying}
              className="btn-secondary"
              style={{ padding: '9px 14px', fontSize: '0.84rem' }}
            >
              <Square size={14} /> Stop
            </button>
            <button
              type="button"
              onClick={() => void handleReplayVoice()}
              disabled={!hasAudio || ttsLoading || isPlaying}
              className="btn-secondary"
              style={{ padding: '9px 14px', fontSize: '0.84rem' }}
            >
              <RotateCcw size={14} /> Replay
            </button>
            {ttsLatencyMs !== null && (
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--green)', fontWeight: 600 }}>
                {ttsLatencyMs} ms
              </span>
            )}
            {isPlaying && (
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--blue)' }}>Playing…</span>
            )}
          </div>
          {ttsError && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--accent-ink)' }}>
              <AlertCircle size={15} /> {ttsError}
            </div>
          )}
        </div>
      )}

      {configured && provider.capabilities.includes('stt') && (
        <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 700, color: 'var(--ink)' }}>
            <Mic size={16} color="var(--blue)" /> Test microphone transcription
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
              STT model
              <select
                value={currentSttModel}
                disabled={busy !== null}
                onChange={event => void saveConfig({ sttModel: event.target.value })}
              >
                {provider.sttModels.map(model => (
                  <option key={model.id} value={model.id}>{model.label}</option>
                ))}
              </select>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
              Recording language
              <div className="mono" style={{ padding: '9px 10px', border: '1px solid var(--rule)', background: 'var(--paper-2)', color: 'var(--ink-2)', fontSize: '0.8rem' }}>
                {selectedVariant} ({languageCode})
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {!isRecording ? (
              <button
                type="button"
                onClick={() => void handleStartRecording()}
                disabled={transcribing}
                className="btn-primary"
                style={{ padding: '9px 16px', fontSize: '0.84rem' }}
              >
                {transcribing ? <Loader2 size={15} /> : <Mic size={15} />}
                {transcribing ? 'Transcribing…' : 'Start recording'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="btn-danger"
                style={{ padding: '9px 16px', fontSize: '0.84rem' }}
              >
                <Square size={14} /> Stop recording
              </button>
            )}
            {transcribing && (
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--blue)' }}>Sending to {provider.name}…</span>
            )}
            {isRecording && (
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--accent-ink)' }}>Recording…</span>
            )}
          </div>
          {transcribeError && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--accent-ink)' }}>
              <AlertCircle size={15} /> {transcribeError}
            </div>
          )}
          {transcription && (
            <div style={{
              padding: '12px 14px',
              border: '1px solid var(--rule)',
              background: 'var(--paper-2)',
              borderRadius: 2,
              fontSize: '0.88rem',
              color: 'var(--ink)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Play size={14} color="var(--green)" />
                <strong>Transcript</strong>
                {transcription.latencyMs !== undefined && (
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--green)', fontWeight: 600 }}>
                    {transcription.latencyMs} ms
                  </span>
                )}
                {transcription.language && (
                  <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    detected: {transcription.language}
                  </span>
                )}
              </div>
              <div>{transcription.text || '(empty transcript)'}</div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export const VoiceProvidersPanel: React.FC<VoiceProvidersPanelProps> = ({ language }) => {
  const [status, setStatus] = useState<VoiceAdminStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [defaultsBusy, setDefaultsBusy] = useState<string | null>(null);
  const [defaultsError, setDefaultsError] = useState('');

  const loadStatus = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchVoiceAdminStatus();
      setStatus(data);
    } catch (loadError: any) {
      setStatus(null);
      setError(loadError?.message || 'Could not load voice provider status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choiceValue = (choice: string | null) => choice === null ? '__off__' : choice || 'auto';

  const handleDefaultChange = async (field: 'tts' | 'stt', raw: string) => {
    setDefaultsBusy(field);
    setDefaultsError('');
    try {
      const value = raw === '__off__' ? null : raw;
      const next = field === 'tts'
        ? await updateVoiceDefaults({ defaultTtsProvider: value })
        : await updateVoiceDefaults({ defaultSttProvider: value });
      setStatus(next);
    } catch (changeError: any) {
      setDefaultsError(changeError?.message || 'Could not save default voice provider.');
    } finally {
      setDefaultsBusy(null);
    }
  };

  const providerName = (id: string | null) => {
    if (!id) return 'Off / browser fallback';
    return status?.providers.find(provider => provider.id === id)?.name || id;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="glass-panel" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Volume2 size={20} color="var(--blue)" />
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
              AI voice provider
            </h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
            Add a provider API key, connect, then test voice and microphone transcription right here.
            Keys are encrypted on this local server and never returned to the browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={loading}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.82rem' }}
        >
          {loading ? <Loader2 size={15} /> : <RefreshCw size={15} />}
          {loading ? 'Loading…' : 'Reload'}
        </button>
      </div>

      {error && (
        <div className="glass-panel" style={{ padding: 18 }}>
          <NoticeLine notice={{ type: 'error', text: error }} />
        </div>
      )}
      {loading && !status && !error && (
        <div className="glass-panel" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          <Loader2 size={15} /> Loading voice providers…
        </div>
      )}

      {status && (
        <>
          {(!status.encryptionConfigured || !status.publicRoutesEnabled) && (
            <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {!status.encryptionConfigured && (
                <NoticeLine notice={{
                  type: 'error',
                  text: 'Local voice key storage at server/.data is not writable. Provider keys cannot be saved or decrypted until it is fixed.'
                }} />
              )}
              {!status.publicRoutesEnabled && (
                <NoticeLine notice={{
                  type: 'info',
                  text: 'Production voice routes are disabled unless VOICE_PUBLIC_ROUTES_ENABLED=true. The app keeps using browser speech.'
                }} />
              )}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {status.providers.map(provider => (
              <ProviderCard
                key={provider.id}
                provider={provider}
                language={language}
                onStatusChange={setStatus}
              />
            ))}
          </div>

          <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Volume2 size={20} color="var(--blue)" />
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
                Default voice providers
              </h2>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
              Auto picks the first configured provider for each capability. Choose “Off / browser” to force the browser Web Speech fallback.
              Currently active: <strong>TTS {providerName(status.defaults.ttsProvider)}</strong> · <strong>STT {providerName(status.defaults.sttProvider)}</strong>.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 14 }}>
              {(['tts', 'stt'] as const).map(field => {
                const choice = field === 'tts' ? status.defaults.ttsChoice : status.defaults.sttChoice;
                const label = field === 'tts' ? 'Default TTS provider' : 'Default STT provider';
                const options = status.providers.filter(provider => provider.capabilities.includes(field));
                const busy = defaultsBusy === field;
                return (
                  <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-2)' }}>
                    {label}
                    <select
                      value={choiceValue(choice)}
                      disabled={defaultsBusy !== null}
                      onChange={event => void handleDefaultChange(field, event.target.value)}
                    >
                      <option value="auto">Auto (first configured provider)</option>
                      <option value="__off__">Off / browser fallback</option>
                      {options.map(provider => (
                        <option key={provider.id} value={provider.id} disabled={!provider.configured}>
                          {provider.name}{provider.configured ? '' : ' (needs API key)'}
                        </option>
                      ))}
                    </select>
                    {busy && <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--blue)' }}>Saving…</span>}
                  </label>
                );
              })}
            </div>
            {defaultsError && (
              <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--accent-ink)' }}>
                <AlertCircle size={15} /> {defaultsError}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
