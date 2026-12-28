import React from 'react';
import { RenderMethod } from '../../geometryGeneration/geometryEntry';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { OptionSelect } from './helpers/OptionSelect';
import { DisplayType, getDisplayType } from './semantics/SemanticsRenderObject';
import { ViewWrapper } from './semantics/ViewWrapper';
import { MaterialFactory, MaterialUUIDColorStates } from '../../geometryGeneration/materialFactory';
import { SemanticlyNestedDataEntry } from '../../urlAsState/types/semanticlyNestedDataEntry';
import { exportOBJ, exportSTL } from '../../geometryGeneration/export/fileHandling';
import { getURLForData } from '../../urlAsState/objectmap/versionReading';
import { Scene } from '@babylonjs/core';

type IViewPortSettingsProps = {
  activeName: string;
  setActiveName: (s: string) => void;
  renderMethod: RenderMethod;
  setRenderMethod: (renderMethod: RenderMethod) => void;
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
  renderMethod,
  setRenderMethod,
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
      <OptionSelect
        label='Render method'
        value={renderMethod}
        options={Object.entries(RenderMethod)
          .filter(([, s]) => import.meta.env.DEV || !s.endsWith('_Test'))
          .map(([key, s]) => ({ label: key, value: s as RenderMethod }))}
        onSelect={(s: RenderMethod) => {
          setRerender(true);
          setRenderMethod(s);
        }}
      />
    </div>
    <div className='p-2'>
      <label className='flex cursor-pointer items-center gap-2 text-sm'>
        <Switch checked={sliderInput} onCheckedChange={setSliderInput} />
        {sliderInput ? 'slider' : 'numeric'}
      </label>
    </div>
    <div className='p-2'>
      <OptionSelect
        label='Color map'
        value={MaterialFactory.UUIDColorOptions}
        options={Object.values(MaterialUUIDColorStates).map((s) => ({ label: s, value: s as MaterialUUIDColorStates }))}
        onSelect={(s: MaterialUUIDColorStates) => {
          MaterialFactory.UUIDColorOptions = s;
          setRerender(true);
        }}
      />
    </div>
    {import.meta.env.DEV && scene && renderMethod === RenderMethod.NORMAL ? (
      <div className='p-2'>
        <Button variant='outline' size='sm' onClick={() => exportSTL(scene, getURLForData(data))}>Download STL</Button>
      </div>
    ) : null}
    {import.meta.env.DEV && scene && renderMethod === RenderMethod.NORMAL ? (
      <div className='p-2'>
        <Button variant='outline' size='sm' onClick={() => exportOBJ(scene, getURLForData(data))}>Download OBJ</Button>
      </div>
    ) : null}
  </ViewWrapper>
);
