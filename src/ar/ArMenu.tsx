import React, { useEffect, useMemo, useState } from 'react';
import { encode } from 'uqr';
import { Button } from '@/components/ui/button';
import { Lamp } from '../geometry/lamp';
import { getShareUrl } from '../state/shareLink';
import { createUsdz, openQuickLook } from './quickLook';
import { startWebAr } from './webAr';

type Route = 'quickLook' | 'webAr' | 'otherDevice' | 'unsupported';

const getRoute = async (): Promise<Route> => {
  const isHandheld = window.matchMedia('(pointer: coarse)').matches;
  if (isHandheld && document.createElement('a').relList.supports('ar')) return 'quickLook';
  if (await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false)) return 'webAr';
  return isHandheld ? 'unsupported' : 'otherDevice';
};

const QrCode: React.FC<{ text: string }> = ({ text }) => {
  const { data, size } = useMemo(() => encode(text, { ecc: 'M', border: 2 }), [text]);
  const path = data.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role='img' aria-label='QR code that opens this lamp' shapeRendering='crispEdges' className='w-full rounded-md bg-white'>
      <path d={path} />
    </svg>
  );
};

const ArMenu: React.FC<{ lamp: Lamp; link: string }> = ({ lamp, link }) => {
  const [route, setRoute] = useState<Route | null>(null);
  const [usdz, setUsdz] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState<boolean>(false);

  useEffect(() => {
    getRoute().then(setRoute);
  }, []);

  // made in advance, because the viewer can only be opened straight from a tap
  useEffect(() => {
    let url: string | null = null;
    let isActive = true;
    setUsdz(null);
    createUsdz(lamp).then(
      (blob) => {
        if (!isActive) return;
        url = URL.createObjectURL(blob);
        setUsdz(url);
      },
      () => setHasFailed(true)
    );
    return () => {
      isActive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [lamp]);

  return (
    <>
      {route === 'quickLook' ? (
        <Button size='sm' disabled={!usdz} onClick={() => usdz && openQuickLook(usdz)}>
          {usdz ? 'Start AR' : 'Preparing…'}
        </Button>
      ) : null}
      {route === 'webAr' ? (
        <Button size='sm' onClick={() => startWebAr(lamp).catch(() => setHasFailed(true))}>
          Start AR
        </Button>
      ) : null}
      {route === 'quickLook' || route === 'webAr' ? <p className='text-sm text-muted-foreground'>See the lamp in real size, on your own table.</p> : null}
      {route === 'otherDevice' ? (
        <>
          <p className='text-sm text-muted-foreground'>Scan this with your phone to see the lamp in real size, on your own table.</p>
          <QrCode text={getShareUrl(link, true)} />
        </>
      ) : null}
      {route === 'unsupported' ? (
        <p className='text-sm text-muted-foreground'>This browser can't show AR. Open this page in Safari on an iPhone or iPad, or in Chrome on Android.</p>
      ) : null}
      {hasFailed ? (
        <p role='alert' className='text-sm text-destructive'>
          AR didn't start. Check that the browser may use the camera, then try again.
        </p>
      ) : null}
      {usdz ? (
        <Button asChild variant='outline' size='sm'>
          <a href={usdz} download={`lamp-${link}.usdz`}>
            Save USDZ file
          </a>
        </Button>
      ) : null}
    </>
  );
};

export default ArMenu;
