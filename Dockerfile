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
ARG SITE_URL
ENV SITE_URL=$SITE_URL
ARG PUBLIC_ENV
ENV PUBLIC_ENV=$PUBLIC_ENV
# PUBLIC_VETRINA=home: la build tiene solo la home (src/integrazioni/vetrina.ts).
ARG PUBLIC_VETRINA
ENV PUBLIC_VETRINA=$PUBLIC_VETRINA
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
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
EXPOSE 4321
CMD ["node", "./dist/server/entry.mjs"]
