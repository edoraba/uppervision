#!/usr/bin/env bash
# Produzione: build dell'immagine, container dietro Traefik, controlli.
#
# PRONTO MA SPENTO (10-12-2026): il dominio non e' ancora deciso. Lo lancera'
# il workflow deploy/deploy-prod.yml.spento, una volta copiato in
# .github/workflows/deploy-prod.yml (istruzioni in testa a quel file).
#
# Gira SUL SERVER, dalla copia del sito in /home/<utente>/sites/uppervision/prod/,
# dove arriva col rsync del workflow o a mano. app.env deve essere gia' accanto.
#
# E' lo specchio di deploy/staging.sh con i controlli rovesciati: qui il deploy
# FALLISCE se il sito risulta chiuso ai motori, perche' una produzione col
# noindex sparisce da Google in silenzio.
#
# Variabili (dal workflow, o a mano davanti al comando):
#   DOMAIN_NAME  obbligatoria, il dominio canonico, es. www.esempio.it
#   APEX         facoltativa, il dominio nudo da rimandare al canonico, es. esempio.it
set -eu

: "${DOMAIN_NAME:?serve DOMAIN_NAME, il dominio canonico (es. www.esempio.it)}"
APEX="${APEX:-}"
CONTAINER=uppervision-prod
IMAGE=uppervision-prod

SITE_PATH="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SITE_PATH"
test -f app.env || { echo "manca app.env in $SITE_PATH"; exit 1; }
echo "DEPLOY_TARGET_HOST=$(hostname) CONTAINER=$CONTAINER DOMAIN=$DOMAIN_NAME"

# PUBLIC_ENV=prod accende indicizzazione, sitemap e robots aperto. Niente
# PUBLIC_VETRINA: in produzione va il sito completo.
DOCKER_BUILDKIT=1 docker build --secret id=appenv,src="$SITE_PATH/app.env" \
  --build-arg SITE_URL="https://$DOMAIN_NAME" \
  --build-arg PUBLIC_ENV=prod \
  --build-arg APPENV_SHA="$(sha256sum app.env | cut -d' ' -f1)" \
  -t "$IMAGE:latest" .

docker rm -f "$CONTAINER" 2>/dev/null || true
sleep 1

# il database del pannello, se app.env lo prevede (deploy/database.sh)
AMBIENTE=prod
. "$SITE_PATH/deploy/database.sh"

# Stessa CSP dello staging (deploy/staging.sh). Foto ancora dal CDN di Wix
# finche' non arriva la pipeline immagini del CMS (docs/CMS.md).
# Riquadri: il sito si mostra in un iframe solo dentro se stesso
# (frame-ancestors 'self', X-Frame-Options SAMEORIGIN): serve all'anteprima
# dal vivo della dashboard, e resta chiuso agli altri siti.
CSP="default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://static.wixstatic.com; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; form-action 'self'"

# Regola dei router: il canonico, piu' il dominio nudo se c'e' (rimandato al canonico).
REGOLA="Host(\`$DOMAIN_NAME\`)"
MW="uppervision-prod-compress,uppervision-prod-sec"
if [ -n "$APEX" ]; then
  REGOLA="$REGOLA || Host(\`$APEX\`)"
  MW="uppervision-prod-apex,$MW"
fi

# Router Traefik web + websecure -> unico service, porta interna 4321. Nessuna
# porta pubblicata sull'host. HSTS solo qui, mai sullo staging.
# create, poi la rete interna, poi start: le migrazioni all'avvio trovano gia' il database
docker create --name "$CONTAINER" --restart unless-stopped \
  --network web \
  --env-file "$SITE_PATH/app.env" \
  -e NODE_ENV=production -e HOST=0.0.0.0 -e PORT=4321 \
  ${CMS_ARGS[@]+"${CMS_ARGS[@]}"} \
  -l "traefik.enable=true" \
  -l "traefik.docker.network=web" \
  -l "traefik.http.middlewares.uppervision-prod-compress.compress=true" \
  -l "traefik.http.middlewares.uppervision-prod-compress.compress.excludedcontenttypes=video/mp4,video/webm" \
  -l "traefik.http.middlewares.uppervision-prod-apex.redirectregex.regex=^https?://${APEX:-nessuno}/(.*)" \
  -l "traefik.http.middlewares.uppervision-prod-apex.redirectregex.replacement=https://$DOMAIN_NAME/\${1}" \
  -l "traefik.http.middlewares.uppervision-prod-apex.redirectregex.permanent=true" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.contentTypeNosniff=true" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.customFrameOptionsValue=SAMEORIGIN" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.referrerPolicy=strict-origin-when-cross-origin" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.stsSeconds=31536000" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.customresponseheaders.Permissions-Policy=camera=(), microphone=(), geolocation=(), browsing-topics=()" \
  -l "traefik.http.middlewares.uppervision-prod-sec.headers.contentSecurityPolicy=$CSP" \
  -l "traefik.http.routers.uppervision-prod-web.rule=$REGOLA" \
  -l "traefik.http.routers.uppervision-prod-web.entrypoints=web" \
  -l "traefik.http.routers.uppervision-prod-web.priority=100" \
  -l "traefik.http.routers.uppervision-prod-web.middlewares=$MW" \
  -l "traefik.http.routers.uppervision-prod-web.service=uppervision-prod-web" \
  -l "traefik.http.routers.uppervision-prod-web-tls.rule=$REGOLA" \
  -l "traefik.http.routers.uppervision-prod-web-tls.entrypoints=websecure" \
  -l "traefik.http.routers.uppervision-prod-web-tls.tls=true" \
  -l "traefik.http.routers.uppervision-prod-web-tls.priority=100" \
  -l "traefik.http.routers.uppervision-prod-web-tls.middlewares=$MW" \
  -l "traefik.http.routers.uppervision-prod-web-tls.service=uppervision-prod-web" \
  -l "traefik.http.services.uppervision-prod-web.loadbalancer.server.port=4321" \
  "$IMAGE:latest" >/dev/null
