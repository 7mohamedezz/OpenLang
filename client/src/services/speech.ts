// Browser Web Speech API fallback plus server-side AI voice playback/recording.

import { getVoiceRuntimeStatus, synthesizeVoice, transcribeVoice } from './voice';

interface ActivePlayback {
  audio?: HTMLAudioElement;
  source?: AudioBufferSourceNode;
  url?: string;
  onEnd?: () => void;
  finished: boolean;
}

export interface SpeechPlaybackState {
  isSpeaking: boolean;
  autoPlay: boolean;
  activeText: string;
}

type PlaybackListener = (state: SpeechPlaybackState) => void;

// Tiny silent WAV used to unlock the shared HTMLAudioElement on the first user gesture.
const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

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
  public onNotice?: (message: string) => void;
  private audioCtx: AudioContext | null = null;
  private sharedAudio: HTMLAudioElement | null = null;
  private audioUnlocked = false;
  private lastNoticeMessage = '';
  private lastNoticeAt = 0;
  private speechSeq = 0;
  private activePlayback: ActivePlayback | null = null;
  private listenGeneration = 0;
  private pendingListenStart = false;
  private serverRecorder: MediaRecorder | null = null;
  private serverStream: MediaStream | null = null;
  private serverChunks: Blob[] = [];
  private isSpeakingState = false;
  private activeText = '';
  private playbackListeners = new Set<PlaybackListener>();
  private playbackSnapshot: SpeechPlaybackState = {
    isSpeaking: false,
    autoPlay: true,
    activeText: ''
  };

  private emitPlaybackState(): void {
    if (
      this.playbackSnapshot.isSpeaking === this.isSpeakingState
      && this.playbackSnapshot.autoPlay === this.autoPlay
      && this.playbackSnapshot.activeText === this.activeText
    ) {
      return;
    }
    this.playbackSnapshot = {
      isSpeaking: this.isSpeakingState,
      autoPlay: this.autoPlay,
      activeText: this.activeText
    };
    this.playbackListeners.forEach(listener => listener(this.playbackSnapshot));
  }

  private setPlaybackState(isSpeaking: boolean, activeText = ''): void {
    this.isSpeakingState = isSpeaking;
    this.activeText = isSpeaking ? activeText : '';
    this.emitPlaybackState();
  }

  public getPlaybackState(): SpeechPlaybackState {
    return this.playbackSnapshot;
  }

  public subscribe(listener: PlaybackListener): () => void {
    this.playbackListeners.add(listener);
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled;
    if (!enabled && this.isSpeakingState) {
      this.stopSpeaking();
      return;
    }
    this.emitPlaybackState();
  }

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
    this.emitPlaybackState();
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

      const handleFirstGesture = () => {
        this.unlockAudio();
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
      };
      window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
    }
  }

  public unlockAudio(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.audioCtx) {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtxClass) this.audioCtx = new AudioCtxClass();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio context unlock errors.
    }

    if (this.audioUnlocked) return;
    try {
      if (!this.sharedAudio) {
        this.sharedAudio = new Audio();
        this.sharedAudio.preload = 'auto';
      }
      if (!this.activePlayback) {
        this.sharedAudio.src = SILENT_WAV_DATA_URI;
        this.sharedAudio.muted = true;
        void this.sharedAudio.play().then(() => {
          if (this.sharedAudio && !this.activePlayback) {
            this.sharedAudio.pause();
            this.sharedAudio.currentTime = 0;
            this.sharedAudio.muted = false;
          }
          this.audioUnlocked = true;
        }).catch(() => {
          if (this.sharedAudio) this.sharedAudio.muted = false;
        });
      }
    } catch {
      // Ignore media element unlock errors.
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

  private notify(message: string): void {
    const now = Date.now();
    if (this.lastNoticeMessage === message && now - this.lastNoticeAt < 8000) return;
    this.lastNoticeMessage = message;
    this.lastNoticeAt = now;
    this.onNotice?.(message);
  }

  private clearActivePlayback(invokeEnd: boolean): void {
    const playback = this.activePlayback;
    if (!playback) return;
    this.activePlayback = null;
    if (playback.finished) return;
    playback.finished = true;
    if (playback.audio) {
      playback.audio.onplaying = null;
      playback.audio.onended = null;
      playback.audio.onerror = null;
      try {
        playback.audio.pause();
      } catch {
        // Ignore pause failures on an already-stopped element.
      }
    }
    if (playback.source) {
      playback.source.onended = null;
      try {
        playback.source.stop();
      } catch {
        // Ignore stop failures on an already-stopped source.
      }
    }
    if (playback.url) URL.revokeObjectURL(playback.url);
    if (invokeEnd) playback.onEnd?.();
  }

  public speak(
    text: string,
    onStart?: () => void,
    onEnd?: () => void
  ): void {
    const seq = ++this.speechSeq;
    this.clearActivePlayback(true);
    if (this.synth) this.synth.cancel();

    const cleanText = text.replace(/[*_#`~]/g, '').trim();
    if (!cleanText) {
      this.setPlaybackState(false, '');
      if (onEnd) onEnd();
      return;
    }

    this.setPlaybackState(true, cleanText);

    void getVoiceRuntimeStatus().then(status => {
      if (seq !== this.speechSeq) return;
      if (!status.enabled || !status.tts.enabled) {
        this.speakBrowser(text, onStart, onEnd, seq);
        return;
      }
      synthesizeVoice(text, {
        language: this.languageCode,
        variant: this.variant,
        speed: this.speed
      }).then(blob => {
        if (seq !== this.speechSeq) return;
        this.playServerAudio(blob, onStart, onEnd, seq);
      }).catch((error: unknown) => {
        if (seq !== this.speechSeq) return;
        this.setPlaybackState(false, '');
        const reason = error instanceof Error && error.message ? error.message : 'Could not generate AI voice audio.';
        this.notify(`AI voice failed: ${reason}`);
        if (onEnd) onEnd();
      });
    }).catch(() => {
      if (seq !== this.speechSeq) return;
      this.speakBrowser(text, onStart, onEnd, seq);
    });
  }

  private async playViaAudioContext(
    blob: Blob,
    onStart: (() => void) | undefined,
    onEnd: (() => void) | undefined,
    seq: number
  ): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    try {
      if (!this.audioCtx) {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtxClass) return false;
        this.audioCtx = new AudioCtxClass();
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
      if (this.audioCtx.state !== 'running') return false;
      const arrayBuffer = await blob.arrayBuffer();
      if (seq !== this.speechSeq) return true;
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer.slice(0));
      if (seq !== this.speechSeq) return true;

      const source = this.audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioCtx.destination);
      const playback: ActivePlayback = { source, onEnd, finished: false };
      this.activePlayback = playback;

      source.onended = () => {
        if (playback.finished) return;
        playback.finished = true;
        if (this.activePlayback === playback) this.activePlayback = null;
        if (seq === this.speechSeq) this.setPlaybackState(false, '');
        if (onEnd) onEnd();
      };
      if (onStart) onStart();
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  private playServerAudio(
    blob: Blob,
    onStart: (() => void) | undefined,
    onEnd: (() => void) | undefined,
    seq: number
  ): void {
    const url = URL.createObjectURL(blob);
    const audio = this.sharedAudio ?? new Audio();
    this.sharedAudio = audio;
    audio.muted = false;
    audio.src = url;
    const playback: ActivePlayback = { audio, url, onEnd, finished: false };
    this.activePlayback = playback;

    const fail = (error?: unknown) => {
      if (playback.finished) return;
      playback.finished = true;
      if (this.activePlayback === playback) this.activePlayback = null;
      URL.revokeObjectURL(url);
      if (seq !== this.speechSeq) return;
      const errName = error && typeof error === 'object' && 'name' in error ? String((error as any).name) : '';
      if (errName === 'NotAllowedError') {
        void this.playViaAudioContext(blob, onStart, onEnd, seq).then(played => {
          if (!played && seq === this.speechSeq) {
            this.setPlaybackState(false, '');
            this.notify('Autoplay was blocked by your browser. Click the Listen button to hear the AI voice.');
            if (onEnd) onEnd();
          }
        });
        return;
      }
      if (errName !== 'AbortError') {
        this.notify('AI voice audio could not be played. Click the Listen button to try again.');
      }
      this.setPlaybackState(false, '');
      if (onEnd) onEnd();
    };

    audio.onplaying = () => {
      this.audioUnlocked = true;
      if (this.activePlayback === playback && !playback.finished && onStart) onStart();
    };
    audio.onended = () => {
      if (playback.finished) return;
      playback.finished = true;
      if (this.activePlayback === playback) this.activePlayback = null;
      URL.revokeObjectURL(url);
      if (seq === this.speechSeq) this.setPlaybackState(false, '');
      if (onEnd) onEnd();
    };
    audio.onerror = () => fail();
    audio.play().catch(fail);
  }

  private pickBestBrowserVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
    if (!voices.length) return undefined;
    if (this.preferredVoiceName) {
      const selected = voices.find(v => v.name === this.preferredVoiceName);
      if (selected) return selected;
    }

    const targetVariant = this.variant.toLowerCase();
    const targetLang = this.languageCode.toLowerCase();
    const matching = voices.filter(v => v.lang.toLowerCase().startsWith(targetLang));
    if (!matching.length) return undefined;

    const scoreVoice = (voice: SpeechSynthesisVoice): number => {
      let score = 0;
      const name = voice.name.toLowerCase();
      if (voice.lang.toLowerCase() === targetVariant) score += 20;
      // Strongly prefer neural / natural / cloud voices over robotic desktop SAPI voices.
      if (/(natural|neural|online)/i.test(name)) score += 60;
      if (/google/i.test(name)) score += 45;
      if (/(enhanced|premium|siri|samantha|aria|jenny|guy|sonia|libby|ava|andrew|emma)/i.test(name)) score += 30;
      if (!voice.localService) score += 15;
      if (/(david|zira|mark|espeak|festival|mbrola)/i.test(name)) score -= 35;
      return score;
    };

    return [...matching].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  private speakBrowser(
    text: string,
    onStart: (() => void) | undefined,
    onEnd: (() => void) | undefined,
    seq: number
  ): void {
    if (!this.synth) {
      if (seq === this.speechSeq) this.setPlaybackState(false, '');
      if (onEnd) onEnd();
      return;
    }

    // Stop ongoing speech
    this.synth.cancel();

    const cleanText = text.replace(/[*_#`~]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = this.speed;
    utterance.pitch = this.pitch;
    utterance.lang = this.variant;

    const voice = this.pickBestBrowserVoice(this.synth.getVoices());
    if (voice) utterance.voice = voice;

    utterance.onstart = () => {
      if (seq === this.speechSeq) {
        this.setPlaybackState(true, cleanText.trim());
        if (onStart) onStart();
      }
    };

    utterance.onend = () => {
      if (seq === this.speechSeq) {
        this.setPlaybackState(false, '');
        if (onEnd) onEnd();
      }
    };

    utterance.onerror = () => {
      if (seq === this.speechSeq) {
        this.setPlaybackState(false, '');
        if (onEnd) onEnd();
      }
    };

    this.synth.speak(utterance);
  }

  public stopSpeaking(): void {
    this.speechSeq += 1;
    this.clearActivePlayback(true);
    if (this.synth) {
      this.synth.cancel();
    }
    this.setPlaybackState(false, '');
  }

  // Automatic playback for tutor replies; the manual "Listen" buttons still use speak().
  public speakAuto(text: string, onStart?: () => void, onEnd?: () => void): void {
    if (this.autoPlay) this.speak(text, onStart, onEnd);
  }

  private releaseServerMedia(): void {
    if (this.serverStream) {
      this.serverStream.getTracks().forEach(track => {
        try {
          track.stop();
        } catch {
          // Ignore already-ended tracks.
        }
      });
      this.serverStream = null;
    }
    this.serverRecorder = null;
    this.serverChunks = [];
  }

  private cancelActiveListening(): void {
    this.pendingListenStart = false;
    const recorder = this.serverRecorder;
    if (recorder) {
      recorder.onstart = null;
      recorder.onstop = null;
      recorder.ondataavailable = null;
      recorder.onerror = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore stop failures while replacing a listener.
        }
      }
    }
    this.releaseServerMedia();
    if (this.recognition) {
      try {
        this.recognition.onstart = null;
        this.recognition.onend = null;
        this.recognition.onerror = null;
        this.recognition.onresult = null;
        if (this.isListening) this.recognition.stop();
      } catch {
        // Ignore recognition stop failures while replacing a listener.
      }
    }
    this.isListening = false;
  }

  public startListening(
    onResult: (text: string) => void,
    onStateChange?: (listening: boolean) => void,
    onError?: (error: any) => void
  ): void {
    this.cancelActiveListening();
    const generation = ++this.listenGeneration;
    this.pendingListenStart = true;

    void getVoiceRuntimeStatus().then(status => {
      if (generation !== this.listenGeneration) return;
      const supportsRecorder = typeof MediaRecorder !== 'undefined'
        && typeof navigator !== 'undefined'
        && !!navigator.mediaDevices?.getUserMedia;
      if (status.enabled && status.stt.enabled && supportsRecorder) {
        this.startServerListening(generation, onResult, onStateChange, onError);
        return;
      }
      this.pendingListenStart = false;
      this.startBrowserListening(onResult, onStateChange, onError, generation);
    }).catch(() => {
      if (generation !== this.listenGeneration) return;
      this.pendingListenStart = false;
      this.startBrowserListening(onResult, onStateChange, onError, generation);
    });
  }

  private startServerListening(
    generation: number,
    onResult: (text: string) => void,
    onStateChange?: (listening: boolean) => void,
    onError?: (error: any) => void
  ): void {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      if (generation !== this.listenGeneration) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.pendingListenStart = false;
      this.serverStream = stream;
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream);
      } catch (error) {
        stream.getTracks().forEach(track => track.stop());
        this.serverStream = null;
        if (this.recognition) {
          this.startBrowserListening(onResult, onStateChange, onError, generation);
        } else if (onError) {
          onError(error);
        }
        return;
      }
      this.serverRecorder = recorder;
      this.serverChunks = [];

      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) this.serverChunks.push(event.data);
      };
      recorder.onstart = () => {
        if (generation !== this.listenGeneration) return;
        this.isListening = true;
        if (onStateChange) onStateChange(true);
      };
      recorder.onerror = () => {
        if (generation !== this.listenGeneration) return;
        this.releaseServerMedia();
        this.isListening = false;
        if (onStateChange) onStateChange(false);
        if (onError) onError(new Error('Audio recording failed.'));
      };
      recorder.onstop = () => {
        if (generation !== this.listenGeneration) return;
        const chunks = this.serverChunks.slice();
        const mimeType = recorder.mimeType || 'audio/webm';
        this.releaseServerMedia();
        this.isListening = false;
        if (onStateChange) onStateChange(false);

        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size) {
          if (onError) onError(new Error('No audio was recorded.'));
          return;
        }
        transcribeVoice(blob, { language: this.variant }).then(result => {
          if (generation !== this.listenGeneration) return;
          const text = (result.text || '').trim();
          if (text) onResult(text);
          else if (onError) onError(new Error('No speech was detected.'));
        }).catch(() => {
          if (generation !== this.listenGeneration) return;
          this.notify('Server transcription failed; using the browser speech recognizer instead.');
          this.startBrowserListening(onResult, onStateChange, onError, generation);
        });
      };

      try {
        recorder.start();
      } catch (error) {
        this.releaseServerMedia();
        if (this.recognition) {
          this.startBrowserListening(onResult, onStateChange, onError, generation);
        } else if (onError) {
          onError(error);
        }
      }
    }).catch(error => {
      if (generation !== this.listenGeneration) return;
      this.pendingListenStart = false;
      if (this.recognition) {
        this.startBrowserListening(onResult, onStateChange, onError, generation);
      } else if (onError) {
        onError(error);
      }
    });
  }

  private startBrowserListening(
    onResult: (text: string) => void,
    onStateChange?: (listening: boolean) => void,
    onError?: (error: any) => void,
    generation?: number
  ): void {
    this.pendingListenStart = false;
    if (!this.recognition) {
      if (onError) onError('Speech recognition not supported in this browser.');
      return;
    }
    const isCurrent = () => generation === undefined || generation === this.listenGeneration;
    if (!isCurrent()) return;

    if (this.isListening) {
      this.stopListening();
    }

    this.recognition.lang = this.variant;

    this.recognition.onstart = () => {
      if (!isCurrent()) return;
      this.isListening = true;
      if (onStateChange) onStateChange(true);
    };

    this.recognition.onend = () => {
      if (!isCurrent()) return;
      this.isListening = false;
      if (onStateChange) onStateChange(false);
    };

    this.recognition.onerror = (e: any) => {
      if (!isCurrent()) return;
      this.isListening = false;
      if (onStateChange) onStateChange(false);
      if (onError) onError(e);
    };

    this.recognition.onresult = (event: any) => {
      if (!isCurrent()) return;
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (typeof transcript === 'string') onResult(transcript);
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Speech recognition start error:', e);
    }
  }

  public stopListening(): void {
    if (this.pendingListenStart) {
      this.pendingListenStart = false;
      this.listenGeneration += 1;
      this.isListening = false;
      return;
    }
    if (this.serverRecorder) {
      const recorder = this.serverRecorder;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (error) {
          console.warn('Stop recording error:', error);
          this.releaseServerMedia();
        }
      } else {
        this.releaseServerMedia();
      }
      this.isListening = false;
      return;
    }
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Stop recognition error:', e);
      }
    }
    this.isListening = false;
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
