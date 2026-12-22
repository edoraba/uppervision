# DESIGN.md

Art direction di Uppervision. Viene dalla Cornice (storia in
[docs/CONCEPT.md](docs/CONCEPT.md), riferimenti in [docs/RICERCA.md](docs/RICERCA.md))
ed è scritta dopo averla costruita in Astro il 10-12-2026: descrive il sito
com'è, non come vorremmo che fosse. Chi cambia un token in
`src/styles/globale.css` aggiorna anche questo file.

## Brief

- **Chi**: Uppervision, Torino, dal 2010. Imaging e rilievo con droni guidati
  da architetti: riprese aeree, fotografia, fotogrammetria, laser scanner,
  ispezioni.
- **Per chi**: progettisti, imprese, enti, cantieri navali, agenzie
  immobiliari. Gente che compra una misura o un'immagine e vuole fidarsi di
  chi la prende.
- **Compito del sito**: far chiedere un preventivo. Prima mostrare i luoghi,
  poi dire cosa si consegna.
- **Lingua**: solo italiano.

## Concept Card

```
Idea:        Ogni luogo, inquadrato come lo inquadra un architetto.
Metaphor:    il mirino e il passe-partout: una cornice ferma, il territorio che ci passa dentro.
Signature:   la sala della home: tre lavori attraversano una cornice fissa con il mirino
             agli angoli, poi la cornice si apre a tutto schermo (slider a scorrimento,
             src/scripts/home/sala.ts).
Emotion:     calma e precisione; guardare dall'alto senza rumore.
Motion verb: inquadrare. Le cose entrano in cornice e si mettono a fuoco: clip che si apre,
             immagine che arriva un poco ingrandita e si assesta, mirino che si stringe.
Screenshot:  la cornice a metà passaggio, la casa nel verde che esce e il disegno nel campo
             che entra, tacche del mirino attorno.
```

