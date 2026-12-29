import React from 'react';

interface RequestErrorBannerProps {
  error: string;
  onRetry?: () => void;
  retryLabel?: string;
  onResumeListening?: () => void;
  onOpenSettings?: () => void;
  disabled?: boolean;
  style?: React.CSSProperties;
}

export const RequestErrorBanner: React.FC<RequestErrorBannerProps> = ({
  error,
  onRetry,
  retryLabel = 'Retry',
  onResumeListening,
  onOpenSettings,
  disabled = false,
  style
}) => {
  const displayMessage = error.startsWith('No reply from the AI provider.')
    ? error
    : `No reply from the AI provider. ${error}`;

  return (
    <div
      role="alert"
      style={{
        padding: '10px 14px',
        borderLeft: '2px solid var(--accent)',
        background: 'var(--accent-wash)',
        color: 'var(--accent-ink)',
        fontSize: '0.86rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        ...style
      }}
    >
      <span>{displayMessage}</span>
      {(onRetry || onResumeListening || onOpenSettings) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {onRetry && (
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={onRetry}
              disabled={disabled}
            >
              {retryLabel}
            </button>
          )}
          {onResumeListening && (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={onResumeListening}
              disabled={disabled}
            >
              Resume listening
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={onOpenSettings}
            >
              Configure AI
            </button>
          )}
        </div>
      )}
    </div>
  );
};
