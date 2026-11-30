import React, { useEffect, useState } from 'react';

interface NumericParamInputProps {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  precision?: number;
  accentClassName?: string;
  valueClassName?: string;
  darkSurface?: boolean;
  onChange: (next: number) => void;
  compact?: boolean;
}

function clampAndSnap(raw: number, min: number, max: number, precision: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  const factor = Math.pow(10, precision);
  return Math.round(clamped * factor) / factor;
}

export const NumericParamInput: React.FC<NumericParamInputProps> = ({
  label,
  value,
  min,
  max,
  step = 0.05,
  unit = '',
  precision = 2,
  accentClassName = 'accent-sky-500',
  valueClassName = 'text-sky-300',
  darkSurface = true,
  onChange,
  compact = false
}) => {
  const [draft, setDraft] = useState<string>(() => value.toFixed(precision));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(Number.isFinite(value) ? value.toFixed(precision) : String(min));
    }
  }, [value, precision, focused, min]);

  const commitDraft = (rawText: string) => {
    const parsed = parseFloat(rawText.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const next = clampAndSnap(parsed, min, max, precision);
      onChange(next);
      setDraft(next.toFixed(precision));
    } else {
      setDraft(value.toFixed(precision));
    }
  };

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={darkSurface ? 'text-slate-300 font-medium truncate' : 'text-slate-700 dark:text-slate-300 font-medium truncate'}>
          {label}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={draft}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              const nextStr = e.target.value;
              setDraft(nextStr);
              const parsed = parseFloat(nextStr);
              if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                onChange(parsed);
              }
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft(draft);
                (e.currentTarget as HTMLInputElement).blur();
              }
            }}
            aria-label={typeof label === 'string' ? label : undefined}
            className={`w-[72px] rounded-md border px-1.5 py-0.5 text-right font-mono text-[11px] font-bold tabular-nums outline-none transition-colors ${
              darkSurface
                ? 'bg-slate-950/90 border-slate-700 focus:border-sky-400 ' + valueClassName
                : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 focus:border-sky-500 text-slate-900 dark:text-sky-300'
            }`}
          />
          {unit && (
            <span className={`font-mono text-[11px] font-bold ${valueClassName}`}>
              {unit}
            </span>
          )}
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`w-full cursor-pointer ${accentClassName}`}
      />
    </div>
  );
};

interface InlineNumericBoxProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  precision?: number;
  suffix?: string;
  onChange: (next: number) => void;
  className?: string;
  ariaLabel?: string;
}

export const InlineNumericBox: React.FC<InlineNumericBoxProps> = ({
  value,
  min,
  max,
  step = 0.1,
  precision = 1,
  suffix = '',
  onChange,
  className = '',
  ariaLabel
}) => {
  const [draft, setDraft] = useState<string>(() => value.toFixed(precision));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(Number.isFinite(value) ? value.toFixed(precision) : String(min));
    }
  }, [value, precision, focused, min]);

  const commit = (raw: string) => {
    const parsed = parseFloat(raw.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const next = clampAndSnap(parsed, min, max, precision);
      onChange(next);
      setDraft(next.toFixed(precision));
    } else {
      setDraft(value.toFixed(precision));
    }
  };

  return (
    <label
      className={`inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/95 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300 focus-within:border-sky-400 ${className}`}
    >
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft}
        aria-label={ariaLabel}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          const s = e.target.value;
          setDraft(s);
          const parsed = parseFloat(s);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }}
        onBlur={() => {
          setFocused(false);
          commit(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit(draft);
            (e.currentTarget as HTMLInputElement).blur();
          }
        }}
        className="w-14 bg-transparent text-right tabular-nums outline-none"
      />
      {suffix && <span className="text-slate-400 text-[10px]">{suffix}</span>}
    </label>
  );
};
