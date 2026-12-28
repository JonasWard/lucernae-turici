import { MaximizeIcon } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { FaHistory } from 'react-icons/fa';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { getWarnings } from '../geometry/getWarnings';
import { SMALL_SCREEN, useMediaQuery } from '../hooks/useMediaQuery';
import { useLampState } from '../hooks/useLampState';
import { PANELS } from '../state/lampFields';
import { addSmoothing, getSchema } from '../state/lampSchema';
import { ExplorePanels } from './configurator/ExplorePanels';
import { Field } from './configurator/Field';
import { LampList } from './configurator/LampList';
import { Panel, SHEET_HEIGHT } from './configurator/Panel';
import { ExportPanels, MenuItem, TopNavigation } from './configurator/TopNavigation';
import { UndoRedo } from './configurator/UndoRedo';
import { ViewSettings } from './configurator/ViewSettings';
import { Viewer } from './Viewer';

export const LampConfigurator: React.FC = () => {
  const { stateString } = useParams();
  const { lamp, explore, link, isLinkBroken, setLamp, setExplore, setIsExploring, history, list } = useLampState(stateString);
  const [activeName, setActiveName] = useState<string>(explore && !stateString ? 'exploreLamp' : '');
  const [asSlider, setAsSlider] = useState<boolean>(true);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [isShadeVisible, setIsShadeVisible] = useState<boolean>(true);

  const [isShown, setIsShown] = useState<boolean>(true);
  const [fitCount, setFitCount] = useState<number>(0);
  const fit = () => setFitCount((count) => count + 1);
  const isSheetOpen = useMediaQuery(SMALL_SCREEN) && activeName !== '';

  const warnings = useMemo(() => getWarnings(lamp), [lamp]);
  const notices = [
    ...(isLinkBroken ? ["This link doesn't contain a valid lamp, so here is the standard one."] : []),
    ...(isShown ? warnings : ["These settings don't give a lamp, so you still see the last one. Undo to go back."]),
  ];

  const schema = getSchema(lamp.version);
  const getOpenProps = (name: string) => ({ open: activeName === name, onOpenChange: (open: boolean) => setActiveName(open ? name : '') });

  return (
    <>
      <Viewer lamp={lamp} wireframe={wireframe} isShadeVisible={isShadeVisible} placeKey={list.activeId} fitKey={`${fitCount}`} bottom={isSheetOpen ? SHEET_HEIGHT : 0} onResult={setIsShown} onPicture={list.setPicture} />
      <TopNavigation lamp={lamp} link={link}>
        <ViewSettings {...{ wireframe, setWireframe, isShadeVisible, setIsShadeVisible, asSlider, setAsSlider, isExploring: Boolean(explore), setIsExploring }}>
          {lamp.version > 0 && lamp.version < 5 && !explore ? (
            <Button variant='outline' size='sm' onClick={() => setLamp(addSmoothing(lamp))}>
              Update lamp to smoother shapes
            </Button>
          ) : null}
        </ViewSettings>
        <UndoRedo {...history} />
        <MenuItem label='Versions' icon={<FaHistory />}>
          <LampList key={list.activeId} {...list} />
        </MenuItem>
      </TopNavigation>
      {notices.length ? (
        <div
          role='status'
          className='pointer-events-none absolute top-28 left-1/2 md:top-17 flex w-max max-w-[calc(100vw-9rem)] -translate-x-1/2 flex-col gap-1 rounded-md border bg-background/90 px-3 py-2 text-xs md:text-sm'
        >
          {notices.map((notice) => (
            <span key={notice}>{notice}</span>
          ))}
        </div>
      ) : null}
      <div className='absolute top-17 right-3 bottom-3 flex flex-col gap-3 overflow-y-auto'>
        {explore ? <ExplorePanels {...{ explore, setExplore, getOpenProps }} onRelease={fit} /> : null}
        {(explore ? [] : PANELS).map(({ name, label, icon }) => {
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
        <ExportPanels {...{ lamp, link, getOpenProps }} />
      </div>
      {isSheetOpen ? null : (
        <Button variant='outline' size='icon' className='absolute bottom-28 left-9' aria-label='Fit lamp in view' title='Fit lamp in view' onClick={fit}>
          <MaximizeIcon />
        </Button>
      )}
    </>
  );
};
