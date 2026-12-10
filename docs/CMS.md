# Mini CMS

Il progetto del pannello con cui Uppervision aggiorna da sola testi, foto,
video e lavori. Scritto il 10-12-2026, **da approvare**: le decisioni aperte
sono in fondo.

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
| Accesso | email e password (scrypt), sessioni con token in hash, secondo fattore TOTP, blocco dopo 5 errori | `src/lib/auth/*`, `origine.ts`, middleware |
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
- I permessi stanno sparsi nelle pagine: qui in un punto solo.
- Il blocco dei tentativi è solo per account: si aggiunge quello per IP.
- La chiusura del database su SIGTERM non è agganciata: si aggancia.
- Il testo lungo è salvato in due formati: qui uno solo, HTML pulito.
- Non si porta niente di importazione da WordPress, redirect e cancello.

## Cosa si modifica dal pannello

Ogni voce dice da dove arriva oggi (`src/dati/`) e cosa diventa.

### Lavori (collezione, il cuore del CMS)

Oggi `LAVORI` in `catalogo.ts`, tutti segnaposto.

| Campo | Tipo | Note |
|---|---|---|
| Titolo, slug | testo | lo slug si propone dal titolo, unico |
| Servizio, settore | scelta tra i 5 servizi e i 6 settori | decide filtri e collegamenti |
| Luogo, anno | testo, numero | il luogo compare nelle didascalie |
| Cliente | testo, più "si può citare" | senza il sì del cliente il nome non esce mai (PAGINE.md) |
| Copertina | media | con punto di fuoco (sotto) |
| Galleria | lista di media | ordinabile |
| Video | video dal provider | facoltativo, con anteprima in loop |
| Il progetto | testo lungo | grassetti e link, niente titoli né colori |
| Scheda tecnica | campi facoltativi | quota di volo, superficie, punti rilevati, risoluzione a terra, strumenti, formati consegnati |
| In apertura | posizione 1, 2 o 3 | il pannello rifiuta un quarto lavoro (regola della cornice: al massimo tre) |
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
| Squadra | non c'è | persone (nome, ruolo, foto), se il cliente la vuole |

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

- **Archivio**: bucket R2 privato, servito da `/file/...` con cache di un
  anno (i nomi contengono l'impronta del file, quindi non cambiano mai).
  Cloudflare davanti lo tiene vicino al visitatore.
- **Varianti**: AVIF e WebP a 480, 800, 1200, 1600 e 2400 px, generate al
  caricamento. Ecole si ferma a 1600: qui servono le foto a tutto schermo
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

Provider: **Mux o Bunny Stream**, da scegliere (decisione aperta 1).

## Pubblicare

1. Il cliente salva in bozza e guarda l'**anteprima** (la pagina vera, con
   la bozza, visibile solo a chi è entrato nel pannello).
2. Pubblica: il deposito scrive tutto in una transazione.
3. Il server calcola **quali indirizzi cambiano** e chiede a Cloudflare di
   svuotare solo quelli. Esempio: un lavoro tocca la sua pagina, l'indice
   lavori, la home se è in apertura, la pagina del suo servizio e del suo
   settore, la sitemap e `llms.txt`.
4. In pochi secondi la modifica è online, senza build.

Le pagine nel CMS diventano `prerender = false` con
`Cache-Control: public, max-age=0, s-maxage=86400, stale-while-revalidate=604800`.
La cache lunga si può tenere perché lo svuotamento è mirato. Se la chiamata a
Cloudflare fallisce, il pannello lo dice e la riprova; nel caso peggiore la
pagina si aggiorna entro un giorno.

La prova del confine resta: `pnpm build` gira senza database (la connessione
si apre solo alla prima richiesta), e senza segreti.

## Accesso

- Due ruoli: **admin** (noi: utenti, impostazioni, backup, cancellare) ed
  **editor** (il cliente: contenuti e media).
- Email e password, secondo fattore obbligatorio per gli admin e consigliato
  agli editor.
- Ogni modifica finisce nel registro (chi, quando, quali campi) e le ultime
  12 versioni di ogni contenuto si possono ripristinare.

## Infrastruttura

- Postgres 17 in un container accanto al sito, su una rete interna senza
  porte verso l'esterno.
- Migrazioni Drizzle applicate all'avvio del container, prima del server.
- Backup automatico ogni giorno, cifrato, su R2; ne restano 30.
- Variabili nuove (in Envergo e nell'environment GitHub): `DATABASE_URL`,
  `SESSION_SECRET`, `R2_*`, `BACKUP_KEY`, `CF_ZONE_ID` e `CF_API_TOKEN` (con
  il solo permesso di svuotare la cache), le chiavi del provider video.
- Lo staging ha il suo database, separato da quello di produzione.

## Fasi

| Fase | Cosa | Quando è finita |
|---|---|---|
| 1. Base | database, accesso, media su R2, registro, backup | si entra nel pannello e si carica una foto |
| 2. Lavori | collezione lavori, anteprima, pubblicare con lo svuotamento della cache, script dalle foto Wix | il cliente pubblica un lavoro vero |
| 3. Testi | servizi, settori, impostazioni, metodo, strumenti, clienti | ogni testo di prova si cambia dal pannello |
| 4. Video e panorami | provider video, caricamento diretto, panorami sferici | un video e uno sferico del cliente in home |
| 5. Collaudo | test del deposito e dei permessi, prova di ripristino del backup, giro con il cliente | il cliente lavora da solo per una settimana |

Le fasi 1 e 2 bastano per andare online con i lavori veri; 3 e 4 possono
seguire. Il lavoro grosso è il pannello: la base di ecole ne toglie la parte
più delicata (accesso, media, backup).

## Decisioni aperte

1. **Provider video**: Mux (lettore e statistiche migliori) o Bunny Stream
   (più economico, CDN europea). Per un catalogo come quello di Uppervision
   costano entrambi pochi euro al mese.
2. **Account Cloudflare e R2**: su quello di Redergo o su uno del cliente.
   Conta per chi paga e per cosa succede se un giorno il sito cambia mani.
3. **Chi entra nel pannello**: quante persone dello studio, e se il secondo
   fattore è obbligatorio anche per loro.
4. **Squadra in Studio**: la vogliono? Se sì diventa una collezione.
5. **Server di produzione**: lo stesso Hetzner dello staging o uno a parte.
   Il database rende il sito meno "usa e getta" dello staging di oggi.
