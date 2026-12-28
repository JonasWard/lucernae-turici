import React, { lazy, ReactNode, Suspense, useState } from 'react';
import { FaArrowLeft, FaDownload, FaEnvelope, FaFacebook, FaLinkedin, FaShare, FaShoppingCart, FaTelegram, FaWhatsapp } from 'react-icons/fa';
import { TbAugmentedReality } from 'react-icons/tb';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Lamp } from '../../geometry/lamp';
import { getShareTargets, getShareUrl } from '../../state/shareLink';
import { downloadLamp } from '../lampGeometry';
import { CopyButton } from './CopyButton';
import { Order } from './Order';

const ArMenu = lazy(() => import('../../ar/ArMenu'));

const SHARE_ICONS: Record<string, ReactNode> = {
  WhatsApp: <FaWhatsapp />,
  Telegram: <FaTelegram />,
  LinkedIn: <FaLinkedin />,
  Facebook: <FaFacebook />,
  'E-mail': <FaEnvelope />,
};

const MenuItem: React.FC<{ label: string; icon: ReactNode; children: ReactNode; isOpenAtStart?: boolean }> = ({ label, icon, children, isOpenAtStart = false }) => {
  const [open, setOpen] = useState<boolean>(isOpenAtStart);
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
  const [parameters] = useSearchParams();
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
        <div className='flex justify-between'>
          {getShareTargets(link).map(({ name, href }) => (
            <Button key={name} asChild variant='outline' size='icon'>
              <a href={href} target='_blank' rel='noreferrer' aria-label={name} title={name}>
                {SHARE_ICONS[name]}
              </a>
            </Button>
          ))}
        </div>
        {'share' in navigator ? (
          <Button variant='outline' size='sm' onClick={() => navigator.share({ title: 'Lucernae Turici', url: getShareUrl(link) }).catch(() => undefined)}>
            Share with…
          </Button>
        ) : null}
      </MenuItem>
      <MenuItem label='View in your room' icon={<TbAugmentedReality />} isOpenAtStart={parameters.has('ar')}>
        <Suspense fallback={<p className='text-sm text-muted-foreground'>Loading…</p>}>
          <ArMenu lamp={lamp} link={link} />
        </Suspense>
      </MenuItem>
      <MenuItem label='Download' icon={<FaDownload />}>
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
      </MenuItem>
      <MenuItem label='Order' icon={<FaShoppingCart />}>
        <Order lamp={lamp} url={url} />
      </MenuItem>
    </nav>
  );
};
