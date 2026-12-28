import * as React from 'react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { XIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

const Sheet = (props: React.ComponentProps<typeof SheetPrimitive.Root>) => <SheetPrimitive.Root data-slot='sheet' {...props} />;

const SheetTrigger = (props: React.ComponentProps<typeof SheetPrimitive.Trigger>) => <SheetPrimitive.Trigger data-slot='sheet-trigger' {...props} />;

// along the bottom and without an overlay: the lamp has to stay visible and interactive while a sheet is open
const SheetContent = ({ className, children, ...props }: React.ComponentProps<typeof SheetPrimitive.Content>) => (
  <SheetPrimitive.Portal>
    <SheetPrimitive.Content
      data-slot='sheet-content'
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 flex flex-col gap-4 rounded-t-xl border-t bg-background shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:slide-in-from-bottom',
        className
      )}
      {...props}
    >
      {children}
      <SheetPrimitive.Close className='absolute top-4 right-4 cursor-pointer rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:outline-hidden'>
        <XIcon className='size-5' />
        <span className='sr-only'>Close</span>
      </SheetPrimitive.Close>
    </SheetPrimitive.Content>
  </SheetPrimitive.Portal>
);

const SheetHeader = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div data-slot='sheet-header' className={cn('flex flex-col gap-1.5 p-4', className)} {...props} />
);

const SheetTitle = ({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) => (
  <SheetPrimitive.Title data-slot='sheet-title' className={cn('font-semibold text-foreground', className)} {...props} />
);

export { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle };
