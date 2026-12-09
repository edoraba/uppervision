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
pnpm install
envergo setup
envergo run --project uppervision --env dev -- pnpm dev
```

Staging: https://uppervision.redergo.net (push su `dev`, chiuso ai motori).
Deploy e segreti in [CLAUDE.md](CLAUDE.md#staging-e-deploy).

## Documenti

- [docs/RICERCA.md](docs/RICERCA.md): sito attuale e ricerca sui riferimenti
- [docs/ALBERATURA.md](docs/ALBERATURA.md): proposta di alberatura, da approvare
- [docs/PAGINE.md](docs/PAGINE.md): pagine, template, cosa è statico e cosa viene dal CMS
- [docs/CONCEPT.md](docs/CONCEPT.md): le proposte di concept
- [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md): statico e dinamico, CMS, video
