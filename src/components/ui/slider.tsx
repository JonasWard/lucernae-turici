import * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

// single thumb slider, the label is put on the thumb because that is the element with the slider role
const Slider = ({ className, 'aria-label': ariaLabel, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) => (
  <SliderPrimitive.Root
    data-slot='slider'
    className={cn(
      'relative flex w-full cursor-pointer touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track
      data-slot='slider-track'
      className='relative grow overflow-hidden rounded-full bg-primary/15 data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5'
    >
      <SliderPrimitive.Range
        data-slot='slider-range'
        className='absolute bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full'
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      data-slot='slider-thumb'
      aria-label={ariaLabel}
      className='block size-4 shrink-0 rounded-full border border-primary bg-background shadow-sm ring-ring/50 transition-[color,box-shadow] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden disabled:pointer-events-none'
    />
  </SliderPrimitive.Root>
);

export { Slider };
