/** Gli indirizzi del sito, in un posto solo: li usano le pagine e il pannello. */
export const percorso = {
  home: '/',
  lavori: '/lavori/',
  lavoro: (slug: string) => `/lavori/${slug}/`,
  servizi: '/servizi/',
  servizio: (slug: string) => `/servizi/${slug}/`,
  settori: '/settori/',
  settore: (slug: string) => `/settori/${slug}/`,
  studio: '/studio/',
  contatti: '/contatti/',
  privacy: '/privacy/',
  cookie: '/cookie/',
} as const;
