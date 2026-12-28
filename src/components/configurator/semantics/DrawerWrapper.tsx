import React, { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

interface IDrawerWrapperProps {
  name: string;
  open: boolean;
  toggleOpen: (open: boolean) => void;
  children: ReactNode;
  title: ReactNode;
  buttonIcon: ReactNode;
  disabled?: boolean;
}

export const DrawerWrapper: React.FC<IDrawerWrapperProps> = ({ name, open, toggleOpen, children, title, buttonIcon, disabled }) => (
  <div className='flex w-full flex-col items-end'>
    <Sheet modal={false} open={open} onOpenChange={toggleOpen}>
      <SheetTrigger asChild>
        <Button variant='outline' size='icon' className="m-1.5 aria-expanded:border-primary [&_svg:not([class*='size-'])]:size-5" aria-label={name} title={name} disabled={disabled}>
          {buttonIcon}
        </Button>
      </SheetTrigger>
      <SheetContent
        side='left'
        aria-describedby={undefined}
        className='w-[calc(100vw-64px)] bg-background/70'
        onInteractOutside={(e) => e.preventDefault()} // the canvas and the other triggers decide when the sheet closes
      >
        <SheetHeader className='border-b'>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className='overflow-y-auto px-4 pb-4'>{children}</div>
      </SheetContent>
    </Sheet>
  </div>
);
