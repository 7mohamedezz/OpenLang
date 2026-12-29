import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type LivePoliteness = 'polite' | 'assertive';

interface LiveAnnouncerContextValue {
  announce: (message: string, politeness?: LivePoliteness) => void;
}

const LiveAnnouncerContext = createContext<LiveAnnouncerContextValue>({
  announce: () => {}
});

export const LiveAnnouncerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');
  const politeFrameRef = useRef<number | null>(null);
  const assertiveFrameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (politeFrameRef.current !== null) window.cancelAnimationFrame(politeFrameRef.current);
      if (assertiveFrameRef.current !== null) window.cancelAnimationFrame(assertiveFrameRef.current);
    };
  }, []);

  const announce = useCallback((message: string, politeness: LivePoliteness = 'polite') => {
    const trimmed = message.trim();
    if (!trimmed) return;

    if (politeness === 'assertive') {
      if (assertiveFrameRef.current !== null) window.cancelAnimationFrame(assertiveFrameRef.current);
      setAssertiveMessage('');
      assertiveFrameRef.current = window.requestAnimationFrame(() => {
        setAssertiveMessage(trimmed);
        assertiveFrameRef.current = null;
      });
      return;
    }

    if (politeFrameRef.current !== null) window.cancelAnimationFrame(politeFrameRef.current);
    setPoliteMessage('');
    politeFrameRef.current = window.requestAnimationFrame(() => {
      setPoliteMessage(trimmed);
      politeFrameRef.current = null;
    });
  }, []);

  return (
    <LiveAnnouncerContext.Provider value={{ announce }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveMessage}
      </div>
    </LiveAnnouncerContext.Provider>
  );
};

export function useLiveAnnouncer(): LiveAnnouncerContextValue {
  return useContext(LiveAnnouncerContext);
}
