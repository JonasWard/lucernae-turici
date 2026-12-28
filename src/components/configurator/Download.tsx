import React from 'react';
import { Button } from '@/components/ui/button';
import { Lamp } from '../../geometry/lamp';
import { downloadLamp } from '../lampGeometry';

export const Download: React.FC<{ lamp: Lamp; link: string }> = ({ lamp, link }) => (
  <>
    <p className='text-sm text-muted-foreground'>For 3D printing, in millimetres. Lamp and base are two separate parts in one file.</p>
    <Button size='sm' onClick={() => downloadLamp(lamp, link, 'stl')}>
      Download STL
    </Button>
    <Button variant='outline' size='sm' onClick={() => downloadLamp(lamp, link, 'obj')}>
      Download OBJ
    </Button>
    {lamp.shade && lamp.shade.type !== 'none' ? (
      <>
        <p className='text-sm text-muted-foreground'>The shade is a file of its own, so you can print it in another material.</p>
        <Button variant='outline' size='sm' onClick={() => downloadLamp(lamp, link, 'stl', 'shade')}>
          Download shade STL
        </Button>
      </>
    ) : null}
  </>
);
