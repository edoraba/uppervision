/**
 * Sei lavori d'esempio già pieni (21-12-2026): testo, foto nel testo, numeri,
 * luogo con il passe-partout, traccia del volo, sequenza, galleria a provini e
 * scheda tecnica. Servono a far vedere al cliente che cosa può diventare la
 * pagina di un lavoro, e come si usano i blocchi della dashboard.
 *
 * **Sono esempi, non lavori veri.** Le foto sono quelle del sito attuale
 * (src/dati/foto.ts), ma luoghi, giornate, numeri e consegne sono scritti da
 * noi: i lavori restano segnati "di prova" finché il cliente non li riscrive.
 *
 * I documenti hanno la forma dell'editor (src/lib/corpo/documento.ts) e al
 * posto degli id dei media usano le chiavi delle foto Wix. Senza database
 * (in locale, nella build) le pagine li leggono così; con il database li
 * carica la dashboard (src/lib/server/lavori/esempi.ts), che importa le foto
 * e sostituisce le chiavi con gli id.
 */
import type { Blocco, Documento } from '../lib/corpo/documento';
import type { ChiaveFoto } from './foto';

export interface Esempio {
  anno: number;
  galleria: ChiaveFoto[];
  /** Le voci della scheda tecnica, per chiave (CAMPI_SCHEDA in src/lib/server/lavori/dati.ts). */
  scheda: Partial<Record<'quota' | 'superficie' | 'punti' | 'risoluzione' | 'strumenti' | 'formati', string>>;
  corpo: Documento;
}

// ── Mattoni per scrivere i documenti senza rumore ───────────────────────────

const p = (testo: string): Blocco => ({ type: 'paragraph', content: [{ type: 'text', text: testo }] });
const numeri = (...voci: [string, string][]): Blocco => ({ type: 'dati', attrs: { voci: voci.map(([cifra, etichetta]) => ({ cifra, etichetta })) } });
const foto = (media: ChiaveFoto[], misura: 'colonna' | 'larga' | 'piena', didascalia?: string): Blocco => ({
  type: 'foto',
  attrs: { media, misura, didascalia: didascalia ?? null },
});
const luogo = (
  media: ChiaveFoto,
  titolo: string,
  fasi: [string, string][],
  punti: [string, number, number][]
): Blocco => ({
  type: 'luogo',
  attrs: {
    media,
    titolo,
    fasi: fasi.map(([t, testo]) => ({ titolo: t, testo })),
    punti: punti.map(([etichetta, x, y]) => ({ x, y, etichetta })),
  },
});
const volo = (titolo: string, tappe: [string, string, string][]): Blocco => ({
  type: 'volo',
  attrs: { titolo, tappe: tappe.map(([quando, t, testo]) => ({ quando, titolo: t, testo })) },
});
const sequenza = (titolo: string, voci: [ChiaveFoto, string][]): Blocco => ({
  type: 'sequenza',
  attrs: { titolo, voci: voci.map(([media, t]) => ({ media, titolo: t })) },
});
const doc = (...content: Blocco[]): Documento => ({ type: 'doc', content });

// ── I sei esempi ────────────────────────────────────────────────────────────

