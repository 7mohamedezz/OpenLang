import React, { useId } from 'react';
import { Check } from 'lucide-react';

export interface ToggleSwitchProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  checkedBackground?: string;
  checkedBorder?: string;
  indicatorColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  checkedBackground = 'var(--paper-3)',
  checkedBorder = '1px solid var(--ink)',
  indicatorColor = 'var(--accent)',
  className,
  style
}) => {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const descriptionId = `${baseId}-description`;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={className ? `ui-toggle-switch ${className}` : 'ui-toggle-switch'}
      style={{
        width: '100%',
        padding: '16px',
        borderRadius: 2,
        background: checked ? checkedBackground : 'var(--paper-2)',
        border: checked ? checkedBorder : '1px solid var(--border-control)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        textAlign: 'left',
        fontFamily: 'var(--font-sans)',
        ...style
      }}
    >
      <div>
        <div id={labelId} style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--ink)' }}>
          {label}
        </div>
        {description && (
          <div id={descriptionId} style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {description}
          </div>
        )}
      </div>
      <span
        aria-hidden="true"
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          background: checked ? indicatorColor : 'var(--paper-3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {checked && <Check size={14} color="var(--paper)" aria-hidden="true" />}
      </span>
    </button>
  );
};
