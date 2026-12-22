/**
 * Il contenuto dei dodici lavori con cui il sito parte (22-12-2026): testo,
 * foto, numeri, luogo, sequenza, consegna, provini e scheda tecnica.
 *
 * Le foto sono quelle del sito attuale (src/dati/foto.ts) e i testi dicono
 * quello che nelle foto si vede. **Committenti, luoghi, numeri e consegne li
 * abbiamo scritti noi**: vanno confermati dallo studio prima che il sito vada
 * in produzione (docs/CMS.md, "Contenuti di partenza"). La dashboard non lo
 * segnala, di proposito: è consegnata finita.
 *
 * I documenti hanno la forma dell'editor (src/lib/corpo/documento.ts) e al
 * posto degli id dei media usano le chiavi delle foto Wix. Senza database
 * (in locale, nella build) le pagine li leggono così; in un database vuoto li
 * carica src/lib/server/lavori/semina.ts, che porta le foto in archivio e
 * sostituisce le chiavi con gli id.
 */
import { mediaDi, type Blocco, type Documento } from '../lib/corpo/documento';
import type { ChiaveFoto } from './foto';

export interface Racconto {
  anno: number;
  seoDescrizione: string;
  corpo: Documento;
}

// ── Mattoni per scrivere i documenti senza rumore ───────────────────────────

