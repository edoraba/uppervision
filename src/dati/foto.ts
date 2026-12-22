/**
 * Le foto del sito attuale, ancora dal CDN di Wix: servono gli originali dal
 * cliente (domanda 4 di docs/ALBERATURA.md). Quando arrivano passano nella
 * pipeline immagini (AVIF e WebP generate al caricamento, docs/ARCHITETTURA.md)
 * e cambia solo questo file.
 *
 * `alt` descrive quello che si vede, non il lavoro: il titolo del lavoro sta
 * già accanto all'immagine.
 */
export const FOTO = {
  barcaNotte: {
    file: 'adfa9a_1897cdb87e1042f391a9fcec8d274e28~mv2_d_2902_2108_s_2.jpg',
    alt: 'Una barca a motore lascia una scia bianca sul mare scuro, vista dall’alto',
    w: 2902, h: 2108,
  },
  reggia: {
    file: 'adfa9a_b6eab92fa32c4f9ca6eda45573ad7c91~mv2_d_2500_1429_s_2.jpg',
    alt: 'Una residenza storica con il suo parco disegnato, ripresa dal drone',
    w: 2500, h: 1429,
  },
  fiumeOrto: {
    file: 'adfa9a_bc0f3fd6bbd74444879b819a0099c859~mv2_d_2500_1215_s_2.jpg',
    alt: 'Ortofoto di un tratto di fiume con il tracciato dell’alveo segnato in azzurro',
    w: 2500, h: 1215,
  },
  landArt: {
    file: 'adfa9a_69d31fafa5904d8db3f510857bca962e~mv2_d_2500_1710_s_2.jpg',
    alt: 'Tre cerchi tracciati in un campo, visti dall’alto tra strade e vigneti',
    w: 2500, h: 1710,
  },
  cascina: {
    file: 'adfa9a_aaa7acec3d1a4efcb36f392db651c25b~mv2_d_2500_1658_s_2.jpg',
    alt: 'Una cascina a corte in mezzo ai campi, vista dall’alto',
    w: 2500, h: 1658,
  },
  yachtZenit: {
    file: 'adfa9a_2c205840c72f408c9c5b9362cba1022d~mv2_d_3283_1847_s_2.jpg',
    alt: 'Il ponte di uno yacht a motore sull’acqua turchese, ripreso dalla verticale',
    w: 3283, h: 1847,
  },
  vela: {
    file: 'adfa9a_aa1f71754ab645ef8a8f0bad79485cd2~mv2_d_2279_1273_s_2.jpg',
    alt: 'Una barca a vela con lo spinnaker fucsia sul mare blu, vista dall’alto',
    w: 2279, h: 1273,
  },
  villa: {
    file: 'adfa9a_3a88c8fcd0d54663bd77bb3a3f8e9fcf~mv2_d_2800_1867_s_2.jpg',
    alt: 'Il tetto piano di una casa con la piscina scura, immersa nel verde',
    w: 2800, h: 1867,
  },
  capannoni: {
    file: 'adfa9a_f3b900e749de417c94989da0e7cac0b3~mv2.jpg',
    alt: 'Coperture di capannoni industriali in fila, viste dal drone',
    w: 2000, h: 1333,
  },
  neve: {
    file: 'adfa9a_ffbc0e6e00fc41df8d1010f0b71e694c~mv2.jpg',
    alt: 'Un pendio innevato con alberi radi, visto dall’alto',
    w: 2000, h: 1333,
  },
  cava: {
    file: 'adfa9a_2b75b3ba7d08421a92054d8a72b3dc22~mv2_d_2500_1405_s_2.jpg',
    alt: 'Una cava di ghiaia accanto al fiume e alla strada, vista dall’alto',
    w: 2500, h: 1405,
  },
  laguna: {
    file: 'adfa9a_1fd5cf47356c40f5afe71b362ad3c955~mv2_d_2292_1284_s_2.jpg',
    alt: 'Canali d’acqua che disegnano isole di sabbia in una laguna',
    w: 2292, h: 1284,
  },
  // Le altre foto del sito attuale (21-12-2026), per i lavori d'esempio
  // (src/dati/racconti.ts): stesse regole, stesso CDN, da sostituire con gli
  // originali.
  squadraGnss: {
    file: 'adfa9a_e154645a658f47fc9e38232cf64714d4~mv2_d_3000_1459_s_2.jpg',
    alt: 'Quattro tecnici con casco e giubbotto attorno a un ricevitore GNSS su treppiede, il drone posato sul prato',
    w: 3000, h: 1459,
  },
  squadraAlto: {
    file: 'adfa9a_9fd616129d3c4d4bb81126724c5fc789~mv2.jpg',
    alt: 'Tre tecnici visti dalla verticale sul prato, con il drone, un tablet e un’antenna GNSS',
    w: 1679, h: 1106,
  },
  gnssCava: {
    file: 'adfa9a_e7615eb7ab6e434aa175bf6b6658d37f~mv2_d_3000_1686_s_2.jpg',
    alt: 'Un topografo con il controller in mano accanto a un ricevitore GNSS, in una cava con un escavatore al lavoro',
    w: 3000, h: 1686,
  },
  restituzione: {
    file: 'adfa9a_f9128d7bb0ce497486e4b7aa799d5230~mv2_d_2500_1488_s_2.jpg',
    alt: 'Disegno tecnico in rosso: curve di livello, edifici e l’alveo di un fiume restituiti dal rilievo',
    w: 2500, h: 1488,
  },
  cartografia: {
    file: 'adfa9a_3ce917fce3e949a3b9b746fe8760af4e~mv2_d_2500_1411_s_2.jpg',
    alt: 'Cartografia a colori di un abitato: edifici in rosso, lotti e aree verdi',
    w: 2500, h: 1411,
  },
  yachtFianco: {
    file: 'adfa9a_b948c7faa7ec4869a99eff71123658c7~mv2_d_3283_1847_s_2.jpg',
    alt: 'Uno yacht bianco in navigazione sull’acqua verde, visto di tre quarti dall’alto',
    w: 3283, h: 1847,
  },
  gommoni: {
    file: 'adfa9a_a70f9417ab344c2e80fc5df4a3101368~mv2_d_2500_1320_s_2.jpg',
    alt: 'Due gommoni in corsa affiancati lasciano scie bianche sul mare blu, con la costa dietro',
    w: 2500, h: 1320,
  },
  palazzina: {
    file: 'adfa9a_84aa920b734045038bbe1aa1b0a71b8a~mv2_d_2500_1398_s_2.jpg',
    alt: 'Una palazzina barocca con le maniche basse e il viale alberato, vista dall’alto',
    w: 2500, h: 1398,
  },
  castello: {
    file: 'adfa9a_66423cb6c0c84deab4e333aecec64f33~mv2_d_2540_1342_s_2.jpg',
    alt: 'Un castello in mattoni tra gli alberi, con le Alpi innevate sullo sfondo',
    w: 2540, h: 1342,
  },
  facciata: {
    file: 'adfa9a_786e992ed9554c7989af81f8cc7138ab~mv2_d_2800_1250_s_2.jpg',
    alt: 'La facciata lunga di una reggia nella luce calda della sera',
    w: 2800, h: 1250,
  },
  cupola: {
    file: 'adfa9a_4e4b80c01e6f4ce0abd024c74864c57f~mv2_d_2749_1532_s_2.jpg',
    alt: 'Una cupola vista dalla verticale: la lanterna al centro, le falde in rame e le tegole',
    w: 2749, h: 1532,
  },
  isolato: {
    file: 'adfa9a_e3e575689ee24cbc9d0ac3fb58ccd4f7~mv2_d_2500_1875_s_2.jpg',
    alt: 'Un isolato storico con la corte interna, visto dall’alto sopra i tetti in coppi',
    w: 2500, h: 1875,
  },
  abbazia: {
    file: 'adfa9a_35ac6436c1ef4817adbb0713852bd34a~mv2_d_2000_1333_s_2.jpg',
    alt: 'Un’abbazia romanica in mattoni con il chiostro, tra gli alberi',
    w: 2000, h: 1333,
  },
  corteRurale: {
    file: 'adfa9a_9c042a68c9c843eb82acd45972052d98~mv2_d_2500_1395_s_2.jpg',
    alt: 'Una corte rurale con i lunghi tetti in coppi attorno al cortile',
    w: 2500, h: 1395,
  },
  casale: {
    file: 'adfa9a_0dd2a70bf8e440c48758a2f7ff7e894c~mv2_d_2500_1640_s_2.jpg',
    alt: 'Un casale con il tetto in coppi tra gli alberi in primavera',
    w: 2500, h: 1640,
  },
  rudere: {
    file: 'adfa9a_dfb113a010164d2ba997bd9b1149a5b8~mv2_d_2800_1566_s_2.jpg',
    alt: 'Un edificio in mattoni senza tetto, invaso dalla vegetazione',
    w: 2800, h: 1566,
  },
  nuvola: {
    file: 'adfa9a_745f88fe815b4e14b4694fccf2727110~mv2_d_2504_1316_s_2.jpg',
    alt: 'Nuvola di punti di una torre in pietra con gli alberi del parco, su fondo nero',
    w: 2504, h: 1316,
  },
  lamiere: {
    file: 'adfa9a_ec2c034adf4b44f48674f47723fde393~mv2_d_2500_1433_s_2.jpg',
    alt: 'Le falde in lamiera di un tetto viste da vicino, con le grondaie e i balconi',
    w: 2500, h: 1433,
  },
  ponteggi: {
    file: 'adfa9a_6cf15974fb8f4093b978b65c3707de80~mv2_d_2500_1460_s_2.jpg',
    alt: 'Un edificio in pietra sotto i ponteggi, con una gru e la neve attorno',
    w: 2500, h: 1460,
  },
  zonaIndustriale: {
    file: 'adfa9a_129553e04f994a338fe1b5a567ae1488~mv2.jpg',
    alt: 'Una zona industriale vista dalla verticale, con i pannelli solari sui tetti dei capannoni',
    w: 1920, h: 1080,
  },
  stabilimento: {
    file: 'adfa9a_9d3d776710a540fc948ad7c6432a9c88~mv2_d_2500_1667_s_2.jpg',
    alt: 'Un lungo stabilimento bianco accanto a un viale, con la città e le ciminiere dietro',
    w: 2500, h: 1667,
  },
  robot: {
    file: 'adfa9a_7457c27df9f744f98d0f9ec2e16d7934~mv2_d_2500_1401_s_2.jpg',
    alt: 'L’interno di una fabbrica con bracci robotici arancioni e macchine gialle',
    w: 2500, h: 1401,
  },
  fila: {
    file: 'adfa9a_51e3e061fefd4925bda66e1a0c74ee16~mv2.jpg',
    alt: 'Una lunga fila di persone disegna un segno sul prato di un parco',
    w: 1500, h: 826,
  },
  golfo: {
    file: 'adfa9a_349164497adb4591b75fa7c58b2b1f3f~mv2_d_2286_1283_s_2.jpg',
    alt: 'Barche all’ancora in una baia dal mare verde, con il sole che si riflette sull’acqua',
    w: 2286, h: 1283,
  },
  cala: {
    file: 'adfa9a_878ca137b1da480aa5b0fdacbb53be2d~mv2_d_2282_1280_s_2.jpg',
    alt: 'Una cala tra gli scogli di granito, con l’acqua trasparente vista dall’alto',
    w: 2282, h: 1280,
  },
  falesia: {
    file: 'adfa9a_d2a46b3685a047b483d1c54a6b1a3afe~mv2_d_2299_1280_s_2.jpg',
    alt: 'Una falesia bianca a picco sul mare, con un borgo costruito sul bordo',
    w: 2299, h: 1280,
  },
  macchia: {
    file: 'adfa9a_404013420f4d48a7b11bcc2270f1be59~mv2_d_2290_1285_s_2.jpg',
    alt: 'Rocce di granito e macchia mediterranea, con il mare sullo sfondo',
    w: 2290, h: 1285,
  },
  faro: {
    file: 'adfa9a_f7086e7a98fc4f12a9505b200ea0b6fe~mv2_d_2287_1286_s_2.jpg',
    alt: 'Un drone in volo davanti a un vecchio edificio e a un faro, tra le rocce sul mare',
    w: 2287, h: 1286,
  },
  arena: {
    file: 'adfa9a_097f88428cff4d7e907e03e77d16e904~mv2_d_2500_1550_s_2.jpg',
    alt: 'Un’arena romana dall’alto, con un segno bianco a tre cerchi tracciato al centro',
    w: 2500, h: 1550,
  },
  palazzo: {
    file: 'adfa9a_dce7b818d7814378b24a6f62fa05ae3e~mv2_d_2500_1667_s_2.jpg',
    alt: 'Il cortile di un palazzo antico con tre cerchi colorati disegnati sul prato',
    w: 2500, h: 1667,
  },
  borgo: {
    file: 'adfa9a_a90e8795fbff4f608a311806d4ff7db9~mv2_d_2500_1667_s_2.jpg',
    alt: 'Un borgo di montagna dai tetti in pietra, con un velo di neve e la nebbia nella valle',
    w: 2500, h: 1667,
  },
  /** L'ortofoto di fiumeOrto senza i bordi bianchi sfumati, che a tutto schermo fanno una macchia grigia. */
  fiumeTaglio: {
    file: 'adfa9a_bc0f3fd6bbd74444879b819a0099c859~mv2_d_2500_1215_s_2.jpg',
    alt: 'Ortofoto di un torrente tra i boschi, con il tracciato dell’alveo segnato in azzurro',
    w: 1667, h: 810, taglio: 'x_662,y_113,w_1667,h_810',
  },
} as const satisfies Record<string, { file: string; alt: string; w: number; h: number; taglio?: string }>;

