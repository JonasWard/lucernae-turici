import React, { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { SMALL_SCREEN, useMediaQuery } from '@/hooks/useMediaQuery';

export const SHEET_HEIGHT = '45dvh';

export interface IPanel {
  name: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
}

interface IPanelProps extends Pick<IPanel, 'label' | 'icon'> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

/** Button that opens a panel, next to it on large screens and along the bottom on small ones */
export const Panel: React.FC<IPanelProps> = ({ label, icon, open, onOpenChange, children }) => {
  const isSmall = useMediaQuery(SMALL_SCREEN);

  const button = (
    <Button variant='outline' size='icon' className="aria-expanded:border-primary [&_svg:not([class*='size-'])]:size-5" aria-label={label} title={label}>
      {icon}
    </Button>
  );

  if (isSmall)
    return (
      <Sheet modal={false} open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>{button}</SheetTrigger>
        <SheetContent
          style={{ height: SHEET_HEIGHT }}
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()} // the lamp can be turned while the sheet is open
        >
          <SheetHeader className='pb-0'>
            <SheetTitle>{label}</SheetTitle>
          </SheetHeader>
          <div className='flex flex-col gap-3 overflow-y-auto px-4 pb-6'>{children}</div>
        </SheetContent>
      </Sheet>
    );

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{button}</PopoverTrigger>
      <PopoverContent
        side='left'
        align='start'
        sideOffset={8}
        collisionPadding={8}
        aria-label={label}
        className='flex max-h-(--radix-popover-content-available-height) flex-col gap-3 overflow-y-auto'
      >
        <div className='flex items-center justify-between font-semibold'>
          {label}
          <button type='button' aria-label='Close' className='cursor-pointer opacity-70 hover:opacity-100' onClick={() => onOpenChange(false)}>
            <XIcon className='size-5' />
          </button>
        </div>
        {children}
      </PopoverContent>
    </Popover>
  );
};