Il marchio (il quarto d'anello ciano) è l'obiettivo: apre il sito nel
caricamento. Il piede chiude con l'ultima inquadratura: una foto che si apre
dal mirino a tutta larghezza.

## Palette

| Ruolo | Token | Hex | Uso |
|---|---|---|---|
| Fondo | `--fondo` | `#f4f3ef` | carta calda, mai bianco puro |
| Inchiostro | `--inchiostro` | `#141413` | testo, otturatore |
| Grigio | `--grigio` | `#6f6e69` | etichette, didascalie (AA sul fondo) |
| Filo | `--filo` | `#dcdad3` | righe e divisori |
| Vuoto | `--vuoto` | `#e7e5df` | fondo delle foto mentre caricano |
| Notte | `--notte` | `#141413` | menu su telefono, la sola parte scura |
| Ciano | `--ciano` | `#26b4e9` | il colore del marchio, usato quasi solo nel marchio e nella linea del metodo |
| Ghiaccio | `--ghiaccio` | `#b9e5f8` | selezione del testo |

Varianti scure: `--notte-2`, `--notte-filo`, `--notte-testo`, `--notte-grigio`.
Il colore lo portano le foto: l'interfaccia resta in due toni.

## Caratteri

- **Host Grotesk** (variabile 300-800, OFL, dal pacchetto
  `@fontsource-variable/host-grotesk`): tutto, 300 nei titoli e 400 nel
  testo. Mai bold. Scelta il 10-12-2026 tra nove coppie solo sans serif
  (`prove/caratteri.html`): il serif corsivo di prima è stato tolto.
- **L'accento** dentro un titolo, una o due parole (`<em>`), è la stessa
  famiglia e lo stesso peso con un tono più chiaro (il 60% del colore del
  testo: 4,66:1 sul fondo chiaro, AA anche nel testo piccolo; al 58% era
  4,35:1 e non bastava sotto i 24px). Sul fondo scuro alcuni accenti
  passano al ghiaccio. Mai un titolo intero accentato.
- Scala fluida in `globale.css`: `--t-ui` 13px per voci ed etichette,
  `--t-testo` 15-17px, poi `--t-m`, `--t-l`, `--t-xl`, `--t-xxl` fino a 136px.
- Tracking negativo che cresce con la misura (da -0.01em a -0.045em: Host è
  più largo di Switzer e non regge i -0.055em di prima), interlinea
  stretta nei titoli (0.98-1.1), 1.5 nel testo.
- Il maiuscolo si scrive maiuscolo, niente `text-transform`.

## Griglia e ritmo

- 12 colonne (`.griglia`), margine `--m` 16-32px, gutter `--g` 10-20px.
- Etichetta di sezione sempre nelle colonne 1-3, contenuto da 4 o 5 in poi:
  è la colonna "didascalia" che tiene insieme tutte le pagine.
- Ritmo variato: sala a tutto schermo, provini in griglia, servizi nel mirino,
  elenco con cornice fissa, il quaderno del metodo (foto ferma, fasi che
  scorrono), palco dello studio
  con la lente, piede che si apre a foto piena. Mai due sezioni di fila con lo stesso impianto.
  Nella pagina lavoro il prossimo lavoro a strati e il piede sono due foto
  piene di fila: la prima è un link e sale, la seconda si apre dal mirino.
- Forma: **angoli vivi ovunque**, raggio zero. L'unico tondo è il marchio.

## Composizione della home

```
SALA        [etich.]  [ ------ cornice 3:2 con mirino ------ ] [prov][prov]
            [frase ]  [ titolo lavoro              01 / 03   ]
LAVORI      [etich.]  Titolo grande con accento         [Tutti i lavori]
            filtri: Tutti 12  Rilievo e misura 4  Immagine e racconto 8
            [prov] [prov] [prov]  /  [prov] [prov] [prov] ...
SERVIZI     palco fermo: mirino al centro, i nomi dei servizi gli passano
            dietro (bianchi dentro, sulla foto); didascalia che cambia sotto
SETTORI     [etich.] riga, riga, riga, riga ...        [cornice sticky]
SFERA       palco fermo: titolo in alto, il panorama come pianeta piccolo
            nel mirino dei servizi; scorrendo il mirino si apre a tutto
            schermo e il pianeta si srotola nella vista normale. Poi dito,
            frecce o telefono. Nessun nome di luogo: solo come si usa
METODO      titolo centrato su 8 colonne
            01 ──── 02 ──── 03 ──── 04   (linea ciano che avanza)
            cosa consegniamo: per raccontare | per progettare
STUDIO      palco fissato: "Prima architetti, poi piloti." al centro,
            i provini salgono davanti, il marchio si apre come lente
            su una foto a tutto schermo, il manifesto si accende sopra
            2010 | Architetti | BLK360   ·  clienti in testo
PIEDE       foto a tutta larghezza nel mirino, didascalia del lavoro in alto
            Raccontateci il luogo da guardare.     [Chiedi un preventivo]
            (su fondo chiaro) mappa del sito in quattro colonne  ·  legale
```

## Pagine interne

Un solo impaginato, quello della pagina lavoro: percorso, titolo grande che
sale lettera per lettera, frase d'apertura, scheda dati a destra, foto a tutta
larghezza. Sotto, blocchi con l'etichetta nelle colonne 1-3 e il contenuto
dalla 4: righe con filo, mai carte.

```
SERVIZIO   [capo + foto] / cosa consegniamo (righe) / formati (solo rilievo)
           / come lavoriamo (4 fasi, numeri veri) / lavori (3 provini)
           / dove si usa (righe con freccia) / domande (details) / preventivo
           nel mirino / prossimo servizio
SETTORE    [capo + foto] / il punto (frase grande) / cosa serve (righe verso
           i servizi) / lavori del settore / preventivo / prossimo settore
INDICI     [capo] / elenco con cornice (lo stesso dei settori in home), per
           famiglia nei servizi. I lavori: provini con filtri e la scelta
           della vista, Provini o Indice
STUDIO     [capo + foto] / la differenza in quattro tempi + numeri veri /
           luoghi (campo di provini) / metodo / strumenti / clienti in
           tipografia / preventivo
CONTATTI   [capo] / modulo a sinistra (chip dei servizi, campi a filo,
           consenso, invio nel mirino) / recapiti fermi a destra
LEGALI     [capo] / indice fermo a sinistra che si accende / testo a misura
```

### Il racconto di un lavoro (21-12-2026)

Titolo e copertina aprono la pagina, il prossimo lavoro la chiude. Quello che
sta in mezzo è fatto di **sezioni che il cliente mette nell'ordine che vuole**
dalla dashboard, e che può nascondere o duplicare (22-12-2026): testo, foto,
numeri, luogo, consegna, sequenza, provini, scheda tecnica. Quindi nessuna
sezione può contare su quella prima o dopo: il ritmo verticale sta tutto in
`.c-fuori` (le sezioni da bordo a bordo), la prima non ha spazio sopra e
l'ultima non ne ha sotto. Il paragrafo d'attacco resta grande anche se gli si
mette davanti un blocco; "Il progetto" esce solo se la pagina apre col testo.
I titoli delle sezioni hanno tutti la stessa misura (300, `--t-l`).

Consiglio per chi compone, non un vincolo: mai due blocchi animati di fila,
tra uno e l'altro ci vuole testo o una foto.

```
LUOGO      palco fermo: la foto scende dal tutto schermo dentro una finestra
           con le sue proporzioni (colonne 5-12), il passe-partout color
           carta le si chiude attorno col mirino agli angoli; griglia, punti
           ciano con il nome, fasi una alla volta a sinistra. Sul telefono i
           punti hanno un numero e i nomi vanno in legenda.
CONSEGNA   (22-12-2026, al posto del volo con le ore) che cosa ha ricevuto
           il cliente: a sinistra una riga con filo per ogni cosa, nome
           grande (300, --t-xl), formato in inchiostro, a che cosa serve in
           grigio; a destra (colonne 7-12) una cornice 3:2 ferma col mirino
           attorno. La voce a metà schermo, o quella puntata, prende
           l'inchiostro e mette la sua foto in cornice (si apre dal centro,
           come nell'elenco dei settori); le altre sono grigie. Una voce
           senza foto lascia in cornice quella di prima; se nessuna ha la
           foto, le righe prendono tutta la larghezza. Niente didascalie.
           Sul telefono la foto sta sopra la sua voce.
SEQUENZA   palco fermo: le foto salgono in colonna dentro un mirino fisso
           al centro, numero grande in basso a sinistra, nomi in basso a
           destra; scatta una foto alla volta.
```

I **provini** sono la galleria, a strisce: tante strisce, una aperta
sotto il mirino. Le foto possono essere **quante si vuole** (fino a 40): finché
ci stanno si stringono le strisce chiuse, fino a 34px (14 sul telefono); oltre
si vede una finestra attorno a quella aperta, che scorre con lei. Con una foto
sola esce una foto larga. Una pagina può avere più gallerie, ognuna col suo
visore. Si apre al passaggio, al fuoco o col clic; quella aperta va a
tutto schermo nel visore (fondo notte, frecce, Esc). La striscia da aprire si
cerca nella disposizione d'arrivo sotto il puntatore, non nell'elemento che
ci passa sotto: mentre le strisce scorrono quello cambia da solo, e una
apriva l'altra. Sopra la pista solo "Provini" e il conto "01 / 05": niente
testo d'istruzioni e niente didascalia sotto la pista o nel visore (tolti il
21-12-2026, il testo alternativo resta sulle foto). Le foto "larga" e "piena"
del testo entrano a strisce verticali che si ritirano; negli esempi non hanno
didascalia, e il cliente la scrive solo se serve davvero.

