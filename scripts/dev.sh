#!/usr/bin/env bash
#
# pack on this machine: Postgres in Docker (kept between runs), migrations, and serve.
#
#   scripts/dev.sh        # http://127.0.0.1:8080

set -euo pipefail
cd "$(dirname "$0")/.."

NAME=pack-dev-pg
PG_PORT=${PG_PORT:-55437}
PORT=${PORT:-8080}
if ! docker inspect "$NAME" >/dev/null 2>&1; then
    docker run -d --name "$NAME" -e POSTGRES_USER=pack -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=pack \
        -p "127.0.0.1:$PG_PORT:5432" postgres:17 >/dev/null
else
    docker start "$NAME" >/dev/null
fi
for _ in $(seq 1 60); do
    docker exec "$NAME" pg_isready -h 127.0.0.1 -U pack -d pack >/dev/null 2>&1 && break
    sleep 1
done

export NEXUS_DATABASE_URL="postgres://pack:secret@127.0.0.1:$PG_PORT/pack"
export NEXUS_AUTH_KEY=${NEXUS_AUTH_KEY:-dev-auth-key-of-at-least-thirty-two-characters}
export NEXUS_LISTEN=127.0.0.1:$PORT
export PACK_URL=${PACK_URL:-http://127.0.0.1:$PORT}

echoc build
./ecobuild/pack migrate
exec ./ecobuild/pack serve
