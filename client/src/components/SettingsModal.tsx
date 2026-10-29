import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Key, 
  Volume2, 
  Sliders, 
  Sparkles, 
  Check, 
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import { ISettings } from '../types';
import { fetchSettings, saveSettings } from '../services/api';
import { speechService } from '../services/speech';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState<ISettings>({
    provider: 'groq',
    apiKey: '',
    model: 'llama-3.3-70b-versatile',
    voiceSpeed: 1.0,
    voiceAccent: 'US',
    speechInputMode: 'voice',
    dailyGoalMinutes: 15
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const lastSavedSettings = useRef('');
  const latestSettingsSnapshot = useRef('');
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  latestSettingsSnapshot.current = JSON.stringify(settings);

  useEffect(() => {
    if (isOpen) {
      setIsLoaded(false);
      fetchSettings().then(s => {
        if (s) {
          lastSavedSettings.current = JSON.stringify(s);
          setSettings(s);
          setIsLoaded(true);
          speechService.speed = s.voiceSpeed || 1.0;
          speechService.accent = s.voiceAccent || 'US';
        }
      }).catch(error => {
        console.error('Failed to load settings:', error);
        setAutoSaveStatus('error');
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isLoaded) return;
    const snapshot = JSON.stringify(settings);
    if (snapshot === lastSavedSettings.current) return;
    const timer = window.setTimeout(() => {
      setAutoSaveStatus('saving');
      const saveTask = saveQueue.current.then(async () => {
        await saveSettings(settings);
        lastSavedSettings.current = snapshot;
        speechService.speed = settings.voiceSpeed;
        speechService.accent = settings.voiceAccent;
        if (latestSettingsSnapshot.current === snapshot) setAutoSaveStatus('saved');
      });
      saveQueue.current = saveTask.then(() => undefined, error => {
        console.error('Failed to auto-save settings:', error);
        if (latestSettingsSnapshot.current === snapshot) setAutoSaveStatus('error');
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [settings, isOpen, isLoaded]);

  if (!isOpen) return null;

  const handleClose = async () => {
    await saveQueue.current;
    const snapshot = JSON.stringify(settings);
    if (isLoaded && snapshot !== lastSavedSettings.current) {
      setAutoSaveStatus('saving');
      try {
        await saveSettings(settings);
        lastSavedSettings.current = snapshot;
        setAutoSaveStatus('saved');
      } catch (error) {
        console.error('Failed to save settings before closing:', error);
        setAutoSaveStatus('error');
        return;
      }
    }
    onClose();
  };

  const testVoice = () => {
    speechService.speed = settings.voiceSpeed;
    speechService.accent = settings.voiceAccent;
    speechService.speak("Hello! This is how your AI English teacher will sound during practice.");
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: 20
    }}>
        <div className="glass-panel" style={{ width: '100%', maxWidth: 560, padding: 32, background: '#0f172a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sliders size={20} color="#38bdf8" />
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
              Tutor & Cloud AI Settings
            </h2>
          </div>
          <button onClick={handleClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={e => e.preventDefault()}>
          {/* Cloud AI Provider */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#e2e8f0', marginBottom: 8 }}>
              AI Intelligence Engine
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { id: 'groq', name: 'Groq (Fast / Llama 3.3)' },
                { id: 'openai', name: 'OpenAI (GPT-4o Mini)' },
                { id: 'gemini', name: 'Google Gemini' }
              ].map(p => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setSettings(current => {
                    const provider = p.id as Exclude<ISettings['provider'], 'builtin'>;
                    const providerSettings = {
                      ...current.providerSettings,
                      ...(current.provider === 'builtin' ? {} : {
                        [current.provider]: { apiKey: current.apiKey, model: current.model }
                      })
                    };
                    const saved = providerSettings[provider];
                    return {
                      ...current,
                      provider,
                      apiKey: saved?.apiKey || '',
                      model: saved?.model || '',
                      providerSettings
                    };
                  })}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    background: settings.provider === p.id ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255, 255, 255, 0.04)',
                    border: settings.provider === p.id ? '1px solid #6366f1' : '1px solid var(--border-subtle)',
                    color: settings.provider === p.id ? '#ffffff' : 'var(--text-secondary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Cloud API Key */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e2e8f0' }}>
                Cloud API Key
              </label>
              <span style={{ fontSize: '0.75rem', color: '#38bdf8' }}>
                Stored locally in MongoDB
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                value={settings.apiKey}
                onChange={e => setSettings(s => ({
                  ...s,
                  apiKey: e.target.value,
                  providerSettings: {
                    ...s.providerSettings,
                    [s.provider]: { apiKey: e.target.value, model: s.model }
                  }
                }))}
                placeholder="Required: Enter this provider's API key"
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  color: '#ffffff',
                  fontSize: '0.88rem'
                }}
              />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
              An API key is required for AI replies. Replies are not replaced with scripted text when the provider is unavailable.
            </div>
          </div>

          {/* Voice Accent */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#e2e8f0', marginBottom: 8 }}>
              Tutor Voice Accent
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              {(['US', 'UK', 'AU'] as const).map(acc => (
                <button
                  type="button"
                  key={acc}
                  onClick={() => setSettings(s => ({ ...s, voiceAccent: acc }))}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: 10,
                    background: settings.voiceAccent === acc ? 'rgba(6, 182, 212, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                    border: settings.voiceAccent === acc ? '1px solid #06b6d4' : '1px solid var(--border-subtle)',
                    color: settings.voiceAccent === acc ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  {acc === 'US' ? 'American' : acc === 'UK' ? 'British' : 'Australian'}
                </button>
              ))}
            </div>
          </div>

          {/* Speech Rate Slider */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e2e8f0' }}>
                Speech Playback Speed
              </label>
              <span style={{ fontSize: '0.85rem', color: '#a5b4fc', fontWeight: 700 }}>
                {settings.voiceSpeed}x
              </span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={settings.voiceSpeed}
              onChange={e => setSettings(s => ({ ...s, voiceSpeed: parseFloat(e.target.value) }))}
              style={{ width: '100%', accentColor: '#6366f1', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
              <span>0.7x (Slower)</span>
              <span>1.0x (Normal)</span>
              <span>1.3x (Native Fast)</span>
            </div>
          </div>

          {/* Test Voice & Save Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={testVoice}
              className="btn-secondary"
              style={{ fontSize: '0.85rem' }}
            >
              <Volume2 size={16} /> Test Tutor Voice
            </button>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={handleClose}
                className="btn-secondary"
              >
                Close
              </button>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: autoSaveStatus === 'error' ? '#f87171' : 'var(--text-muted)', fontSize: '0.8rem' }}>
                {autoSaveStatus === 'saving' ? 'Saving…' : autoSaveStatus === 'error' ? 'Auto-save failed' : <><Check size={15} /> Saved automatically</>}
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