export type ChiaveFoto = keyof typeof FOTO;

/**
 * URL Wix ridimensionato: lato lungo massimo `w`. `enc_auto` fa scegliere a
 * Wix il formato dall'Accept del browser (AVIF, WebP, JPG): un terzo in meno
 * a parità di qualità, misurato il 10-12-2026.
 */
export function wix(chiave: ChiaveFoto, w = 1600) {
  const f: { file: string; w: number; h: number; taglio?: string } = FOTO[chiave];
  const base = `https://static.wixstatic.com/media/${f.file}/v1`;
  if (!f.taglio) return `${base}/fit/w_${w},h_${w},q_85,enc_auto/${f.file}`;
  // un taglio non si ingrandisce oltre la sua misura vera
  const l = Math.min(w, f.w);
  return `${base}/crop/${f.taglio}/fill/w_${l},h_${Math.round((l * f.h) / f.w)},q_85,enc_auto/${f.file}`;
}

/**
 * Una foto dell'archivio del pannello (docs/CMS.md, "Media"): varianti WebP
 * servite da /file/, con il punto di fuoco. È la forma in cui il CMS passa
 * le foto alle pagine; le chiavi Wix qui sopra restano per ciò che non è
 * ancora nel CMS (servizi, settori, metodo, piede: fase 3).
 */