In fondo alla pagina, il **prossimo lavoro** (`src/scripts/blocchi/dopo.ts`,
21-12-2026) è una soglia, non una riga con miniatura:

```
PROSSIMO   carta alta quanto lo schermo: "Prossimo lavoro", il titolo grande
           in basso a sinistra, servizio e luogo, "Apri il lavoro". Mentre
           sale, senza fermarsi (22-12-2026: niente pin), dal suo centro si
           aprono quattro cornici ad angoli vivi con le proporzioni dello
           schermo, una dentro l'altra (vuoto, filo, grigio, inchiostro);
           dentro l'ultima la foto del prossimo lavoro, che è intera quando
           la sezione arriva in cima, col titolo bianco dove stava quello
           scuro. Tutta la sezione è il link.
```

Una variabile sola, il progresso tra `top 58%` e `top top`: le cornici con
`scaleX` e `scaleY`, la foto con un `clip-path: inset()` calcolato per
fotogramma, tutto dal centro. Sul telefono le cornici sono strette e alte,
come una porta che si apre. Servizi e settori
tengono il loro "prossimo" a riga (`.l-prossimo`).

Senza movimento ogni blocco ha il suo impaginato statico (foto intera con
punti e fasi sotto, le voci della consegna con la foto accanto, foto in colonna col nome, provini in
griglia, la foto del prossimo lavoro con il titolo). Sorgenti: fondo di
[docs/CONCEPT.md](docs/CONCEPT.md).

