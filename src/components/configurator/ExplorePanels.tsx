import { DicesIcon } from 'lucide-react';
import React from 'react';
import { PiLampLight, PiLampPendant } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { createSurprise, Explore } from '../../explore/exploreLamp';
import { lampLoops, shadeLoops } from '../../explore/loops';
import { ExploreControls } from './ExploreControls';
import { IPanel } from './Panel';

const LAMP_SETTINGS = { openness: 'Openness', detail: 'Detail', movement: 'Movement', height: 'Height' };
const SHADE_SETTINGS = { distance: 'Distance to the lamp', roundness: 'Roundness', bumps: 'Bumps' };

interface IExplorePanelsOptions {
  explore: Explore;
  setExplore: (explore: Explore) => void;
  onRelease: () => void;
}

export const getExplorePanels = ({ explore, setExplore, onRelease }: IExplorePanelsOptions): IPanel[] => [
  {
    name: 'exploreLamp',
    label: 'Lamp',
    icon: <PiLampPendant />,
    content: (
      <ExploreControls
        label='Explore lamps'
        loop={lampLoops[explore.lamp.loop]}
        place={explore.lamp}
        settingLabels={LAMP_SETTINGS}
        onChange={(lamp) => setExplore({ ...explore, lamp })}
        onRelease={onRelease}
      >
        <Button
          size='sm'
          onClick={() => {
            setExplore(createSurprise());
            onRelease();
          }}
        >
          <DicesIcon /> Surprise me
        </Button>
      </ExploreControls>
    ),
  },
  {
    name: 'exploreShade',
    label: 'Shade',
    icon: <PiLampLight />,
    content: (
      <ExploreControls
        label='Explore shades'
        loop={shadeLoops[explore.shade.loop]}
        place={explore.shade}
        settingLabels={SHADE_SETTINGS}
        onChange={(shade) => setExplore({ ...explore, shade })}
        onRelease={onRelease}
      />
    ),
  },
];
