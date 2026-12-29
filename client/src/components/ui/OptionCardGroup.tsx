import React, { useId } from 'react';

export interface OptionCardItem<T extends string = string> {
  value: T;
  content: (state: { selected: boolean }) => React.ReactNode;
  cardStyle?: React.CSSProperties | ((state: { selected: boolean }) => React.CSSProperties);
  disabled?: boolean;
}

export interface OptionCardGroupProps<T extends string = string> {
  legend: React.ReactNode;
  legendVisuallyHidden?: boolean;
  legendStyle?: React.CSSProperties;
  name?: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<OptionCardItem<T>>;
  containerStyle?: React.CSSProperties;
  fieldsetStyle?: React.CSSProperties;
  className?: string;
}

const DEFAULT_LEGEND_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: 'var(--ink-2)',
  marginBottom: 10,
  padding: 0
};

export function OptionCardGroup<T extends string = string>({
  legend,
  legendVisuallyHidden = false,
  legendStyle,
  name,
  value,
  onChange,
  options,
  containerStyle,
  fieldsetStyle,
  className
}: OptionCardGroupProps<T>) {
  const generatedName = useId();
  const groupName = name || `option-card-group-${generatedName}`;

  return (
    <fieldset
      className={className}
      style={{
        border: 0,
        margin: 0,
        padding: 0,
        minWidth: 0,
        ...fieldsetStyle
      }}
    >
      <legend
        className={legendVisuallyHidden ? 'sr-only' : undefined}
        style={legendVisuallyHidden ? undefined : { ...DEFAULT_LEGEND_STYLE, ...legendStyle }}
      >
        {legend}
      </legend>
      <div style={containerStyle}>
        {options.map(option => {
          const selected = value === option.value;
          const resolvedCardStyle =
            typeof option.cardStyle === 'function'
              ? option.cardStyle({ selected })
              : option.cardStyle;

          return (
            <label
              key={option.value}
              className="ui-option-card"
              data-selected={selected ? 'true' : 'false'}
              style={{
                cursor: option.disabled ? 'not-allowed' : 'pointer',
                ...resolvedCardStyle
              }}
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={selected}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="ui-option-card-input"
              />
              {option.content({ selected })}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
