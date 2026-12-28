import React from 'react';
import { FaCog } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Lamp } from '../../geometry/lamp';
import { downloadLamp } from '../lampGeometry';
import { Panel } from './Panel';

interface IViewSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wireframe: boolean;
  setWireframe: (wireframe: boolean) => void;
  asSlider: boolean;
  setAsSlider: (asSlider: boolean) => void;
  lamp: Lamp;
  link: string;
  children?: React.ReactNode;
}

export const ViewSettings: React.FC<IViewSettingsProps> = ({ open, onOpenChange, wireframe, setWireframe, asSlider, setAsSlider, lamp, link, children }) => (
  <Panel label='Settings' icon={<FaCog />} open={open} onOpenChange={onOpenChange}>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={wireframe} onCheckedChange={setWireframe} />
      Show wireframe
    </label>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={asSlider} onCheckedChange={setAsSlider} />
      Use sliders
    </label>
    {children}
    {import.meta.env.DEV ? (
      <>
        <Button variant='outline' size='sm' onClick={() => downloadLamp(lamp, link, 'stl')}>
          Download STL
        </Button>
        <Button variant='outline' size='sm' onClick={() => downloadLamp(lamp, link, 'obj')}>
          Download OBJ
        </Button>
      </>
    ) : null}
  </Panel>
);
