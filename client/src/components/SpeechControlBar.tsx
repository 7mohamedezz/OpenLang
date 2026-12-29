import React from 'react';
import { Square, Volume2, VolumeX } from 'lucide-react';
import { useSpeechPlayback } from '../hooks/useSpeechPlayback';
import { useLiveAnnouncer } from '../context/LiveAnnouncerContext';

export const SpeechControlBar: React.FC = () => {
  const { isSpeaking, autoPlay, stop, toggleAutoPlay } = useSpeechPlayback({ stopOnUnmount: false });
  const { announce } = useLiveAnnouncer();

  const handleStop = () => {
    stop();
    announce('Audio stopped', 'polite');
  };

  const handleToggleAutoPlay = () => {
    const next = !autoPlay;
    toggleAutoPlay();
    announce(next ? 'Auto-play speech turned on' : 'Auto-play speech turned off', 'polite');
  };

  return (
    <div className="speech-control-bar" role="group" aria-label="Speech playback controls">
      {isSpeaking && (
        <button
          type="button"
          onClick={handleStop}
          className="btn-danger speech-control-btn"
          aria-label="Stop audio"
        >
          <Square size={12} fill="currentColor" aria-hidden="true" />
          <span>Stop audio</span>
        </button>
      )}
      <button
        type="button"
        onClick={handleToggleAutoPlay}
        className="btn-secondary speech-control-btn"
        aria-pressed={autoPlay}
        aria-label={autoPlay ? 'Auto-play speech on. Click to turn off' : 'Auto-play speech off. Click to turn on'}
        title={autoPlay ? 'Auto-play speech is on' : 'Auto-play speech is off'}
      >
        {autoPlay ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
        <span>{autoPlay ? 'Auto-play' : 'Auto-play off'}</span>
      </button>
    </div>
  );
};