I blocchi li compone il cliente dalla dashboard, su lavori di ogni tipo: un
blocco nuovo deve reggere con quello che un lavoro medio ha già (foto, che
cosa si è visto, che cosa si è consegnato). Gli orari di una giornata non lo
sono: per questo il volo è stato tolto.

### L'indice dei lavori (21-12-2026)

`/lavori/` ha la scelta della vista accanto ai filtri: **Provini** (la
griglia della home) o **Indice**, una riga con filo per lavoro: numero, foto
piccola, titolo, servizio, luogo, anno. Le foto passano da una vista
all'altra con Flip (curva `scatto`, stagger 20ms, `scale` e non larghezza,
perché le foto restano 4:3), i testi si spengono e si riaccendono al loro
posto nuovo. I filtri valgono in tutte e due. La scelta resta per la sessione
(`sessionStorage`), così tornando da un lavoro si ritrova la stessa vista.
Nell'Indice il passaggio del puntatore fa scivolare il titolo di 10px e
spegne le altre righe, come negli elenchi. Senza JS la scelta non compare e
resta la griglia; con reduced motion la vista cambia senza Flip. Sul telefono
la riga è foto, titolo e numero, sotto servizio, luogo e anno.

### Lo Studio (21-12-2026)

```
DIFFERENZA palco fermo in quattro tempi (src/scripts/studio.ts):
           1. i gommoni a tutto schermo, la foto si assesta, sopra in bianco
              "Un videomaker cerca la ripresa spettacolare."
           2. una fessura di carta: riga verticale al centro, poi tutto
           3. lo stesso fiume tre volte, in riga: la foto, l'ortofoto, il
              disegno (cava, fiumeOrto, restituzione); ognuna si apre dal
              suo centro, in cascata
           4. "Un architetto cerca quella che spiega il luogo." si apre dal
              centro sopra le tre, poi si divide in due metà che escono ai
              lati e scoprono etichetta e due colonne
           poi i numeri, a scorrimento normale
LUOGHI     etichetta, frase, "Tutti i lavori"; sotto un campo di provini
           dei lavori (foto, titolo, anno) in cinque righe da bordo a
           bordo: entrano piccole dal basso e si allargano salendo, come
           in un volo radente
```

- **La differenza**: senza movimento è frase, tre immagini in riga con la
  didascalia, colonne, numeri. Con il movimento il palco è a strati con
  `z-index` (colonne sotto, poi foto, prima frase, fessura, tre immagini,
  seconda frase divisa). La metà destra della frase è una copia muta.
