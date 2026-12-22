# CLAUDE.md

Istruzioni per lavorare su questa repo. Leggile prima di toccare qualunque cosa.

## Cos'è

Rifacimento del sito di **Uppervision** (www.uppervision.it), Torino. Fondata nel
2010 dall'architetto Giorgio Ferraris, si presenta come "imaging enterprise": riprese
aeree e video con drone, fotografia, fotogrammetria e topografia, rilievi con laser
scanner Leica BLK360, ispezioni e monitoraggio, più servizi verticali per yachting,
immobiliare e industria. Nel team ci sono architetti e piloti SAPR.

**Posizionamento (deciso il 09-12-2026):** resta quello di oggi, imaging e
rilievo con droni guidati da architetti. Non è uno studio di architettura:
l'architettura è il modo di guardare, ed è quello che li distingue dai
videomaker con un drone.

Il sito attuale è un Wix di 9 pagine (home più 8 servizi), solo italiano, senza
pagine progetto. L'analisi completa è in [docs/RICERCA.md](docs/RICERCA.md).

Il nuovo sito è in **Astro**, veloce e orientato alla SEO, e la barra di qualità è
**Awwwards Site of the Day**. Una parte è statica, una parte la aggiorna il cliente
da un **mini CMS** (testi, foto, video, lavori): il CMS si progetta dopo, ma la base
è già pronta ad accoglierlo.

## Stato

- Base tecnica pronta: Astro 7, adapter Node, SEO di base, robots e noindex per
  ambiente. **Art direction in [DESIGN.md](DESIGN.md)** (10-12-2026): Concept
  Card, palette, caratteri, griglia, navigazione, movimento.
- **Dal 10-12-2026 tutto è in Astro, anche la home.** Il lab (`prove/`) serve
  solo a mostrare opzioni al cliente e non entra più nell'immagine Docker.
  Fatti: home completa (sala, lavori con filtri, servizi nel mirino, settori,
  metodo, studio), testata con pannello di Servizi e Settori, menu a tende su
  telefono, piede "ultima inquadratura" (foto che si apre dal mirino),
  otturatore tra le pagine, pagina lavoro, 404.
- **Pagine interne fatte il 10-12-2026**: indici e pagine di servizi e
  settori (elenco con cornice condiviso con la home, `src/components/Elenco.astro`),
  studio, contatti con il preventivo guidato (`/api/preventivo/`, Resend se
  configurato, altrimenti email già compilata), privacy, cookie, 500. Pezzi
  comuni in `src/components/pagine/`, stili in `src/styles/pagine.css`. I
  testi di servizi, settori e metodo stanno in `src/dati/pagine.ts` e sono
  **nostri, da validare**; privacy e cookie sono testi base da far
  validare a chi segue la protezione dei dati.
- I contenuti passano tutti da `src/lib/contenuti/` (dati in `src/dati/`):
  è lo strato che il CMS sostituirà. Lavori, clienti, testi del metodo e tre
  settori li abbiamo scritti noi e sono da confermare.
- **Panorama sferico in home** (10-12-2026): sezione tra Settori e Metodo,
  visore WebGL nostro con giroscopio (regole in DESIGN.md, "Panorama
  sferico"). Il panorama è un segnaposto CC0 da Wikimedia, in
  `src/dati/sfere.ts`: si sostituisce con gli sferici DJI del cliente. Le
  prove del lab stanno solo in `prove/` (`sfera-home.html`,
  `sfera-servizio.html`, anche la variante per le pagine servizio): la copia
  in `public/lab/` è stata tolta il 10-12-2026, e con lei Fontshare e Google
  Fonts dalla CSP.
- **Staging online dal 09-12-2026** su https://uppervision.redergo.net (hetzner3,
  chiuso ai motori), sul modello di `piana`. La produzione non è ancora in
  piedi.
