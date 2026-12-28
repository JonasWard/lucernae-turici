import { MaximizeIcon } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { FaCog, FaDownload, FaHistory, FaShare, FaShoppingCart } from 'react-icons/fa';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { getWarnings } from '../geometry/getWarnings';
import { SMALL_SCREEN, useMediaQuery } from '../hooks/useMediaQuery';
import { useLampState } from '../hooks/useLampState';
import { PANELS } from '../state/lampFields';
import { addSmoothing, getSchema } from '../state/lampSchema';
import { ArButton } from './configurator/ArButton';
import { Download } from './configurator/Download';
import { Drawer, DRAWER_HEIGHTS, DrawerSize } from './configurator/Drawer';
import { getExplorePanels } from './configurator/ExplorePanels';
import { Field } from './configurator/Field';
import { Header, HEADER_HEIGHT } from './configurator/Header';
import { HeaderMenu } from './configurator/HeaderMenu';
import { LampList } from './configurator/LampList';
import { Order } from './configurator/Order';
import { IPanel, Panel } from './configurator/Panel';
import { Share } from './configurator/Share';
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
  const isSmall = useMediaQuery(SMALL_SCREEN);
  const [drawerSize, setDrawerSize] = useState<DrawerSize>(activeName ? 'open' : 'minimal');

  const warnings = useMemo(() => getWarnings(lamp), [lamp]);
  const notices = [
    ...(isLinkBroken ? ["This link doesn't contain a valid lamp, so here is the standard one."] : []),
    ...(isShown ? warnings : ["These settings don't give a lamp, so you still see the last one. Undo to go back."]),
  ];

  const schema = getSchema(lamp.version);
  const url = `${window.location.href.split('#')[0]}#/configurator/${link}`;

  const getFieldPanels = (): IPanel[] =>
    PANELS.flatMap(({ name, label, icon }) => {
      const field = schema.fields.find((f) => f.name === name);
      if (!field) return [];
      const content = (
        <Field
          schema={schema}
          field={field}
          value={lamp[name as keyof typeof lamp]}
          onChange={(value) => setLamp({ ...lamp, [name]: value })}
          asSlider={asSlider}
          version={lamp.version}
        />
      );
      return [{ name, label, icon, content }];
    });

  const panels: IPanel[] = [
    ...(explore ? getExplorePanels({ explore, setExplore, onRelease: fit }) : getFieldPanels()),
    { name: 'share', label: 'Share', icon: <FaShare />, content: <Share link={link} url={url} /> },
    { name: 'download', label: 'Download', icon: <FaDownload />, content: <Download lamp={lamp} link={link} /> },
  ];

  return (
    <>
      <Viewer
        lamp={lamp}
        wireframe={wireframe}
        isShadeVisible={isShadeVisible}
        placeKey={list.activeId}
        fitKey={`${fitCount}`}
        top={HEADER_HEIGHT}
        bottom={isSmall ? DRAWER_HEIGHTS[drawerSize === 'full' ? 'open' : drawerSize] : 0} // a full drawer covers the lamp, no need to resize it
        isCubeVisible={!isSmall}
        onResult={setIsShown}
        onPicture={list.setPicture}
      />
      <Header>
        <HeaderMenu label='Settings' icon={<FaCog />}>
          <ViewSettings {...{ wireframe, setWireframe, isShadeVisible, setIsShadeVisible, asSlider, setAsSlider, isExploring: Boolean(explore), setIsExploring }}>
            {lamp.version > 0 && lamp.version < 5 && !explore ? (
              <Button variant='outline' size='sm' onClick={() => setLamp(addSmoothing(lamp))}>
                Update lamp to smoother shapes
              </Button>
            ) : null}
          </ViewSettings>
        </HeaderMenu>
        <UndoRedo {...history} />
        <HeaderMenu label='Versions' icon={<FaHistory />}>
          <LampList key={list.activeId} {...list} />
        </HeaderMenu>
        <HeaderMenu label='Order' icon={<FaShoppingCart />} variant='default'>
          <Order lamp={lamp} url={url} />
        </HeaderMenu>
      </Header>
      <div className='pointer-events-none fixed inset-x-3 flex flex-col items-start gap-2' style={{ top: HEADER_HEIGHT + 12 }}>
        <div className='pointer-events-auto'>
          <ArButton lamp={lamp} link={link} />
        </div>
        {notices.length ? (
          <div
            role='status'
            className='flex flex-col gap-1 self-center rounded-md border bg-background/90 px-3 py-2 text-xs md:absolute md:max-w-[calc(100%-14rem)] md:text-sm'
          >
            {notices.map((notice) => (
              <span key={notice}>{notice}</span>
            ))}
          </div>
        ) : null}
      </div>
      {isSmall ? (
        <Drawer
          panels={panels}
          activeName={panels.some(({ name }) => name === activeName) ? activeName : panels[0].name}
          setActiveName={setActiveName}
          size={drawerSize}
          setSize={setDrawerSize}
          onFit={fit}
        />
      ) : (
        <>
          <div
            className='fixed right-2 flex flex-col gap-3 overflow-y-auto p-1'
            style={{ top: HEADER_HEIGHT + 8, maxHeight: `calc(100dvh - ${HEADER_HEIGHT + 16}px)` }}
          >
            {panels.map(({ name, label, icon, content }) => (
              <Panel key={name} label={label} icon={icon} open={activeName === name} onOpenChange={(open) => setActiveName(open ? name : '')}>
                {content}
              </Panel>
            ))}
          </div>
          <Button variant='outline' size='icon' className='fixed bottom-28 left-9' aria-label='Fit lamp in view' title='Fit lamp in view' onClick={fit}>
            <MaximizeIcon />
          </Button>
        </>
      )}
    </>
  );
};
