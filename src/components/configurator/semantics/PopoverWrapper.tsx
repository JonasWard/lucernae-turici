import React, { ReactNode } from 'react';
import { IoClose } from 'react-icons/io5';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface IPopoverWrapperProps {
  name: string;
  open: boolean;
  toggleOpen: (open: boolean) => void;
  children: ReactNode;
  title: ReactNode;
  buttonIcon: ReactNode;
  disabled?: boolean;
}

export const PopoverWrapper: React.FC<IPopoverWrapperProps> = ({ name, open, toggleOpen, children, title, buttonIcon, disabled }) => (
  <div className='flex w-full flex-col items-end'>
    <Popover open={open} onOpenChange={toggleOpen}>
      <PopoverTrigger asChild>
        <Button variant='outline' size='icon' className="m-1.5 aria-expanded:border-primary [&_svg:not([class*='size-'])]:size-5" aria-label={name} title={name} disabled={disabled}>
          {buttonIcon}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side='left'
        align='start'
        collisionPadding={8}
        className='max-h-(--radix-popover-content-available-height) w-[min(274px,calc(100vw-72px))] overflow-y-auto bg-popover/70 p-3'
      >
        <div className='mb-2 flex items-center justify-between border-b border-foreground pb-1.5 font-semibold'>
          <span>{title}</span>
          <button type='button' aria-label='Close' className='cursor-pointer' onClick={() => toggleOpen(false)}>
            <IoClose size={20} />
          </button>
        </div>
        {children}
      </PopoverContent>
    </Popover>
  </div>
);