if [ -n "$CMS_RETE" ]; then docker network connect "$CMS_RETE" "$CONTAINER"; fi
docker start "$CONTAINER" >/dev/null

# Salute via Traefik (header Host). Node standalone parte in fretta.
ok=""
c=""
for _ in $(seq 1 40); do
  c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1/" || true)
  case "$c" in 200|301|302|307|308) ok=1; break;; esac
  sleep 3
done
echo "uppervision-prod(via traefik)=$c"
if [ -z "$ok" ]; then
  echo "health check fallito"; docker logs --tail 120 "$CONTAINER"; exit 1
fi

# Il contrario dello staging: qui ogni segnale di chiusura ai motori e' un errore.
fail=""
headers=$(curl -s -D - -o /dev/null -H "Host: $DOMAIN_NAME" "http://127.0.0.1/" | tr -d '\r')
home=$(curl -s -H "Host: $DOMAIN_NAME" "http://127.0.0.1/")
robots=$(curl -s -H "Host: $DOMAIN_NAME" "http://127.0.0.1/robots.txt" | tr -d '\r')
mappa=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1/sitemap-index.xml")
salute=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1/api/salute/")
if grep -qi '^x-robots-tag:.*noindex' <<<"$headers"; then echo "X-Robots-Tag noindex in produzione"; fail=1; fi
if grep -qiE '<meta name="robots" content="[^"]*noindex' <<<"$home"; then echo "meta robots noindex in produzione: manca PUBLIC_ENV=prod?"; fail=1; fi
if grep -qx 'Disallow: /' <<<"$robots"; then echo "robots.txt chiude la produzione"; fail=1; fi
grep -q "^Sitemap: https://$DOMAIN_NAME/" <<<"$robots" || { echo "robots.txt senza la sitemap del dominio"; fail=1; }
[ "$mappa" = "200" ] || { echo "sitemap-index.xml risponde $mappa"; fail=1; }
[ "$salute" = "200" ] || { echo "/api/salute/ risponde $salute"; fail=1; }
grep -q "<link rel=\"canonical\" href=\"https://$DOMAIN_NAME/\"" <<<"$home" || { echo "canonical della home non punta a https://$DOMAIN_NAME/"; fail=1; }
# il laboratorio non deve mai arrivare in produzione
for u in /lab/sfera-home.html /prove/; do
  c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1$u")
  [ "$c" = "404" ] || { echo "$u risponde $c invece di 404"; fail=1; }
done
if [ -n "$APEX" ]; then
  c=$(curl -s -o /dev/null -w "%{http_code} %{redirect_url}" -H "Host: $APEX" "http://127.0.0.1/")
  case "$c" in 301*"https://$DOMAIN_NAME/"*|308*"https://$DOMAIN_NAME/"*) ;; *) echo "il dominio nudo non rimanda al canonico: $c"; fail=1;; esac
fi
# Con il CMS acceso il pannello deve rispondere: la pagina di accesso tocca il
# database (assicuraAccount), quindi un 200 dice che rete e migrazioni ci sono.
if [ -n "$CMS_RETE" ]; then
  c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1/admin/accedi/")
  [ "$c" = "200" ] || { echo "pannello: /admin/accedi/ risponde $c"; docker logs --tail 60 "$CONTAINER"; fail=1; }
fi
if [ -n "$fail" ]; then exit 1; fi

echo "deployed + healthy + indicizzabile"
docker image prune -f >/dev/null 2>&1 || true