export interface Immagine {
  id: string;
  /** chiave dell'originale ridotto, per quando mancano le varianti */
  chiave: string;
  larghezza: number;
  altezza: number;
  alt: string;
  fuocoX: number;
  fuocoY: number;
  varianti: { chiave: string; formato: 'avif' | 'webp'; larghezza: number }[];
}

/** Una foto, da Wix (chiave) o dall'archivio (immagine). */
export type Foto = ChiaveFoto | Immagine;

const daArchivio = (f: Foto): f is Immagine => typeof f !== 'string';

/** Larghezza e altezza vere della foto, per riservare lo spazio prima che arrivi. */
export const misure = (f: Foto) =>
  daArchivio(f) ? { width: f.larghezza, height: f.altezza } : { width: FOTO[f].w, height: FOTO[f].h };

/** Il testo alternativo: descrive quello che si vede. */
export const altDi = (f: Foto) => (daArchivio(f) ? f.alt : FOTO[f].alt);

/**
 * Il punto di fuoco come `object-position`, da mettere nello style di un
 * img che riempie una cornice (`object-fit: cover`). Le foto Wix non lo
 * hanno: si tagliano al centro come prima.
 */
export const fuocoDi = (f: Foto): string | undefined =>
  daArchivio(f) && (f.fuocoX !== 50 || f.fuocoY !== 50) ? `${f.fuocoX}% ${f.fuocoY}%` : undefined;

