import { ChevronDownIcon, ChevronUpIcon, MaximizeIcon } from 'lucide-react';
import React, { ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SMALL_SCREEN, useMediaQuery } from '@/hooks/useMediaQuery';
import { HEADER_HEIGHT } from './TopNavigation';

/** Minimal, open and full, the size of the drawer is an index in here */
export const DRAWER_HEIGHTS = ['6rem', '45dvh', `calc(100dvh - ${HEADER_HEIGHT}px)`];

interface IDrawerProps {
  size: number;
  setSize: (size: number) => void;
  count: number; // of the panels
  onFit: () => void;
  children: ReactNode;
}

/** Holds the panels, in a column on large screens and in a drawer with a segment for each on small ones */
export const Drawer: React.FC<IDrawerProps> = ({ size, setSize, count, onFit, children }) => {
  const isSmall = useMediaQuery(SMALL_SCREEN);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const drop = () => {
    if (dragHeight === null) return;
    const part = dragHeight / window.innerHeight;
    setSize(part < 0.25 ? 0 : part < 0.7 ? 1 : 2);
    setDragHeight(null);
  };

  const fitButton = (
    <Button variant='outline' size='icon' className='md:absolute md:bottom-28 md:left-9' aria-label='Fit lamp in view' title='Fit lamp in view' onClick={onFit}>
      <MaximizeIcon />
    </Button>
  );

  if (!isSmall)
    return (
      <>
        <div className='absolute top-17 right-3 bottom-3 flex flex-col gap-3 overflow-y-auto'>{children}</div>
        {fitButton}
      </>
    );

  return (
    <section
      aria-label='Menus'
      style={{ height: dragHeight ?? DRAWER_HEIGHTS[size], minHeight: DRAWER_HEIGHTS[0], maxHeight: DRAWER_HEIGHTS[2], gridTemplateColumns: `repeat(${count}, 1fr)` }}
      className='fixed inset-x-0 bottom-0 grid grid-rows-[auto_auto_1fr] gap-x-1 gap-y-2 overflow-clip rounded-t-xl border-t bg-background p-2 shadow-lg'
    >
      <div className='col-span-full flex'>
        {fitButton}
        <div
          className='flex flex-1 touch-none items-center justify-center pl-9'
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && setDragHeight(window.innerHeight - e.clientY + 24)}
          onLostPointerCapture={drop}
        >
          <span className='h-1.5 w-12 rounded-full bg-border' />
        </div>
        <Button variant='ghost' size='icon' aria-label='Smaller menus' disabled={size === 0} onClick={() => setSize(size - 1)}>
          <ChevronDownIcon />
        </Button>
        <Button variant='ghost' size='icon' aria-label='Larger menus' disabled={size === 2} onClick={() => setSize(size + 1)}>
          <ChevronUpIcon />
        </Button>
      </div>
      {children}
    </section>
  );
};
