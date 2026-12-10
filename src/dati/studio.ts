/**
 * Dati anagrafici di Uppervision, letti dal sito attuale (Wix) il 09-12-2026.
 * Sono la sorgente unica per header, footer, contatti e dati strutturati.
 *
 * DA VERIFICARE con il cliente prima del go-live (segnati `verificare`):
 * numero civico e CAP della sede, che sul sito attuale non compaiono.
 *
 * Quando arriva il mini CMS questi campi passano nella tabella delle
 * impostazioni: le pagine continuano a leggere da qui (src/lib/contenuti),
 * cambia solo da dove arrivano.
 */
export const STUDIO = {
  nome: 'Uppervision',
  ragioneSociale: 'Uppervision',
  payoff: 'Imaging enterprise',
  fondazione: 2010,
  fondatore: 'Giorgio Ferraris',
  piva: '11123700012',
  email: 'info@uppervision.it',
  telefoni: [
    { etichetta: 'Ufficio', numero: '+39 011 4368611' },
    { etichetta: 'Mobile', numero: '+39 329 3983635' },
  ],
  sede: {
    via: "Strada alla Villa d'Agliè",
    cap: '', // verificare
    citta: 'Torino',
    provincia: 'TO',
    regione: 'Piemonte',
    paese: 'IT',
  },
  social: [
    { nome: 'Instagram', href: 'https://www.instagram.com/uppervision_enterprise/' },
    { nome: 'YouTube', href: 'https://www.youtube.com/channel/UCF1X-fqYPLvEmWYOkR-Ue-w' },
    { nome: 'Facebook', href: 'https://www.facebook.com/uppervision' },
  ],
} as const;

export type Studio = typeof STUDIO;

/**
 * Clienti dei lavori citati sul sito attuale. DA CONFERMARE: si mostrano
 * solo con il loro permesso (docs/PAGINE.md).
 */
export const CLIENTI = ['Riva', 'AB Yachts', 'Regione Piemonte', 'OGR Torino', 'Alta Langa', 'Costa Smeralda', 'Esam'] as const;
