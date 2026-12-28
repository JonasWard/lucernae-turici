import React from 'react';
import { Slider } from '@/components/ui/slider';
import { getDigits } from '../../../state/fields';

export interface INumericInputProps {
  label: string;
  unit?: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
}

export const SliderWrapper: React.FC<INumericInputProps> = ({ value, onChange, min, max, step, label, unit }) => (
  <div className='flex w-full flex-col text-sm'>
    <div className='flex w-full items-center justify-between'>
      <span>{label}</span>
      <span className='tabular-nums'>
        {value.toFixed(getDigits(step))} {unit}
      </span>
    </div>
    <Slider className='my-2' aria-label={label} value={[value]} onValueChange={([v]) => onChange(v)} min={min} max={max} step={step} />
  </div>
);