const p = (testo: string): Blocco => ({ type: 'paragraph', content: [{ type: 'text', text: testo }] });
const h2 = (testo: string): Blocco => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: testo }] });
const numeri = (...voci: [string, string][]): Blocco => ({ type: 'dati', attrs: { voci: voci.map(([cifra, etichetta]) => ({ cifra, etichetta })) } });
const foto = (media: ChiaveFoto[], misura: 'colonna' | 'larga' | 'piena'): Blocco => ({
  type: 'foto',
  attrs: { media, misura, didascalia: null },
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
const provini = (titolo: string | null, ...media: ChiaveFoto[]): Blocco => ({ type: 'provini', attrs: { titolo, media } });
const scheda = (...voci: [string, string][]): Blocco => ({ type: 'scheda', attrs: { titolo: null, voci: voci.map(([nome, valore]) => ({ nome, valore })) } });
const doc = (...content: Blocco[]): Documento => ({ type: 'doc', content });

// ── I dodici lavori ─────────────────────────────────────────────────────────

export const RACCONTI: Record<string, Racconto> = {
  'casa-nel-verde': {
    anno: 2025,
    seoDescrizione: 'Una casa con piscina fotografata dal drone per la vendita: la terrazza, il giardino e la posizione vera tra gli alberi, in Piemonte.',
    corpo: doc(
      p('Una terrazza di legno con la piscina, in mezzo al suo giardino. Chi vende questa casa aveva già le foto degli interni e gli mancava l’immagine che dice dove si trova e quanto verde la circonda.'),
      p('Dalla strada si vede solo la siepe. Abbiamo volato a metà mattina, quando il sole arriva sul legno e la piscina è ancora in ombra. Così l’acqua resta scura e la terrazza si stacca dal prato.'),
      luogo(
        'villa',
        'Una casa vista dall’alto',
        [
          ['La terrazza', 'Nelle foto da terra non si capisce quanto è grande. Dalla verticale si legge subito, grazie ai tavoli che fanno da misura.'],
          ['La piscina', 'Sta sul lato riparato, a due passi dal prato. La stessa immagine mostra l’ombra del mattino e lo spazio libero attorno all’acqua.'],
          ['Il giardino', 'Un prato con le palme e, più in basso, l’orto. In un annuncio sono tre righe di testo, qui si vedono insieme.'],
        ],
        [
          ['Terrazza', 32, 45],
          ['Piscina', 57, 46],
          ['Orto', 17, 90],
        ]
      ),
      numeri(['22', 'foto consegnate'], ['3', 'quote di ripresa'], ['1', 'mattina di lavoro']),
      consegna(
        ['La zenitale', 'JPG e TIFF, alta risoluzione', 'La prima foto dell’annuncio, con tutta la casa in uno sguardo.'],
        ['Le viste oblique', '12 fotografie, JPG', 'La casa dai quattro lati, con la strada e il bosco per capire le distanze.'],
        ['Le foto da terra', '9 fotografie, JPG', 'La terrazza ad altezza occhi, nella stessa luce delle riprese aeree.']
      ),
      p('L’annuncio si apre con la zenitale. Chi telefona per la visita sa già dove si trova la casa.')
    ),
  },

  'disegno-nel-campo': {
    anno: 2024,
    seoDescrizione: 'Tre cerchi tracciati in un campo delle Langhe e percorsi a piedi da duecento persone: il video e le foto dal drone, prima e durante.',
    corpo: doc(
      p('Un segno tracciato nell’erba, tre cerchi uniti, grande abbastanza da vedersi solo dal cielo. Il giorno dell’inaugurazione la gente l’ha ripercorso a piedi, in fila.'),
      p('Per un segno così il drone non è un modo di vedere tra tanti: è l’unico. Abbiamo ripreso il campo prima, durante e dopo, alla stessa quota, perché il video mostrasse il disegno che si riempie.'),
      foto(['fila'], 'larga'),
      numeri(['200', 'persone sul segno'], ['120 m', 'di quota massima'], ['3 min', 'di video montato']),
      consegna(
        ['Il video', '3 minuti, 4K', 'Per la presentazione: il disegno che si riempie di persone.'],
        ['Le foto per la stampa', '24 fotografie, TIFF', 'Consegnate la sera stessa, uscite sui giornali il giorno dopo.'],
        ['La zenitale del segno', 'Stampa 100 × 150 cm', 'Per il comitato che lo ha tracciato.']
      ),
      h2('Lo stesso segno, altrove'),
      p('I tre cerchi sono stati tracciati anche dentro un’arena romana e nel cortile di un palazzo. Li abbiamo ripresi con lo stesso criterio: abbastanza in alto da leggere il segno, abbastanza in basso da riconoscere il luogo.'),
      foto(['arena', 'palazzo'], 'larga')
    ),
  },

  'residenza-storica': {
    anno: 2023,
    seoDescrizione: 'Una residenza barocca e il suo giardino a esedra, fotografati dal drone in due stagioni per il libro che ne racconta il restauro.',
    corpo: doc(
      p('Una residenza barocca sulla collina, con il suo giardino a esedra. Le fotografie servivano al libro che ne racconta il restauro, e dovevano far capire il disegno di tutto l’insieme.'),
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
      foto(['castello'], 'larga'),
      scheda(['Quota di volo', 'Da 30 a 80 m'], ['Formati consegnati', 'TIFF a 16 bit per la stampa, JPG per il web'])
    ),
  },

  'vela-d-altura': {
    anno: 2025,
    seoDescrizione: 'Le prime uscite di una barca a vela sotto spinnaker, riprese dal drone in Sardegna per il cantiere, il velaio e l’equipaggio.',
    corpo: doc(
      p('Una barca nuova al suo primo spinnaker in mare aperto. Il cantiere voleva riprese vere, con l’equipaggio al lavoro e il vento che c’era, per presentarla agli armatori.'),
      p('Una barca a vela non segue un copione. Abbiamo volato da un gommone d’appoggio, con un pilota ai comandi e un operatore alla camera, e lasciato che fosse lo skipper a decidere la rotta.'),
      luogo(
        'vela',
        'Sotto spinnaker',
        [
          ['La vela', 'Vista dalla verticale mostra la sua forma vera, con le pieghe e i punti in cui tira troppo. È quello che il velaio voleva controllare.'],
          ['Il ponte', 'Tutto l’equipaggio in pochi metri. Dall’alto si capisce chi fa che cosa durante la manovra.'],
          ['La scia', 'Se è dritta, il timoniere non sta correggendo. È il dettaglio che un velista guarda per primo.'],
        ],
        [
          ['Spinnaker', 58, 55],
          ['Ponte', 43, 48],
          ['Scia', 27, 22],
        ]
      ),
      numeri(['18', 'nodi di vento'], ['2', 'uscite in mare'], ['90 s', 'di film']),
      consegna(
        ['Il film', '90 secondi, 4K', 'Per il sito del cantiere e per gli incontri con gli armatori.'],
        ['Le zenitali della vela', '16 fotografie, TIFF', 'Il velaio ci ha disegnato sopra le correzioni.'],
        ['Il girato completo', 'Due ore, 4K, diviso per manovra', 'L’equipaggio lo riguarda per allenarsi.']
      ),
      provini('Il campo di prova', 'golfo', 'cala', 'falesia', 'macchia', 'faro')
    ),
  },

  'yacht-a-motore': {
    anno: 2024,
    seoDescrizione: 'Le immagini per il lancio di uno yacht a motore: zenitali per il catalogo, riprese in corsa e una notte in rada, in Costa Azzurra.',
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
      nascosta(provini(null, 'yachtZenit', 'yachtFianco', 'gommoni', 'barcaNotte'))
    ),
  },

  'rilievo-fluviale': {
    anno: 2025,
    seoDescrizione: 'Tre chilometri di torrente rilevati con il drone dopo una piena: ortofoto, modello del terreno e quaranta sezioni per le nuove difese.',
    corpo: doc(
      p('Tre chilometri di torrente da ridisegnare dopo una piena. Bisognava sapere dove si è spostato l’alveo, quanto è salito il fondo e quali sponde hanno ceduto. Il progetto delle nuove difese partiva da qui.'),
      p('Il fondo valle è stretto, coperto da alberi radi, con una strada provinciale sul lato destro. Abbiamo volato a quota costante seguendo l’asse del torrente, posando il drone solo per cambiare le batterie, e misurato a terra i punti che la foto da sola non garantisce.'),
      luogo(
        'fiumeOrto',
        'Il tratto rilevato',
        [
          ['L’asse del torrente', 'L’ortofoto copre 3,2 chilometri di alveo e venti metri di sponda per lato. In azzurro, il tracciato dell’acqua il giorno del volo.'],
          ['I punti a terra', 'Diciotto bersagli misurati con il GNSS legano la foto alle coordinate. Senza, la misura resta un’immagine.'],
          ['Dove guardare meglio', 'La confluenza e il ponte della strada sono i due punti in cui la piena ha lavorato di più. Lì abbiamo infittito le sezioni.'],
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
      scheda(['Quota di volo', '90 m'], ['Superficie', '14 ettari'], ['Punti rilevati', '86 milioni'], ['Strumenti', 'Drone con RTK, ricevitore GNSS']),
      p('Lo stesso volo, ripetuto tra un anno, dirà quanto si è mosso il fondo.')
    ),
  },

  'notte-in-mare': {
    anno: 2024,
    seoDescrizione: 'Una barca sola, il mare nero e la scia bianca: la scena finale di un film per un cantiere navale, girata dal drone in Liguria.',
    corpo: doc(
      p('L’ultima scena di un film per un cantiere navale: una barca sola, il mare nero e la scia bianca che la segue. Doveva durare dodici secondi ed essere girata dal vero.'),
      p('Il nero non è un effetto. Con il sole basso l’acqua smette di riflettere il cielo e la scia resta l’unica cosa chiara. Succede per venti minuti al giorno: il resto del tempo è servito a provare la rotta.'),
      luogo(
        'barcaNotte',
        'L’inquadratura',
        [
          ['La barca', 'Sta sempre nello stesso punto del quadro. È il drone che accelera e rallenta con lei.'],
          ['La scia', 'Fa vedere la velocità. A venti nodi si apre abbastanza da riempire mezza immagine.'],
          ['Il vuoto', 'Più di metà del quadro è mare. Lì sono andati i titoli di coda.'],
        ],
        [
          ['Barca', 53, 55],
          ['Scia', 42, 18],
          ['Titoli', 78, 78],
        ]
      ),
      numeri(['20 min', 'di luce utile'], ['5', 'passaggi'], ['12 s', 'nel film']),
      consegna(
        ['La scena montata', '12 secondi, 4K', 'Con il colore già corretto, pronta per la coda del film.'],
        ['I cinque passaggi', '4K, senza tagli', 'Per scegliere un altro momento, se il montaggio cambia.'],
        ['Due fotogrammi per la stampa', 'TIFF', 'Uno è diventato la copertina del catalogo.']
      )
    ),
  },

  'coperture-industriali': {
    anno: 2025,
    seoDescrizione: 'Quasi quattro ettari di tetti industriali ispezionati dal drone in un mattino, a Torino: 214 difetti con foto, posizione e gravità.',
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
      numeri(['3,8 ha', 'di coperture'], ['214', 'punti segnalati'], ['1', 'mattino di volo'], ['0', 'persone sul tetto']),
      consegna(
        ['Mappa dei difetti', 'PDF e GeoTIFF, 0,9 cm per pixel', 'Tutta l’area in una tavola, con i 214 punti numerati.', 'zonaIndustriale'],
        ['Una scheda per difetto', 'PDF, 214 schede', 'Foto, posizione e gravità: si apre dal numero sulla mappa.', 'lamiere'],
        ['Foto georiferite', 'JPG, con le coordinate', 'Ogni copertura dai quattro lati, da confrontare con il prossimo controllo.', 'stabilimento']
      ),
      scheda(['Quota di volo', '70 m la mappa, 15 m i dettagli'], ['Superficie', '3,8 ettari'], ['Risoluzione a terra', '0,9 cm/px']),
      p('Il gestore ha girato tutto all’impresa, che ha fatto il preventivo senza sopralluogo.')
    ),
  },

  'laguna': {
    anno: 2024,
    seoDescrizione: 'Il film di una laguna in Sardegna girato dal drone per il centro visite: i canali, le isole d’erba e il sentiero lungo la riva.',
    corpo: doc(
      p('Una laguna alle spalle del mare, con i canali che cambiano forma a ogni stagione. Chi la tutela voleva un film breve, per spiegare ai visitatori perché si cammina solo sul sentiero.'),
      p('Da terra è una distesa d’erba. Dal drone compare il disegno: l’acqua si divide in decine di rami e torna a unirsi. Abbiamo volato la mattina presto, senza vento, quando la superficie fa da specchio.'),
      luogo(
        'laguna',
        'Acqua e terra',
        [
          ['I canali', 'L’acqua dolce scende dalle colline e incontra quella del mare. Dall’alto il confine si vede dal colore.'],
          ['Le isole d’erba', 'Qui nidificano gli uccelli. Il drone è rimasto lontano e in quota, fuori dal periodo di cova.'],
          ['La riva', 'Il sentiero passa dove il terreno è solido. Nel film è il punto da cui si comincia.'],
        ],
        [
          ['Canale', 57, 38],
          ['Isola', 58, 68],
          ['Riva', 22, 66],
        ]
      ),
      numeri(['2 min', 'di film'], ['60 m', 'di quota minima'], ['1', 'alba di riprese']),
      consegna(
        ['Il film', '2 minuti, 4K, con sottotitoli', 'Per la sala del centro visite e per le scuole.'],
        ['La versione senza voce', '40 secondi in ciclo continuo, 4K', 'Gira sullo schermo all’ingresso.'],
        ['Le foto per i pannelli', '12 fotografie, TIFF e JPG', 'Sono lungo il sentiero, dove il disegno dell’acqua non si vede.']
      )
    ),
  },

  'cascina-a-corte': {
    anno: 2025,
    seoDescrizione: 'Una cascina a corte rilevata dentro e fuori con laser scanner e drone: nuvola di punti, piante, sezioni e modello per il progetto.',
    corpo: doc(
      p('Una cascina a corte chiusa, da trasformare in residenze. Prima del progetto serviva lo stato di fatto, dentro e fuori, con le misure di ogni muro.'),
      p('Fuori ha lavorato il drone, dentro il laser scanner. Le due nuvole di punti si uniscono sugli stessi bersagli, così il tetto visto dall’alto e le stanze misurate da terra stanno nello stesso disegno.'),
      luogo(
        'cascina',
        'La corte',
        [
          ['Il perimetro', 'Quattro maniche attorno alla corte e una centrale, aggiunta negli anni Sessanta. Il volo le copre in venti minuti.'],
          ['Dentro le maniche', 'Centoquarantadue stazioni di scansione, una per stanza, due dove i muri non sono a piombo.'],
          ['Le coperture', 'Il drone vede le falde e i comignoli che lo scanner non raggiunge. È lì che si decide quanto costa il tetto.'],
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
        ['Nuvola di punti', 'E57, 1,4 miliardi di punti', 'Interni ed esterni in un file solo. Ogni misura si può riprendere senza tornare sul posto.', 'nuvola'],
        ['Piante, prospetti e sezioni', 'DWG in scala 1:50', 'Lo stato di fatto di ogni manica, con i fuori piombo.', 'corteRurale'],
        ['Modello per il BIM', 'IFC', 'Muri, solai e coperture già divisi per epoca di costruzione.', 'cascina'],
        ['Foto delle coperture', '320 immagini, JPG', 'Falde, gronde e comignoli da vicino, per il computo del tetto.', 'lamiere']
      ),
      scheda(['Superficie', '2.900 m² coperti'], ['Punti rilevati', '1,4 miliardi'], ['Strumenti', 'Laser scanner Leica BLK360, drone']),
      p('Lo studio di progettazione ha cominciato a disegnare la settimana dopo.')
    ),
  },

  'cava-sul-fiume': {
    anno: 2025,
    seoDescrizione: 'Una cava di ghiaia in Valle d’Aosta misurata dal drone ogni sei mesi: i volumi di ventisei cumuli, senza fermare i mezzi.',
    corpo: doc(
      p('Una cava di ghiaia stretta tra il fiume e l’autostrada. Ogni sei mesi il gestore deve sapere quanto materiale è uscito e quanto ne resta, un cumulo alla volta, senza fermare i mezzi.'),
      p('Misurare i cumuli a piedi vuol dire salirci sopra, tra gli escavatori. Il drone li rileva tutti in mezz’ora, mentre il topografo resta a terra e misura i punti che danno la scala.'),
      luogo(
        'cava',
        'L’area di cava',
        [
          ['I cumuli', 'Ventisei, divisi per pezzatura. Di ognuno il rilievo dà la base, l’altezza e il volume.'],
          ['La pista lungo il fiume', 'È il confine da non superare. A ogni volo si controlla che la distanza dall’acqua sia rimasta la stessa.'],
          ['I punti fissi', 'Otto bersagli che nessuno sposta. Grazie a loro due rilievi fatti a sei mesi di distanza si possono confrontare.'],
        ],
        [
          ['Cumuli', 55, 18],
          ['Pista', 57, 57],
          ['Piazzale', 34, 65],
        ]
      ),
      foto(['gnssCava'], 'larga'),
      numeri(['26', 'cumuli misurati'], ['30 min', 'di volo'], ['8', 'punti fissi a terra'], ['0', 'mezzi fermati']),
      consegna(
        ['La tabella dei volumi', 'XLSX, una riga per cumulo', 'Con la differenza rispetto al rilievo precedente.'],
        ['Modello del terreno', 'LAS e DWG, curve ogni 50 cm', 'La base per il piano di scavo dell’anno dopo.'],
        ['Ortofoto', 'GeoTIFF, 2 cm per pixel', 'Lo stato della cava il giorno del volo, da allegare alla relazione.']
      ),
      scheda(['Quota di volo', '70 m'], ['Strumenti', 'Drone con RTK, ricevitore GNSS'], ['Frequenza', 'Ogni sei mesi'])
    ),
  },

  'inverno': {
    anno: 2024,
    seoDescrizione: 'Una valanga ferma poco sopra le case, fotografata dal drone il giorno stesso: le immagini servite al comune per riaprire le strade.',
    corpo: doc(
      p('Una valanga è scesa di notte e si è fermata poco lontano dalle case. Il comune doveva vederla intera il giorno stesso, per decidere quali strade riaprire e chi poteva rientrare.'),
      p('Sul pendio non si poteva salire. Abbiamo fotografato il fronte da lontano, a più altezze, tenendo sempre il paese nell’inquadratura: serviva la distanza tra la neve e i tetti.'),
      luogo(
        'neve',
        'Dove si è fermata',
        [
          ['Il distacco', 'La neve è partita dai canali in alto, sotto le rocce, e ha preso velocità nel tratto più ripido.'],
          ['Il fronte', 'La terra e i tronchi la colorano di marrone. Così nella foto si legge fin dove è arrivata.'],
          ['Il paese', 'Il campanile e le case sono rimasti fuori. Dalle immagini si misura per quanti metri.'],
        ],
        [
          ['Canale', 76, 14],
          ['Fronte', 36, 58],
          ['Paese', 86, 74],
        ]
      ),
      numeri(['3 ore', 'dalla chiamata al volo'], ['48', 'foto in giornata'], ['0', 'persone sul pendio']),
      foto(['borgo'], 'piena'),
      p('Siamo tornati una settimana dopo, con la nebbia che si alzava dal fondovalle, a fotografare un borgo vicino con le strade di nuovo aperte.'),
      consegna(
        ['Foto georiferite', '48 immagini, JPG', 'Ognuna con la sua posizione, da aprire sulla mappa del comune.'],
        ['La vista del versante', 'Una tavola, PDF', 'Dal distacco al paese in un’immagine sola, per la riunione della sera.'],
        ['Il secondo volo', '20 fotografie, JPG', 'Lo stesso versante sette giorni dopo, per il confronto.']
      )
    ),
  },
};

/** Le chiavi delle foto che un racconto usa (la copertina sta nel catalogo). */
export const fotoDelRacconto = (r: Racconto): ChiaveFoto[] => [...new Set(r.corpo.content.flatMap(mediaDi) as ChiaveFoto[])];
