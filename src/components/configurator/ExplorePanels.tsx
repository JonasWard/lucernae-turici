import { DicesIcon } from 'lucide-react';
import React from 'react';
import { PiLampLight, PiLampPendant } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { createSurprise, Explore } from '../../explore/exploreLamp';
import { lampLoops, shadeLoops } from '../../explore/loops';
import { ExploreControls } from './ExploreControls';
import { Panel } from './Panel';

const LAMP_SETTINGS = { openness: 'Openness', detail: 'Detail', movement: 'Movement', height: 'Height' };
const SHADE_SETTINGS = { distance: 'Distance to the lamp', roundness: 'Roundness', bumps: 'Bumps' };

interface IExplorePanelsProps {
  explore: Explore;
  setExplore: (explore: Explore) => void;
  onRelease: () => void;
  getOpenProps: (name: string) => { open: boolean; onOpenChange: (open: boolean) => void };
}

export const ExplorePanels: React.FC<IExplorePanelsProps> = ({ explore, setExplore, onRelease, getOpenProps }) => (
  <>
    <Panel label='Lamp' icon={<PiLampPendant />} {...getOpenProps('exploreLamp')}>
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
    </Panel>
    <Panel label='Shade' icon={<PiLampLight />} {...getOpenProps('exploreShade')}>
      <ExploreControls
        label='Explore shades'
        loop={shadeLoops[explore.shade.loop]}
        place={explore.shade}
        settingLabels={SHADE_SETTINGS}
        onChange={(shade) => setExplore({ ...explore, shade })}
        onRelease={onRelease}
      />
    </Panel>
  </>
);