- **Lo staging è in vetrina: home, lavori e Studio** (prima solo la home,
  aperta ai lavori con la fase 2 del CMS, 10-12-2026, e a Studio il
  21-12-2026). `VETRINA="lavori"` in
  [deploy/staging.sh](deploy/staging.sh) passa `PUBLIC_VETRINA=lavori` alla
  build. Le regole stanno in `src/lib/vetrina.ts`: `src/integrazioni/vetrina.ts`
  cancella le pagine statiche tranne 404 e 500, `src/middleware.ts` risponde
  404 alle route on demand chiuse (resta `/api/salute/`, il pannello e
  `/file/`) e spegne nell'HTML i link verso pagine chiuse e le ancore (resta
  il salto al contenuto). Build e deploy falliscono se resta una pagina o un
  link chiuso. **Per tornare al sito completo**: `VETRINA=""` in
  staging.sh. In locale si prova con `PUBLIC_VETRINA=lavori pnpm build`.
- Alberatura in [docs/ALBERATURA.md](docs/ALBERATURA.md): **approvata il
  09-12-2026**. Inventario di pagine, template e regime in
  [docs/PAGINE.md](docs/PAGINE.md), **approvato il 09-12-2026**.
- **Direzione di lavoro: la Cornice** (nata in `prove/cornice.html` e
  `prove/lavoro.html`, ora in Astro), arrivata dopo tre giri di proposte: storia, scarti e
  animazioni portate in [docs/CONCEPT.md](docs/CONCEPT.md). Cosa vuole il
  cliente sta in "Direzione visiva" qui sotto.
- **Solo italiano** (deciso il 09-12-2026): niente selettore di lingua, niente
  `hreflang`.
- Statico e dinamico, CMS, video: [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md).
  **Progetto del mini CMS** in [docs/CMS.md](docs/CMS.md), con le decisioni
  prese il 10-12-2026: video su **Mux** (piano gratuito), Cloudflare e R2
  **di Redergo** con contenuti leggeri, **un solo account** con email e
  password, **squadra** in Studio, produzione su **hetzner4**.
- **Mini CMS, fase 1 fatta il 10-12-2026** (stato in fondo a
  [docs/CMS.md](docs/CMS.md)): pannello in `/admin/` (accesso, foto con
  varianti e punto di fuoco, backup cifrati con ripristino, registro,
  account), Postgres con Drizzle, foto servite da `/file/`. Codice in
  `src/lib/server/`, pagine in `src/pages/admin/`, layout
  `src/layouts/Pannello.astro`. Il database dello staging lo avvia
  `deploy/database.sh` solo se `app.env` ha `DATABASE_URL`. Foto e backup
  stanno su R2 (staging su `uppervision-media-dev`, produzione su
  `uppervision-media`, un token per bucket, 10-12-2026).
- **Mini CMS, fase 2 fatta il 10-12-2026** (stato in fondo a
  [docs/CMS.md](docs/CMS.md)): lavori in bozza e pubblicati con anteprima,
  versioni e archivio, editor nostro su Tiptap (`src/scripts/pannello/editor/`,
  testo salvato come documento JSON e reso in HTML da
  `src/lib/corpo/documento.ts`), i lavori di partenza. Home,
  lavori, servizi, settori e sitemap sono **on demand** e leggono da
  `src/lib/contenuti` (dati di `src/dati/` senza `DATABASE_URL`). La pagina di un
  lavoro è `src/components/lavoro/Pagina.astro`, la stessa dell'anteprima.
- **Mini CMS, fase 3 fatta il 10-12-2026** (stato in fondo a
  [docs/CMS.md](docs/CMS.md)): testi di servizi, settori, metodo, strumenti
  e clienti, e la squadra, dalla dashboard. Tabelle `contenuti` e `persone`;
  il middleware carica i testi pubblicati in `src/lib/contenuti/vivi.ts` e
  le pagine li leggono in modo sincrono, con i testi di `src/dati/` come
  partenza. Studio è on demand. Nomi, accento e riga breve di servizi e
  settori, anagrafica e contatti **restano nel codice** (stanno nel menu e
  nel piede delle pagine statiche, deciso il 10-12-2026).
