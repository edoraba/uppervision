# Uppervision

Nuovo sito di Uppervision, Torino: riprese aeree e video con drone, fotografia,
fotogrammetria, rilievi laser scanner, ispezioni. Sostituisce il sito Wix su
www.uppervision.it.

## Stack

Astro 7 con adapter Node (statico più route on demand per il futuro mini CMS),
GSAP e Lenis per il movimento. Barra di qualità: Awwwards Site of the Day.
Le regole operative stanno in [CLAUDE.md](CLAUDE.md).

## Avvio

```bash
corepack enable
git switch dev
pnpm install
envergo setup
envergo run --project uppervision --env dev -- pnpm dev
```

Il lab dei concept: `node .claude/skills/awwwards/scripts/serve.mjs prove --port 4410`.

Staging: https://uppervision.redergo.net. Ogni push su `dev` va online da solo,
chiuso ai motori. Rami, segreti, deploy e setup su un altro computer in
[CLAUDE.md](CLAUDE.md).

## Documenti

- [docs/RICERCA.md](docs/RICERCA.md): sito attuale e ricerca sui riferimenti
- [docs/ALBERATURA.md](docs/ALBERATURA.md): alberatura, approvata
- [docs/PAGINE.md](docs/PAGINE.md): pagine, template, cosa è statico e cosa viene dal CMS
- [docs/CONCEPT.md](docs/CONCEPT.md): i giri di concept e la Cornice
- [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md): statico e dinamico, CMS, video