- **I luoghi**: ogni riga ha `scale` e `y` calcolate dall'alto in basso,
  così quella sotto parte dove finisce quella sopra; il campo è alto quanto
  le righe tutte aperte, e quando il suo bordo basso entra nello schermo lo
  sono già (niente vuoto in fondo). La scala d'ingresso e d'arrivo sta in
  CSS (`--s0`, `--s1`: 1.15 e 3.2, sul telefono 2.2 e 4.6), testi e spazi
  sono divisi per `--s0` perché all'ingresso abbiano la misura giusta. Le tre
  caselle centrali di ogni riga tengono i lavori veri, una volta sola e come
  link; gli altri sono doppioni con `aria-hidden` e `tabindex=-1`. Senza
  movimento resta una griglia dei soli lavori veri, tre per riga. Esce solo
  con almeno quattro lavori.
- Il modulo dello Studio si importa **prima** di `lavoro.ts`: i suoi due
  palchi devono nascere prima dei trigger che stanno sotto.

## Panorama sferico

Il drone fermo in quota fotografa in ogni direzione: l'app DJI ne fa una foto
equirettangolare 2:1 ("Sfera"). Il sito la mostra con un visore WebGL senza
librerie (`src/scripts/sfera/visore.ts`): un triangolo a tutto schermo e uno
shader che per ogni pixel calcola la direzione di sguardo.

- **In home** (`src/components/home/Sfera.astro`, tra Settori e Metodo): la
  sequenza sta in una variabile sola, il progresso sul palco fermo. Il
  pianeta piccolo (proiezione stereografica guardando giù) sta nel mirino
  dei servizi, poi il mirino si apre a tutto schermo e il pianeta si
  srotola. È il gesto del sito, inquadrare, fatto con la sfera. Le quattro
  tacche viaggiano con gli angoli della foto che si apre, e scorrendo il
  drone gira un poco su se stesso: la sequenza finisce su una vista diversa
  da quella da cui parte. Il palco dura 1,9 schermi; a metà arrivano i
  comandi e il link al servizio (Riprese aeree e video).
- **Comandi**: trascinare, frecce da tastiera e due pulsanti freccia
  (solo con il puntatore), e su telefono il giroscopio
  dopo un tocco su "Muovete il telefono" (iOS chiede il permesso). Tutti
  sommano passi allo sguardo, nessuno lo riscrive: così non scattano. La
  direzione del telefono si calcola dalla rotazione completa, non dalla
  sola bussola (che salta con il telefono dritto).
- **Niente testo sul luogo**: né nome né autore. La sezione è già quella
  che resterà con le foto del cliente; il panorama di prova è CC0 e non
  chiede il credito. Con più panorami compare la scelta.
- **Immagini**: webp in `public/sfere/`, 3072 px per gli schermi larghi
  (circa 550 KB), 2048 per i telefoni (circa 280 KB), una fascia
  dell'orizzonte per chi non ha WebGL. Si scaricano solo quando la
  sezione si avvicina.
- **Senza movimento** è un riquadro 21:9 (4:5 su telefono) con il visore già
  aperto; senza WebGL o senza JS resta la fascia dell'orizzonte come foto.
- In verticale l'angolo di vista si stringe (vale sul lato corto) e lo
  sguardo scende un po': se no si vedono quasi 120 gradi e i bordi si
  stirano. Il pianeta piccolo invece si allarga, per riempire il mirino
  alto e stretto. Lo sguardo verso il basso si ferma prima del nadir, che
  sotto il drone è spesso ritoccato o vuoto.
- Il fuoco da tastiera sulla foto è una cornice in due toni, bianca con un
  filo scuro, leggibile sul cielo e sul verde.

## Icone

Solo SVG veri dalla libreria **Lucide** (`lucide-static`, licenza ISC),
attraverso `src/components/Icona.astro`. Mai caratteri di testo (→, +, ×) né
disegni fatti in CSS. Il tratto è sempre di 1px a ogni misura, come i fili
del sito; la misura la dà la classe di chi la usa (`.freccia`, `.piu`,
`.segno`). Il più che si apre diventa meno ruotando la sua barra verticale.
Per aggiungerne una si importa in `Icona.astro` (elenco su lucide.dev).
Fanno eccezione solo il marchio e i segni che si trasformano in movimento,
come le linee del menu che diventano la croce di Chiudi.

