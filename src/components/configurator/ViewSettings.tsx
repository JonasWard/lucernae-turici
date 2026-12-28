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
  isExploring: boolean;
  setIsExploring: (isExploring: boolean) => void;
  asSlider: boolean;
  setAsSlider: (asSlider: boolean) => void;
  children?: React.ReactNode;
}

export const ViewSettings: React.FC<IViewSettingsProps> = ({ open, onOpenChange, wireframe, setWireframe, isShadeVisible, setIsShadeVisible, isExploring, setIsExploring, asSlider, setAsSlider, children }) => (
  <Panel label='Settings' icon={<FaCog />} open={open} onOpenChange={onOpenChange}>
    <div role='group' aria-label='How to design the lamp' className='grid grid-cols-2 rounded-md bg-muted p-1'>
      {[true, false].map((value) => (
        <button
          key={`${value}`}
          type='button'
          aria-pressed={isExploring === value}
          className='h-8 cursor-pointer rounded-sm text-sm font-medium aria-pressed:bg-background aria-pressed:shadow-sm'
          onClick={() => isExploring !== value && setIsExploring(value)}
        >
          {value ? 'Explore' : 'Edit by hand'}
        </button>
      ))}
    </div>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={wireframe} onCheckedChange={setWireframe} />
      Show wireframe
    </label>
    <label className='flex cursor-pointer items-center gap-2 text-sm'>
      <Switch checked={isShadeVisible} onCheckedChange={setIsShadeVisible} />
      Show shade
    </label>
    {isExploring ? null : (
      <label className='flex cursor-pointer items-center gap-2 text-sm'>
        <Switch checked={asSlider} onCheckedChange={setAsSlider} />
        Use sliders
      </label>
    )}
    {children}
  </Panel>
);
