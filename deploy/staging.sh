#!/usr/bin/env bash
# Staging su hetzner3: build dell'immagine, container dietro Traefik, controlli.
#
# Gira SUL SERVER, dalla copia del sito in /home/<utente>/sites/uppervision/staging/,
# dove arriva col rsync del workflow (.github/workflows/deploy-dev.yml) o a mano.
# app.env deve essere gia' accanto: dal secret APP_ENV (CI) o da Envergo (a mano).
#
# Lo staging resta INVISIBILE ai motori: se manca il noindex il deploy fallisce,
# invece di mettere online un doppione indicizzabile del sito vero.
set -eu

CONTAINER=uppervision-website
IMAGE=uppervision-website
DOMAIN_NAME=uppervision.redergo.net

SITE_PATH="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SITE_PATH"
test -f app.env || { echo "manca app.env in $SITE_PATH"; exit 1; }
echo "DEPLOY_TARGET_HOST=$(hostname) CONTAINER=$CONTAINER"

# VETRINA=lavori: lo staging mostra al cliente solo la home, i lavori e Studio,
# le altre pagine rispondono 404 (src/lib/vetrina.ts). Vuota: sito completo.
VETRINA="lavori"
# APPENV_SHA: un cambio dei secret in Envergo ricostruisce anche con lo stesso codice.
# Niente PUBLIC_ENV: senza, la build resta in modalita' staging e si chiude ai motori.
DOCKER_BUILDKIT=1 docker build --secret id=appenv,src="$SITE_PATH/app.env" \
  --build-arg SITE_URL="https://$DOMAIN_NAME" \
  --build-arg APPENV_SHA="$(sha256sum app.env | cut -d' ' -f1)" \
  --build-arg PUBLIC_VETRINA="$VETRINA" \
  -t "$IMAGE:latest" .

docker rm -f "$CONTAINER" 2>/dev/null || true
sleep 1

# il database del pannello, se app.env lo prevede (deploy/database.sh)
AMBIENTE=staging
. "$SITE_PATH/deploy/database.sh"

# Riquadri: il sito si mostra in un iframe solo dentro se stesso
# (frame-ancestors 'self', X-Frame-Options SAMEORIGIN): serve all'anteprima
# dal vivo della dashboard, e resta chiuso agli altri siti.
# CSP: script e caratteri tutti nostri (Host Grotesk servito da noi; le prove
# di public/lab, che usavano Fontshare e Google Fonts, sono state tolte il
# 10-12-2026). Foto ancora dal CDN di Wix finche' non arriva la pipeline immagini.
CSP="default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://static.wixstatic.com; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; form-action 'self'"

# Router Traefik web + websecure -> unico service, porta interna 4321.
# Middleware: compress (brotli/gzip, mai sui video: perderebbero le richieste Range),
# noindex (staging), sec (CSP e intestazioni).
# create, poi la rete interna, poi start: le migrazioni all'avvio trovano gia' il database
docker create --name "$CONTAINER" --restart unless-stopped \
  --network web \
  --env-file "$SITE_PATH/app.env" \
  -e NODE_ENV=production -e HOST=0.0.0.0 -e PORT=4321 \
  ${CMS_ARGS[@]+"${CMS_ARGS[@]}"} \
  -l "traefik.enable=true" \
  -l "traefik.docker.network=web" \
  -l "traefik.http.middlewares.uppervision-compress.compress=true" \
  -l "traefik.http.middlewares.uppervision-compress.compress.excludedcontenttypes=video/mp4,video/webm" \
  -l "traefik.http.middlewares.uppervision-noindex.headers.customresponseheaders.X-Robots-Tag=noindex, nofollow" \
  -l "traefik.http.middlewares.uppervision-sec.headers.contentTypeNosniff=true" \
  -l "traefik.http.middlewares.uppervision-sec.headers.customFrameOptionsValue=SAMEORIGIN" \
  -l "traefik.http.middlewares.uppervision-sec.headers.referrerPolicy=strict-origin-when-cross-origin" \
  -l "traefik.http.middlewares.uppervision-sec.headers.customresponseheaders.Permissions-Policy=camera=(), microphone=(), geolocation=(), browsing-topics=()" \
  -l "traefik.http.middlewares.uppervision-sec.headers.contentSecurityPolicy=$CSP" \
  -l "traefik.http.routers.uppervision-web.rule=Host(\`$DOMAIN_NAME\`)" \
  -l "traefik.http.routers.uppervision-web.entrypoints=web" \
  -l "traefik.http.routers.uppervision-web.priority=100" \
  -l "traefik.http.routers.uppervision-web.middlewares=uppervision-compress,uppervision-noindex,uppervision-sec" \
  -l "traefik.http.routers.uppervision-web.service=uppervision-web" \
  -l "traefik.http.routers.uppervision-web-tls.rule=Host(\`$DOMAIN_NAME\`)" \
  -l "traefik.http.routers.uppervision-web-tls.entrypoints=websecure" \
  -l "traefik.http.routers.uppervision-web-tls.tls=true" \
  -l "traefik.http.routers.uppervision-web-tls.priority=100" \
  -l "traefik.http.routers.uppervision-web-tls.middlewares=uppervision-compress,uppervision-noindex,uppervision-sec" \
  -l "traefik.http.routers.uppervision-web-tls.service=uppervision-web" \
  -l "traefik.http.services.uppervision-web.loadbalancer.server.port=4321" \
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
echo "uppervision(via traefik)=$c"
if [ -z "$ok" ]; then
  echo "health check fallito"; docker logs --tail 120 "$CONTAINER"; exit 1
