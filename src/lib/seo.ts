import { STUDIO } from '../dati/studio';

/**
 * Dati strutturati dell'organizzazione. Una sola funzione, usata dal layout:
 * le pagine aggiungono il proprio JSON-LD (Service, CreativeWork, BreadcrumbList)
 * accanto a questo, non lo ripetono.
 */
export function organizzazione(base: URL) {
  const { sede } = STUDIO;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': new URL('/#organizzazione', base).href,
    name: STUDIO.nome,
    slogan: STUDIO.payoff,
    url: base.href,
    email: STUDIO.email,
    telephone: STUDIO.telefoni[0]?.numero,
    vatID: STUDIO.piva,
    foundingDate: String(STUDIO.fondazione),
    founder: { '@type': 'Person', name: STUDIO.fondatore },
    areaServed: [
      { '@type': 'AdministrativeArea', name: sede.regione },
      { '@type': 'Country', name: 'Italia' },
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: sede.via,
      ...(sede.cap ? { postalCode: sede.cap } : {}),
      addressLocality: sede.citta,
      addressRegion: sede.provincia,
      addressCountry: sede.paese,
    },
    sameAs: STUDIO.social.map((s) => s.href),
  };
}

/** Titolo completo: la pagina prima, il marchio dopo. La home passa `null`. */
export function titoloCompleto(titolo: string | null) {
  return titolo ? `${titolo} | ${STUDIO.nome}` : `${STUDIO.nome} | Riprese aeree, fotogrammetria e rilievi con drone a Torino`;
}