- **Il pannello si chiama Dashboard** (deciso il 10-12-2026): così in ogni
  testo che il cliente legge. Nel codice e negli indirizzi resta
  "pannello" e `/admin/`.
- **Anteprima dal vivo** (10-12-2026): nella scheda di un lavoro, di un
  servizio o di un settore la pagina vera si aggiorna accanto al modulo
  mentre si scrive, senza salvare (`src/scripts/pannello/vivo.ts`,
  `src/lib/server/vivo.ts`). Per questo il sito si lascia mostrare in un
  iframe dallo stesso dominio: `frame-ancestors 'self'` e X-Frame-Options
  SAMEORIGIN nei due script di deploy.

- **Racconto dei lavori** (21-12-2026): tre blocchi animati nel testo di un
  lavoro (luogo, consegna, sequenza), galleria a provini con visore, foto a
  strisce; script in `src/scripts/blocchi/`, regole in DESIGN.md ("Il
  racconto di un lavoro"), sorgenti CodegridPro in fondo a
  [docs/CONCEPT.md](docs/CONCEPT.md). Dal 22-12-2026 **consegna** (che cosa ha
  ricevuto il cliente) è al posto del volo con le ore: i blocchi devono
  andare bene per un lavoro medio, composto dalla dashboard.
- **Pagina di un lavoro a sezioni** (22-12-2026): tutto quello che sta tra
  copertina e prossimo lavoro è il documento, anche provini (quante foto si
  vuole) e scheda tecnica. Dal riquadro "Struttura della pagina" della
  dashboard le sezioni si spostano, si nascondono e si duplicano
  (`src/scripts/pannello/editor/struttura.ts`, regole in
  [docs/CMS.md](docs/CMS.md)). Nessuna sezione può contare su quella prima o
  dopo.
- **Banco di lavoro e controlli** (22-12-2026): la scheda di un lavoro o di un
  testo ha accanto Anteprima, Controlli e Versioni
  (`src/components/pannello/Banco.astro`), sul modello del modulo Content di
  redergo-hub. I controlli (`src/lib/server/controlli/`) leggono il modulo
  non salvato e consigliano, non decidono. Le parole da evitare
  (`src/dati/regole-casa.ts`) sono una proposta da rivedere con il cliente.
  Menu e campi della dashboard hanno lo stile nostro: mai un controllo HTML
  nudo. Regole in fondo a [docs/CMS.md](docs/CMS.md).
- **Schede dei Testi** (22-12-2026): capitoli nell'ordine della pagina, clic
  su un testo dell'anteprima per andare al suo campo (`data-campo`, solo
  nell'anteprima dal vivo), bozza e anteprima anche per metodo e Studio.
  Regole in [docs/CMS.md](docs/CMS.md), "Le schede dei Testi".
- **Squadra e foto leggere** (22-12-2026): la squadra ha lo stesso banco dei
  Testi, con bozza e pubblicata. Di ogni foto resta circa 1 MB, solo WebP fino
  a 2400 px; quelle di prima si rifanno da Foto, "Alleggerisci". Regole in
  [docs/CMS.md](docs/CMS.md), "La squadra" e "Media".
- **Foto con il banco** (22-12-2026): caricamento libero con i testi da scrivere
  subito, scheda con punto di fuoco e pagina vera accanto. Una foto non ha
  bozza: salvata, vale subito. Regole in [docs/CMS.md](docs/CMS.md), "Le foto".
- **Dashboard da consegna** (22-12-2026): niente etichette "di prova",
  importazioni o parole da tecnico in quello che il cliente legge. I racconti
  dei lavori stanno in `src/dati/racconti.ts`, **scritti da noi e da
  confermare prima della produzione**: la dashboard non lo segnala.
  Nel database li porta `SEMINA_LAVORI` ([docs/CMS.md](docs/CMS.md),
  "Contenuti di partenza").
- **Solo i lavori ricchi** (22-12-2026): sette sul sito, cinque in archivio con
  il loro contenuto (`archiviato` in `src/dati/catalogo.ts`), finché non
  arrivano altre foto. La foto del piede non è più un link: il suo lavoro può
  essere in archivio.
- **Riepilogo, Backup, Registro e Account rifatti** (22-12-2026): regole in
  [docs/CMS.md](docs/CMS.md), "Contenuti di partenza". Prima di un ripristino
  si salva da sola una copia di com'è adesso.

## Prossimi passi (ripresa dopo il 10-12-2026)

0. **Quarto giro portato (21-12-2026)**: prossimo lavoro a strati, indice
   lavori con Provini/Indice e Flip, Studio con la differenza in quattro
   tempi e i luoghi (regole in DESIGN.md, sorgenti in fondo a
   [docs/CONCEPT.md](docs/CONCEPT.md)). Restano in sospeso `jeskojets` e
   `adaline` (serve un girato vero).
1. Sorgenti CodegridPro: i sei di priorità alta sono arrivati e portati il
   10-12-2026 (dove sono finiti: fondo di [docs/CONCEPT.md](docs/CONCEPT.md)).
   Gli altri della lista in [docs/RICERCA.md](docs/RICERCA.md) si chiedono
   solo se servono.
2. Preventivo: scegliere il fornitore email (oggi Resend) e mettere
   `RESEND_API_KEY` e `PREVENTIVI_A` in Envergo per staging e produzione.
   Validare privacy e cookie.
3. Dal cliente: lavori veri, clienti citabili, testi del metodo e delle pagine
   di servizio e settore, conferma dei tre settori nuovi, squadra, modelli dei
   droni, credenziali ENAC e Ordine (piede e Studio).
4. Le foto arrivano ancora dal CDN di Wix: servono gli originali dal cliente
   (domanda 4 di [docs/ALBERATURA.md](docs/ALBERATURA.md)).
5. Secondo giro di QA con `jury` quando ci sono contenuti veri.
6. Mini CMS: la fase 2 si chiude quando il cliente pubblica un lavoro vero
   dallo staging, la fase 3 quando rilegge i testi dalla dashboard.
   La squadra in Studio è la prova A del lab, "Indice" (scelta il
   10-12-2026, `src/components/pagine/Squadra.astro`): esce quando c'è
   almeno una persona visibile. Con la produzione:
   token "Cache Purge" e regola di cache per l'HTML. Per la fase 4 l'account
   Mux.

Da sapere: la zona `redergo.net` su Cloudflare antepone un `robots.txt` gestito
con `Allow: /`. Lo staging resta chiuso grazie a `X-Robots-Tag` e al meta
`noindex`, che il deploy verifica.

## Direzione visiva

Regole emerse dai giri di proposte del 09-12-2026, da rispettare in ogni prova:

- **Pulito, semplice, di design.** Bocciati come "troppo complessi" i concept
  con un dispositivo (altimetro, linea di sezione, strati foto e nuvola di
  punti). La forma la fanno foto, griglia e spazio vuoto, come nel sito di uno
  studio di architettura raffinato.
- **Niente minimalismo generico**: le proposte partono da siti premiati veri
  (Awwwards, Behance, Dribbble), annotati in [docs/RICERCA.md](docs/RICERCA.md).
- **Lo spettacolo sta nel movimento**: GSAP curato (apertura, passaggi tra
  foto, coreografia di scorrimento, Flip), legato al marchio, come il logo usato
  da obiettivo nell'apertura.
- **Logo vero**, il quarto d'anello ciano di oggi, sempre.
- **Caratteri leggeri ed eleganti, mai bold**: solo **Host Grotesk** (deciso il
  10-12-2026 dalle prove di `prove/caratteri.html`), 300 nei titoli e 400 nel
  testo. Niente serif: l'accento dentro un titolo è un tono più chiaro.
- In home la cornice mostra **al massimo tre lavori**, e non apre sulla vela
  fucsia.
- Idee di movimento anche da CodegridPro (abbonamento del cliente): i sorgenti
  stanno **fuori dalla repo** in `../codegrid/`, a pagamento, mai committati.
  Si portano le idee riscritte, mai i file.

## Regime: statico dove non cambia, dinamico dove cambia

Stesso principio di `ecole-universitaire`. `output: 'static'` più adapter Node: la
build prerenderizza tutto, e solo le route con `export const prerender = false`
restano on demand. Le pagine che leggeranno dal CMS saranno on demand, servite con
`Cache-Control` `s-maxage` + `stale-while-revalidate` dietro Cloudflare, e la
pubblicazione dal pannello invaliderà le chiavi. Velocità di uno statico,
freschezza di un database.

**Prova del confine**: `pnpm build` deve girare senza database e senza segreti.

## Variabili d'ambiente

Nessuna è obbligatoria: senza, il progetto gira in locale come staging, cioè
chiuso ai motori. Nessun `.env` committato, mai: il `.gitignore` lo blocca.

| Variabile | Dove serve |
|---|---|
| `SITE_URL` | build: canonical, OG, sitemap, robots. In locale `http://localhost:4321`. Build-arg del deploy; in produzione anche in Envergo `prod` (vedi "Prova di continuità") |
| `PUBLIC_ENV` | build: `prod` solo in produzione, accende indicizzazione e sitemap. In produzione anche in Envergo `prod` |
| `RESEND_API_KEY` | runtime: consegna per email delle richieste di preventivo (Resend). Senza, il modulo ripiega su un'email già compilata |
| `PREVENTIVI_A` | runtime: a chi arrivano le richieste (più indirizzi separati da virgola) |
| `PREVENTIVI_DA` | runtime, facoltativa: mittente, su un dominio verificato in Resend |
| `DATABASE_URL` | runtime: il database del pannello. Senza, `/admin/` risponde 503 e il sito gira lo stesso |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | deploy: il container Postgres (`deploy/database.sh`) |
| `SESSION_SECRET` | runtime: almeno 32 caratteri, sale degli IP offuscati |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | runtime: creano l'unico account al primo accesso, a tabella vuota. Poi si cambia dal pannello |
| `BACKUP_KEY` | runtime: 32 byte, cifra i backup. **Va tenuta anche fuori da Envergo**: senza, i backup non si aprono |
| `BACKUP_AUTOMATICO` | runtime: `1` accende il backup quotidiano; lo mette `deploy/database.sh` |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | runtime: foto e backup su R2. Senza tutte e quattro, su disco (`MEDIA_DIR`) |
| `SEMINA_LAVORI` | runtime, facoltativa: `1` scrive i lavori di partenza in un database vuoto (cinque già in archivio); `riscrivi` li rimette **coprendo le modifiche fatte dalla dashboard** |
| `CF_ZONE_ID`, `CF_API_TOKEN` | runtime, facoltative: svuotano la cache di Cloudflare dopo una pubblicazione (token con il solo "Cache Purge"). Servono in produzione |

I valori di prova per il pannello in locale stanno in `.env.example` (solo
locale, mai usati su un server). Password dimenticata sul server:
`docker exec uppervision-website node scripts/db/reimposta-password.mjs`.

## Staging e deploy

| Ramo | A cosa serve | Secret della CI | Dominio |
|---|---|---|---|
| `dev` | staging, ogni push va online | environment GitHub `staging` | uppervision.redergo.net |
| `main` | produzione su **hetzner4** | environment GitHub `production` (da creare) | **da decidere**: il deploy è pronto ma spento |

Si lavora su `dev`. Finché la produzione non esiste, `main` segue `dev` in
fast-forward; quando nasce, su `main` si arriva solo con una PR da `dev`.

**Produzione pronta ma spenta** (10-12-2026): `deploy/produzione.sh` è lo
specchio di `staging.sh` con i controlli rovesciati (fallisce se il sito è
chiuso ai motori, se manca la sitemap o se il canonical non è il dominio), e
`deploy/deploy-prod.yml.spento` è il workflow. Non sta in `.github/workflows/`
finché il dominio non è deciso: i cinque passi per accenderlo sono in testa
al file.

Repo: [edoraba/uppervision](https://github.com/edoraba/uppervision), **pubblico**.

- **Segreti**: la CI legge l'environment GitHub `staging` del repo, che accetta
  solo il ramo `dev` (secret `APP_ENV`, `SSH_KEY`, `SSH_HOST`, `SSH_USER`,
  `SSH_PORT`). **Envergo**, progetto `uppervision`, è la fonte di tutti i
  segreti dell'app (ambienti `dev`, `staging`, `prod`): la CI non lo legge
  perché accetta solo i repo Avrean-Srl, quindi `APP_ENV` su GitHub ne è una
  copia, e va rigenerata a ogni cambio:
  `envergo pull --project uppervision --env staging | gh secret set APP_ENV --env staging --repo edoraba/uppervision`.
  L'environment `production` si crea allo stesso modo da `prod` quando si
  accende la produzione. Mai file `.env`.
  `envergo run --project uppervision --env dev -- pnpm dev`
- **Repo pubblico**: niente IP, utente o porta del server nel codice. Il server
  sta dietro il proxy di Cloudflare e il suo indirizzo resta nei secret.
- **DNS**: record A `uppervision` verso hetzner3 nella zona `redergo.net` su
  Cloudflare, proxy attivo (come `studiopiana`).
- **Deploy**: build, container dietro Traefik e controlli stanno in
  [deploy/staging.sh](deploy/staging.sh), che gira sul server. Lo lancia il
  workflow `deploy-dev.yml` a ogni push su `dev`, o a mano: sorgenti in
  `~/sites/uppervision/staging/` sul server, `app.env` da
  `envergo pull --project uppervision --env staging`, poi lo script. Il deploy
  **fallisce** se lo staging risulta indicizzabile (header, meta, robots.txt).
- L'anteprima temporanea della Cornice (copiata da `prove/` a fine build) è
  stata tolta il 10-12-2026: la home è quella di `src/pages/index.astro` e
  `prove/` è escluso da `.dockerignore`.

### Prova di continuità (Redo status)

Quando la produzione gira su hetzner4, ogni notte alle 04:30 UTC OVH ne
ricostruisce l'immagine dai sorgenti del server (`~/sites/uppervision/prod`,
copia delle 02:30) e la accende in una rete chiusa: è il "Continuity drill" di
Redo status. Il drill monta l'`app.env` come secret `appenv` ma **non passa
build-arg**. Per questo:

- nel `Dockerfile` solo `ARG`, mai `ENV X=$X`, che renderebbe un ARG non
  passato una stringa vuota (su piana, il 15/12/2026, `SITE_URL` vuoto fermava
  la build con "Invalid URL" e il drill era rosso);
- `astro.config.ts` legge `SITE_URL` dall'ambiente o, se manca, dal `.env`
  montato (`daBuild`); vuoto vale come assente;
- `SITE_URL` e `PUBLIC_ENV=prod` vanno anche nell'ambiente `prod` di Envergo
  (e quindi nell'`APP_ENV` di `production`), così l'immagine del drill esce
  uguale a quella vera;
- `deploy-dev.yml` costruisce l'immagine senza build-arg né secret prima del
  deploy: se la build non regge così, si ferma lo staging invece del drill.

## Skill di design installate

Copiate da `Avrean-Srl/piana`, stanno in `.claude/skills/` e vanno **lette e
applicate davvero, non a memoria**.

| Skill | A cosa serve |
|---|---|
| `awwwards` | la barra Site of the Day: concept, art direction, motion, WebGL, QA. Astro è il suo ramo per gli showcase animati |
| `jury` | punteggia un sito costruito come farebbe una giuria Awwwards, da screenshot e misure |
| `impeccable` | audit, polish, critique: gerarchia, ritmo, spaziatura, tipografia, colore |
| `design-md-references` | dieci `DESIGN.md` veri in `docs/design-references/` |
| `design-taste-frontend` | direzione visiva anti slop |
| `web-design-guidelines` | revisione dell'interfaccia contro le Web Interface Guidelines |

Regola: si parte da una direzione decisa in brainstorming, si costruisce con
`awwwards`, si rifinisce con `impeccable`, si verifica con `jury`.

## Comandi

```bash
pnpm install
pnpm dev            # http://localhost:4321
pnpm check          # astro check, deve stare a zero errori
pnpm build          # dist/client statico + dist/server/entry.mjs
pnpm start          # serve la build come in produzione
node .claude/skills/awwwards/scripts/serve.mjs prove --port 4410   # il lab
pnpm db:locale      # Postgres in Docker sulla porta 54329, per il pannello
node --env-file=.env.example scripts/db/migra.mjs   # migrazioni in locale
pnpm db:genera      # nuova migrazione dopo aver cambiato lo schema
```

Le stesse cose (lab su 4410, dev su 4321, build su 4322, pannello su 4323
con `.env.example`) sono in `.claude/launch.json` per l'anteprima di Claude Code.

## Lavorare da un altro computer

Tutto quello che serve sta nella repo, tranne i segreti e due cose locali.

1. Strumenti: Node 24 (`.nvmrc`), pnpm via `corepack enable`, `gh`, la CLI
   `envergo` con `envergo login` (account `@redergo.com`).
2. `git clone git@github.com:edoraba/uppervision.git`, poi `git switch dev`.
3. `pnpm install`, poi `envergo setup` (progetto `uppervision`, ambiente `dev`).
4. `envergo run --project uppervision --env dev -- pnpm dev`, oppure il lab.
5. Commit e push su `dev`: il workflow mette online lo staging da solo, non
   serve accesso al server.

Restano fuori dalla repo, e non servono per lavorare:

- i sorgenti CodegridPro (`../codegrid/`, a pagamento): le idee portate sono
  già in `prove/` e in [docs/CONCEPT.md](docs/CONCEPT.md);
- la memoria locale di Claude Code: le regole che contano sono copiate in
  questo file;
- l'accesso SSH a hetzner3, che serve solo per il deploy a mano.

## Convenzioni

- **Mai usare em-dash.** Trattini normali o riscrittura. Vale per codice, testi,
  commit e documenti.
- Niente riferimenti o co-author "claude" nei commit e nelle PR.
- Accenti italiani veri nei testi del sito: `è`, `più`, `già`, `perché`. Mai
  l'apostrofo al posto dell'accento.
- Niente `text-transform`: il maiuscolo si scrive maiuscolo.
- Icone solo SVG di Lucide tramite `src/components/Icona.astro`, mai
  caratteri di testo come frecce o più (regole in DESIGN.md, "Icone").
- URL con slash finale (`trailingSlash: 'always'`).
- Un solo orologio per il movimento: Lenis sul ticker di GSAP, niente
  `requestAnimationFrame` né listener di scroll nostri. Con reduced motion niente
  scroll morbido e niente scrub.
- **Mai `refreshPriority`** sui ScrollTrigger: ne basta uno e GSAP riordina
  tutti i trigger per posizione, rompendo i pin della home (il 10-12-2026 il
  globo ha smesso di disegnarsi). I trigger nascono nell'ordine della pagina;
  ciò che sta in fondo si registra con `onPage(fn, { ultimo: true })`.
- **Mai `once: true`** in uno `scrollTrigger` legato a un'animazione: se la
  pagina si apre già scorsa si elimina mentre GSAP lo crea, e l'errore ferma
  tutti i movimenti della pagina (22-12-2026). Un'animazione si gioca una
  volta sola da sé; `once` va bene solo nei trigger con `onEnter`.
- I salti di pagina passano da `vai(meta, true)` (`src/scripts/motore.ts`), che
  ferma prima l'inerzia di Lenis: senza, cambiando pagina mentre si scorre
  quella nuova si apriva in fondo (22-12-2026).
- Nessuno script inline: la CSP è `script-src 'self'`.
