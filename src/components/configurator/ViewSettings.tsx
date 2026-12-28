import React from 'react';
import { FaCog } from 'react-icons/fa';
import { Switch } from '@/components/ui/switch';
import { Panel } from './Panel';

interface IViewSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wireframe: boolean;
  setWireframe: (wireframe: boolean) => void;
  isShadeVisible: boolean;
  setIsShadeVisible: (isShadeVisible: boolean) => void;
  asSlider: boolean;
  setAsSlider: (asSlider: boolean) => void;
  children?: React.ReactNode;
}

export const ViewSettings: React.FC<IViewSettingsProps> = ({ open, onOpenChange, wireframe, setWireframe, isShadeVisible, setIsShadeVisible, asSlider, setAsSlider, children }) => (
  <Panel label='Settings' icon={<FaCog />} open={open} onOpenChange={onOpenChange}>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={wireframe} onCheckedChange={setWireframe} />
      Show wireframe
    </label>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={isShadeVisible} onCheckedChange={setIsShadeVisible} />
      Show shade
    </label>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={asSlider} onCheckedChange={setAsSlider} />
      Use sliders
    </label>
    {children}
  </Panel>
);