## Navigazione

Decisa dopo la ricerca del 10-12-2026 (sintesi in [docs/RICERCA.md](docs/RICERCA.md)).

- **Testata**: marchio, quattro voci (Lavori con il numero in apice, Servizi
  e Settori che aprono il pannello, Studio), a destra "Chiedi un preventivo".
  Trasparente sulla sala, si riempie di fondo velato appena si scende, si
  ritira scendendo e torna risalendo. La pagina corrente ha un filo sotto.
- **Pannello di Servizi e Settori**: un foglio solo, tre colonne (Rilievo e
  misura, Immagine e racconto, Settori) e a destra una cornice con mirino
  che cambia foto sulla voce sotto il puntatore: la foto nuova si apre dal
  centro (curva `scatto`) e quella di prima si spegne sotto. Si apre al passaggio (90ms
  di intenzione) o al clic, si chiude con Esc, uscendo, cliccando il velo.
  Da tastiera il fuoco entra nella prima voce. Niente mega menu con una foto
  per voce: una cornice sola, coerente con la sala.
- **Telefono**: "Menu" fa scendere il foglio dall'alto e spinge giù la
  pagina (curva `spinta`); le righe calano dietro una maschera, le foto
  delle voci si aprono dal centro. Se una sezione è fissata (pin) la pagina
  resta ferma e il foglio le scende sopra. Servizi e Settori a fisarmonica,
  in fondo mail, telefono e social. Fuoco intrappolato, Esc chiude.
- **Piede: l'ultima inquadratura** (scelto il 10-12-2026 tra tre prove,
  `prove/piede-a.html`; scartati l'indice e la firma col nome a tutta
  larghezza). La foto di un lavoro (oggi la laguna) parte nella cornice del
  mirino e, scorrendo, si apre fino a riempire il riquadro: clip, foto che si
  assesta da 1.35, tacche che vanno agli angoli. Dentro, su due veli scuri,
  la didascalia che porta al lavoro, la frase d'invito che cambia per pagina
  (`invito` di `Base`), il preventivo come bottone bianco e la mail. Sotto,
  su fondo chiaro, la mappa del sito con la stessa tassonomia del pannello,
  recapiti, social e riga legale. Niente più sipario scuro né marchio
  disegnato.
- **I testi sopra una foto che si apre entrano solo a foto aperta** e se ne
  vanno prima che si richiuda: il bordo del clip non deve mai tagliare le
  lettere. Le maschere delle righe (SplitText `mask: 'lines'`) sono più alte
  della riga di 0.14em sopra e sotto, con margine negativo uguale: con
  l'interlinea stretta dei titoli tagliavano gambe e accenti.
- **Nomi di classe**: il prefisso `p-` è condiviso da pannello (`.p-foto`),
  pagine legali (`.p-legale`) e piede. Prima di aggiungerne uno, cercarlo in
  tutto `src/`: due collisioni hanno rotto il piede (la foto usciva dal
  riquadro, la riga legale aveva 90px in più). Lo stesso per `.recapiti`, che è
  anche la colonna della pagina Contatti: nel piede si chiama `.p-recapiti`.
- **Testata sempre chiara**: quando ricompare ha sempre il fondo chiaro,
  sopra qualunque sezione. Il passaggio a fondo scuro sulle sezioni
  `data-notte` è stato tolto il 10-12-2026: a volte restava acceso in mezzo
  alla pagina e la testata ricompariva scura.

## Movimento

- Un orologio: Lenis sul ticker di GSAP. Niente `requestAnimationFrame` né
  listener di scroll nostri.
- Curve: `--dolce` (`expo.out`) per entrate e assestamenti, `--netta`
  (`power3.inOut`) per l'otturatore, `scatto` (parte di colpo, si posa
  piano) per le foto che entrano in cornice, `spinta` per il menu. Grandi cose lente (0.8-1.2s),
  piccole veloci (0.4-0.6s), stagger 30-80ms.
