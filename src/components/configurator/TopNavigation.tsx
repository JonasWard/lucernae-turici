import React, { ReactNode, useState } from 'react';
import { FaArrowLeft, FaDownload, FaShare, FaShoppingCart } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Lamp } from '../../geometry/lamp';
import { downloadLamp } from '../lampGeometry';
import { CopyButton } from './CopyButton';
import { Order } from './Order';

const MenuItem: React.FC<{ label: string; icon: ReactNode; children: ReactNode }> = ({ label, icon, children }) => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant='outline' size='sm' aria-label={label} title={label}>
          {icon} <span className='hidden md:inline'>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={label} className='flex w-64 flex-col gap-2'>
        <span className='text-sm font-semibold'>{label}</span>
        {open ? children : null}
      </PopoverContent>
    </Popover>
  );
};

export const TopNavigation: React.FC<{ lamp: Lamp; link: string }> = ({ lamp, link }) => {
  const url = `${window.location.href.split('#')[0]}#/configurator/${link}`;

  return (
    <nav className='absolute top-3 left-1/2 flex -translate-x-1/2 gap-2'>
      <Button asChild variant='outline' size='sm'>
        <Link to='/'>
          <FaArrowLeft /> Back
        </Link>
      </Button>
      <MenuItem label='Share' icon={<FaShare />}>
        <p className='text-sm text-muted-foreground'>The link contains the whole lamp.</p>
        <CopyButton label='Copy link' text={url} />
        {'share' in navigator ? (
          <Button variant='outline' size='sm' onClick={() => navigator.share({ title: 'Lucernae Turici', url }).catch(() => undefined)}>
            Share with…
          </Button>
        ) : null}
      </MenuItem>
      <MenuItem label='Download' icon={<FaDownload />}>
        <p className='text-sm text-muted-foreground'>For 3D printing, in millimetres. Lamp and base are two separate parts in one file.</p>
        <Button size='sm' onClick={() => downloadLamp(lamp, link, 'stl')}>
          Download STL
        </Button>
        <Button variant='outline' size='sm' onClick={() => downloadLamp(lamp, link, 'obj')}>
          Download OBJ
        </Button>
      </MenuItem>
      <MenuItem label='Order' icon={<FaShoppingCart />}>
        <Order lamp={lamp} url={url} />
      </MenuItem>
    </nav>
  );
};
