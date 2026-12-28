import React, { lazy, Suspense } from 'react';
import { TbAugmentedReality } from 'react-icons/tb';
import { useSearchParams } from 'react-router-dom';
import { Lamp } from '../../geometry/lamp';
import { HeaderMenu } from './HeaderMenu';

const ArMenu = lazy(() => import('../../ar/ArMenu'));

export const ArButton: React.FC<{ lamp: Lamp; link: string }> = ({ lamp, link }) => {
  const [parameters] = useSearchParams();
  return (
    <HeaderMenu label='View in your room' buttonText='AR' icon={<TbAugmentedReality />} variant='outline' isOpenAtStart={parameters.has('ar')}>
      <Suspense fallback={<p className='text-sm text-muted-foreground'>Loading…</p>}>
        <ArMenu lamp={lamp} link={link} />
      </Suspense>
    </HeaderMenu>
  );
};
