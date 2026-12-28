import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Lamp } from '../../geometry/lamp';
import { morph } from '../../state/fields';
import { getSchema } from '../../state/lampSchema';

export const DataSlider: React.FC<{ version: number; setLamp: (lamp: Lamp) => void }> = ({ version, setLamp }) => (
  <div className='absolute top-32 bottom-32 left-3'>
    <Slider
      aria-label='Explore shapes'
      min={0}
      max={1}
      step={0.001}
      orientation='vertical'
      onValueChange={([t]) => setLamp(morph(getSchema(version), version, t) as Lamp)}
    />
  </div>
);
