import React, { ReactNode } from 'react';
import { FaEnvelope, FaFacebook, FaLinkedin, FaTelegram, FaWhatsapp } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { getShareTargets, getShareUrl } from '../../state/shareLink';
import { CopyButton } from './CopyButton';

const SHARE_ICONS: Record<string, ReactNode> = {
  WhatsApp: <FaWhatsapp />,
  Telegram: <FaTelegram />,
  LinkedIn: <FaLinkedin />,
  Facebook: <FaFacebook />,
  'E-mail': <FaEnvelope />,
};

export const Share: React.FC<{ link: string; url: string }> = ({ link, url }) => (
  <>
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
  </>
);
