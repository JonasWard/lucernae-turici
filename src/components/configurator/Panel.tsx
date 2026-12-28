import React, { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SMALL_SCREEN, useMediaQuery } from '@/hooks/useMediaQuery';

interface IPanelProps {
  label: string;
  icon: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

/** Button that opens a panel, next to it on large screens and below all the buttons in the drawer on small ones */
export const Panel: React.FC<IPanelProps> = ({ label, icon, open, onOpenChange, children }) => {
  const isSmall = useMediaQuery(SMALL_SCREEN);

  const button = (
    <Button
      variant='outline'
      size='icon'
      className="aria-expanded:border-primary max-md:w-full [&_svg:not([class*='size-'])]:size-5"
      aria-label={label}
      aria-expanded={open}
      title={label}
      onClick={isSmall ? () => onOpenChange(true) : undefined}
    >
      {icon}
    </Button>
  );

  if (isSmall)
    return (
      <>
        {button}
        {open ? (
          <div className='order-last col-span-full flex min-h-0 flex-col gap-3 overflow-y-auto px-2 pb-4'>
            <span className='font-semibold'>{label}</span>
            {children}
          </div>
        ) : null}
      </>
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
