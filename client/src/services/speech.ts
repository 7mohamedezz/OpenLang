// Browser Web Speech API & Audio Synthesis Service

export class SpeechService {
  private recognition: any = null;
  private isListening: boolean = false;
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;
  public speed: number = 1.0;
  public pitch: number = 1.0;
  public languageCode: string = 'en';
  public variant: string = 'en-US';
  public preferredVoiceName: string = '';
  public soundEffectsEnabled: boolean = true;
  public autoPlay: boolean = true;
  private audioCtx: AudioContext | null = null;

  public applySettings(settings: {
    voiceSpeed?: number;
    voicePitch?: number;
    voiceVariant?: string;
    preferredVoiceName?: string;
    soundEffects?: boolean;
    autoPlayVoice?: boolean;
  }): void {
    this.speed = settings.voiceSpeed || 1.0;
    this.pitch = settings.voicePitch || 1.0;
    this.preferredVoiceName = settings.preferredVoiceName || '';
    this.soundEffectsEnabled = settings.soundEffects !== false;
    this.autoPlay = settings.autoPlayVoice !== false;
    if (settings.voiceVariant) this.setVariant(settings.voiceVariant);
  }

  // A course language plus one of its variants, e.g. ('en', 'en-GB') or ('es', 'es-MX').
  public setLanguage(languageCode: string, variant?: string): void {
    this.languageCode = languageCode;
    this.setVariant(variant || languageCode);
  }

  public setVariant(variant: string): void {
    this.variant = variant;
    this.languageCode = variant.split('-')[0];
    if (this.recognition) this.recognition.lang = variant;
  }

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = this.variant;
      }
    }
  }

  public isSupported(): boolean {
    return !!this.recognition;
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices().filter(voice =>
      voice.lang.toLowerCase().startsWith(this.languageCode.toLowerCase())
    );
  }

  public startListening(
    onResult: (text: string) => void,
    onStateChange?: (listening: boolean) => void,
    onError?: (error: any) => void
  ): void {
    if (!this.recognition) {
      if (onError) onError('Speech recognition not supported in this browser.');
      return;
    }

    if (this.isListening) {
      this.stopListening();
    }

    this.recognition.lang = this.variant;

    this.recognition.onstart = () => {
      this.isListening = true;
      if (onStateChange) onStateChange(true);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (onStateChange) onStateChange(false);
    };

    this.recognition.onerror = (e: any) => {
      this.isListening = false;
      if (onStateChange) onStateChange(false);
      if (onError) onError(e);
    };

    this.recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Speech recognition start error:', e);
    }
  }

  public stopListening(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Stop recognition error:', e);
      }
    }
    this.isListening = false;
  }

  public speak(
    text: string, 
    onStart?: () => void, 
    onEnd?: () => void
  ): void {
    if (!this.synth) return;

    // Stop ongoing speech
    this.synth.cancel();

    const cleanText = text.replace(/[*_#`~]/g, ''); // strip markdown tokens
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = this.speed;
    utterance.pitch = this.pitch;
    utterance.lang = this.variant;

    const voices = this.synth.getVoices();
    
    // Priority 1: Specifically chosen voice
    if (this.preferredVoiceName) {
      const selectedVoice = voices.find(v => v.name === this.preferredVoiceName);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    // Priority 2: Exact variant, then any voice in the course language
    if (!utterance.voice) {
      const voice = voices.find(v => v.lang.toLowerCase() === this.variant.toLowerCase())
        || voices.find(v => v.lang.toLowerCase().startsWith(this.languageCode.toLowerCase()));
      if (voice) {
        utterance.voice = voice;
      }
    }

    utterance.onstart = () => {
      if (onStart) onStart();
    };

    utterance.onend = () => {
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
  }

  public stopSpeaking(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  // Automatic playback for tutor replies; the manual "Listen" buttons still use speak().
  public speakAuto(text: string, onStart?: () => void, onEnd?: () => void): void {
    if (this.autoPlay) this.speak(text, onStart, onEnd);
  }

  // Synthesize clean UI sounds using Web Audio API
  public playAudioChime(type: 'success' | 'levelUp' | 'correct' | 'click' | 'error'): void {
    if (!this.soundEffectsEnabled || typeof window === 'undefined') return;

    try {
      if (!this.audioCtx) {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        this.audioCtx = new AudioCtxClass();
      }

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      if (type === 'correct' || type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2); // G5
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'levelUp') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.exponentialRampToValueAtTime(554.37, now + 0.12); // C#5
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.24); // E5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.38); // A5
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        // click
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      }
    } catch {
      // Ignore audio context errors silently
    }
  }
}

export const speechService = new SpeechService();
