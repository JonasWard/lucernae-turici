import React, { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HEADER_HEIGHT } from './Header';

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

/** Button that opens a panel next to it */
export const Panel: React.FC<IPanelProps> = ({ label, icon, open, onOpenChange, children }) => {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant='outline' size='icon' className="aria-expanded:border-primary [&_svg:not([class*='size-'])]:size-5" aria-label={label} title={label}>
          {icon}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side='left'
        align='start'
        sideOffset={8}
        collisionPadding={{ top: HEADER_HEIGHT + 8, bottom: 8 }}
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
