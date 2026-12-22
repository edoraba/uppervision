# Mini CMS

Il progetto del pannello con cui Uppervision aggiorna da sola testi, foto,
video e lavori. Scritto il 10-12-2026. **Le cinque decisioni sono prese**
(stesso giorno, in fondo): video su Mux, Cloudflare e R2 di Redergo, un solo
account, squadra in Studio, produzione su hetzner4.

Parte da tre cose già decise:

- la strada A di [ARCHITETTURA.md](ARCHITETTURA.md): un CMS nostro, dentro
  questo progetto Astro;
- il regime pagina per pagina di [PAGINE.md](PAGINE.md): chi è nel CMS
  diventa "su richiesta, in cache";
- lo strato unico `src/lib/contenuti/`: le pagine leggono solo da lì, quindi
  con il CMS cambiano quelle funzioni e non le pagine.

## In una riga

Il cliente cambia **contenuti dentro forme decise**: aggiunge e ordina i
lavori, riscrive i testi di servizi, settori, metodo e studio, carica foto,
video e panorami. Non cambia la forma: niente costruttore di pagine, niente
nuovi servizi o settori dal pannello (sono struttura, con indirizzi e menu).

## Da dove si parte: ecole-universitaire

`ecole-universitaire` ha già in produzione lo stesso impianto: Astro statico
più adapter Node, pannello in `/admin/`, Postgres con Drizzle, media su R2.
Letto il 10-12-2026, si porta così.

**Si porta quasi com'è**

| Pezzo | Cosa fa | Dove sta in ecole |
|---|---|---|
| Campi | descrittori dei campi, da cui escono lo schema Zod e il modulo | `src/lib/cms/campi.ts`, `Campo.astro` |
| Registro delle collezioni | ogni tipo dichiara campi, colonne, ordinamento e indirizzo pubblico | `src/lib/cms/collezioni.ts` (la forma, non le voci) |
| Deposito unico | l'unica via per scrivere: valida, ripulisce, salva revisione e registro | `src/lib/cms/deposito.ts` |
| Accesso | password (scrypt), sessioni con token in hash, blocco dopo 5 errori; il secondo fattore TOTP qui resta spento | `src/lib/auth/*`, `origine.ts`, middleware |
| Media | caricamento, tipo letto dai byte, varianti AVIF e WebP con sharp, archivio su disco o R2 | `src/lib/media/*`, `/file/[...chiave]` |
| Impostazioni | gruppi chiave e valore per i dati unici (anagrafica, recapiti) | `impostazioni.ts` |
| Backup | esportazione cifrata (AES-256-GCM) su R2, ripristino in una transazione | `src/lib/backup/*` |
| Pagine pubbliche | `Cache-Control` per le pagine su richiesta, anteprima delle bozze | `src/lib/pubblico.ts` |

Il pannello è fatto di moduli HTML con POST e redirect, più qualche isola
React solo sotto `/admin/`. Il sito pubblico resta senza React.

**Si corregge passando** (punti fragili trovati in ecole):

- `salva()`, `cambiaStato()` e `ripristina()` scrivono in più passi: qui
  vanno in **una transazione**, e lo slug unico si protegge con un vincolo
  del database, non solo con un controllo prima di scrivere.
- **Svuotare la cache non c'è**: in ecole i documenti lo promettono ma nessun
  codice chiama Cloudflare. Qui si scrive (vedi "Pubblicare").
- Il controllo "questa foto è ancora usata?" cerca solo in due posti: qui
  ogni riferimento a un media passa da una tabella di collegamenti, così
  l'uso si conta con una query vera.
- I permessi stanno sparsi nelle pagine: qui non servono, c'è un solo
  account (vedi "Accesso").
- Il blocco dei tentativi è solo per account: si aggiunge quello per IP.
- La chiusura del database su SIGTERM non è agganciata: si aggancia.
- Il testo lungo è salvato in due formati: qui uno solo, HTML pulito.
- Non si porta niente di importazione da WordPress, redirect e cancello.

## Cosa si modifica dal pannello

Ogni voce dice da dove arriva oggi (`src/dati/`) e cosa diventa.

### Lavori (collezione, il cuore del CMS)

Quelli con cui si parte: `catalogo.ts` e `racconti.ts` ("Contenuti di partenza").

| Campo | Tipo | Note |
|---|---|---|
| Titolo, slug | testo | lo slug si propone dal titolo, unico |
| Servizio, settore | scelta tra i 5 servizi e i 6 settori | decide filtri e collegamenti |
| Luogo, anno | testo, numero | il luogo compare nelle didascalie |
| Cliente | testo, più "si può citare" | senza il sì del cliente il nome non esce mai (PAGINE.md) |
| Copertina | media | con punto di fuoco (sotto) |
| Galleria | sezione "provini" del testo | da una a quaranta foto, ordinabile, anche più d'una |
| Video | video dal provider | facoltativo, con anteprima in loop |
| Il progetto | testo lungo | editor nostro su Tiptap (fase 2): titoletti, rilievo e accento, link, elenchi, citazione con fonte, separatore, foto dalla libreria, numeri in evidenza |
| Scheda tecnica | sezione "scheda" del testo | voci libere: quota di volo, superficie, punti rilevati, strumenti |
| In apertura | posizione 1, 2 o 3 | una posizione per lavoro; quelle libere le prendono i primi dell'indice (regola della cornice: al massimo tre) |
| Stato | bozza, pubblicato, archiviato | archiviato esce dal sito ma resta nel pannello |

