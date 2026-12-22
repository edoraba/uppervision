/**
 * Sei lavori d'esempio già pieni (21-12-2026): testo, foto nel testo, numeri,
 * luogo con il passe-partout, sequenza, consegna, galleria a provini e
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
import { mediaDi, type Blocco, type Documento } from '../lib/corpo/documento';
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
/** Che cosa ha ricevuto il cliente: nome, formato, a che cosa serve e la foto, se c'è. */
const consegna = (...voci: [string, string, string, ChiaveFoto?][]): Blocco => ({
  type: 'consegna',
  attrs: { titolo: 'La consegna', voci: voci.map(([nome, formato, testo, media]) => ({ nome, formato, testo, media: media ?? '' })) },
});
const sequenza = (titolo: string, voci: [ChiaveFoto, string][]): Blocco => ({
  type: 'sequenza',
  attrs: { titolo, voci: voci.map(([media, t]) => ({ media, titolo: t })) },
});
/** Una sezione che resta nella dashboard e non esce sul sito. */
const nascosta = <B extends Blocco>(b: B): B => ({ ...b, attrs: { ...b.attrs, nascosto: true } });
const provini = (...media: ChiaveFoto[]): Blocco => ({ type: 'provini', attrs: { titolo: null, media } });
const scheda = (...voci: [string, string][]): Blocco => ({ type: 'scheda', attrs: { titolo: null, voci: voci.map(([nome, valore]) => ({ nome, valore })) } });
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
      consegna(
        ['Ortofoto', 'GeoTIFF georiferito, 1,8 cm per pixel', 'La base su cui lo studio ha disegnato le nuove difese.', 'fiumeOrto'],
        ['Modello del terreno', 'Curve di livello ogni 25 cm, DWG', 'Il fondo valle senza la vegetazione, pronto per il calcolo idraulico.', 'restituzione'],
        ['Quaranta sezioni', 'DWG, una ogni 80 metri', 'Più fitte alla confluenza e al ponte, dove la piena ha lavorato di più.'],
        ['Carta delle aree esposte', 'PDF in scala 1:2000', 'Per la riunione con il comune, leggibile anche da chi non è un tecnico.', 'cartografia']
      ),
      p('Lo stesso volo, ripetuto tra un anno, dirà quanto si è mosso il fondo.')
    ),
  },

  'yacht-a-motore': {
    anno: 2024,
    // provini e scheda sono già nel testo, nascosti: ripetevano foto e numeri che la pagina ha già mostrato
    galleria: [],
    scheda: {},
    corpo: doc(
      p('Un cantiere ci ha chiesto le immagini per il lancio di uno yacht a motore: zenitali per il catalogo, riprese in corsa per il video, una notte in rada per chiudere.'),
      p('Sul mare la quota non basta. Contano il vento, il riflesso del sole e la barca d’appoggio da cui si decolla e si atterra, sempre in movimento. Prima abbiamo scelto la luce, poi l’inquadratura.'),
      foto(['yachtFianco'], 'piena'),
      numeri(['4K', 'a 60 fotogrammi'], ['28', 'nodi in corsa'], ['120 m', 'di quota massima'], ['2', 'droni a bordo']),
      consegna(
        ['Il film del lancio', '90 secondi, 4K', 'Per il sito del cantiere e per lo schermo dello stand in fiera.', 'yachtFianco'],
        ['La versione per i social', '30 secondi, verticale 9:16', 'Montata a parte, non ritagliata dal film.', 'gommoni'],
        ['Le foto per il catalogo', '140 fotografie, TIFF e JPG', 'Scelte e corrette insieme all’ufficio marketing.', 'yachtZenit'],
        ['La ripresa in rada', 'Un piano fermo di 30 secondi, 4K', 'Le luci di bordo sul mare nero, per chiudere il film.', 'barcaNotte']
      ),
      nascosta(scheda(['Quota di volo', 'Da 15 a 120 m'], ['Strumenti', 'Due droni, uno di riserva sulla barca d’appoggio'])),
      nascosta(provini('yachtZenit', 'yachtFianco', 'gommoni', 'barcaNotte'))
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
      foto(['castello'], 'larga')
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
      foto(['rudere'], 'larga'),
      consegna(
        ['Nuvola di punti', 'E57, 1,4 miliardi di punti', 'Interni ed esterni in un file solo: ogni misura si può riprendere senza tornare sul posto.', 'nuvola'],
        ['Piante, prospetti e sezioni', 'DWG in scala 1:50', 'Lo stato di fatto di ogni manica, con i fuori piombo.', 'corteRurale'],
        ['Modello per il BIM', 'IFC', 'Muri, solai e coperture già divisi per epoca di costruzione.', 'cascina'],
        ['Foto delle coperture', '320 immagini, JPG', 'Falde, gronde e comignoli da vicino, per il computo del tetto.', 'lamiere']
      ),
      p('Lo studio di progettazione ha cominciato a disegnare la settimana dopo.')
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
      foto(['stabilimento'], 'piena'),
      numeri(['38.000 m²', 'di coperture'], ['214', 'punti segnalati'], ['1', 'mattino di volo'], ['0', 'persone sul tetto']),
      consegna(
        ['Mappa dei difetti', 'PDF e GeoTIFF, 0,9 cm per pixel', 'Tutta l’area in una tavola, con i 214 punti numerati.', 'zonaIndustriale'],
        ['Una scheda per difetto', 'PDF, 214 schede', 'Foto, posizione e gravità: si apre dal numero sulla mappa.', 'lamiere'],
        ['Foto georiferite', 'JPG, con le coordinate', 'Ogni copertura dai quattro lati, da confrontare con il prossimo controllo.', 'stabilimento']
      ),
      p('Il gestore ha girato tutto all’impresa, che ha fatto il preventivo senza sopralluogo.')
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
      foto(['fila'], 'piena'),
      numeri(['200', 'persone sul segno'], ['120 m', 'di quota massima'], ['3 min', 'di video montato']),
      consegna(
        ['Il video', '3 minuti, 4K', 'Per la presentazione: il disegno che si riempie di persone.'],
        ['Le foto per la stampa', '24 fotografie, TIFF', 'Consegnate la sera stessa, uscite sui giornali il giorno dopo.'],
        ['La zenitale del segno', 'Stampa 100 × 150 cm', 'Per il comitato che lo ha tracciato.']
      )
    ),
  },
};

/** Le chiavi delle foto che un esempio usa: copertina esclusa, galleria e testo inclusi. */
export function fotoDellEsempio(e: Esempio): ChiaveFoto[] {
  const nelTesto = e.corpo.content.flatMap(mediaDi) as ChiaveFoto[];
  return [...new Set([...e.galleria, ...nelTesto])];
}
