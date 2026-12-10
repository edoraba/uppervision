# Architettura

Perché le cose sono fatte così. Se una scelta sembra strana, la motivazione è
accanto: cambiarla si può, ignorarla no.

**Stato (09-12-2026):** la base tecnica è decisa e costruita. Il mini CMS è
**da decidere**: qui sotto le strade possibili e quella consigliata.
**10-12-2026:** il progetto del CMS sulla strada A, con i pezzi da portare da
ecole-universitaire e le decisioni ancora aperte, è in [CMS.md](CMS.md).

## Il principio

Il sito è **statico dove il contenuto non cambia, dinamico dove cambia**, con
confini espliciti. È lo stesso principio di `ecole-universitaire`.

| Zona | Regime | Dove vive il contenuto |
|---|---|---|
| Struttura, layout, movimento, legali, 404 | prerenderizzata a build time | codice, in git |
| Lavori, testi e media delle pagine, team, recapiti, journal | resa su richiesta, in cache sulla CDN | CMS |
| `/admin/**`, `/api/**` | resa su richiesta | CMS |

In Astro: `output: 'static'` più adapter Node. La build prerenderizza tutto, le
route con `export const prerender = false` restano on demand. Un solo processo
serve entrambe le cose. Oggi l'unica route on demand è `/api/salute`.

**Prova del confine:** `pnpm build` gira senza database e senza segreti. Se un
giorno li chiede, una pagina che legge dal CMS ha dimenticato
`prerender = false`.

**Le pagine dinamiche vanno in cache.** Emettono `Cache-Control` con `s-maxage`
e `stale-while-revalidate`, Cloudflare le tiene, e la pubblicazione dal pannello
invalida gli indirizzi toccati. Al visitatore arriva una pagina veloce come una
statica; il cliente vede la modifica online in pochi secondi, senza rebuild.

## Il mini CMS: tre strade

Requisito del cliente: aggiornare da soli testi, foto e video. Requisito nostro:
che dopo due anni di aggiornamenti il sito sia ancora all'altezza. Quindi il
cliente cambia **contenuti dentro forme decise**, non la forma: niente
costruttore di pagine.

| | A. CMS proprietario nel progetto | B. Sanity (headless) | C. Git-based (Keystatic) |
|---|---|---|---|
| Come | `/admin/` dentro questo Astro, Postgres + Drizzle, media su R2, come `ecole-universitaire` | Studio ospitato da Sanity, contenuti via API, come `athena` | contenuti come file in repo, ogni modifica è un commit e una build |
| Pro | campi su misura (coordinate, quota, risoluzione a terra, consegne), nessun canone, nessuna dipendenza esterna, codice di ecole riusabile | pannello pronto dal primo giorno, ottimo per le immagini, anteprime | gratis, tutto statico |
| Contro | è software nostro da scrivere e mantenere | servizio esterno, costi oltre il piano gratuito, il modello dati vive fuori dal repo | ogni modifica aspetta una build di minuti; video e file grandi in git no |
| Video | provider dedicato (vedi sotto) | provider dedicato (Sanity non fa streaming) | provider dedicato |

**Consiglio: A.** Il modello dati di Uppervision ha campi che nessun CMS generico
offre già pronti (una scheda lavoro con coordinate, quota di volo, ettari
rilevati, numero di punti, formati consegnati), la casa ha già costruito e
messo in produzione questo stesso impianto per ecole (registro delle
collezioni, deposito unico con validazione Zod, media su R2 con varianti AVIF e
WebP generate al caricamento, backup applicativo), e l'infrastruttura è quella
che sappiamo gestire: Hetzner, Docker, Traefik. Il costo vero è scrivere il
pannello: si riduce portando da ecole i pezzi che non dipendono dal dominio.

C è escluso dal video e dai tempi di pubblicazione. B resta valido se si vuole
il pannello subito e si accetta un servizio esterno.

**Cosa fa già la base per non chiudere nessuna strada:** le pagine leggeranno i
dati da un livello unico (`src/lib/contenuti/`, da creare con la prima pagina
vera). Oggi quel livello legge da file, domani dal database o da Sanity. Le
pagine non cambiano.

## Video

È il materiale principale di Uppervision, ed è quello che può rovinare la
velocità del sito. Regole:

- **Mai un MP4 4K progressivo.** Streaming adattivo (HLS): il browser scarica la
  qualità che regge.
- **Le anteprime in loop** (apertura, copertine dei lavori): 6-12 secondi, senza
  audio, massimo 1080p, con un poster AVIF/WebP che è l'elemento LCP della
  pagina. Partono solo quando sono a schermo, si fermano fuori schermo, non
  partono con `prefers-reduced-motion` o con Save-Data.
- **Il 4K** solo nel lettore a tutto schermo, su richiesta del visitatore.
- **Il lettore** (hls.js) si carica solo quando serve: Safari legge HLS da solo.
- **YouTube** resta per la diffusione, non come lettore del sito.
- **Dati strutturati** `VideoObject` sulle pagine del sito, così i video si
  indicizzano qui e non solo su YouTube.

Provider (prezzi di listino verificati a dicembre 2026, da riconfermare):

| Provider | 4K | Costo indicativo* | Note |
|---|---|---|---|
| **Mux** | sì (`max_resolution_tier: 2160p`, tariffa a parte) | pochi euro al mese | lettore e analytics, usato da Seriti Films (SOTD 2025) |
| **Bunny Stream** | sì (codifica premium 4K a 0,15 $/min) | pochi euro al mese | il più economico, CDN europea |
| Cloudflare Stream | probabilmente no (fino a 1080p, da verificare) | circa 25 $/mese | fatturazione più semplice |
| Vimeo | da verificare | fino a 400 $/mese con i piani business 2026 | sconsigliato |

\* 120 minuti di catalogo, circa 20.000 minuti visti al mese.

**Consiglio: Mux o Bunny.** Si decide insieme al CMS, perché il pannello
carica i video direttamente sul provider.

## Nuvole di punti e 3D

Se il concept usa le nuvole di punti o i modelli del laser scanner (vedi
[RICERCA.md](RICERCA.md)): file sfoltiti e compressi (Draco/KTX2), caricati solo
quando la sezione si avvicina, qualità che scende da sola se il frame rate cala,
e una versione statica (immagine) per reduced motion, dispositivi deboli e
motori di ricerca. Niente Potree: è uno strumento da tecnici, troppo pesante per
un sito vetrina.

## Deploy

**Non ancora** (deciso il 09-12-2026): per ora solo il progetto, niente
Envergo, Docker, CI né deploy. Quando servirà, il modello è `piana`: container
Node standalone su Hetzner dietro Traefik, segreti da Envergo, Cloudflare
davanti, e uno staging che resta invisibile ai motori (`X-Robots-Tag`, meta
robots e `Disallow: /` insieme). La base è già pronta: `pnpm build` produce
`dist/server/entry.mjs`, e senza `PUBLIC_ENV=prod` il sito è chiuso ai motori.
