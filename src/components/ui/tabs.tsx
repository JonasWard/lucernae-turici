import * as React from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

const Tabs = (props: React.ComponentProps<typeof TabsPrimitive.Root>) => <TabsPrimitive.Root data-slot='tabs' {...props} />;

// forwardRef is required as long as the app runs on react 18
const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(({ className, ...props }, ref) => (
  <TabsPrimitive.List ref={ref} data-slot='tabs-list' className={cn('flex rounded-md bg-muted p-1', className)} {...props} />
));
TabsList.displayName = 'TabsList';

const TabsTrigger = ({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    data-slot='tabs-trigger'
    className={cn(
      'cursor-pointer rounded-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:shadow-sm',
      className
    )}
    {...props}
  />
);

const TabsContent = ({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) => (
  <TabsPrimitive.Content data-slot='tabs-content' className={cn('outline-none', className)} {...props} />
);

export { Tabs, TabsList, TabsTrigger, TabsContent };
