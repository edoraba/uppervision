/**
 * I testi delle pagine di servizio e di settore. La STRUTTURA (quali blocchi,
 * in che ordine) sta nei template; qui sta il CONTENUTO, che domani arriva dal
 * mini CMS (docs/PAGINE.md, "Pagine fisse").
 *
 * TESTI DI PROVA, DA VALIDARE CON IL CLIENTE prima del go-live: consegne,
 * fasi e risposte sono ricavati dal sito attuale e dal mestiere, non da
 * un'intervista. Niente numeri di precisione né prezzi finché non li dà lui.
 */
import type { Foto } from './foto';

/**
 * Il metodo dello studio: quattro fasi vere, in ordine, e cosa si consegna.
 * Lo usano la home e la pagina Studio. Ricavato dal sito attuale (rilievi,
 * planimetrie, sezioni, modelli 3D, nuvole di punti, 4K).
 * `foto` è la foto che la home mostra nel mirino durante la fase: segnaposto
 * del sito attuale, da sostituire con immagini del lavoro vero di ogni fase.
 */
export interface Metodo {
  readonly fasi: readonly { readonly titolo: string; readonly testo: string; readonly dato: string; readonly foto: Foto }[];
  readonly consegne: readonly { readonly per: string; readonly voci: readonly string[] }[];
}

export interface Strumento {
  readonly titolo: string;
  readonly testo: string;
}

export const METODO: Metodo = {
  fasi: [
    { titolo: 'Sopralluogo', testo: 'Leggiamo il luogo come un progetto: accessi, luce, vincoli e cosa serve davvero a chi ci chiama.', dato: 'Accessi, luce, vincoli', foto: 'cascina' },
    { titolo: 'Piano di volo', testo: 'Quote, percorsi e permessi decisi prima, secondo le regole ENAC, così in campo si lavora una volta sola.', dato: 'Quota, percorso, permessi', foto: 'landArt' },
    { titolo: 'Ripresa e rilievo', testo: 'Drone, macchina a terra o laser scanner: lo strumento giusto per l’immagine o per la misura.', dato: 'Drone, terra, BLK360', foto: 'reggia' },
    { titolo: 'Consegna', testo: 'Montaggio, colore, ortofoto o nuvola di punti, nei formati che il vostro studio usa già.', dato: 'Film, ortofoto, nuvole di punti', foto: 'fiumeOrto' },
  ],
  consegne: [
    { per: 'Per raccontare', voci: ['Film e spot in 4K', 'Fotografie da terra e dal cielo', 'Contenuti per i social'] },
    { per: 'Per progettare', voci: ['Ortofoto georeferenziate', 'Nuvole di punti LAS ed E57', 'Modelli 3D, piante e sezioni DWG'] },
  ],
};

/** Gli strumenti dello studio. Solo il BLK360 è confermato: i modelli dei droni arrivano dal cliente. */
export const STRUMENTI: readonly Strumento[] = [
  { titolo: 'Droni per ripresa e rilievo', testo: 'Per film e fotografie dal cielo e per i voli di fotogrammetria e ispezione.' },
  { titolo: 'Leica BLK360', testo: 'Il laser scanner per interni, impianti e facciate: nuvole di punti a colori.' },
  { titolo: 'Fotografia da terra', testo: 'Macchine e ottiche per l’architettura, per avere da terra la stessa cura del cielo.' },
];

export interface Domanda {
  d: string;
  r: string;
}

export interface PaginaServizio {
  /** Frase d'apertura, sotto il titolo. */
  apertura: string;
  /** Cosa si consegna: il titolo e una riga che spiega a cosa serve. */
  consegne: { titolo: string; nota: string }[];
  /** Le quattro fasi del metodo, raccontate per questo servizio. */
  fasi: [string, string, string, string];
  /** Formati di consegna (solo dove contano: rilievo e misura). */
  formati?: string[];
  /** Settori dove si usa di più (slug di SETTORI). */
  settori: string[];
  domande: Domanda[];
  /** Dal pannello (fase 3): se mancano, il titolo e la descrizione li compone la pagina. */
  seoTitolo?: string | null;
  seoDescrizione?: string | null;
}

