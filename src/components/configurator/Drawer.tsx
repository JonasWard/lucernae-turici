import { ChevronDownIcon, ChevronUpIcon, MaximizeIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { HEADER_HEIGHT } from './Header';
import { IPanel } from './Panel';

const SIZES = ['minimal', 'open', 'full'] as const;
export type DrawerSize = (typeof SIZES)[number];

const MINIMAL_HEIGHT = 112; // still shows the segments
const OPEN_HEIGHT = 240; // at least, also on low screens
export const DRAWER_HEIGHTS: Record<DrawerSize, string> = {
  minimal: `${MINIMAL_HEIGHT}px`,
  open: `max(45dvh, ${OPEN_HEIGHT}px)`,
  full: `calc(100dvh - ${HEADER_HEIGHT}px)`,
};

const TAP_DISTANCE = 6;
const SWIPE_DISTANCE = 40;

const getPixels = (size: DrawerSize) => {
  const { innerHeight } = window;
  return { minimal: MINIMAL_HEIGHT, open: Math.max(innerHeight * 0.45, OPEN_HEIGHT), full: innerHeight - HEADER_HEIGHT }[size];
};

const getNeighbour = (size: DrawerSize, direction: number) => SIZES[Math.min(Math.max(SIZES.indexOf(size) + direction, 0), SIZES.length - 1)];

/** The size closest to where the drawer was dropped, a short swipe is enough to get to the next one */
const getDropSize = (size: DrawerSize, height: number): DrawerSize => {
  const closest = SIZES.reduce((a, b) => (Math.abs(getPixels(b) - height) < Math.abs(getPixels(a) - height) ? b : a));
  const distance = height - getPixels(size);
  return closest === size && Math.abs(distance) > SWIPE_DISTANCE ? getNeighbour(size, Math.sign(distance)) : closest;
};

interface IDrawerProps {
  panels: IPanel[];
  activeName: string;
  setActiveName: (name: string) => void;
  size: DrawerSize;
  setSize: (size: DrawerSize) => void;
  onFit: () => void;
}

/** All the panels along the bottom of small screens, one segment for each */
export const Drawer: React.FC<IDrawerProps> = ({ panels, activeName, setActiveName, size, setSize, onFit }) => {
  const list = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [height, setHeight] = useState<number | null>(null); // only while dragging

  useEffect(() => {
    list.current?.querySelector('[data-state=active]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeName]);

  const getDragHeight = (e: React.PointerEvent) =>
    Math.min(Math.max(getPixels(size) + (startY.current ?? e.clientY) - e.clientY, getPixels('minimal')), getPixels('full'));

  const handleDrop = (e: React.PointerEvent) => {
    if (startY.current === null) return;
    const isTap = Math.abs(e.clientY - startY.current) < TAP_DISTANCE;
    setSize(isTap ? (size === 'minimal' ? 'open' : 'minimal') : getDropSize(size, getDragHeight(e)));
    stopDragging();
  };

  const stopDragging = () => {
    startY.current = null;
    setHeight(null);
  };

  return (
    <Tabs value={activeName} onValueChange={setActiveName} asChild>
      <section
        aria-label='Lamp menus'
        style={{ height: height ?? DRAWER_HEIGHTS[size] }}
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden rounded-t-xl border-t bg-background shadow-lg',
          height === null && 'transition-[height] duration-300 ease-out',
          size === 'full' && height === null && 'rounded-t-none'
        )}
      >
        <div className='flex h-11 shrink-0 items-center px-3'>
          <Button variant='ghost' size='icon' aria-label='Fit lamp in view' title='Fit lamp in view' onClick={onFit}>
            <MaximizeIcon />
          </Button>
          {/* the buttons next to it do the same for keyboards and screen readers */}
          <div
            aria-hidden
            data-testid='drawer-handle'
            className='flex h-full flex-1 cursor-grab touch-none items-center justify-center pl-9'
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              startY.current = e.clientY;
            }}
            onPointerMove={(e) => startY.current !== null && setHeight(getDragHeight(e))}
            onPointerUp={handleDrop}
            onPointerCancel={stopDragging}
          >
            <span className='h-1.5 w-12 rounded-full bg-muted-foreground/40' />
          </div>
          <Button
            variant='ghost'
            size='icon'
            aria-label={size === 'full' ? 'Make menus smaller' : 'Minimise menus'}
            disabled={size === 'minimal'}
            onClick={() => setSize(getNeighbour(size, -1))}
          >
            <ChevronDownIcon className='size-5' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            aria-label={size === 'minimal' ? 'Open menus' : 'Maximise menus'}
            disabled={size === 'full'}
            onClick={() => setSize(getNeighbour(size, 1))}
          >
            <ChevronUpIcon className='size-5' />
          </Button>
        </div>
        <TabsList ref={list} aria-label='Lamp menus' className='mx-3 shrink-0 overflow-x-auto [scrollbar-width:none]'>
          {panels.map(({ name, label, icon }) => (
            <TabsTrigger
              key={name}
              value={name}
              className='flex h-12 min-w-16 shrink-0 grow flex-col items-center justify-center gap-1 px-2 text-xs [&_svg]:size-5'
              onClick={() => size === 'minimal' && setSize('open')}
            >
              {icon}
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {panels.map(({ name, content }) => (
          <TabsContent
            key={name}
            value={name}
            className={cn('mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-1 pb-6 data-[state=inactive]:hidden', size === 'minimal' && height === null && 'invisible')}
          >
            {content}
          </TabsContent>
        ))}
      </section>
    </Tabs>
  );
};
