/** Link with the lamp in front of the #, because many apps and sites drop everything behind it */
export const getShareUrl = (link: string, withAr = false): string =>
  `${window.location.origin}${window.location.pathname}?lamp=${link}${withAr ? '&ar=1' : ''}`;

/** Replaces such a link by the normal one, has to happen before the router starts */
export const openShareUrl = () => {
  const parameters = new URLSearchParams(window.location.search);
  const link = parameters.get('lamp');
  if (link) window.history.replaceState(null, '', `${window.location.pathname}#/configurator/${encodeURIComponent(link)}${parameters.has('ar') ? '?ar=1' : ''}`);
};