L'ordine dell'indice si decide trascinando, oppure resta per anno.

### Servizi e settori (testi di una struttura fissa)

Oggi `SERVIZI`, `SETTORI` in `catalogo.ts` e `PAGINE_SERVIZI`,
`PAGINE_SETTORI` in `pagine.ts`. Sono **cinque servizi e sei settori, sempre
quelli**: il pannello li elenca ma non li crea né li cancella, perché hanno
indirizzi, posto nel menu e redirect (ALBERATURA.md). Si modificano:

- titolo e accento, frase breve, descrizione, foto;
- per i servizi: apertura, consegne, le quattro fasi, formati, settori in cui
  si usa, domande frequenti;
- per i settori: il punto, cosa serve e perché;
- titolo e descrizione per i motori di ricerca.

Se un giorno serve un settore nuovo, lo aggiungiamo noi nel codice.

### Dati unici (impostazioni)

| Gruppo | Oggi | Campi |
|---|---|---|
| Studio | `STUDIO` in `studio.ts` | anagrafica, P. IVA, sede, telefoni, email, social |
| Credenziali | non c'è | autorizzazioni ENAC, iscrizione all'Ordine (servono al piede e a Studio) |
| Metodo | `METODO` in `pagine.ts` | quattro fasi (titolo, testo, dato, foto), consegne |
| Strumenti | `STRUMENTI` in `pagine.ts` | droni e scanner (nome, a cosa serve) |
| Clienti citabili | `CLIENTI` in `studio.ts` | solo nomi con il permesso scritto |

### Squadra (collezione)

