import React, { ReactNode, useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';

interface INumberFieldProps {
  icon: ReactNode;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  precision: number;
}

/**
 * Numeric input that only passes on values within its range
 * while typing the raw text is kept, on blur it is clamped to the range and formatted
 */
export const NumberField: React.FC<INumberFieldProps> = ({ icon, label, value, onChange, min, max, step, precision }) => {
  const format = (v: number) => v.toFixed(Math.max(precision, 0));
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

  return (
    <label className='flex w-full items-center justify-between gap-2'>
      {icon}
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
      />
    </label>
  );
};
