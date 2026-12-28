import { Scene } from '@babylonjs/core';
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useLampState } from '../hooks/useLampState';
import { PANELS } from '../state/lampFields';
import { getSchema } from '../state/lampSchema';
import { DataSlider } from './configurator/DataSlider';
import { Field } from './configurator/Field';
import { Panel } from './configurator/Panel';
import { TopNavigation } from './configurator/TopNavigation';
import { UndoRedo } from './configurator/UndoRedo';
import { CameraParameters, ViewCube, ViewCubePosition } from './configurator/ViewCube';
import { ViewSettings } from './configurator/ViewSettings';
import BabylonScene from './SceneRendering';
import '../LandingPage.css';

export const LampConfigurator: React.FC = () => {
  const { stateString } = useParams();
  const { lamp, link, isLinkBroken, setLamp, ...history } = useLampState(stateString);
  const [scene, setScene] = useState<null | Scene>(null);
  const [activeName, setActiveName] = useState<string>('');
  const [asSlider, setAsSlider] = useState<boolean>(true);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [lastCameraParameters, setLastCameraParameters] = useState<CameraParameters | undefined>();

  const schema = getSchema(lamp.version);
  const viewCubePosition = window.innerWidth < 600 ? ViewCubePosition.AllCorners : ViewCubePosition.LeftBottomCorner;
  const getOpenProps = (name: string) => ({ open: activeName === name, onOpenChange: (open: boolean) => setActiveName(open ? name : '') });

  return (
    <>
      <TopNavigation activeName={activeName} setActiveName={setActiveName} />
      <BabylonScene lamp={lamp} wireframe={wireframe} lastCameraParameters={lastCameraParameters} scene={scene} setScene={setScene} />
      {isLinkBroken ? (
        <div role='status' className='absolute top-16 left-1/2 -translate-x-1/2 rounded-md border bg-background px-3 py-2 text-sm'>
          This link doesn't contain a valid lamp, so here is the standard one.
        </div>
      ) : null}
      <div className='absolute top-12 right-3 flex flex-col gap-3 md:top-4'>
        {PANELS.map(({ name, label, icon }) => {
          const field = schema.fields.find((f) => f.name === name);
          if (!field) return null;
          return (
            <Panel key={name} label={label} icon={icon} {...getOpenProps(name)}>
              <Field
                schema={schema}
                field={field}
                value={lamp[name as keyof typeof lamp]}
                onChange={(value) => setLamp({ ...lamp, [name]: value })}
                asSlider={asSlider}
                version={lamp.version}
              />
            </Panel>
          );
        })}
        <ViewSettings {...getOpenProps('settings')} {...{ wireframe, setWireframe, asSlider, setAsSlider, scene, link }}>
          {lamp.version === 1 ? (
            <Button variant='outline' size='sm' onClick={() => setLamp({ ...lamp, version: 2 })}>
              Update lamp to improved shapes
            </Button>
          ) : null}
        </ViewSettings>
      </div>
      <DataSlider version={lamp.version} setLamp={setLamp} />
      <UndoRedo {...history} />
      <ViewCube size={20} viewCubePosition={viewCubePosition} onSideChange={setLastCameraParameters} />
    </>
  );
};