Decisa il 10-12-2026: la squadra va in Studio. Ogni persona ha nome, ruolo
(architetto, pilota SAPR, o tutti e due), una riga su di sé, foto con punto
di fuoco, ordine e stato. Le credenziali personali (attestato di pilota,
iscrizione all'Ordine) sono campi facoltativi: si mostrano solo se compilati.
La sezione in pagina Studio è da disegnare, con prove nel lab come per le
altre sezioni. Le persone della squadra sono **solo contenuto**: nessuna ha
un accesso suo al pannello (vedi "Accesso").

Anche il resto di Studio è dinamico: testo di presentazione, strumenti,
credenziali e clienti citabili si cambiano dal pannello.

### Panorami sferici

Oggi `SFERE` in `sfere.ts`, con un segnaposto CC0. Il cliente carica il JPG
equirettangolare come lo esporta l'app DJI e sceglie dove guarda la vista
all'inizio, trascinando un'anteprima. Al caricamento il server controlla il
rapporto 2:1 e genera le tre misure che il visore usa già (3072, 2048 e la
fascia d'anteprima). Più di un panorama fa comparire la scelta in home.

### Cosa resta nel codice

Struttura, layout, movimento, navigazione, privacy e cookie (testi da far
validare a chi segue la protezione dei dati: un errore lì è un rischio
legale, non un refuso), 404 e 500.

## Media

- **Archivio**: bucket R2 privato **sull'account Cloudflare di Redergo**
  (lo stesso della zona `redergo.net`): `uppervision-media` per la
  produzione e `uppervision-media-dev` per lo staging, creati il 10-12-2026
  in Europa occidentale, senza indirizzo pubblico `r2.dev`. Su entrambi due
  regole: i caricamenti interrotti si cancellano dopo un giorno, i backup
  sotto `backup/` dopo 30 giorni. I file escono dal sito da `/file/...`
  con cache di un anno (i nomi contengono l'impronta del file, quindi non
  cambiano mai), e Cloudflare davanti li tiene vicini al visitatore.
- **Leggero per scelta** (deciso il 10-12-2026, l'account è nostro; rivisto il
  22-12-2026): massimo 20 MB in ingresso, e di ogni foto resta circa 1 MB in
  tutto. L'originale non si conserva: ne resta un WebP da 2400 px sul lato
  lungo, senza metadati. Se è molto dettagliato (prati, boschi, mare) e supera
  i 600 KB, la qualità scende di uno o due gradini. I video non toccano mai R2 (vanno su Mux). Il
  pannello mostra lo spazio usato e avvisa sopra gli 8 GB, sotto la soglia
  gratuita di R2 (10 GB, da riverificare). Le foto non più usate da nessun
  contenuto si trovano con il filtro "Non usate" e si eliminano dalla scheda.
- **Varianti**: solo WebP, a 480, 800, 1200 e 1600 px più la foto da 2400,
  generate al caricamento. Fino al 22-12-2026 si tenevano anche un JPEG da
  3200 px e le copie AVIF, che il sito non usava: 2,3 MB per foto. Quelle
  caricate prima si rifanno dalla pagina Foto con "Alleggerisci"
  (`alleggerisciFoto` in `src/lib/server/media/deposito.ts`): compare finché
  ne resta una, cancella i file in più e non si torna indietro. Gli indirizzi
  tolti rispondono con la foto nuova (`servi.ts`), per le pagine in cache. Ecole si ferma a 1600: qui servono le foto a tutto schermo
  dell'apertura e del piede.
- **Punto di fuoco** (ecole non ce l'ha): un clic sulla foto dice cosa non
  va tagliato. La cornice della home e le pagine lavoro tagliano diverso su
  telefono e su schermo largo, e oggi il taglio è sempre al centro.
- **Testo alternativo** obbligatorio per pubblicare un lavoro: senza, il
  pannello lo segnala e non pubblica.
- **Stessa forma di oggi**: `sorgenti()` e `misure()` di `src/dati/foto.ts`
  restituiranno gli indirizzi di R2 invece di quelli Wix. I componenti non
  cambiano, e la CSP perde `static.wixstatic.com`.
- **Dalle foto Wix**: quando il cliente manda gli originali, uno script li
  carica tutti in una volta e collega le chiavi di oggi ai nuovi media.

## Video

Il materiale principale di Uppervision. Le regole stanno in ARCHITETTURA.md
(streaming adattivo, anteprime in loop leggere, 4K solo su richiesta). Nel
pannello:

- il file va **direttamente dal browser al provider** con un indirizzo di
  caricamento firmato: un 4K da diversi GB non passa dal nostro server;
- il provider avvisa quando la codifica è pronta (webhook), e il video
  diventa usabile;
- noi salviamo solo l'identificativo, il poster e la durata;
- l'anteprima in loop è un ritaglio di 6-12 secondi chiesto al provider.

Provider: **Mux** (deciso il 10-12-2026). Ha un piano gratuito senza carta
(fino a 10 video, 100.000 minuti visti al mese, secondo le fonti consultate:
da riverificare su mux.com prima di collegarlo), il caricamento diretto e gli
avvisi a codifica finita sono nelle sue API, e il lettore `mux-player` è un
componente web pronto, da caricare solo dove c'è un video. Bunny costa poco
ma non ha un piano gratuito. Oltre i 10 video si passa a consumo: per
Uppervision pochi euro al mese. Quando si collega, la CSP si apre ai domini
di Mux (stream, immagini, statistiche), e solo a quelli.

## Pubblicare

1. Il cliente salva in bozza e guarda l'**anteprima** (la pagina vera, con
   la bozza, visibile solo a chi è entrato nel pannello).
2. Pubblica: il deposito scrive tutto in una transazione.
3. Il server calcola **quali indirizzi cambiano** e chiede a Cloudflare di
   svuotare solo quelli. Esempio: un lavoro tocca la sua pagina, l'indice
   lavori, la home, gli indici e le pagine del suo servizio e del suo
   settore, la sitemap.
4. In pochi secondi la modifica è online, senza build.

Le pagine nel CMS diventano `prerender = false` con
`Cache-Control: public, max-age=0, s-maxage=86400, stale-while-revalidate=604800`.
La cache lunga si può tenere perché lo svuotamento è mirato. Se la chiamata a
Cloudflare fallisce, il pannello lo dice e la riprova; nel caso peggiore la
pagina si aggiorna entro un giorno.

La prova del confine resta: `pnpm build` gira senza database (la connessione
si apre solo alla prima richiesta), e senza segreti.

## Accesso

Deciso il 10-12-2026: **un solo account**, con **email e password**. Chi
le ha entra; non ci sono ruoli, gestione utenti né accessi per persona.

- Il primo accesso si crea da variabili d'ambiente (`ADMIN_EMAIL`,
  `ADMIN_PASSWORD`), solo se la tabella è vuota. Dal pannello si cambiano
  email e password.
- Password dimenticata: niente invio per email nella fase 1, la reimposta
  Redergo dal server con un comando. Se serve, si aggiunge dopo con Resend.
- Password in hash scrypt, sessione di 8 ore in cookie HttpOnly, Secure e
  SameSite=Strict, blocco crescente dopo 5 errori per account **e per IP**.
- Niente secondo fattore: si può accendere dopo, il codice di ecole lo ha.
- Le operazioni pericolose (backup, ripristino, eliminare) chiedono di
  riscrivere la password.
- Ogni modifica finisce nel registro (quando, quali campi) e le ultime 12
  versioni di ogni contenuto si possono ripristinare.

## Infrastruttura

- **Produzione su hetzner4** (deciso il 10-12-2026), staging resta su
  hetzner3. Postgres 17 in un container accanto al sito, su una rete
  interna senza porte verso l'esterno, con il suo volume.
- Migrazioni Drizzle applicate all'avvio del container, prima del server.
- Backup automatico ogni giorno, cifrato, su R2; ne restano 30.
- Variabili nuove (in Envergo e nell'environment GitHub): `DATABASE_URL`,
  `SESSION_SECRET`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` (solo per il primo
  avvio), `R2_*`, `BACKUP_KEY`, `CF_ZONE_ID` e `CF_API_TOKEN` (con il solo
  permesso di svuotare la cache), `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET` e
  `MUX_WEBHOOK_SECRET`.
- Lo staging ha il suo database, separato da quello di produzione.

## Fasi

| Fase | Cosa | Quando è finita |
|---|---|---|
| 1. Base | database, accesso, media su R2, registro, backup | si entra nel pannello e si carica una foto |
| 2. Lavori | collezione lavori, anteprima, pubblicare con lo svuotamento della cache, script dalle foto Wix | il cliente pubblica un lavoro vero |
| 3. Testi e squadra | servizi, settori, impostazioni, metodo, strumenti, clienti, squadra (con la sua sezione in Studio) | ogni testo si cambia dal pannello |
| 4. Video e panorami | provider video, caricamento diretto, panorami sferici | un video e uno sferico del cliente in home |
| 5. Collaudo | test del deposito e dei permessi, prova di ripristino del backup, giro con il cliente | il cliente lavora da solo per una settimana |

Le fasi 1 e 2 bastano per andare online con i lavori veri; 3 e 4 possono
seguire. Il lavoro grosso è il pannello: la base di ecole ne toglie la parte
più delicata (accesso, media, backup).

## Decisioni prese (10-12-2026)

1. **Video su Mux**, piano gratuito finché bastano 10 video. Scelto per
   costo, qualità delle API e facilità di collegamento.
2. **Cloudflare e R2 di Redergo**, con contenuti leggeri: originali ridotti
   al caricamento, video fuori da R2, avviso sopra gli 8 GB.
3. **Un solo account**, email e password, senza ruoli. La squadra è
   contenuto, non ha accessi.
4. **Squadra in Studio**: diventa una collezione, la sezione è da disegnare.
5. **Produzione su hetzner4**, con il suo Postgres. Staging su hetzner3.

Fatto il 10-12-2026: i due bucket R2 (vedi "Media").

Resta da fare, all'inizio della fase 1:

- **Token R2** (permesso "Workers R2 Storage Bucket Item Write", solo sui
  due bucket): da creare quando c'è il codice che li usa, e da mettere
  subito in Envergo e nell'environment GitHub, mai in un file.
- **Token per svuotare la cache** (permesso "Cache Purge", solo sulla zona):
  per lo staging sulla zona `redergo.net`; per la produzione quando il
  dominio sarà su Cloudflare (oggi `uppervision.it` non c'è).
- Verificare su mux.com i limiti del piano gratuito e creare l'account Mux.

## Stato della fase 1 (10-12-2026)

Fatta e provata in locale, anche nell'immagine Docker (26 prove in
`.jury/pannello.mjs`, fuori dalla repo): accesso, foto, backup e ripristino,
account, protezioni.

- **Codice**: `src/lib/server/` (env, db, auth, media, backup, registro),
  pagine in `src/pages/admin/`, foto da `src/pages/file/`, schema in
  `src/lib/server/db/schema.ts`, migrazioni in `drizzle/`.
- **Pannello**: Riepilogo, Foto (fino a 5 per volta, scheda con testo
  alternativo, didascalia, punto di fuoco con un clic e tre prove di
  taglio), Backup (a mano, scarica, ripristina con la password), Registro,
  Account.
- **Scelte diverse dal progetto, e perché**:
  - AVIF a sforzo 2 e non 4: cinque volte più veloce per il 5% di peso in
    più, per stare lontani dai 100 secondi di Cloudflare;
  - `/file/` ha una rotta per formato (`[...chiave].avif.ts` e sorelle):
    con `trailingSlash: 'always'` una rotta unica rispondeva 404 a ogni foto;
  - l'IP per il blocco si legge da `CF-Connecting-IP` e `X-Forwarded-For`:
    dietro Traefik la connessione arriva da Traefik per tutti;
  - il controllo d'origine di Astro è spento, lo fa il middleware (come in
    ecole): dietro Traefik Astro vede http e il browser dice https.
- **Staging**: `deploy/database.sh` avvia Postgres 17 su una rete interna
  quando `app.env` ha `DATABASE_URL`. I segreti (database, sessione, backup,
  account) sono in Envergo `staging` e nell'environment GitHub `staging`,
  generati senza passare dalla chat. L'email dell'account di staging è
  `pannello@uppervision.redergo.net`, la password si legge con
  `envergo pull --project uppervision --env staging`.
- **R2** (10-12-2026): un token per ambiente, creato con l'API di Cloudflare,
  che legge e scrive solo nel suo bucket (`uppervision-r2-staging` su
  `uppervision-media-dev`, `uppervision-r2-prod` su `uppervision-media`;
  verificato: sul bucket dell'altro risponde 403). Le quattro variabili `R2_*`
  stanno in Envergo `staging` e `prod`. Lo staging gira su R2 e le prove del
  pannello passano lì: un caricamento costa circa 8 secondi, contro i 3 su
  disco, per gli 11 file spediti al bucket.
- L'uso delle foto nei contenuti, con il controllo "questa foto è ancora
  usata?" prima di eliminarla, è arrivato con la fase 2.

## Stato della fase 2 (10-12-2026)

Fatta e provata in locale (35 prove in `.jury/lavori.mjs`, fuori dalla
repo): importazione, ordine, editor, selettore delle foto, anteprima,
pubblicazione, archivio, versioni, eliminazione con la password.

- **Dati**: tabella `lavori` con `bozza` e `pubblicato` (JSON validato da
  `src/lib/server/lavori/dati.ts`), stato, ordine, posizione in apertura
  (unica, da 1 a 3, vincolo nel database), slug fissato alla prima
  pubblicazione. `usi_media` dice dove è usata ogni foto (chiave esterna
  che impedisce di cancellarla), `revisioni` tiene le ultime 12 versioni,
  `svuotamenti` gli indirizzi che Cloudflare non ha ancora svuotato.
  Migrazione `drizzle/0002_lavori.sql`.
- **Il sito**: home, lavori, servizi, settori e sitemap sono su richiesta e
  leggono i lavori pubblicati da `src/lib/contenuti` (dal database se c'è
  `DATABASE_URL`, altrimenti dai dati di `src/dati/`, così la build gira senza).
  La pagina di un lavoro sta in `src/components/lavoro/Pagina.astro`, la
  stessa dell'anteprima: testo ricco, scheda tecnica, galleria. La sitemap
  è una rotta (`src/pages/sitemap-index.xml.ts`) perché `@astrojs/sitemap`
  vedeva solo le pagine della build; il pacchetto è stato tolto.
- **Pannello**: Lavori (elenco con stato, trascinamento e bottoni su e giù,
  nuovo lavoro), scheda del
  lavoro (tutti i campi, copertina e galleria dalla libreria con
  caricamento nel selettore, editor, anteprima, pubblica, archivia,
  versioni, elimina), Foto con "dove è usata" e il filtro "non usate".
- **Editor** (`src/scripts/pannello/editor/`): Tiptap senza framework, barra
  nostra navigabile con le frecce, scorciatoie (Ctrl+B, Ctrl+I, Ctrl+K,
  Ctrl+Alt+2/3), blocchi nostri per citazione, foto e numeri.
- **Scelte diverse dal progetto, e perché**:
  - il testo si salva come documento JSON e non come "HTML pulito": le foto
    nel testo sono riferimenti ai media (si contano negli usi e prendono
    sempre varianti e punto di fuoco di oggi) e l'HTML lo scrive solo il
    server (`src/lib/corpo/documento.ts`), da uno schema chiuso;
  - "Rilievo" e "Accento" al posto di grassetto e corsivo: sul sito sono
    toni del testo, mai peso o inclinazione (regole in DESIGN.md);
  - il conteggio dei lavori accanto a "Lavori" nella testata è stato tolto e
    la frase del pannello di navigazione è fissa: avrebbero reso dinamica
    ogni pagina del sito;
  - la foto del piede resta quella di `src/dati/` finché la fase 3 non la
    porta nelle impostazioni: il piede sta anche sulle pagine statiche;
- **Staging in vetrina, aperto ai lavori**: `PUBLIC_VETRINA=lavori` mostra
  home, indice e pagine dei lavori; il resto risponde 404 e i link verso le
  pagine chiuse sono spenti anche nell'HTML generato a ogni richiesta
  (`src/lib/vetrina.ts`, usato dalla build e dal middleware).
- **Svuotamento della cache**: il codice c'è (`src/lib/server/cache.ts`) ma
  non è acceso: sullo staging Cloudflare non tiene in cache l'HTML, quindi
  non c'è niente da svuotare. Il token (permesso "Cache Purge" sulla sola
  zona) e `CF_ZONE_ID` servono con la produzione, insieme alla regola di
  cache per l'HTML.
- **Manca**: che il cliente pubblichi un lavoro vero, la condizione per
  dire chiusa la fase.

## Stato della fase 3 (10-12-2026)

Fatta e provata in locale (25 prove in `.jury/testi.mjs` e 15 in
`.jury/vivo.mjs`, fuori dalla repo).

- **Dati**: tabella `contenuti` (una riga per voce: `servizio:<slug>`,
  `settore:<slug>`, `metodo`, `studio`, con `bozza` e `pubblicato`) e
  tabella `persone` per la squadra. Schemi e testi di partenza in
  `src/lib/server/contenuti/dati.ts`: una voce mai salvata mostra i testi di
  `src/dati/`, sia nella dashboard sia sul sito. Migrazione
  `drizzle/0003_contenuti_squadra.sql`; le due tabelle entrano nel backup.
- **Il sito**: il middleware carica i testi pubblicati prima di ogni pagina
  su richiesta (`src/lib/server/contenuti/lettura.ts`, una lettura sola
  finché la dashboard non scrive) e le funzioni di `src/lib/contenuti`
  restano sincrone. Senza database, e quindi nella build, valgono i testi
  di `src/dati/`. Studio diventa su richiesta. Le pagine di servizio e
  settore stanno in `src/components/servizio/Pagina.astro` e
  `src/components/settore/Pagina.astro`, le stesse dell'anteprima.
- **Dashboard**: Testi (elenco delle 13 voci e scheda di ognuna) e Squadra
  (elenco con ordine, scheda con ritratto, credenziali facoltative, visibile
  o nascosta). Tutte e tredici le voci hanno bozza, anteprima, pubblica e
  versioni (ultime 12), dal 22-12-2026 anche metodo e "Strumenti e clienti". Le foto scelte contano negli usi, come quelle dei lavori.
- **Anteprima dal vivo** (chiesta il 10-12-2026): in lavori, servizi e
  settori un bottone apre la pagina vera accanto al modulo. A ogni modifica
  i dati vanno al server senza salvarli (`/admin/anteprima/vivo.json`,
  tenuti in memoria 30 minuti sotto un gettone legato alla sessione) e il
  riquadro ricarica la pagina alla stessa altezza, senza movimento
  (`data-quieto`), come computer o come telefono. Da lì si salva o si
  pubblica. Dal 22-12-2026 sta nel banco di lavoro, sempre in vista (sotto).
- **Il pannello si chiama Dashboard** in ogni testo che il cliente legge.
- **Scelte diverse dal progetto, e perché** (decise il 10-12-2026):
  - nomi, accento e riga breve di servizi e settori, anagrafica,
    contatti e credenziali dello studio restano nel codice: stanno in
    testata e nel piede anche delle pagine statiche (contatti, privacy,
    cookie, 404, 500), che si costruiscono senza database;
  - niente testi della home (frase d'apertura, titoli di sezione) nella
    dashboard: fanno parte dell'impaginato;
  - la foto di un servizio o di un settore cambia pagine, elenchi e home, ma
    nel pannello di navigazione della testata delle pagine statiche resta
    quella di oggi.
- **Squadra in Studio**: scelta la prova A del lab, "Indice" (10-12-2026),
  tra le tre di `prove/squadra-*.html`. Nomi in grande uno per riga; sul
  computer il ritratto si apre nel mirino a sinistra puntando un nome (o
  con il fuoco, o scorrendo senza puntatore) e la riga si apre su chi è e
  sulle credenziali; sul telefono ogni riga ha la miniatura ed è aperta.
  Senza ritratto, le iniziali su un fondo neutro. Componente
  `src/components/pagine/Squadra.astro`, movimento in
  `src/scripts/squadra.ts`. La sezione esce solo con almeno una persona
  visibile, e le persone entrano nel JSON-LD di Studio come `employee`.
- **Manca**: che il cliente rilegga i testi di servizi e settori dalla dashboard e
  scriva la squadra vera.

## Blocchi animati (21-12-2026)

- Tre blocchi nel testo di un lavoro: **luogo** (una foto, fino a cinque
  punti messi col clic sulla foto, da una a quattro fasi), **consegna** (da
  una a otto voci: che cosa, formato, a che cosa serve, foto facoltativa),
  **sequenza** (da due a otto foto, ognuna col suo nome). Schema e HTML in `src/lib/corpo/documento.ts`
  (`BLOCCHI_ANIMATI`), nodi dell'editor in `src/scripts/pannello/editor/nodi.ts`,
  bottoni Luogo, Consegna e Sequenza nella barra. L'anteprima dal vivo li mostra
  fermi (`data-quieto`).
- I lavori di esempio e il loro bottone nella dashboard non ci sono più: vedi
  "Contenuti di partenza".
- **Consegna al posto del volo** (22-12-2026): le tappe con le ore non
  servivano a un lavoro medio. Il blocco `volo` non esiste più, né nello
  schema né nell'editor; lo usavano solo tre esempi, sullo staging
  convertiti lo stesso giorno.

## Struttura della pagina di un lavoro (22-12-2026)

- **Tutto è una sezione**: tra copertina e prossimo lavoro la pagina è il
  documento (`corpo`), e basta. Galleria e scheda tecnica, che erano campi a
  parte fissi in fondo, sono i blocchi **provini** (da una a quaranta foto,
  anche più gallerie) e **scheda** (fino a dodici voci libere, nome e
  valore; senza valore non escono).
- **In dashboard** il riquadro "Struttura della pagina" elenca le sezioni:
  si trascinano o si spostano con le frecce, si nascondono, si duplicano, si
  tolgono; sotto, i bottoni per aggiungerne. Codice in
  `src/scripts/pannello/editor/struttura.ts`. Non c'è un secondo elenco:
  le sezioni si leggono dal documento e ogni comando è una modifica del
  documento, quindi Annulla e l'anteprima dal vivo valgono anche qui.
- **Che cos'è una sezione**: un blocco da solo, o il testo di fila (si divide
  a ogni titoletto grande). Due segni sui nodi di primo livello: `nascosto`
  (resta in dashboard, non esce sul sito) e `inizio` (qui comincia una
  sezione di testo: tiene separati due testi finiti vicini).
- **I dati di prima** non si migrano: `conBlocchi`
  (`src/lib/server/lavori/dati.ts`) trasforma galleria e scheda in blocchi a
  ogni lettura, anche da versioni e backup, e dal primo salvataggio i campi
  vecchi restano vuoti. Con una consegna i "Formati consegnati" non passano.
- **Un blocco nuovo** vuole: schema e HTML in `documento.ts` (con
  `...stato` negli attributi e `c-fuori` se è largo), nodo in `nodi.ts`,
  nome in `struttura.ts`, bottoni in `[id].astro`.


## Banco di lavoro e controlli (22-12-2026)

- **Banco** (`src/components/pannello/Banco.astro`, script
  `src/scripts/pannello/banco.ts`): l'impianto del modulo Content di
  redergo-hub, per lavori e testi. In alto titolo, stato e bottoni; a
  sinistra il modulo in schede (Contenuto, Dati, Ricerca); a destra un
  riquadro con **Anteprima**, **Controlli** e **Versioni**. Il riquadro nasce
  aperto, si allarga trascinando il bordo, si chiude, e il browser ricorda
  come lo si è lasciato. Sotto i 1100 px è un foglio a tutto schermo e i
  bottoni stanno in una barra in fondo. Ctrl+S salva la bozza; dopo un
  salvataggio si resta sulla stessa scheda, alla stessa altezza.
- **Anteprima dal vivo**: come prima, con in più la misura tablet. Il server
  tiene gli ultimi tre gettoni per contenuto: con uno solo, scrivere mentre
  il riquadro caricava lo lasciava bianco (410).
- **Controlli** (`src/lib/server/controlli/`, `/admin/controlli.json`):
  leggono il modulo non salvato e dicono che cosa sistemare, per gruppo: per
  pubblicare, link, immagini, motori di ricerca, risposte delle AI, stile di
  scrittura, social, regole della casa. "Sistema" porta al campo, "Mostra"
  alla sezione, i numeri stanno anche sulle linguette e nell'elenco dei
  lavori. **Consigliano, non decidono**: pubblicando con un errore si chiede
  conferma, e solo quello che blocca davvero il salvataggio ferma la
  pubblicazione. I link esterni li prova il server, mai verso indirizzi
  interni (`indirizzo.ts`).
- **Parola chiave**: campo facoltativo nella scheda Ricerca. Sul sito non
  esce, serve ai controlli.
- **Parole da evitare**: `src/dati/regole-casa.ts`. È una proposta nostra,
  **da rivedere con il cliente**.
- **Un controllo nuovo** si aggiunge in `regole.ts`; un gruppo nuovo in
  `src/lib/controlli.ts`.
- **Campi**: caselle, menu, cursori e file hanno lo stile nostro. Un menu è
  un `<select>` vero che `src/scripts/pannello/menu.ts` veste: il modulo e
  gli altri script leggono sempre il `<select>`. Chi ne cambia il valore da
  script manda l'evento `riscritto`. I blocchi dell'editor si adattano alla
  larghezza della colonna (container query `corpo`), non dello schermo.

## Le schede dei Testi (22-12-2026)

- **Elenco**: una carta con foto per pagina, in tre gruppi, con l'esito dei
  controlli e le modifiche non pubblicate.
- **Scheda**: capitoli nell'ordine della pagina vera, con l'indice a sinistra
  (in alto sul telefono) che conta quello che c'è da sistemare. I campi hanno
  l'aspetto che il testo avrà sul sito.
- **Dal testo al campo e ritorno**: nell'anteprima un clic su un testo porta
  al suo campo, e il campo in cui si scrive accende il testo nella pagina. I
  componenti del sito dichiarano il campo con `data-campo`
  (`src/lib/segna.ts`), solo nell'anteprima dal vivo: nelle pagine pubbliche
  non esce.
- **Elenchi**: le righe si trascinano o si spostano con le frecce, e una riga
  tolta si rimette con un clic. Formati, clienti e voci delle consegne sono
  etichette (`etichette.ts`) sopra un'area di testo vera, una voce per riga:
  il modulo legge sempre quella.
- **Su Google**: titolo e descrizione si vedono come escono nei risultati.
- **I testi di partenza** (`src/dati/pagine.ts`, `src/dati/catalogo.ts`)
  passano tutti i controlli. Restano da validare con il cliente.

## La squadra (22-12-2026)

Stesso banco dei Testi: capitoli (nome e ruolo, ritratto, di che cosa si
occupa, credenziali), anteprima dal vivo, controlli e versioni.

- **Elenco**: un ritratto per persona, nell'ordine e con il taglio di Studio.
  Si trascina o si usano le frecce; l'ordine cambia quando lo si salva.
- **Bozza e pubblicata**, come per i lavori: `persone.dati` è la bozza,
  `persone.pubblicato` quello che esce (`drizzle/0004_squadra_bozza.sql`).
  Vuoto in una persona visibile vuol dire nessuna modifica in sospeso. Una
  persona nuova nasce in bozza; "Nascondi dal sito" la riporta in bozza.
- **Anteprima**: la sezione Squadra con la persona aperta tra quelle già sul
  sito, anche se è in bozza (`src/pages/admin/anteprima/squadra/[id].astro`).
  Il clic su un testo porta al suo campo, come nei Testi.
- **Controlli**: ritratto che manca, piccolo o senza testo alternativo (questo
  ferma la pubblicazione), riga di presentazione, stile di scrittura.
- **Foto che cambia**: punto di fuoco e testo alternativo si vedono subito sul
  sito (`src/lib/server/media/sito.ts`); prima bisognava ripubblicare.

## Le foto (22-12-2026)

- **Caricare**: scelte o lasciate cadere in un punto qualunque della pagina,
  partono da sole due per volta (`carica.json.ts`), quante se ne vuole. Una che
  non va lo dice accanto al suo nome e le altre passano. Alla fine stanno in
  cima, con il testo alternativo da scrivere lì. Senza JavaScript resta il
  modulo, cinque per volta.
- **Elenco**: ogni carta dice dove la foto è usata e l'esito dei controlli. La
  ricerca filtra mentre si scrive e guarda anche il titolo delle pagine.
  Filtri: da sistemare, senza testo (si scrivono in fila), non usate.
- **Scheda**: stesso banco dei Testi, con un bottone solo. Una foto **non ha
  bozza né versioni**: taglio e testo valgono subito, ovunque sia usata.
- **Anteprima**: la pagina vera in cui la foto è usata, aperta dove si vede,
  con il taglio non ancora salvato (`?foto=<id>.<gettone>`, `fotoViva` in
  `src/lib/server/vivo.ts`). Se le pagine sono più di una si sceglie in "Dove è
  usata". Gli usi li legge `src/lib/server/media/usi.ts`.
- **Controlli**: testo alternativo che manca, è il nome del file, troppo corto o
  lungo, comincia con "foto di" o è uguale a un altro; foto troppo piccola per
  il posto in cui sta; regole della casa.
- **Didascalia**: tolta dalla scheda, il sito non la mostrava. Quella di una foto
  nel testo di un lavoro è un'altra cosa e resta nel suo blocco. La colonna
  `media.didascalia` c'è ancora.

## Contenuti di partenza e dashboard da consegna (22-12-2026)

La dashboard è quella che riceve il cliente: nessuna etichetta "di prova",
nessun bottone di importazione, nessuna parola da tecnico. Quello che manca
sta in questi documenti, non nelle pagine.

- **Dodici lavori**, dati in `src/dati/catalogo.ts`, anno, descrizione e
  sezioni in `src/dati/racconti.ts`. Senza `DATABASE_URL` il sito li mostra da
  sé.
- **Sul sito restano solo i sette ricchi** (22-12-2026): quelli con almeno tre
  foto diverse. In archivio, con tutto il contenuto e `archiviato: true` nel
  catalogo: Casa nel verde, Notte in mare, Laguna (una foto), Cava sul fiume,
  Inverno (due). Si rimettono da Lavori, "In archivio", quando arrivano altre
  foto. Finché Casa nel verde è in archivio, il settore Immobiliare non ha
  lavori. In apertura: Residenza storica, Disegno nel campo, Yacht a motore.
- **Da confermare prima della produzione**: committenti, luoghi, anni, numeri
  e consegne li abbiamo scritti noi guardando le foto. La dashboard non lo
  segnala più: vanno riletti uno per uno con il cliente, o sostituiti. Lo
  stesso vale per i nomi dei clienti in "Strumenti e clienti".
- **Portarli in un database**: variabile `SEMINA_LAVORI` all'avvio del server
  (`src/lib/server/lavori/semina.ts`, parte alla prima richiesta). `1` scrive
  solo se non c'è nessun lavoro; `riscrivi` rimette i lavori del catalogo che
  ci sono già e **copre le modifiche fatte dalla dashboard**: prima un backup.
  Ogni versione dei racconti si applica una volta sola (l'impronta resta nel
  registro), quindi una variabile dimenticata non cancella niente. L'esito è
  nel log, `[semina]`. Chi serve il sito in quel momento va riavviato: tiene i
  lavori in memoria.
- **Riepilogo**: una carta per Lavori, Testi, Squadra e Foto con l'esito dei
  controlli, "Da fare" (solo cose vere, prima quelle da sistemare), ultime
  modifiche, i tre lavori in apertura e lo stato delle copie di sicurezza.
- **Registro** per giorno, con il nome della cosa e il link alla sua scheda.
  Si filtra per parte del sito e si cerca; le azioni uguali di seguito stanno
  in una riga sola ("3 volte"), le più vecchie si aprono dal fondo.
- **Backup**: in alto lo stato (quando, che cosa contiene, dove sta), poi le
  copie con Ripristina, Scarica ed Elimina in ogni riga. **Prima di un
  ripristino si salva da sola una copia di com'è adesso**: se non riesce, il
  ripristino non parte. Gli errori tecnici vanno nel log del server.
- **Account**: password (con le regole che si accendono mentre si scrive),
  email e **dispositivi collegati**, che si scollegano uno a uno o tutti. Ogni
  campo password ha il bottone per vederla.
- **Campi sbagliati**: il messaggio sta sotto il campo, con parole nostre
  (`src/scripts/pannello/validi.ts`); le regole restano quelle dell'HTML.
- **Una scheda che non c'è più** apre `/admin/non-trovato/`, con risposta 404.
