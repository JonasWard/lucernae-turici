import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { getDigits } from '../../../state/fields';
import { INumericInputProps } from './SliderWrapperComponent';

/**
 * Numeric input that only passes on values within its range
 * while typing the raw text is kept, on blur it is clamped to the range and formatted
 */
export const NumberField: React.FC<INumericInputProps> = ({ label, unit, value, onChange, min, max, step }) => {
  const format = (v: number) => v.toFixed(getDigits(step));
  const [draft, setDraft] = useState<string | null>(null);

  // values that are changed from the outside (undo, morph slider) replace whatever was being typed
  useEffect(() => {
    if (draft !== null && Number(draft) !== value) setDraft(null);
  }, [value]);

  const parsed = draft === null || draft.trim() === '' ? NaN : Number(draft);
  const isInRange = parsed >= min && parsed <= max;

  const handleChange = (text: string) => {
    setDraft(text);
    const v = text.trim() === '' ? NaN : Number(text);
    if (v >= min && v <= max) onChange(Number(format(v)));
  };

  const handleBlur = () => {
    if (!isNaN(parsed) && !isInRange) onChange(Math.min(Math.max(parsed, min), max));
    setDraft(null);
  };

  // the browser takes care of single steps
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const direction = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!direction || !(e.shiftKey || e.altKey)) return;
    e.preventDefault();
    setDraft(null);
    onChange(Math.min(Math.max(value + direction * step * (e.altKey ? 100 : 10), min), max));
  };

  return (
    <label className='flex w-full items-center justify-between gap-2 text-sm'>
      {unit ? `${label} (${unit})` : label}
      <Input
        className='h-8 w-24 text-right tabular-nums'
        type='number'
        aria-label={label}
        aria-invalid={draft !== null && !isInRange}
        value={draft ?? format(value)}
        min={min}
        max={max}
        step={step}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        title='Arrow up and down change the value, with shift 10 times and with alt 100 times as fast'
      />
    </label>
  );
};
