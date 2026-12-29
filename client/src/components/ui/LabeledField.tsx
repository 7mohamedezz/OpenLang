import React, { useId } from 'react';

export interface LabeledFieldRenderProps {
  id: string;
  describedBy?: string;
}

export interface LabeledFieldProps {
  label: React.ReactNode;
  labelAside?: React.ReactNode;
  helperText?: React.ReactNode;
  id?: string;
  style?: React.CSSProperties;
  headerStyle?: React.CSSProperties;
  labelStyle?: React.CSSProperties;
  helperStyle?: React.CSSProperties;
  children: (props: LabeledFieldRenderProps) => React.ReactNode;
}

const DEFAULT_LABEL_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: 'var(--ink-2)'
};

export const LabeledField: React.FC<LabeledFieldProps> = ({
  label,
  labelAside,
  helperText,
  id: providedId,
  style,
  headerStyle,
  labelStyle,
  helperStyle,
  children
}) => {
  const generatedId = useId();
  const id = providedId || generatedId;
  const helperId = helperText ? `${id}-helper` : undefined;

  return (
    <div style={style}>
      {labelAside ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
            ...headerStyle
          }}
        >
          <label htmlFor={id} style={{ ...DEFAULT_LABEL_STYLE, ...labelStyle }}>
            {label}
          </label>
          {labelAside}
        </div>
      ) : (
        <label
          htmlFor={id}
          style={{
            ...DEFAULT_LABEL_STYLE,
            marginBottom: 8,
            ...labelStyle
          }}
        >
          {label}
        </label>
      )}
      {children({ id, describedBy: helperId })}
      {helperText && (
        <div
          id={helperId}
          style={{
            fontSize: '0.76rem',
            color: 'var(--text-muted)',
            marginTop: 6,
            ...helperStyle
          }}
        >
          {helperText}
        </div>
      )}
    </div>
  );
};
