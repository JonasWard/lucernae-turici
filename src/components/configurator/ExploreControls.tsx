import { PauseIcon, PlayIcon } from 'lucide-react';
import React, { ReactNode, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { getOffsets, getPositionForSlider, getSettings, getSliderForPosition, Loop, Place, Settings } from '../../explore/explore';
import { usePlay } from '../../hooks/usePlay';
import { SliderWrapper } from './helpers/SliderWrapperComponent';

const SECONDS_PER_LOOP = 60;

interface IExploreControlsProps<Name extends string> {
  label: string;
  loop: Loop<Name>;
  place: Place<Name>;
  settingLabels: { [name in Name]: string };
  onChange: (place: Place<Name>) => void;
  onRelease: () => void;
  children?: ReactNode;
}

/** Goes along a loop of lamps, with a few settings to change what it gives */
export const ExploreControls = <Name extends string>({ label, loop, place, settingLabels, onChange, onRelease, children }: IExploreControlsProps<Name>) => {
  const [isFineTuning, setIsFineTuning] = useState<boolean>(false);
  const playButton = useRef<HTMLButtonElement>(null);

  const names = Object.keys(settingLabels) as Name[];
  const settings = getSettings(loop, place);
  const slider = getSliderForPosition(loop, place.position);
  const setSlider = (value: number) => onChange({ ...place, position: getPositionForSlider(loop, value) });
  const { isPlaying, toggle } = usePlay((seconds) => setSlider((slider + seconds / SECONDS_PER_LOOP) % 1), playButton);

  return (
    <>
      <div className='flex items-center gap-3'>
        <Button ref={playButton} variant='outline' size='icon' aria-label={isPlaying ? 'Pause' : 'Play'} title={isPlaying ? 'Pause' : 'Play'} onClick={toggle}>
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Slider aria-label={label} min={0} max={1} step={0.001} value={[slider]} onValueChange={([v]) => setSlider(v)} onValueCommit={onRelease} />
      </div>
      <div className='flex flex-wrap gap-2'>
        {children}
        <Button variant='outline' size='sm' aria-expanded={isFineTuning} onClick={() => setIsFineTuning(!isFineTuning)}>
          {isFineTuning ? 'Hide settings' : 'Fine-tune'}
        </Button>
        {names.some((name) => place.offsets[name] !== 0) ? (
          <Button
            variant='outline'
            size='sm'
            onClick={() => onChange({ ...place, offsets: Object.fromEntries(names.map((name) => [name, 0])) as Settings<Name> })}
          >
            Undo my changes
          </Button>
        ) : null}
      </div>
      {isFineTuning ? (
        <>
          <SliderWrapper
            label='Position'
            unit='%'
            min={0}
            max={100}
            step={0.1}
            value={place.position}
            // the settings stay what they are
            onChange={(position) => onChange({ ...place, position, offsets: getOffsets(loop, position, settings) })}
          />
          {names.map((name) => (
            <SliderWrapper
              key={name}
              label={settingLabels[name]}
              min={0}
              max={1}
              step={0.01}
              value={settings[name]}
              onChange={(value) => onChange({ ...place, offsets: { ...place.offsets, [name]: getOffsets(loop, place.position, { ...settings, [name]: value })[name] } })}
            />
          ))}
        </>
      ) : null}
    </>
  );
};
