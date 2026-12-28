import React from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DisplayType, getDisplayType } from './semantics/SemanticsRenderObject';
import { ViewWrapper } from './semantics/ViewWrapper';
import { SemanticlyNestedDataEntry } from '../../urlAsState/types/semanticlyNestedDataEntry';
import { exportOBJ, exportSTL } from '../exportLamp';
import { getURLForData } from '../../urlAsState/objectmap/versionReading';
import { Scene } from '@babylonjs/core';

type IViewPortSettingsProps = {
  activeName: string;
  setActiveName: (s: string) => void;
  wireframe: boolean;
  setWireframe: (wireframe: boolean) => void;
  setRerender: (rerender: boolean) => void;
  sliderInput: boolean;
  setSliderInput: (sliderInput: boolean) => void;
  displayTypeMap?: { [key: string]: DisplayType };
  disabled?: string[];
  data: SemanticlyNestedDataEntry;
  scene: Scene | null;
};

export const ViewSettings: React.FC<IViewPortSettingsProps> = ({
  activeName,
  setActiveName,
  wireframe,
  setWireframe,
  setRerender,
  sliderInput,
  setSliderInput,
  displayTypeMap,
  disabled = [],
  data,
  scene,
}) => (
  <ViewWrapper
    displayType={displayTypeMap ? getDisplayType('settings', displayTypeMap) : DisplayType.POPOVER}
    name={'settings'}
    activeName={activeName}
    setActiveName={setActiveName}
    disabled={disabled}
  >
    <div className='p-2'>
      <label className='flex cursor-pointer items-center gap-2 text-sm'>
        <Switch
          checked={wireframe}
          onCheckedChange={(b) => {
            setRerender(true);
            setWireframe(b);
          }}
        />
        wireframe
      </label>
    </div>
    <div className='p-2'>
      <label className='flex cursor-pointer items-center gap-2 text-sm'>
        <Switch checked={sliderInput} onCheckedChange={setSliderInput} />
        {sliderInput ? 'slider' : 'numeric'}
      </label>
    </div>
    {import.meta.env.DEV && scene ? (
      <div className='p-2'>
        <Button variant='outline' size='sm' onClick={() => exportSTL(scene, getURLForData(data))}>Download STL</Button>
      </div>
    ) : null}
    {import.meta.env.DEV && scene ? (
      <div className='p-2'>
        <Button variant='outline' size='sm' onClick={() => exportOBJ(scene, getURLForData(data))}>Download OBJ</Button>
      </div>
    ) : null}
  </ViewWrapper>
);
