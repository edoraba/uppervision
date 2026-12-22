import type { Foto } from './foto';

/**
 * Servizi, settori e lavori. Servizi e settori sono STRUTTURA (indirizzo, posto
 * nel menu, redirect: docs/ALBERATURA.md); il cliente ne cambierà i testi dal
 * CMS, non il numero. I lavori sono contenuto: oggi segnaposto, domani CMS.
 *
 * `accento` è la parte del titolo messa in risalto (un tono più chiaro, vedi em in globale.css).
 */

export type Famiglia = 'rilievo' | 'immagine';

export const FAMIGLIE: Record<Famiglia, { titolo: string; frase: string }> = {
  rilievo: { titolo: 'Rilievo e misura', frase: 'Dati esatti per il progetto, il cantiere e la manutenzione.' },
  immagine: { titolo: 'Immagine e racconto', frase: 'Film e fotografie per chi deve far vedere un luogo.' },
};

export interface Servizio {
  slug: string;
  famiglia: Famiglia;
  titolo: string;
  accento: string;
  /** Una riga, per menu e carte. */
  breve: string;
  descrizione: string;
  voci: string[];
  foto: Foto;
}

export const SERVIZI: Servizio[] = [
  {
    slug: 'riprese-aeree-e-video',
    famiglia: 'immagine',
    titolo: 'Riprese aeree',
    accento: 'e video',
    breve: 'Film e spot dal cielo e da terra',
    descrizione: 'Film, spot e contenuti per marchi, eventi e territorio, dal cielo e da terra, con la post-produzione in casa.',
    voci: ['Film e spot', 'Eventi', 'Territorio'],
    foto: 'laguna',
  },
  {
    slug: 'fotografia',
    famiglia: 'immagine',
    titolo: 'Fotografia',
    accento: 'di architettura',
    breve: 'Edifici, interni e paesaggio',
    descrizione: 'Edifici, interni e paesaggio, fotografati con l’occhio di chi li progetta.',
    voci: ['Architettura', 'Immobiliare', 'Yachting'],
    foto: 'villa',
  },
  {
    slug: 'fotogrammetria',
    famiglia: 'rilievo',
    titolo: 'Fotogrammetria',
    accento: 'e topografia',
    breve: 'Ortofoto, modelli 3D, volumi',
    descrizione: 'Ortofoto, modelli 3D e misure prese dalle immagini, consegnate pronte per il progetto.',
    voci: ['Ortofoto', 'Modelli 3D', 'Calcolo dei volumi'],
    foto: 'fiumeOrto',
  },
  {
    slug: 'rilievi-laser-scanner',
    famiglia: 'rilievo',
    titolo: 'Rilievi',
    accento: 'laser scanner',
    breve: 'Nuvole di punti con il Leica BLK360',
    descrizione: 'Nuvole di punti di edifici, interni e impianti con il Leica BLK360, da cui ricavare piante e sezioni.',
    voci: ['Nuvole di punti', 'Piante e sezioni', 'Stato di fatto'],
    foto: 'cascina',
  },
  {
    slug: 'ispezioni-e-monitoraggio',
    famiglia: 'rilievo',
    titolo: 'Ispezioni',
    accento: 'e monitoraggio',
    breve: 'Coperture e facciate, senza ponteggi',
    descrizione: 'Coperture, facciate e infrastrutture controllate da vicino e nel tempo, senza ponteggi.',
    voci: ['Coperture', 'Facciate', 'Impianti'],
    foto: 'capannoni',
  },
];

export interface Settore {
  slug: string;
  titolo: string;
  breve: string;
  foto: Foto;
  /** Settore nuovo, da confermare con il cliente (domanda 3 di ALBERATURA). */
  daConfermare?: boolean;
}

export const SETTORI: Settore[] = [
  { slug: 'yachting', titolo: 'Yachting', breve: 'Barche in navigazione, per cantieri, charter e vendita', foto: 'yachtZenit' },
  { slug: 'immobiliare', titolo: 'Immobiliare', breve: 'Case e terreni mostrati con la loro posizione vera', foto: 'villa' },
  { slug: 'industria', titolo: 'Industria', breve: 'Stabilimenti, impianti e coperture da controllare', foto: 'capannoni' },
  { slug: 'architettura-e-cantieri', titolo: 'Architettura e cantieri', breve: 'Stato di fatto e avanzamento lavori, mese dopo mese', foto: 'cascina', daConfermare: true },
  { slug: 'territorio-e-turismo', titolo: 'Territorio e turismo', breve: 'Paesaggi, enti ed eventi raccontati dall’alto', foto: 'landArt', daConfermare: true },
  { slug: 'beni-culturali', titolo: 'Beni culturali', breve: 'Rilievi per il restauro e l’archeologia', foto: 'reggia', daConfermare: true },
];

