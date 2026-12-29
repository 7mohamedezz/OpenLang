import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { speechService, SpeechPlaybackState } from '../services/speech';
import { saveSettings } from '../services/api';

interface UseSpeechPlaybackOptions {
  stopOnUnmount?: boolean;
}

export interface UseSpeechPlaybackResult extends SpeechPlaybackState {
  stop: () => void;
  toggleAutoPlay: () => void;
}

const subscribe = (listener: () => void) => speechService.subscribe(listener);
const getSnapshot = () => speechService.getPlaybackState();

export function useSpeechPlayback(options: UseSpeechPlaybackOptions = {}): UseSpeechPlaybackResult {
  const { stopOnUnmount = true } = options;
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!stopOnUnmount) return;
    return () => {
      speechService.stopSpeaking();
    };
  }, [stopOnUnmount]);

  const stop = useCallback(() => {
    speechService.stopSpeaking();
  }, []);

  const toggleAutoPlay = useCallback(() => {
    const next = !speechService.autoPlay;
    speechService.setAutoPlay(next);
    void saveSettings({ autoPlayVoice: next }).catch(error => {
      console.error('Failed to persist auto-play setting:', error);
    });
  }, []);

  return {
    ...state,
    stop,
    toggleAutoPlay
  };
}
