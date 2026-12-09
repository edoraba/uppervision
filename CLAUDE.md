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
  ambiente. **Nessuna scelta di design ancora**: palette, caratteri, griglia e
  concept arrivano dal brainstorming e finiscono in `DESIGN.md`.
- **Staging online dal 09-12-2026** su https://uppervision.redergo.net (hetzner3,
  chiuso ai motori), sul modello di `piana`. La home è l'anteprima della Cornice
  (vedi "Staging e deploy"). La produzione non è ancora in piedi.
- Alberatura in [docs/ALBERATURA.md](docs/ALBERATURA.md): **approvata il
  09-12-2026**. Inventario di pagine, template e regime in
  [docs/PAGINE.md](docs/PAGINE.md), **approvato il 09-12-2026**.
- Concept e direzione visiva: in corso, proposte in [docs/CONCEPT.md](docs/CONCEPT.md).
  Nessuna pagina si costruisce prima della scelta.
- Statico e dinamico, CMS, video: [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md).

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

| Ramo | A cosa serve | Ambiente Envergo | Dominio |
|---|---|---|---|
| `main` | produzione | `prod` | **da decidere**, niente `deploy-prod.yml` finché non c'è |
| `dev` | staging | `staging` | uppervision.redergo.net |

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
pnpm dev            # http://localhost:4321
pnpm check          # astro check, deve stare a zero errori
pnpm build          # dist/client statico + dist/server/entry.mjs
pnpm start          # serve la build come in produzione
```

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
