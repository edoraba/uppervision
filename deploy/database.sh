# Il database del pannello (docs/CMS.md), condiviso da staging.sh e
# produzione.sh, che lo leggono con `.` dopo aver impostato SITE_PATH e
# AMBIENTE (staging o prod).
#
# Si accende solo se app.env ha DATABASE_URL: prima dei segreti del CMS il
# deploy resta quello di sempre, con il pannello spento (risponde 503).
#
# Postgres sta su una rete interna (--internal), senza porte verso l'esterno:
# lo raggiunge solo il container del sito, che e' anche sulla rete di Traefik.
# I dati stanno nel volume uppervision-<ambiente>-db e sopravvivono ai deploy.
# Il container del database non si ricrea a ogni deploy: si avvia solo se non
# gira. Attenzione: POSTGRES_PASSWORD conta solo alla prima inizializzazione
# del volume; per cambiarla dopo serve ALTER USER dentro il database.
#
# Imposta CMS_RETE (vuota se il CMS e' spento) e CMS_ARGS, gli argomenti in
# piu' per il container del sito: il volume delle foto e il backup automatico.
CMS_RETE=""
CMS_ARGS=()
if grep -q '^DATABASE_URL=' "$SITE_PATH/app.env"; then
  CMS_RETE="uppervision-$AMBIENTE-interna"
  CMS_DB="uppervision-$AMBIENTE-db"
  docker network inspect "$CMS_RETE" >/dev/null 2>&1 || docker network create --internal "$CMS_RETE" >/dev/null
  if [ "$(docker inspect -f '{{.State.Running}}' "$CMS_DB" 2>/dev/null || true)" != "true" ]; then
    docker rm -f "$CMS_DB" >/dev/null 2>&1 || true
    # solo le tre variabili di Postgres, da un file temporaneo leggibile solo
    # da noi, accanto ad app.env: mai la password sulla riga di comando
    # (finirebbe in ps)
    dbenv="$SITE_PATH/.db.env"
    (umask 077 && : > "$dbenv")
    grep -E '^POSTGRES_(USER|PASSWORD|DB)=' "$SITE_PATH/app.env" > "$dbenv" || true
    if ! grep -q '^POSTGRES_PASSWORD=' "$dbenv"; then
      rm -f "$dbenv"
      echo "app.env ha DATABASE_URL ma non POSTGRES_PASSWORD"
      exit 1
    fi
    docker run -d --name "$CMS_DB" --restart unless-stopped --network "$CMS_RETE" \
      --env-file "$dbenv" \
      -v "uppervision-$AMBIENTE-db:/var/lib/postgresql/data" \
      postgres:17-alpine >/dev/null
    rm -f "$dbenv"
  fi
  # le foto restano sul volume finche' R2 non e' configurato; il backup
  # automatico gira in questo container, uno solo per ambiente
  CMS_ARGS=(-v "uppervision-$AMBIENTE-media:/app/media" -e BACKUP_AUTOMATICO=1)
  echo "CMS acceso: database $CMS_DB sulla rete $CMS_RETE"
else
  echo "CMS spento: app.env senza DATABASE_URL"
fi
