/**
 * I testi delle pagine di servizio e di settore. La STRUTTURA (quali blocchi,
 * in che ordine) sta nei template; qui sta il CONTENUTO, che domani arriva dal
 * mini CMS (docs/PAGINE.md, "Pagine fisse").
 *
 * TESTI DI PARTENZA, DA VALIDARE CON IL CLIENTE prima del go-live: consegne,
 * fasi e risposte sono ricavati dal sito attuale e dal mestiere, non da
 * un'intervista. Niente numeri di precisione né prezzi finché non li dà lui.
 */
import type { Foto } from './foto';

/**
 * Il metodo dello studio: quattro fasi vere, in ordine, e cosa si consegna.
 * Lo usano la home e la pagina Studio. Ricavato dal sito attuale (rilievi,
 * planimetrie, sezioni, modelli 3D, nuvole di punti, 4K).
 * `foto` è la foto che la home mostra nel mirino durante la fase: viene
 * dal sito attuale, da sostituire con immagini del lavoro vero di ogni fase.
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
    { titolo: 'Sopralluogo', testo: 'Andiamo a vedere il luogo e lo leggiamo come un progetto, partendo da quello che serve a chi ci chiama.', dato: 'Accessi, luce, vincoli', foto: 'cascina' },
    { titolo: 'Piano di volo', testo: 'Decidiamo quote e percorsi prima di partire e chiediamo i permessi secondo le regole ENAC. In campo si lavora una volta sola.', dato: 'Quota, percorso, permessi', foto: 'landArt' },
    { titolo: 'Ripresa e rilievo', testo: 'Usiamo il drone, la macchina da terra o il laser scanner, a seconda che serva un’immagine o una misura.', dato: 'Drone, terra, BLK360', foto: 'reggia' },
    { titolo: 'Consegna', testo: 'Montiamo il film o elaboriamo la nuvola di punti, poi consegniamo nei formati che il vostro studio usa già.', dato: 'Film, ortofoto, nuvole di punti', foto: 'fiumeOrto' },
  ],
  consegne: [
    { per: 'Per raccontare', voci: ['Film e spot in 4K', 'Fotografie da terra e dal cielo', 'Contenuti per i social'] },
    { per: 'Per progettare', voci: ['Ortofoto georeferenziate', 'Nuvole di punti LAS ed E57', 'Modelli 3D, piante e sezioni DWG'] },
  ],
};

/** Gli strumenti dello studio. Solo il BLK360 è confermato: i modelli dei droni arrivano dal cliente. */
export const STRUMENTI: readonly Strumento[] = [
  { titolo: 'Droni per ripresa e rilievo', testo: 'Per film e fotografie dal cielo, e per i voli di fotogrammetria e di ispezione.' },
  { titolo: 'Leica BLK360', testo: 'Il laser scanner per interni e facciate, da cui escono nuvole di punti a colori.' },
  { titolo: 'Fotografia da terra', testo: 'Macchine e ottiche per l’architettura, con la stessa cura che mettiamo dal cielo.' },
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
    apertura: 'Giriamo film e spot con il drone e da terra, a Torino e nel resto d’Italia. Prima di volare guardiamo il luogo da architetti, per capire da che parte arriva la luce e che cosa va visto per primo.',
    consegne: [
      { titolo: 'Film e spot', nota: 'Dal soggetto al montaggio finito, colore e suono compresi.' },
      { titolo: 'Riprese per eventi', nota: 'Una regata o un’inaugurazione vista tutta insieme, come da terra non si riesce.' },
      { titolo: 'Contenuti per i social', nota: 'Tagli verticali e brevi ricavati dalla stessa giornata di ripresa, pronti da pubblicare.' },
    ],
    fasi: [
      'Andiamo sul posto e scriviamo il copione, con i punti di ripresa e gli orari.',
      'Verifichiamo se la zona ha limiti di volo e chiediamo i permessi prima della giornata di ripresa.',
      'Giriamo dal cielo e da terra in una giornata, sempre con la stessa squadra.',
      'Il montaggio si fa da noi. Alla fine avete una versione pronta per ogni canale.',
    ],
    settori: ['yachting', 'territorio-e-turismo', 'immobiliare'],
    domande: [
      { d: 'Fate anche le riprese da terra?', r: 'Sì, con la stessa squadra che vola. Il film tiene così lo stesso sguardo e lo stesso colore dall’inizio alla fine.' },
      { d: 'Chi si occupa dei permessi di volo?', r: 'Ce ne occupiamo noi prima della giornata di ripresa. Controlliamo le quote ammesse nella zona e chiediamo le autorizzazioni che servono.' },
      { d: 'Quanto tempo serve per avere il montaggio?', r: 'Dipende dalla durata del film e da quante versioni vi servono. Nel preventivo trovate la data di consegna e il calendario delle revisioni.' },
    ],
  },
  fotografia: {
    apertura: 'Fotografiamo edifici e interni da terra e con il drone, per chi li progetta e per chi li vende. Scegliamo l’ora e il punto di vista come farebbe l’architetto che li ha disegnati, tenendo le linee dritte e lasciando vedere quello che c’è intorno.',
    consegne: [
      { titolo: 'Architettura', nota: 'Esterni e interni di un’opera finita, per lo studio che l’ha progettata o per una rivista.' },
      { titolo: 'Immobili', nota: 'La casa o il terreno nella sua posizione vera, così chi guarda capisce com’è fatto il posto.' },
      { titolo: 'Barche', nota: 'Scafi in navigazione e in porto, per il cantiere che li costruisce o per chi li noleggia.' },
    ],
    fasi: [
      'Visitiamo il luogo per scegliere i punti di vista e le ore di luce.',
      'Decidiamo che cosa si fotografa da terra e che cosa con il drone, poi chiediamo i permessi di volo.',
      'Scattiamo più esposizioni della stessa inquadratura e teniamo dritte le prospettive già in ripresa.',
      'Scelte le foto, passiamo alla post-produzione. Arrivano in alta risoluzione e in una versione leggera per il web.',
    ],
    settori: ['immobiliare', 'architettura-e-cantieri', 'yachting'],
    domande: [
      { d: 'Fotografate anche gli interni?', r: 'Sì, con la stessa cura per la luce e per le linee che mettiamo negli esterni.' },
      { d: 'In che formati arrivano le foto?', r: 'In alta risoluzione per la stampa e in una versione leggera per il sito e i social.' },
      { d: 'Possiamo usare le foto per una rivista o un concorso?', r: 'Sì. L’uso delle immagini si concorda nel preventivo, insieme ai crediti da pubblicare.' },
    ],
  },
  fotogrammetria: {
    apertura: 'Dalle fotografie scattate dal drone ricaviamo misure. Voliamo su cave e cantieri, lungo strade e fiumi, e consegniamo ortofoto e modelli 3D del terreno che si aprono nel software che il vostro studio usa già.',
    consegne: [
      { titolo: 'Ortofoto', nota: 'Una fotografia dall’alto georeferenziata e senza distorsioni, su cui si misura come su una carta.' },
      { titolo: 'Modelli 3D e del terreno', nota: 'Superfici e curve di livello da cui far partire il progetto o da confrontare con il cantiere.' },
      { titolo: 'Calcolo dei volumi', nota: 'Quanto materiale c’è in uno scavo o in un cumulo, e quanto se n’è mosso dal volo precedente.' },
    ],
    fasi: [
      'Visitiamo l’area e scegliamo dove mettere i punti di appoggio a terra.',
      'Fissiamo la quota di volo e la sovrapposizione delle foto in base alla precisione che vi serve.',
      'Facciamo il volo e misuriamo i punti a terra, che servono a controllare il risultato.',
      'Elaborate le immagini, controlliamo le misure sui punti a terra. Poi consegniamo nei formati del vostro studio.',
    ],
    formati: ['GeoTIFF', 'DWG e DXF', 'OBJ', 'LAS'],
    settori: ['industria', 'territorio-e-turismo', 'architettura-e-cantieri'],
    domande: [
      { d: 'Che precisione posso aspettarmi?', r: 'Dipende dalla quota di volo e dai punti a terra. La decidiamo insieme prima del rilievo e la scriviamo nel preventivo.' },
      { d: 'Lavorate con il nostro sistema di riferimento?', r: 'Sì, georeferenziamo in quello che usate già. Il rilievo si sovrappone così ai vostri disegni.' },
      { d: 'Si può ripetere il rilievo nel tempo?', r: 'Sì. Con lo stesso piano di volo i rilievi si confrontano tra loro, e si vede quanto è avanzato un cantiere o quanto si è scavato in una cava.' },
    ],
  },
  'rilievi-laser-scanner': {
    apertura: 'Con il laser scanner Leica BLK360 rileviamo edifici e impianti anche dove non c’è spazio per fotografare. Dalla nuvola di punti ricaviamo piante e sezioni, disegnate da architetti per chi deve progettare su quell’edificio.',
    consegne: [
      { titolo: 'Nuvole di punti', nota: 'Il rilievo completo e a colori, che si misura nel vostro software.' },
      { titolo: 'Piante, prospetti e sezioni', nota: 'Disegni ricavati dalla nuvola, con le convenzioni che usa uno studio di progettazione.' },
      { titolo: 'Stato di fatto', nota: 'La base per un progetto di recupero o per una pratica edilizia.' },
    ],
    fasi: [
      'Giriamo l’edificio per decidere dove mettere le stazioni e che cosa va disegnato.',
      'Prepariamo le scansioni dentro e fuori. Se serve anche la copertura aggiungiamo un volo con il drone.',
      'Scansioniamo con il Leica BLK360, una stazione dopo l’altra.',
      'Uniamo le scansioni e puliamo la nuvola. Da lì ricaviamo i disegni, nei formati che usate voi.',
    ],
    formati: ['E57', 'LAS', 'RCP', 'DWG', 'IFC'],
    settori: ['architettura-e-cantieri', 'beni-culturali', 'industria'],
    domande: [
      { d: 'Il laser e il drone si possono unire?', r: 'Sì. La nuvola presa da terra e il rilievo dal drone diventano un modello solo, che tiene insieme interni e coperture.' },
      { d: 'Consegnate solo la nuvola o anche i disegni?', r: 'Anche i disegni, se vi servono. Siamo architetti e li prepariamo come li fareste voi.' },
      { d: 'Serve chiudere l’edificio durante le scansioni?', r: 'Di solito no, perché organizziamo le stazioni in modo da disturbare il meno possibile chi ci lavora.' },
    ],
  },
  'ispezioni-e-monitoraggio': {
    apertura: 'Con il drone guardiamo da vicino coperture, facciate e impianti senza montare ponteggi. Fotografiamo ogni punto critico con la sua posizione e possiamo tornare a distanza di mesi, dallo stesso punto di vista, per vedere che cosa è cambiato.',
    consegne: [
      { titolo: 'Ispezioni di coperture e facciate', nota: 'Foto e video ad alta risoluzione dei punti critici, con la loro posizione.' },
      { titolo: 'Monitoraggio nel tempo', nota: 'Voli ripetuti dagli stessi punti, per confrontare il prima e il dopo.' },
      { titolo: 'Rapporto illustrato', nota: 'Le immagini in ordine e commentate, pronte per il tecnico o per l’assicurazione.' },
    ],
    fasi: [
      'Sul posto facciamo con voi la lista dei punti da controllare.',
      'Studiamo un percorso vicino alle strutture che rispetti le distanze di sicurezza.',
      'Durante il volo fotografiamo e filmiamo ad alta risoluzione ogni punto della lista.',
      'Ordiniamo le immagini in un rapporto che riporta la posizione di ognuna.',
    ],
    settori: ['industria', 'architettura-e-cantieri', 'beni-culturali'],
    domande: [
      { d: 'Serve fermare l’attività durante l’ispezione?', r: 'Raramente, perché il volo dura poco e si può fare negli orari più tranquilli.' },
      { d: 'Le immagini bastano per un preventivo di riparazione?', r: 'Spesso sì. Ogni foto ha la sua posizione, quindi il tecnico sa già dove intervenire.' },
      { d: 'Potete ripetere il controllo ogni anno?', r: 'Sì, dagli stessi punti di vista. Mettendo le foto nuove accanto a quelle di prima si vede subito se qualcosa è peggiorato.' },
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
    problema: 'Una barca si vende e si noleggia per come appare in navigazione, con la scia e il mare intorno. Da terra o da un gommone se ne vede solo una parte, mentre dal cielo si leggono tutte le linee dello scafo.',
    servizi: [
      { slug: 'riprese-aeree-e-video', perche: 'Lo scafo in navigazione seguito dal cielo, per il varo o per un salone.' },
      { slug: 'fotografia', perche: 'Esterni e interni per il catalogo del cantiere o per l’annuncio di vendita.' },
    ],
  },
  immobiliare: {
    problema: 'Chi compra una casa vuole capire dove si trova, che vista ha e quanto sono vicini gli altri edifici. Le foto da terra non lo mostrano. Dall’alto si leggono anche gli accessi e i confini del terreno.',
    servizi: [
      { slug: 'fotografia', perche: 'La casa e quello che ha intorno, con gli interni e le linee dritte.' },
      { slug: 'riprese-aeree-e-video', perche: 'Un film breve che parte dal paesaggio e arriva alla porta d’ingresso.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto e misure del lotto, per progettare o per vendere un terreno.' },
    ],
  },
  industria: {
    problema: 'Stabilimenti e impianti vanno controllati senza fermare la produzione. Per guardare da vicino una copertura di solito si montano i ponteggi, con i loro tempi e i loro costi. Il drone ci arriva dall’esterno, e sotto si continua a lavorare.',
    servizi: [
      { slug: 'ispezioni-e-monitoraggio', perche: 'Coperture e impianti visti da vicino, e ricontrollati nel tempo.' },
      { slug: 'fotogrammetria', perche: 'Piazzali e cave misurati a ogni volo, con i volumi dei cumuli.' },
      { slug: 'rilievi-laser-scanner', perche: 'Impianti e capannoni rilevati prima di un ampliamento.' },
    ],
  },
  'architettura-e-cantieri': {
    problema: 'Un progetto parte bene se lo stato di fatto è affidabile. Quando poi comincia il cantiere serve documentarlo mese dopo mese, sempre dagli stessi punti, per chi lo dirige e per chi lo ha commissionato.',
    servizi: [
      { slug: 'rilievi-laser-scanner', perche: 'Lo stato di fatto, con piante e sezioni disegnate da architetti.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto e modelli del lotto e di quello che ha intorno.' },
      { slug: 'fotografia', perche: 'L’opera finita, fotografata come la vede chi l’ha progettata.' },
    ],
  },
  'territorio-e-turismo': {
    problema: 'Un territorio si racconta mostrando il paesaggio intero, e da terra è difficile riuscirci. Chi lo amministra ha bisogno anche di dati da misurare e da confrontare negli anni. Noi ci occupiamo di tutte e due le cose.',
    servizi: [
      { slug: 'riprese-aeree-e-video', perche: 'Film per enti ed eventi, girati dal cielo e da terra.' },
      { slug: 'fotogrammetria', perche: 'Ortofoto di fiumi e versanti, per studiarli e per confrontarli nel tempo.' },
    ],
  },
  'beni-culturali': {
    problema: 'Un edificio storico va misurato senza toccarlo, nell’insieme e nei dettagli, prima di ogni restauro. Volte e cornicioni sono difficili da raggiungere, e i disegni che esistono spesso non corrispondono a quello che c’è.',
    servizi: [
      { slug: 'rilievi-laser-scanner', perche: 'Facciate e volte rilevate senza contatto, dentro e fuori.' },
      { slug: 'ispezioni-e-monitoraggio', perche: 'Coperture e parti alte viste da vicino, senza ponteggi.' },
      { slug: 'fotografia', perche: 'Il monumento e il suo parco, per l’archivio o per una pubblicazione.' },
    ],
  },
};
