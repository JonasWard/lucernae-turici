import React, { ReactNode } from 'react';
import { Slider } from '@/components/ui/slider';

export const SliderWrapper: React.FC<{
  icon: ReactNode;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  precision: number;
}> = ({ value, onChange, min, max, step, icon, label, precision }) =>
  value || value === 0 ? (
    <div className='flex w-full flex-col'>
      <div className='flex w-full items-center justify-between'>
        <div>{icon}</div>
        <div className='text-sm tabular-nums'>{value.toFixed(precision >= 0 ? precision : 0)}</div>
      </div>
      <Slider className='my-2' aria-label={label} value={[value]} onValueChange={([v]) => onChange(v)} min={min} max={max} step={step} />
    </div>
  ) : (
    <span>Value is not valid</span>
  );