export const ESEMPI: Record<string, Esempio> = {
  'rilievo-fluviale': {
    anno: 2025,
    galleria: ['squadraGnss', 'squadraAlto', 'gnssCava', 'restituzione', 'cartografia', 'fiumeOrto'],
    scheda: {
      quota: '90 m',
      superficie: '14 ettari',
      punti: '86 milioni',
      risoluzione: '1,8 cm/px',
      strumenti: 'Drone con RTK, ricevitore GNSS',
      formati: 'Ortofoto GeoTIFF, modello del terreno, sezioni DWG',
    },
    corpo: doc(
      p('Tre chilometri di torrente da ridisegnare dopo una piena: dove si è spostato l’alveo, quanto è salito il fondo, quali sponde hanno ceduto. Il progetto delle nuove difese partiva da qui.'),
      p('Il fondo valle è stretto, coperto da alberi radi, con una strada provinciale sul lato destro. Abbiamo volato a quota costante seguendo l’asse del torrente, posando il drone solo per cambiare le batterie, e misurato a terra i punti che la foto da sola non garantisce.'),
      luogo(
        'fiumeOrto',
        'Il tratto rilevato',
        [
          ['L’asse del torrente', 'L’ortofoto copre 3,2 chilometri di alveo e venti metri di sponda per lato. In azzurro, il tracciato dell’acqua il giorno del volo.'],
          ['I punti a terra', 'Diciotto bersagli misurati con il GNSS legano la foto alle coordinate. Senza, la misura resta un’immagine.'],
          ['Dove guardare meglio', 'La confluenza e il ponte della strada sono i due punti in cui la piena ha lavorato di più: lì abbiamo infittito le sezioni.'],
        ],
        [
          ['Ansa', 39, 46],
          ['Confluenza', 85, 49],
          ['Ponte della strada', 87, 36],
        ]
      ),
      sequenza('Dal campo alla tavola', [
        ['squadraGnss', 'Il sopralluogo'],
        ['squadraAlto', 'I punti a terra'],
        ['gnssCava', 'La stazione di riferimento'],
        ['fiumeOrto', 'L’ortofoto'],
        ['restituzione', 'La restituzione'],
      ]),
      numeri(['3,2 km', 'di alveo rilevato'], ['18', 'punti a terra'], ['1,8 cm', 'per pixel a terra'], ['2', 'giorni in campo']),
      p('Abbiamo consegnato l’ortofoto georiferita, il modello del terreno e quaranta sezioni trasversali in DWG, pronte per il progetto idraulico. Lo stesso volo, ripetuto tra un anno, dirà quanto si è mosso il fondo.')
    ),
  },

  'yacht-a-motore': {
    anno: 2024,
    galleria: ['yachtZenit', 'yachtFianco', 'gommoni', 'barcaNotte', 'vela'],
    scheda: {
      quota: 'Da 15 a 120 m',
      strumenti: 'Due droni, uno di riserva sulla barca d’appoggio',
      formati: 'Video 4K ProRes, versione verticale 9:16, foto TIFF e JPG',
    },
    corpo: doc(
      p('Un cantiere ci ha chiesto le immagini per il lancio di uno yacht a motore: zenitali per il catalogo, riprese in corsa per il video, una notte in rada per chiudere.'),
      p('Sul mare la quota non basta. Contano il vento, il riflesso del sole e la barca d’appoggio da cui si decolla e si atterra, sempre in movimento. Abbiamo diviso la giornata per luce, non per inquadratura.'),
      volo('Una giornata in mare', [
        ['06:40', 'Decollo dalla barca d’appoggio', 'Mare piatto e sole basso: le zenitali del ponte vengono senza riflessi.'],
        ['09:30', 'Prove di velocità', 'Lo yacht passa a 28 nodi e il drone lo segue di lato, a quota bassa. Tre passaggi per lato.'],
        ['13:00', 'In rada', 'Ospiti a bordo, il tender in acqua, le riprese lente per il video del cantiere.'],
        ['18:50', 'Controluce', 'La scia diventa la protagonista. Due voli brevi, prima che il sole tocchi la costa.'],
        ['21:30', 'Notte', 'Le luci di bordo accese sul mare nero: una sola ripresa dall’alto, ferma, lunga trenta secondi.'],
      ]),
      foto(['yachtFianco'], 'piena', 'Il passaggio di lato, a 28 nodi.'),
      numeri(['4K', 'a 60 fotogrammi'], ['28', 'nodi in corsa'], ['5', 'voli in un giorno'], ['140', 'foto consegnate']),
      p('Abbiamo consegnato un montaggio di novanta secondi, una versione verticale per i social e 140 fotografie corrette, scelte insieme all’ufficio marketing del cantiere.'),
      foto(['gommoni', 'barcaNotte'], 'larga', 'Le barche d’appoggio in corsa e l’ultima ripresa della notte.')
    ),
  },

  'residenza-storica': {
    anno: 2023,
    galleria: ['reggia', 'palazzina', 'castello', 'facciata', 'cupola', 'isolato', 'abbazia'],
    scheda: {
      quota: 'Da 30 a 80 m',
      formati: 'TIFF a 16 bit per la stampa, JPG per il web',
    },
    corpo: doc(
      p('Una residenza barocca sulla collina, con il suo giardino a esedra: le fotografie servivano al libro che ne racconta il restauro.'),
      p('Da terra il disegno del giardino non si legge: si vedono siepi, non l’esedra. Dall’alto l’asse pensato dall’architetto torna evidente, dal belvedere allo scalone. Lo abbiamo cercato in ogni inquadratura.'),
      luogo(
        'reggia',
        'L’asse del giardino',
        [
          ['Il belvedere', 'In cima all’asse, il punto da cui il giardino è stato pensato. È anche quello da cui abbiamo cominciato.'],
          ['L’esedra', 'Le due ali curve si leggono solo dall’alto, a una quota che le tenga entrambe nel quadro.'],
          ['Lo scalone', 'La doppia rampa ovale chiude l’asse davanti alla facciata. Luce radente del mattino, ombre corte.'],
        ],
        [
          ['Belvedere', 50, 5],
          ['Esedra', 28, 31],
          ['Scalone', 50, 76],
        ]
      ),
      sequenza('Quattro quote', [
        ['cupola', 'Zenitale, sopra la cupola'],
        ['reggia', 'Sull’asse, a 60 metri'],
        ['palazzina', 'Obliqua, a 45 gradi'],
        ['facciata', 'Radente, alla sera'],
      ]),
      p('Ogni inquadratura è stata ripresa due volte, a mesi di distanza, per avere il giardino fiorito e i viali spogli: il libro le mette una accanto all’altra.'),
      numeri(['4', 'quote di ripresa'], ['2', 'stagioni'], ['64', 'foto nel libro']),
      foto(['castello'], 'larga', 'Il castello del paese, con le Alpi dietro: la foto di apertura del secondo capitolo.')
    ),
  },

  'cascina-a-corte': {
    anno: 2025,
    galleria: ['cascina', 'corteRurale', 'casale', 'rudere', 'nuvola', 'lamiere', 'ponteggi'],
    scheda: {
      superficie: '2.900 m² coperti',
      punti: '1,4 miliardi',
      strumenti: 'Laser scanner Leica BLK360, drone',
      formati: 'Nuvola E57, piante e sezioni DWG, modello IFC',
    },
    corpo: doc(
      p('Una cascina a corte chiusa, da trasformare in residenze: prima del progetto serviva lo stato di fatto, dentro e fuori, con le misure di ogni muro.'),
      p('Fuori ha lavorato il drone, dentro il laser scanner. Le due nuvole di punti si uniscono sugli stessi bersagli: il tetto visto dall’alto e le stanze misurate da terra stanno nello stesso disegno.'),
      luogo(
        'cascina',
        'La corte',
        [
          ['Il perimetro', 'Quattro maniche attorno alla corte e una centrale, aggiunta negli anni Sessanta. Il volo le copre in venti minuti.'],
          ['Dentro le maniche', 'Centoquarantadue stazioni di scansione: una per stanza, due dove i muri non sono a piombo.'],
          ['Le coperture', 'Il drone vede quello che lo scanner non raggiunge: falde, comignoli, gronde. È lì che si decide quanto costa il tetto.'],
        ],
        [
          ['Corte', 59, 40],
          ['Manica centrale', 53, 60],
          ['Portico', 44, 80],
        ]
      ),
      sequenza('Dalla nuvola al disegno', [
        ['cascina', 'Il volo sulla corte'],
        ['nuvola', 'La nuvola di punti'],
        ['corteRurale', 'Le maniche'],
        ['lamiere', 'Le coperture da vicino'],
      ]),
      numeri(['142', 'stazioni di scansione'], ['3 mm', 'di precisione'], ['1,4 mld', 'di punti'], ['6', 'giorni in campo']),
      foto(['rudere'], 'larga', 'Il fienile a nord, senza più il tetto.'),
      p('Abbiamo consegnato piante, prospetti e sezioni in DWG, la nuvola di punti in E57 e un modello per il BIM. Lo studio di progettazione ha cominciato a disegnare la settimana dopo.')
    ),
  },

  'coperture-industriali': {
    anno: 2025,
    galleria: ['zonaIndustriale', 'stabilimento', 'lamiere', 'robot', 'capannoni'],
    scheda: {
      quota: '70 m la mappa, 15 m i dettagli',
      superficie: '3,8 ettari',
      risoluzione: '0,9 cm/px',
      formati: 'Ortofoto, rapporto PDF, foto georiferite',
    },
    corpo: doc(
      p('Un’area produttiva alla periferia nord, con capannoni di età diverse: il gestore voleva sapere in che stato erano le coperture prima di installare altri pannelli.'),
      p('Salire su un tetto di lamiera vuol dire linee vita, ponteggi e giorni di fermo. Il drone lo guarda in un mattino, senza toccarlo, e restituisce le foto con la posizione di ogni difetto.'),
      luogo(
        'zonaIndustriale',
        'I tetti',
        [
          ['Gli shed', 'Le coperture più vecchie, a dente di sega. Le guarnizioni dei lucernari erano il primo sospetto.'],
          ['Il campo fotovoltaico', 'Tra i pannelli abbiamo cercato ristagni e fissaggi allentati, fila per fila.'],
          ['Le gronde', 'Dove l’acqua si ferma comincia la ruggine. Ogni gronda ha la sua foto ravvicinata.'],
        ],
        [
          ['Shed', 52, 40],
          ['Fotovoltaico', 59, 59],
          ['Gronda nord', 44, 33],
        ]
      ),
      volo('Il piano di volo', [
        ['08:00', 'Area delimitata', 'L’area confina con una strada trafficata: zona chiusa e volo comunicato prima di partire.'],
        ['08:30', 'Zenitale di tutta l’area', 'Un passaggio a 70 metri per la mappa generale, su cui segnare ogni difetto.'],
        ['09:45', 'Un capannone alla volta', 'Quota bassa e foto oblique sui quattro lati di ogni copertura.'],
        ['11:30', 'I dettagli', 'Gronde, lucernari e giunti a pochi metri, con lo zoom.'],
      ]),
      foto(['stabilimento'], 'piena', 'Il fronte sulla strada, ripreso a fine mattinata.'),
      numeri(['38.000 m²', 'di coperture'], ['214', 'punti segnalati'], ['1', 'mattino di volo'], ['0', 'persone sul tetto']),
      p('Abbiamo consegnato la mappa con i difetti numerati e una scheda per ognuno: foto, posizione, gravità. Il gestore l’ha girata all’impresa, che ha fatto il preventivo senza sopralluogo.')
    ),
  },

  'disegno-nel-campo': {
    anno: 2024,
    galleria: ['landArt', 'fila'],
    scheda: {
      quota: 'Fino a 120 m',
      formati: 'Video 4K, foto per la stampa',
    },
    corpo: doc(
      p('Un segno tracciato nell’erba, tre cerchi uniti, grande abbastanza da vedersi solo dal cielo. Il giorno dell’inaugurazione la gente l’ha ripercorso a piedi, in fila.'),
      p('Per un segno così il drone non è un modo di vedere tra tanti: è l’unico. Abbiamo ripreso il campo prima, durante e dopo, alla stessa quota, perché il video mostrasse il disegno che si riempie.'),
      volo('Il giorno dell’inaugurazione', [
        ['07:15', 'Il campo vuoto', 'Erba bagnata e luce bassa: il segno si legge dalle ombre dei solchi.'],
        ['10:00', 'Le prove', 'Un volo con gli organizzatori per decidere da dove partirà la fila.'],
        ['16:00', 'La fila', 'Duecento persone sul segno. Il drone fermo in quota, un minuto di ripresa senza tagli.'],
        ['19:30', 'Dopo', 'Il campo di nuovo vuoto, con le tracce dei passi nell’erba.'],
      ]),
      foto(['fila'], 'piena', 'La fila sul segno, alle quattro del pomeriggio.'),
      numeri(['200', 'persone sul segno'], ['120 m', 'di quota massima'], ['3 min', 'di video montato']),
      p('Abbiamo consegnato un video di tre minuti per la presentazione e le foto per la stampa, uscite il giorno dopo.')
    ),
  },
};

/** Le chiavi delle foto che un esempio usa: copertina esclusa, galleria e testo inclusi. */
export function fotoDellEsempio(e: Esempio): ChiaveFoto[] {
  const nelTesto = e.corpo.content.flatMap((b) =>
    b.type === 'foto' ? b.attrs.media : b.type === 'luogo' ? [b.attrs.media] : b.type === 'sequenza' ? b.attrs.voci.map((v) => v.media) : []
  ) as ChiaveFoto[];
  return [...new Set([...e.galleria, ...nelTesto])];
}