- Trattamenti per ruolo, uno ciascuno:
  - voci della testata e azioni testuali: lettere che rotolano (`.rotola`) o
    sottolineatura che si ritira (`.vedi`);
  - frecce: avanzano di 5px;
  - foto di lavoro: il clip si apre, la foto si assesta da 1.18 a 1;
    nelle cornici (pannello, settori) si apre dal centro, da 1.25 a 1;
  - elenchi (pannello, settori): le altre voci si spengono, quella attiva
    scivola di 10px.
- Continuità: caricamento con il marchio solo alla prima visita della home;
  tra le pagine l'**otturatore** (4 righe per 16 lamelle, versi alterni) si
  chiude e si riapre; la pagina nuova entra quando l'otturatore si apre.
- **Secondo atto**: nello Studio il marchio diventa una maschera (i sei
  pezzi più il foro pieno) e si apre come una lente fino a riempire lo
  schermo. È lo stesso gesto del caricamento, ripreso a metà pagina.
- **A riposo** la pagina è quasi ferma per scelta: la vita sta nella sala,
  negli hover e nello scorrimento. L'unica cosa che si muove da sola è la
  sfera, che gira piano come un drone in hovering (mai con il giroscopio
  acceso, mai con reduced motion). Niente oscillazioni decorative.
- Reduced motion: niente scroll morbido, niente scrub, niente caricamento,
  niente otturatore; tutto visibile e statico.
- **Trappole trovate il 21-12-2026**: `gsap.quickSetter(el, 'scale')` non
  fa niente, servono `scaleX` e `scaleY`; uno strato `position: absolute`
  dentro una griglia con una `grid-column` prende quell'area come riquadro
  (va azzerata con `grid-area: auto`); un elemento fissato con il pin non
  deve avere margini negativi, perché il pin li sposta sul pin-spacer e
  sbaglia la larghezza (lo Studio rimette il margine in due colonne laterali
  della sezione), e il pin-spacer dentro un `.p-blocco` va riportato a
  `grid-column: 1 / -1`.
- **Mai `gsap.to(el, { clipPath })` da un ritaglio già impostato** (trovato
  il 21-12-2026, era il "rettangolo bianco" dello Studio e il disordine dei
  provini): il browser accorcia `inset(50% 50% 50% 50%)` in `inset(50%)` e
  `inset(0px 9px 0px 9px)` in `inset(0px 9px)`, GSAP parte da lì e i numeri
  che mancano valgono 0, così il ritaglio scappa verso un angolo. Vanno bene
  `fromTo` con le due stringhe intere, oppure `ritaglio()` di
  `src/scripts/motore.ts`, che anima quattro numeri. In uno scrub con
  `invalidateOnRefresh` nemmeno quello: il ritaglio si calcola
  dall'avanzamento e si scrive a ogni passo (`src/scripts/studio.ts`, come
  `dopo.ts`). Due metà che si toccano si sovrappongono di un filo (49.9%),
  se no su una larghezza dispari resta una riga.

## Cose da non fare

Emerse dalla ricerca e dai giri scartati: orologio dal vivo nella testata,
parentesi quadre `[ WORK ]`, contatori che salgono, muro di loghi clienti,
mega menu con una foto per voce, estetica da prodotto tecnologico con il
drone in primo piano, numerazioni decorative dove non c'è una sequenza
(il metodo è una sequenza vera, i servizi no), caratteri pesanti.

## Contenuti segnaposto

Da confermare o sostituire con il cliente (docs/CMS.md, "Contenuti di
partenza"): i dodici lavori in `src/dati/catalogo.ts` e `racconti.ts`, i tre settori nuovi, i testi del
metodo, l'elenco clienti dello Studio, le credenziali (ENAC, Ordine degli
architetti) e le foto, che arrivano ancora dal CDN di Wix. In
`src/dati/pagine.ts`: consegne, fasi, formati e domande dei servizi, problema
e tecniche dei settori, strumenti dello Studio.
