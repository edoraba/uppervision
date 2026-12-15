# syntax=docker/dockerfile:1
# Astro con adapter Node standalone. La build non chiama servizi esterni.
FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
# sharp serve alla pipeline immagini: non si salta il suo script di build
RUN pnpm install --frozen-lockfile
COPY . .
# SITE_URL: base per canonical, OG, sitemap, robots. PUBLIC_ENV: "prod" solo in produzione.
# PUBLIC_VETRINA=lavori: lo staging mostra solo home e lavori (src/lib/vetrina.ts).
# Solo ARG, mai `ENV X=$X`: un ARG non passato resta non impostato, un ENV lo rende stringa
# vuota. La prova di continuita' su OVH (Redo status) ricostruisce l'immagine di produzione
# dai sorgenti del server con il solo app.env come secret e NESSUN build-arg: la build deve
# passare cosi', leggendo SITE_URL e PUBLIC_ENV dal .env (vedi astro.config.ts). Con `ENV`
# SITE_URL arrivava vuoto e Astro si fermava con "Invalid URL" (piana, 15/12/2026).
# deploy-dev.yml lo verifica a ogni push.
ARG SITE_URL
ARG PUBLIC_ENV
ARG PUBLIC_VETRINA
# Segreti di build da Envergo montati come .env: mai copiati nell'immagine.
# Il contenuto di un secret montato non entra nella cache di BuildKit: senza APPENV_SHA
# un cambio dei secret con lo stesso codice riuserebbe la build vecchia. Si passa
# l'impronta SHA-256 del file, non il contenuto.
ARG APPENV_SHA
RUN --mount=type=secret,id=appenv,target=/app/.env pnpm run build

FROM node:24-alpine AS prod-deps
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile --ignore-scripts

FROM node:24-alpine AS runtime
WORKDIR /app
# MEDIA_DIR: le foto del pannello quando R2 non e' configurato. Punta a un volume
# (deploy/staging.sh), non all'immagine: altrimenti a ogni deploy ripartirebbe vuota.
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321 MEDIA_DIR=/app/media
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
# le migrazioni del CMS girano all'avvio, prima del server (senza DATABASE_URL
# lo script esce subito e il sito parte lo stesso, con il pannello spento)
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts/db ./scripts/db
RUN mkdir -p /app/media && chown -R node:node /app/media
USER node
EXPOSE 4321
# exec: Node diventa il processo principale e riceve SIGTERM, cosi' chiude il
# pool del database invece di essere ucciso a meta' (src/lib/server/db/client.ts)
CMD ["sh", "-c", "node ./scripts/db/migra.mjs && exec node ./dist/server/entry.mjs"]
