import React, { ReactNode, useState } from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface IHeaderMenuProps extends Pick<ButtonProps, 'variant'> {
  label: string;
  buttonText?: ReactNode; // when it differs from the label
  icon: ReactNode;
  children: ReactNode;
  isOpenAtStart?: boolean;
}

/** Button with a menu below it, that shows only its icon on small screens unless it has its own text */
export const HeaderMenu: React.FC<IHeaderMenuProps> = ({ label, buttonText, icon, children, variant = 'ghost', isOpenAtStart = false }) => {
  const [open, setOpen] = useState<boolean>(isOpenAtStart);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={variant} size='sm' className='max-md:h-9' aria-label={label} title={label}>
          {icon} {buttonText ?? <span className='hidden md:inline'>{label}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        sideOffset={12}
        collisionPadding={8}
        className='flex max-h-(--radix-popover-content-available-height) flex-col gap-3 overflow-y-auto'
      >
        <span className='text-sm font-semibold'>{label}</span>
        {open ? children : null}
      </PopoverContent>
    </Popover>
  );
};