export interface Lavoro {
  slug: string;
  titolo: string;
  servizio: string; // slug di SERVIZI
  settore: string; // slug di SETTORI
  luogo: string;
  /** La copertina. */
  foto: Foto;
  /** La pagina tra copertina e prossimo lavoro, già in HTML (src/lib/corpo/documento.ts). */
  corpo?: string | null;
  /** Il corpo ha delle foto sue, anche in sezioni nascoste: niente tagli di prova della copertina. */
  fotoNelTesto?: boolean;
  anno?: number | null;
  /** Solo se il cliente ha dato il permesso di citarlo. */
  cliente?: string | null;
  seoTitolo?: string | null;
  seoDescrizione?: string | null;
  /** Ordine nella cornice della home (al massimo tre, mai la vela per prima). */
  cornice?: number;
  /** Lavoro di prova: titolo e luogo sono esempi da sostituire con quelli veri. */
  segnaposto?: boolean;
}

export const LAVORI: Lavoro[] = [
  { slug: 'casa-nel-verde', titolo: 'Casa nel verde', servizio: 'fotografia', settore: 'immobiliare', luogo: 'Piemonte', foto: 'villa', cornice: 1, segnaposto: true },
  { slug: 'disegno-nel-campo', titolo: 'Disegno nel campo', servizio: 'riprese-aeree-e-video', settore: 'territorio-e-turismo', luogo: 'Langhe', foto: 'landArt', cornice: 2, segnaposto: true },
  { slug: 'residenza-storica', titolo: 'Residenza storica', servizio: 'fotografia', settore: 'beni-culturali', luogo: 'Piemonte', foto: 'reggia', cornice: 3, segnaposto: true },
  { slug: 'vela-d-altura', titolo: 'Vela d’altura', servizio: 'riprese-aeree-e-video', settore: 'yachting', luogo: 'Liguria', foto: 'vela', segnaposto: true },
  { slug: 'yacht-a-motore', titolo: 'Yacht a motore', servizio: 'riprese-aeree-e-video', settore: 'yachting', luogo: 'Costa Azzurra', foto: 'yachtZenit', segnaposto: true },
  { slug: 'rilievo-fluviale', titolo: 'Rilievo fluviale', servizio: 'fotogrammetria', settore: 'territorio-e-turismo', luogo: 'Piemonte', foto: 'fiumeOrto', segnaposto: true },
  { slug: 'notte-in-mare', titolo: 'Notte in mare', servizio: 'riprese-aeree-e-video', settore: 'yachting', luogo: 'Liguria', foto: 'barcaNotte', segnaposto: true },
  { slug: 'coperture-industriali', titolo: 'Coperture industriali', servizio: 'ispezioni-e-monitoraggio', settore: 'industria', luogo: 'Torino', foto: 'capannoni', segnaposto: true },
  { slug: 'laguna', titolo: 'Laguna', servizio: 'riprese-aeree-e-video', settore: 'territorio-e-turismo', luogo: 'Veneto', foto: 'laguna', segnaposto: true },
  { slug: 'cascina-a-corte', titolo: 'Cascina a corte', servizio: 'rilievi-laser-scanner', settore: 'architettura-e-cantieri', luogo: 'Piemonte', foto: 'cascina', segnaposto: true },
  { slug: 'cava-sul-fiume', titolo: 'Cava sul fiume', servizio: 'fotogrammetria', settore: 'industria', luogo: 'Valle d’Aosta', foto: 'cava', segnaposto: true },
  { slug: 'inverno', titolo: 'Inverno', servizio: 'fotografia', settore: 'territorio-e-turismo', luogo: 'Alpi', foto: 'neve', segnaposto: true },
];

/**
 * Un'inquadratura più stretta quando il lavoro è il "prossimo" in fondo a una
 * pagina: l'immagine più grande della cornice e spostata. L'ortofoto del fiume
 * ha i bordi bianchi sfumati, che dietro al titolo facevano una macchia grigia.
 * Vale solo per i lavori di prova: con quelli veri si carica la foto giusta.
 */
export const INQUADRATURE: Record<string, { scala: number; x: number; y: number }> = {
  'rilievo-fluviale': { scala: 1.5, x: 39.7, y: 14 },
};