fi

# Il contrario della produzione: qui ogni segnale di indicizzazione e' un errore.
# Si legge tutto in variabili e si cerca con here-string: niente pipe da chiudere a meta'.
fail=""
headers=$(curl -s -D - -o /dev/null -H "Host: $DOMAIN_NAME" "http://127.0.0.1/" | tr -d '\r')
home=$(curl -s -H "Host: $DOMAIN_NAME" "http://127.0.0.1/")
robots=$(curl -s -H "Host: $DOMAIN_NAME" "http://127.0.0.1/robots.txt" | tr -d '\r')
grep -qi '^x-robots-tag:.*noindex' <<<"$headers" \
  || { echo "manca X-Robots-Tag noindex sullo staging"; fail=1; }
grep -qiE '<meta name="robots" content="[^"]*noindex' <<<"$home" \
  || { echo "manca meta robots noindex: build partita con PUBLIC_ENV=prod?"; fail=1; }
grep -qx 'Disallow: /' <<<"$robots" \
  || { echo "robots.txt non chiude lo staging"; fail=1; }
# In vetrina home, indice dei lavori e Studio rispondono, ogni altra pagina 404;
# nella home i soli link interni sono verso la home, i lavori e Studio.
if [ "$VETRINA" = "lavori" ]; then
  for u in /lavori/ /studio/; do
    c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1$u")
    [ "$c" = "200" ] || { echo "vetrina: $u risponde $c invece di 200"; fail=1; }
  done
  for u in /servizi/ /settori/ /contatti/ /privacy/ /cookie/ /llms.txt /lab/sfera-home.html /servizi/fotografia/ /settori/yachting/ /api/preventivo/ /lavori/non-esiste/; do
    c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1$u")
    [ "$c" = "404" ] || { echo "vetrina: $u risponde $c invece di 404"; fail=1; }
  done
  if grep -oE 'href="/[a-z0-9][a-z0-9/-]*/(#[^"]*)?"' <<<"$home" | grep -qvE '^href="/(lavori/([a-z0-9-]+/)?|studio/)"$'; then echo "vetrina: link a una pagina chiusa nella home"; fail=1; fi
  if grep -oE 'href="#[^"]*"' <<<"$home" | grep -qv 'href="#contenuto"'; then echo "vetrina: ancora nella home"; fail=1; fi
fi
# Con il CMS acceso il pannello deve rispondere: la pagina di accesso tocca il
# database (assicuraAccount), quindi un 200 dice che rete e migrazioni ci sono.
if [ -n "$CMS_RETE" ]; then
  c=$(curl -s -o /dev/null -w "%{http_code}" -H "Host: $DOMAIN_NAME" "http://127.0.0.1/admin/accedi/")
  [ "$c" = "200" ] || { echo "pannello: /admin/accedi/ risponde $c"; docker logs --tail 60 "$CONTAINER"; fail=1; }
fi
if [ -n "$fail" ]; then exit 1; fi

echo "deployed + healthy + non indicizzabile"
docker image prune -f >/dev/null 2>&1 || true