export const PAGINE_SERVIZI: Record<string, PaginaServizio> = {
  'riprese-aeree-e-video': {
    apertura: 'Un film parte da un luogo. Lo guardiamo da architetti prima di farlo volare: dove sta la luce, da che parte si entra, che cosa va visto per primo.',
    consegne: [
      { titolo: 'Film e spot', nota: 'Dal soggetto al montaggio finito, con colore e suono, per marchi, cantieri e territori.' },
      { titolo: 'Riprese per eventi', nota: 'Regate, inaugurazioni, manifestazioni: il quadro d’insieme che da terra non si vede.' },
      { titolo: 'Contenuti per i social', nota: 'Tagli verticali e brevi dalla stessa giornata di ripresa, pronti da pubblicare.' },
    ],
    fasi: [
      'Sopralluogo e copione: cosa raccontare, da quali punti, a che ora.',
      'Piano di volo e permessi, con le zone e le quote verificate prima.',
      'Una giornata di ripresa dal cielo e da terra, con la stessa squadra.',
      'Montaggio, colore e suono in casa, fino alle versioni per ogni canale.',
    ],
    settori: ['yachting', 'territorio-e-turismo', 'immobiliare'],
    domande: [
      { d: 'Fate anche le riprese da terra?', r: 'Sì: la stessa squadra gira dal cielo e da terra, così il film ha un solo sguardo e un solo colore.' },
      { d: 'Chi si occupa dei permessi di volo?', r: 'Noi. Verifichiamo le zone, le quote e le autorizzazioni necessarie prima della giornata di ripresa.' },
      { d: 'Quanto tempo serve per avere il montaggio?', r: 'Dipende dalla durata e dalle versioni richieste: lo diciamo nel preventivo, insieme al calendario delle revisioni.' },
    ],
  },
  fotografia: {
    apertura: 'Fotografiamo edifici, interni e paesaggi come li disegneremmo: allineati, nella luce giusta, con il contesto che li spiega.',
    consegne: [
      { titolo: 'Architettura', nota: 'Esterni e interni per studi di progettazione, imprese e riviste.' },
      { titolo: 'Immobili', nota: 'Case e terreni mostrati con la loro posizione vera: accessi, vista, confini.' },
      { titolo: 'Barche', nota: 'Scafi in navigazione e in porto, per cantieri, charter e vendita.' },
    ],
    fasi: [
      'Sopralluogo per scegliere punti di vista e ore di luce.',
      'Piano della giornata, da terra e dal drone, con i permessi in ordine.',
      'Scatti in bracketing, prospettive raddrizzate in ripresa.',
      'Selezione, post-produzione e consegna in alta risoluzione e per il web.',
    ],
    settori: ['immobiliare', 'architettura-e-cantieri', 'yachting'],
    domande: [
      { d: 'Fotografate anche gli interni?', r: 'Sì. Esterni dal cielo e da terra, interni con la stessa luce e la stessa cura delle linee.' },
      { d: 'In che formati arrivano le foto?', r: 'In alta risoluzione per la stampa e in versioni leggere per il web e i social.' },
      { d: 'Possiamo usare le foto per una rivista o un concorso?', r: 'Sì: l’uso è concordato nel preventivo, con i crediti che servono.' },
    ],
  },
  fotogrammetria: {
    apertura: 'Dalle fotografie si misura. Voliamo su strade, cave, fiumi e cantieri e consegniamo ortofoto e modelli che si aprono nel vostro software.',
    consegne: [
      { titolo: 'Ortofoto', nota: 'Una fotografia zenitale senza distorsioni, georeferenziata, su cui si misura.' },
      { titolo: 'Modelli 3D e del terreno', nota: 'Superfici e curve di livello per progetto, cantiere e verifica.' },
      { titolo: 'Calcolo dei volumi', nota: 'Scavi, cumuli e cave misurati nel tempo, volo dopo volo.' },
    ],
    fasi: [
      'Sopralluogo e scelta dei punti di appoggio a terra.',
      'Piano di volo con sovrapposizioni e quota decise dalla precisione richiesta.',
      'Volo e rilievo dei punti a terra.',
      'Elaborazione, controllo e consegna nei formati del vostro studio.',
    ],
    formati: ['GeoTIFF', 'DWG e DXF', 'OBJ', 'LAS'],
    settori: ['industria', 'territorio-e-turismo', 'architettura-e-cantieri'],
    domande: [
      { d: 'Che precisione posso aspettarmi?', r: 'Dipende dalla quota di volo e dai punti a terra: la fissiamo insieme prima del volo e la scriviamo nel preventivo.' },
      { d: 'Lavorate con il nostro sistema di riferimento?', r: 'Sì: georeferenziamo nel sistema che usate già, così il dato si sovrappone ai vostri disegni.' },
      { d: 'Si può ripetere il rilievo nel tempo?', r: 'Sì, con lo stesso piano di volo: è il modo più semplice per misurare l’avanzamento di un cantiere o di una cava.' },
    ],
  },
  'rilievi-laser-scanner': {
    apertura: 'Il laser misura quello che la fotografia non raggiunge: interni, impianti, facciate strette. Ne ricaviamo piante e sezioni da architetti.',
    consegne: [
      { titolo: 'Nuvole di punti', nota: 'Il rilievo completo, a colori, da aprire e misurare nel vostro software.' },
      { titolo: 'Piante, prospetti e sezioni', nota: 'Disegni ricavati dalla nuvola, con le convenzioni di uno studio di progettazione.' },
      { titolo: 'Stato di fatto', nota: 'La base per un progetto di recupero o per una pratica edilizia.' },
    ],
    fasi: [
      'Sopralluogo per decidere le stazioni e cosa serve davvero disegnare.',
      'Piano delle scansioni, dentro e fuori, unite al volo del drone se serve.',
      'Scansioni con il Leica BLK360.',
      'Registrazione, pulizia e disegno, consegnati nei vostri formati.',
    ],
    formati: ['E57', 'LAS', 'RCP', 'DWG', 'IFC'],
    settori: ['architettura-e-cantieri', 'beni-culturali', 'industria'],
    domande: [
      { d: 'Il laser e il drone si possono unire?', r: 'Sì: la nuvola da terra e il rilievo dal drone si uniscono in un solo modello, interni e coperture insieme.' },
      { d: 'Consegnate solo la nuvola o anche i disegni?', r: 'Entrambi, se servono: siamo architetti, i disegni li facciamo come li fareste voi.' },
      { d: 'Serve chiudere l’edificio durante le scansioni?', r: 'Di solito no: organizziamo le stazioni per disturbare il meno possibile chi ci lavora.' },
    ],
  },
  'ispezioni-e-monitoraggio': {
    apertura: 'Guardiamo da vicino quello che non si raggiunge senza ponteggi: coperture, facciate, impianti. E lo riguardiamo nel tempo, dallo stesso punto.',
    consegne: [
      { titolo: 'Ispezioni di coperture e facciate', nota: 'Foto e video ad alta risoluzione dei punti critici, con la loro posizione.' },
      { titolo: 'Monitoraggio nel tempo', nota: 'Voli ripetuti dagli stessi punti, per confrontare lo stato prima e dopo.' },
      { titolo: 'Rapporto illustrato', nota: 'Le immagini ordinate e commentate, pronte per il tecnico o l’assicurazione.' },
    ],
    fasi: [
      'Sopralluogo e lista dei punti da controllare.',
      'Piano di volo vicino alle strutture, con le distanze di sicurezza.',
      'Volo di ispezione, foto e video ad alta risoluzione.',
      'Rapporto con le immagini ordinate e la loro posizione.',
    ],
    settori: ['industria', 'architettura-e-cantieri', 'beni-culturali'],
    domande: [
      { d: 'Serve fermare l’attività durante l’ispezione?', r: 'Raramente: il volo dura poco e si organizza negli orari più tranquilli.' },
      { d: 'Le immagini bastano per un preventivo di riparazione?', r: 'Spesso sì: le consegniamo con la posizione di ogni punto, così il tecnico sa dove intervenire.' },
      { d: 'Potete ripetere il controllo ogni anno?', r: 'Sì, dagli stessi punti di vista: il confronto nel tempo è il valore del monitoraggio.' },
    ],
  },
};

