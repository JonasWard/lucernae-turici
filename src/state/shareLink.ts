/** Link with the lamp in front of the #, because many apps and sites drop everything behind it */
export const getShareUrl = (link: string, withAr = false): string =>
  `${window.location.origin}${window.location.pathname}?lamp=${link}${withAr ? '&ar=1' : ''}`;

const TEXT = 'Look at this lamp I designed with Lucernae Turici';

/** Pages of other services to share a lamp, these don't need any of their scripts */
export const getShareTargets = (link: string): { name: string; href: string }[] => {
  const [text, url] = [encodeURIComponent(TEXT), encodeURIComponent(getShareUrl(link))];
  return [
    { name: 'WhatsApp', href: `https://wa.me/?text=${text}%0A${url}` },
    { name: 'Telegram', href: `https://t.me/share/url?url=${url}&text=${text}` },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { name: 'E-mail', href: `mailto:?subject=${encodeURIComponent('My lamp')}&body=${text}%0A%0A${url}` },
  ];
};

/** Replaces such a link by the normal one, has to happen before the router starts */
export const openShareUrl = () => {
  const parameters = new URLSearchParams(window.location.search);
  const link = parameters.get('lamp');
  if (link) window.history.replaceState(null, '', `${window.location.pathname}#/configurator/${encodeURIComponent(link)}${parameters.has('ar') ? '?ar=1' : ''}`);
};
