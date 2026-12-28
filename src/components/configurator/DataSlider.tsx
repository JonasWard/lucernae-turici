import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Lamp } from '../../geometry/lamp';
import { morph } from '../../state/fields';
import { getSchema } from '../../state/lampSchema';

interface IDataSliderProps {
  version: number;
  setLamp: (lamp: Lamp) => void;
  onRelease: () => void;
}

export const DataSlider: React.FC<IDataSliderProps> = ({ version, setLamp, onRelease }) => (
  <div className='absolute top-32 bottom-44 left-3 flex gap-1' title='Goes through all kinds of lamps, undo brings yours back'>
    <Slider
      aria-label='Explore shapes'
      min={0}
      max={1}
      step={0.001}
      orientation='vertical'
      onValueChange={([t]) => setLamp(morph(getSchema(version), version, t) as Lamp)}
      onValueCommit={onRelease}
    />
    <span aria-hidden className='rotate-180 self-end text-xs [writing-mode:vertical-rl]'>
      Explore shapes
    </span>
  </div>
);