export interface PaginaSettore {
  /** Il problema tipico di chi lavora in questo settore. */
  problema: string;
  /** Le tecniche che servono, con il perché. */
  servizi: { slug: string; perche: string }[];
  seoTitolo?: string | null;
  seoDescrizione?: string | null;
}

export const PAGINE_SETTORI: Record<string, PaginaSettore> = {
  yachting: {
    problema: 'Una barca si vende e si noleggia per come appare in navigazione: le linee, la scia, il mare intorno. Da terra o da un gommone si vede solo una parte.',
    servizi: [
      { slug: 'riprese-aeree-e-video', perche: 'Lo scafo in navigazione, seguito dal cielo, per varo, saloni e vendita.' },
      { slug: 'fotografia', perche: 'Esterni e interni per cataloghi, charter e annunci.' },
    ],
  },
  immobiliare: {
    problema: 'Chi compra vuole capire dove sta una casa: la vista, gli accessi, i confini, i vicini. Le foto da terra non lo dicono.',
    servizi: [
      { slug: 'fotografia', perche: 'La casa, gli interni e il contesto, con le linee dritte.' },
      { slug: 'riprese-aeree-e-video', perche: 'Un film breve che porta dal paesaggio fino alla porta d’ingresso.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto e misure del lotto, per progettare o per vendere un terreno.' },
    ],
  },
  industria: {
    problema: 'Stabilimenti, coperture e impianti vanno controllati senza fermare la produzione e senza montare ponteggi.',
    servizi: [
      { slug: 'ispezioni-e-monitoraggio', perche: 'Coperture e impianti visti da vicino, e riguardati nel tempo.' },
      { slug: 'fotogrammetria', perche: 'Piazzali, cave e cumuli misurati volo dopo volo.' },
      { slug: 'rilievi-laser-scanner', perche: 'Impianti e capannoni rilevati per un progetto di ampliamento.' },
    ],
  },
  'architettura-e-cantieri': {
    problema: 'Un progetto parte da uno stato di fatto affidabile e un cantiere va documentato mese dopo mese, dagli stessi punti.',
    servizi: [
      { slug: 'rilievi-laser-scanner', perche: 'Lo stato di fatto, con piante e sezioni disegnate da architetti.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto e modelli del lotto e dell’intorno.' },
      { slug: 'fotografia', perche: 'L’opera finita, fotografata come la vede chi l’ha progettata.' },
    ],
  },
  'territorio-e-turismo': {
    problema: 'Un territorio si racconta con il paesaggio intero, e si gestisce con dati che si possono misurare e confrontare.',
    servizi: [
      { slug: 'riprese-aeree-e-video', perche: 'Film per enti, consorzi ed eventi, dal cielo e da terra.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto di fiumi, versanti e aree protette.' },
    ],
  },
  'beni-culturali': {
    problema: 'Un edificio storico va misurato senza toccarlo, nei dettagli e nell’insieme, prima di ogni restauro.',
    servizi: [
      { slug: 'rilievi-laser-scanner', perche: 'Facciate, volte e interni rilevati senza contatto.' },
      { slug: 'ispezioni-e-monitoraggio', perche: 'Coperture e parti alte viste da vicino, senza ponteggi.' },
      { slug: 'fotografia', perche: 'Il monumento e il suo parco, per la documentazione e la comunicazione.' },
    ],
  },
};