/** `style` pronto per l'img, o niente. */
export const stileFuoco = (f: Foto) => {
  const p = fuocoDi(f);
  return p ? `object-position: ${p}` : undefined;
};

const MISURE = [480, 800, 1200, 1600, 2400] as const;

/** `src` e `srcset` per un'immagine, fino a `max` px di lato lungo. */
export function sorgenti(f: Foto, max = 2400) {
  if (daArchivio(f)) {
    // WebP e non AVIF: un solo srcset senza <picture>, e WebP lo leggono tutti
    const webp = f.varianti.filter((v) => v.formato === 'webp').sort((a, b) => a.larghezza - b.larghezza);
    const dentro = webp.filter((v) => v.larghezza <= max);
    const usate = dentro.length ? dentro : webp.slice(0, 1);
    if (!usate.length) return { src: `/file/${f.chiave}`, srcset: '' };
    return {
      src: `/file/${usate.at(-1)!.chiave}`,
      srcset: usate.map((v) => `/file/${v.chiave} ${v.larghezza}w`).join(', '),
    };
  }
  const misure = MISURE.filter((m) => m <= max);
  return {
    src: wix(f, misure.at(-1) ?? max),
    srcset: misure.map((m) => `${wix(f, m)} ${m}w`).join(', '),
  };
}

export const LOGO_PNG =
  'https://static.wixstatic.com/media/adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png/v1/fit/w_320,h_320,q_85/adfa9a_2ee78a97d7b940f4adac8ea6c9b897e3~mv2.png';
