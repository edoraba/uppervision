# Concept: tre proposte

**Stato: primo giro scartato il 09-12-2026, "troppo complessi".** Il cliente
vuole un sito più pulito, semplice e di design: niente trucchi da concept
(altimetro, sezioni, nuvole di punti), la forma la fanno foto, griglia, un
carattere solo e lo spazio vuoto. Secondo giro (Galleria, Indice, Schermo
intero) giudicato non all'altezza. Terzo giro nel lab, costruito dai siti
premiati annotati in RICERCA.md: Griglia, Copertina, Cornice. Il cliente
tende verso Cornice: seconda versione in `prove/cornice.html` con il logo
vero, caratteri leggeri (Switzer 300 più Instrument Serif corsivo) e
animazioni GSAP. Regole emerse: mai caratteri troppo pesanti, il logo
attuale resta.

**Il 09-12-2026 la Cornice diventa la direzione di lavoro** ed è la home dello
staging (https://uppervision.redergo.net), con i quattro movimenti presi da
CodegridPro (sezione in fondo). Tre lavori al massimo nella cornice, apertura
sulla casa nel verde e non sulla vela fucsia, solo italiano. Il 10-12-2026 la
Cornice è passata in Astro con navigazione e piede, e l'art direction è in
[DESIGN.md](../DESIGN.md).

Le tre proposte qui sotto restano come archivio. Scritte il 09-12-2026 con il metodo di
`.claude/skills/awwwards/references/concepts.md`: tre idee da territori diversi,
ognuna con la sua ancora (il fatto vero di Uppervision da cui dipende), la
prova dello scambio (se metto un altro soggetto nella frase, regge ancora?) e
un punteggio da 1 a 5.

Il concept scelto diventa la Concept Card di `DESIGN.md`. Palette e caratteri
si decidono dopo, nella fase di art direction, con prove da guardare.

**Lab visivo** in `prove/`: un indice e una prova grezza per concept, con le
foto del sito attuale. Si apre con `node .claude/skills/awwwards/scripts/serve.mjs prove --port 4410`
(o la configurazione `lab` di `.claude/launch.json`) su http://localhost:4410/.
Caratteri e colori delle prove sono ipotesi, non decisioni.

---

## A. La quota

*Territorio: il nome.* Upper vision è vedere dall'alto, e 120 metri è la quota
massima a cui si vola nella categoria aperta. **Il sito è una discesa: si parte
a 120 metri e si arriva a terra.**

| | |
|---|---|
| Layout | una scala altimetrica vera, sottile, sul bordo dello schermo, con le tacche ogni 10 m; ogni sezione ha la sua quota; la home parte a 120 m, i contatti sono a 0 m |
| Verbo del movimento | scendere a piombo: verticale, stabile, nessuna oscillazione, arresto morbido come un drone che si mette in hovering |
| Voce tipografica | un grottesco neutro per i titoli, numerali tabulari per la quota |
| Palette | presa dalla foto zenitale: asfalto, carta, un solo accento riservato alla quota |
| Momento firma | l'apertura è una foto zenitale a tutto schermo a 120 m; scorrendo si scende davvero dentro l'immagine (zoom su un file ad alta risoluzione), la quota scende 120, 60, 30, e a 30 m l'immagine si apre sul primo lavoro |
| Lo screenshot | foto zenitale a tutto campo, "120 m" in grande, la scala sottile a lato |
| 404 | "Quota sconosciuta: fuori dal piano di volo" |
| Ancora | il nome, il limite dei 120 m, il fatto che volano |
| Prova dello scambio | qualunque operatore di droni potrebbe usare la quota: regge in parte |

**Punteggio:** originalità 3, aderenza 5, fattibilità 4, portabilità 3 (più basso
è meglio).

**Rischio:** scivolare nell'HUD da drone (mirino, batteria, REC), che è già
cliché. La quota va scritta come tipografia, non come cruscotto.

---

## B. La sezione

*Territorio: la materia del mestiere.* Lo studio è guidato da architetti, e fa
due cose insieme: racconta (video, foto) e misura (fotogrammetria, laser
scanner). **Ogni pagina è tagliata come una sezione d'architetto: sopra quello
che si vede, sotto quello che si misura.**

| | |
|---|---|
| Layout | una linea di taglio orizzontale, con i segni A e A' delle tavole, attraversa le pagine; sopra l'immagine o il video, sotto il dato: coordinate, quota di volo, risoluzione a terra, punti rilevati, formati consegnati. Il piè di pagina è il cartiglio della tavola: scala, data, foglio, committente, che qui diventano recapiti e crediti |
| Verbo del movimento | tagliare netto: un piano che scorre a velocità costante e si ferma sulle tacche, preciso come una riga sul tecnigrafo |
| Voce tipografica | un grottesco da tavola tecnica, quote dimensionali e numerali tabulari; le etichette sono quelle vere del disegno, non decorazione |
| Palette | carta, inchiostro e un solo colore: quello con cui nel disegno tecnico si campiscono le parti sezionate |
| Momento firma | nella pagina di un lavoro, scorrendo, il piano di sezione attraversa il soggetto: sopra resta la foto o il video, sotto il soggetto diventa il suo dato (la scansione, l'ortofoto, le curve; per un lavoro di video, la traccia del volo e i dati di ripresa). Il passaggio da una pagina all'altra è lo stesso piano che spazza lo schermo, non una dissolvenza |
| Lo screenshot | uno yacht visto dall'alto tagliato a metà: sopra la foto, sotto il disegno a linee con le quote |
| 404 | "Sezione vuota": una tavola senza disegno, con il cartiglio compilato |
| Ancora | architetti che volano; il doppio mestiere racconto più rilievo; il BLK360 |
| Prova dello scambio | uno studio di architettura può usare le tavole (Elsa Joseph lo fa), ma il taglio tra immagine e misura è solo di chi fa entrambe le cose: regge poco altrove |

**Punteggio:** originalità 4, aderenza 5, fattibilità 4, portabilità 2.

**Rischio:** diventare un sito "da tavola tecnica" freddo. Il contrappeso è la
parte sopra la linea: le immagini sono il loro lavoro migliore e devono
respirare a tutto campo.

---

## C. Quattro letture

*Territorio: il processo.* Lo stesso luogo, rilevato in volo, diventa foto,
ortofoto, nuvola di punti e curve di livello. **Ogni lavoro si legge in quattro
modi, perfettamente sovrapposti.**

| | |
|---|---|
| Layout | ogni lavoro ha uno strumento a quattro letture (Foto, Ortofoto, Nuvola, Curve); la home è un solo luogo letto quattro volte mentre si scorre |
| Verbo del movimento | rivelare per strati: un livello scivola sull'altro, allineato al millimetro |
| Voce tipografica | grottesco più un mono per i dati |
| Palette | monocroma; il colore arriva solo dalle letture (la nuvola a colori reali, le curve a un tono) |
| Momento firma | WebGL: la stessa scena in quattro strati allineati, guidata dallo scroll |
| Lo screenshot | metà foto, metà nuvola di punti, la linea di giunzione perfetta |
| 404 | una lettura vuota: la griglia senza dati |
| Ancora | fanno davvero sia racconto sia rilievo, sugli stessi luoghi |
| Prova dello scambio | qualunque azienda di rilievo con un drone: regge abbastanza |

**Punteggio:** originalità 3, aderenza 5, fattibilità 2, portabilità 2.

**Rischio:** le nuvole di punti sono vicine alla saturazione (tre riferimenti su
dieci nella ricerca), e il concept dipende da un luogo con foto, ortofoto,
nuvola e modello del terreno allineati: serve che il cliente lo abbia. Senza,
non esiste.

---

## Consiglio: B, la sezione

Totale più alto, ed è l'unica delle tre che **dice la differenza di Uppervision
in una frase**: architetti che vedono e misurano. Genera decisioni per tutto il
sito, non solo per l'apertura: impaginato (sopra e sotto la linea), movimento
(il piano che taglia), tipografia (quote e cartiglio), colore (la campitura),
testi (le schede dei lavori), piè di pagina e 404. Funziona anche per i lavori
di solo video, dove sotto la linea va il dato di volo.

**Da A si prende un dettaglio:** la quota come dato in ogni cartiglio, e i
contatti "a quota 0", cioè a terra, in Strada alla Villa d'Agliè.

**Da C si prende un dettaglio:** dove esiste un rilievo vero (serbatoi, torre,
interni), sotto la linea compare il dato reale e non una sua imitazione. Mai
un disegno finto spacciato per rilievo.

## Dopo la scelta

1. Art direction: palette, caratteri, griglia, con due o tre prove HTML in
   `prove/` da guardare nel browser, su foto vere del cliente.
2. Concept Card e sistema in `DESIGN.md`.
3. Solo dopo, le pagine.

## Animazioni da CodegridPro (analisi del 09-12-2026)

Otto sorgenti scaricati dall'abbonamento del cliente, estratti **fuori dalla
repo** in `../codegrid/` perché il codice è a pagamento e non va committato.
Sette sono JavaScript puro con Vite, uno è Next.js. Tutti usano GSAP 3.15 e
Lenis sul ticker di GSAP, come noi. Nessuno gestisce reduced motion, il
ridimensionamento in modo completo o l'accessibilità: vanno portati, non
copiati.

| Sorgente | Cosa fa | Per Uppervision |
|---|---|---|
| `oryzo-scroll-slider` | Una cornice fissa al centro; scorrendo, le foto passano dentro e i provini già visti scorrono a sinistra, i prossimi a destra | **Sì, è la Cornice.** Diventa il cuore della home: la cornice resta ferma, il territorio ci passa dentro |
| `grid-shutter-page-transition` | Passaggio di pagina a righe di blocchi che si chiudono e si aprono in versi alterni | **Sì**, come otturatore tra home e pagina lavoro. Da portare in Astro senza `next-transition-router` |
| `ilcapoproduction-menu` | La pagina si rimpicciolisce, due tende si aprono dai lati, voci con foto che si svelano dal centro | **Sì** per il menu su telefono, chiaro e leggero. Una sola istanza di Lenis, non due |
| `discovermarket-sticky-cards` | Carte `sticky` in CSS; quelle sotto si rimpiccioliscono e lasciano vedere i bordi | **Sì**, affina i servizi: profondità più leggibile, meno codice dei pin |
| `fameestate-scroll-animation` | Quattro fasi in un pin: sfondo che si stringe, fessura che si apre, tre foto in cascata, sipario che si divide | **In parte**: solo il sipario che si divide, per uscire dalla cornice verso la frase |
| `voltlites-landing-page-reveal` | Caricamento a tessere che si riempiono, un segnaposto salta da tessera a tessera fino al logo | **Forse**: le tessere ricordano un'ortofoto, ma l'apertura con il marchio è più nostra. Teniamo quella |
| `yodezeen-scroll-animation` | Una carta sale e si gira in prospettiva finta (clip-path calcolato) fino a tutto schermo | **Dopo**: foto che si gira e mostra il rilievo, solo per la pagina Rilievi. In home è troppo concettuale |
| `michelangelus-animated-cards` | Carte su un grande arco che ruota, la prima si apre a quasi tutto schermo | **No**: angoli arrotondati, pin di dieci schermi, anima larghezza e altezza a ogni fotogramma |

### Portati nella Cornice (09-12-2026)

I quattro "Sì" sono nel lab, riscritti e non copiati: Lenis unico sul ticker di
GSAP, reduced motion con un percorso a parte, misure ricalcolate al resize.

- **Slider a scorrimento**: la sala è un pin. Tre lavori passano nella cornice
  (54% della larghezza, 3:2), l'immagine che entra arriva ingrandita e appena
  ruotata; i provini ai lati scorrono con lei. Dopo l'ultimo la cornice si apre
  a tutto schermo e sale la frase. Su telefono niente provini ai lati.
- **Otturatore** (`prove/otturatore.js`): 4 righe per 16 blocchi, versi alterni.
  Si chiude sui link `data-otturatore`, la pagina dopo parte chiusa e lo
  riapre. Demo: "Apri il progetto" porta a `prove/lavoro.html`, "Tutti i
  lavori" torna all'indice dei lavori senza rifare l'apertura col marchio.
- **Menu**: tende scure e poi chiare dai due lati, voci con foto che si apre
  dal centro e testo che entra da sinistra. Dal menu si salta alla sezione
  sotto la tenda chiusa, poi la tenda si riapre.
- **Servizi a mazzo**: carte `sticky`, quelle sotto si rimpiccioliscono, salgono
  e si spengono lasciando il bordo. Nessun pin. **Scartato il 10-12-2026**: il
  cliente non lo voleva, impianto troppo comune. Sostituito dal mirino (sotto).


### Secondo giro di sorgenti (10-12-2026)

Sei sorgenti chiesti al cliente dopo la ricerca su navigazione e piede,
estratti in `../codegrid/` (fuori dalla repo, mai committati). Portati in
Astro riscritti, non copiati: Lenis unico sul ticker, niente
`requestAnimationFrame` nostri, reduced motion con un percorso a parte.

| Sorgente | Dove è finito |
|---|---|
| `codegrid-lacrapulestudio-hover-animation` | `src/scripts/cornice.ts`: la foto entra in cornice aprendosi dal centro, curva `scatto`. Usata da pannello e settori |
| `cg-push-over-overlay-menu` | menu su telefono: il foglio scende e spinge giù la pagina, righe che calano dietro la maschera. Sostituisce le tende |
| `cg-karim-saab-scroll-animation` | Studio della home: provini che salgono davanti al titolo, poi la maschera si apre. La maschera è il marchio vero, non una forma qualsiasi |
| `codegrid-3d-parallax-footer` | piede: parallasse più forte e marchio che segue il puntatore. Niente Three.js né modello 3D: il marchio in SVG basta |
| `codegrid-sticky-cards-js` | mazzo dei servizi: le carte sotto si posano storte di 1.6 gradi. **Tolto il 10-12-2026** insieme al mazzo, vedi sotto |
| `codegrid-jeskojets-scroll-animation` | sala: quando la cornice si apre, il mirino corre agli angoli dello schermo, come passare attraverso la finestra |

### Servizi nel mirino (10-12-2026)

Il mazzo di carte non piaceva. Tre prove nel lab, sul fondo della home vera:
`prove/servizi-lamelle.html` (cinque strisce di foto, quella aperta passa da
un servizio all'altro), `prove/servizi-mirino.html` e
`prove/servizi-quinte.html` (una foto a tutto schermo per servizio, la
successiva sale come un sipario). **Scelta la B, il mirino.**

Il palco si ferma, al centro resta un mirino fisso. I nomi dei cinque servizi
gli scorrono dietro in grande, scuri sul fondo chiaro e bianchi dentro il
mirino, dove si vede la foto del servizio di turno che entra da destra. Sotto,
la didascalia (numero, famiglia, testo, voci, link) cambia con il nome.
Scorrimento agganciato a un servizio alla volta. Idea dal video CodegridPro
"Peeking Through a Camera Lens" (sito Oryzo, Site of the Day), riscritta senza
il sorgente: si può chiedere al cliente se serve rifinire il movimento.

In Astro: `src/components/home/Servizi.astro`, stili in `home.css`
(`.mirino-*`, `.voce-*`), modulo "servizi: il mirino" in
`src/scripts/home/home.ts`. Senza movimento la sezione è un elenco con foto.
La sezione passa da fondo scuro a fondo chiaro: la testata non va più in
modalità notte sopra i servizi, solo sopra il piede.

### Terzo giro: il racconto dei lavori (21-12-2026)

Dodici sorgenti nei download del cliente, estratti in `../codegrid/` (fuori
dalla repo, mai committati). Servivano a riempire la pagina di un lavoro.
Portati riscritti, con il gesto del sito (inquadrare) e le regole di sempre:
un orologio, reduced motion con un impaginato statico, niente trasformazioni
CSS sugli elementi che anima GSAP.

| Sorgente | Dove è finito |
|---|---|
| `inversa` (maschera che si stringe su una foto) | blocco **luogo**, `src/scripts/blocchi/luogo.ts`: la maschera è il passe-partout color carta col mirino, la finestra prende le proporzioni della foto |
| `two26` (timeline che si disegna) | era il blocco **volo**, tolto: prima la rotta a zig zag (21-12-2026), poi anche le tappe con le ore (22-12-2026), che un progetto medio non ha. Al suo posto il blocco **consegna**, `src/scripts/blocchi/consegna.ts`, che riusa la cornice dei settori (DESIGN.md, "Il racconto di un lavoro") |
| `prototypestudio` (colonna di foto con nome fisso) | blocco **sequenza**, `src/scripts/blocchi/sequenza.ts`, con lo scatto del mirino dei servizi in home |
| `next-accordion-frames` | galleria a **provini** e visore, `src/scripts/blocchi/provini.ts` |
| `doordennis` (rivelazione a strisce) | foto "larga" e "piena" del testo, `src/scripts/blocchi/strisce.ts` |

Scartati: `and2es` (slider 3D) e `glitchandgrit` (slider infinito) prendono la
rotella; `crency` (FAQ a bolle) e `absolute-cards` (carte ruotate) vanno
contro "righe con filo, mai carte"; `ethnocare` (carte ad arco) somiglia al
giro scartato; `nvg8` (icone nel testo) è decorazione; `smudge revealer`
vuole due foto allineate: torna buono per un futuro blocco "prima e dopo".


### Quarto giro: sei sorgenti in attesa (21-12-2026)

Arrivati il 21-12-2026, estratti in `../codegrid/` (fuori dalla repo). I
primi quattro sono **portati il 21-12-2026**, riscritti (dove sono finiti:
sotto la tabella e in DESIGN.md); gli ultimi due restano in sospeso.
Destinazione decisa:

| Sorgente | Dove va | Idea riscritta |
|---|---|---|
| `codegrid-chandebootcamp-scroll-animation` | fondo della pagina lavoro, al posto di `.l-prossimo` | una soglia color carta fissata con il titolo del prossimo lavoro; dal bordo basso salgono 4 cornici rettangolari (non cerchi: angoli vivi) con le proporzioni dello schermo, in toni dal vuoto all'inchiostro; dentro l'ultima si scopre la foto del prossimo lavoro, che sale e si ferma con il titolo bianco nello stesso punto. Conti come l'originale: `passo = max(vw*0.06875, 48)`, la vista sotto con `margin-top = distanza - H`, pin senza spaziatura, `clip-path: inset()` per fotogramma, strati con `scale` da un `quickSetter`. Ridotto: solo la vista ferma |
| `cg--hypnotic-gallery-gsap-flip` | indice `/lavori/` (`components/home/Lavori.astro` con `inHome={false}`) | scelta della vista Provini / Indice: con Flip le foto passano da griglia a miniature in riga (numero, titolo, servizio, luogo, anno), curva `scatto`, stagger piccolo; i filtri valgono in tutte e due |
| `codegrid-ingamana-scroll-animation` | Studio, dopo i numeri: "Luoghi" | righe di provini dei lavori (titolo e anno) che si allargano passando verso l'alto, come un volo radente. Con `scale` e `y` calcolati per riga, non con `width` come l'originale. Doppioni con `aria-hidden` e `tabindex=-1` |
| `codegrid-fameestate-scroll-animation` | Studio, "La differenza" | quattro tempi in un pin: foto spettacolare (`gommoni`) con "Un videomaker cerca la ripresa spettacolare."; una fessura di carta si apre dal centro; tre immagini dello stesso fiume entrano dal centro (`cava`, `fiume`, `restituzione`: foto, ortofoto, disegno); "Un architetto cerca quella che spiega il luogo." si divide in due metà che scoprono le due colonne. Ridotto: frase, tre immagini in riga, colonne |
| `codegrid-jeskojets-scroll-animation` | in sospeso | la cornice che si apre a tutto schermo è già il gesto di sala, sfera, piede e luogo: un quinto sarebbe ripetizione. Possibile apertura delle pagine servizio, quando si aprono |
| `cg-adaline-scroll-animation` | in sospeso | sequenza di fotogrammi su canvas mossa dallo scorrimento: serve un girato vero del cliente (Mux, fase 4, i fotogrammi dalle miniature di Mux) |

Portati il 21-12-2026:

| Sorgente | Dove è finito |
|---|---|
| `chandebootcamp` | `src/scripts/blocchi/dopo.ts`, fondo di `src/components/lavoro/Pagina.astro` (`.l-dopo-*` in `lavoro.css`). Le cornici con `scaleX`/`scaleY`, la foto con `inset()`. Dal 22-12-2026 senza pin e dal centro, non dal bordo basso |
| `hypnotic-gallery` | vista Provini/Indice in `src/components/home/Lavori.astro` (solo `inHome={false}`), modulo "lavori" di `src/scripts/home/home.ts`, `.provini.indice` in `home.css` |
| `fameestate` | "La differenza" in `src/components/studio/Pagina.astro`, `src/scripts/studio.ts`, `.p-dif-*` in `pagine.css`. Le tre immagini restano in riga invece di andare a tutto schermo: si legge che è lo stesso fiume |
| `ingamana` | "Luoghi" in `src/components/studio/Pagina.astro`, `src/scripts/studio.ts`, `.lg-*` in `pagine.css` |
