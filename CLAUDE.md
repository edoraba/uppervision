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
  ambiente. La direzione visiva si costruisce nel lab (`prove/`); `DESIGN.md`
  è ancora da scrivere e arriva prima delle pagine vere.
- **Staging online dal 09-12-2026** su https://uppervision.redergo.net (hetzner3,
  chiuso ai motori), sul modello di `piana`. La home è l'anteprima della Cornice
  (vedi "Staging e deploy"). La produzione non è ancora in piedi.
- Alberatura in [docs/ALBERATURA.md](docs/ALBERATURA.md): **approvata il
  09-12-2026**. Inventario di pagine, template e regime in
  [docs/PAGINE.md](docs/PAGINE.md), **approvato il 09-12-2026**.
- **Direzione di lavoro: la Cornice** (`prove/cornice.html` più
  `prove/lavoro.html`), arrivata dopo tre giri di proposte: storia, scarti e
  animazioni portate in [docs/CONCEPT.md](docs/CONCEPT.md). Cosa vuole il
  cliente sta in "Direzione visiva" qui sotto.
- **Solo italiano** (deciso il 09-12-2026): niente selettore di lingua, niente
  `hreflang`.
- Statico e dinamico, CMS, video: [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md).

## Prossimi passi (ripresa dopo il 09-12-2026)

1. **Art direction in `DESIGN.md`**: palette, caratteri, griglia e Concept Card
   presi dalla Cornice, con `awwwards` e `impeccable`. Proposta il 09-12-2026,
   rimandata. Viene prima di ogni pagina vera.
2. Nella griglia "Lavori" della Cornice la vela fucsia è ancora il primo
   provino: da chiedere se spostarla, come è stato fatto per l'apertura.
3. Pagine vere in Astro dopo `DESIGN.md`. Quando arriva la home vera si toglie
   l'anteprima (`anteprimaCornice` in `astro.config.ts`) e `prove/` esce dal
   contesto Docker.
4. Le foto arrivano ancora dal CDN di Wix: servono gli originali dal cliente
   (domanda 4 di [docs/ALBERATURA.md](docs/ALBERATURA.md)).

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
- **Caratteri leggeri ed eleganti, mai bold**: Switzer 300/400 più Instrument
  Serif corsivo per gli accenti.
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
| `SITE_URL` | build: canonical, OG, sitemap, robots. In locale `http://localhost:4321` |
| `PUBLIC_ENV` | build: `prod` solo in produzione, accende indicizzazione e sitemap |

## Staging e deploy

| Ramo | A cosa serve | Secret della CI | Dominio |
|---|---|---|---|
| `dev` | staging, ogni push va online | environment GitHub `staging` | uppervision.redergo.net |
| `main` | produzione | nessuno ancora | **da decidere**, niente `deploy-prod.yml` finché non c'è |

Si lavora su `dev`. Finché la produzione non esiste, `main` segue `dev` in
fast-forward; quando nasce, su `main` si arriva solo con una PR da `dev`.

Repo: [edoraba/uppervision](https://github.com/edoraba/uppervision), **pubblico**.

- **Segreti**: la CI legge l'environment GitHub `staging` del repo, che accetta
  solo il ramo `dev` (secret `APP_ENV`, `SSH_KEY`, `SSH_HOST`, `SSH_USER`,
  `SSH_PORT`). Envergo, progetto `uppervision`, serve in locale: accetta la CI
  solo dai repo Avrean-Srl. Mai file `.env`.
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
- **Anteprima del concept, temporanea**: finché la home vera non esiste,
  `astro.config.ts` copia a fine build la Cornice di `prove/` (con la pagina
  lavoro e i loro file) al posto del segnaposto, sempre noindex. `pnpm dev`
  resta sul segnaposto. Per questo `prove/` sta nel contesto Docker. Si toglie
  quando arriva la home vera.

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
pnpm dev            # http://localhost:4321, la home è ancora il segnaposto
pnpm check          # astro check, deve stare a zero errori
pnpm build          # dist/client statico + dist/server/entry.mjs, home = Cornice
pnpm start          # serve la build come in produzione
node .claude/skills/awwwards/scripts/serve.mjs prove --port 4410   # il lab
```

Le stesse tre cose (lab su 4410, dev su 4321, build su 4322) sono in
`.claude/launch.json` per l'anteprima di Claude Code.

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
- URL con slash finale (`trailingSlash: 'always'`).
- Un solo orologio per il movimento: Lenis sul ticker di GSAP, niente
  `requestAnimationFrame` né listener di scroll nostri. Con reduced motion niente
  scroll morbido e niente scrub.
- Nessuno script inline: la CSP è `script-src 'self'`.
