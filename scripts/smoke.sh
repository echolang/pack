#!/usr/bin/env bash
#
# pack end to end against GitHub: a fresh database in Docker, an import of echopack/calendar, the
# repository protocol, a counted download, the hash epm locked for the same version, and an API that
# answers only signed requests.
#
#   scripts/smoke.sh

set -euo pipefail
cd "$(dirname "$0")/.."

NAME=pack-smoke-pg
PG_PORT=${PG_PORT:-55438}
PORT=${PORT:-8093}
docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" -e POSTGRES_USER=pack -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=pack \
    -p "127.0.0.1:$PG_PORT:5432" postgres:17 >/dev/null
trap 'kill "${SERVER:-0}" 2>/dev/null || true; docker rm -f "$NAME" >/dev/null' EXIT
for _ in $(seq 1 60); do
    docker exec "$NAME" pg_isready -h 127.0.0.1 -U pack -d pack >/dev/null 2>&1 && break
    sleep 1
done

export NEXUS_DATABASE_URL="postgres://pack:secret@127.0.0.1:$PG_PORT/pack"
export NEXUS_AUTH_KEY=smoke-auth-key-of-at-least-thirty-two-characters
export PACK_KEY=smoke-pack-key-of-at-least-thirty-two-characters
export PACK_URL=http://127.0.0.1:$PORT NEXUS_LISTEN=127.0.0.1:$PORT

echoc build >/dev/null
./ecobuild/pack migrate >/dev/null
./ecobuild/pack import --repository https://github.com/echopack/calendar | tail -1
serve() {
    ./ecobuild/pack serve >/dev/null 2>&1 &
    SERVER=$!
    for _ in $(seq 1 30); do curl -fs "localhost:$PORT/api/health" >/dev/null && break; sleep 0.5; done
}
serve

fail() { echo "FAIL: $*" >&2; exit 1; }
curl -fs "localhost:$PORT/epm.json" | grep -q '"protocol":1' || fail 'epm.json'
meta=$(curl -fs "localhost:$PORT/p/echopack/calendar.json")
# the hash epm locked for calendar 0.1.2 from a git checkout
grep -q f4cceef46e395e35d00e90a453dd244cc75529f2daff5643381751725ae81d18 <<<"$meta" || fail 'tree hash of 0.1.2 differs from epm'
[ "$(curl -s -o /dev/null -w '%{http_code}' "localhost:$PORT/p/nobody/nothing.json")" = 404 ] || fail 'unknown package is not a 404'
loc=$(curl -s -o /dev/null -w '%{redirect_url}' "localhost:$PORT/dl/echopack/calendar/0.1.2")
[[ "$loc" == https://codeload.github.com/echopack/calendar/tar.gz/* ]] || fail "download redirects to $loc"
curl -fs "localhost:$PORT/search.json?q=calendar" | grep -q '"name":"echopack/calendar"' || fail 'search.json'
# downloads wait in the server until a flush, once a minute or when it stops: stop it and start again
kill -TERM "$SERVER"
wait "$SERVER" || true
serve

# the API: nothing without a session, everything signed with one
base="http://127.0.0.1:$PORT"
source scripts/sign.sh
[ "$(curl -s -o /dev/null -w '%{http_code}' "$base/api/v1/stats/echopack/calendar?days=1")" = 401 ] || fail 'unsigned API request answered'
sess="$(opensession)"
[ -n "${sess% *}" ] || fail 'no session opened'
total=$(as "$sess" GET '/api/v1/stats/echopack/calendar?days=1' '' | sed 's/.*"total":\([0-9]*\).*/\1/')
[ "$total" = 1 ] || fail "downloads counted: $total"
as "$sess" GET '/api/v1/dependents/echopack/calendar' '' | grep -q '"results":\[' || fail 'dependents'
[ "$(scode "$sess" GET /api/v1/dependents/nobody/nothing '')" = 404 ] || fail 'dependents of an unknown package is not a 404'
[ "$(scode "${sess% *} nope" GET /api/v1/overview '')" = 401 ] || fail 'a wrong signature answered'
[ "$(scode "$sess" GET /api/v1/me '')" = 401 ] || fail 'a session for nobody is somebody'
# a public tool's requires are listed as tools, and reread brings them back to an older version
tools='"tools":[{"name":"ecotest","requires":[{"name":"echolang/libcommand"'
./ecobuild/pack import --repository https://github.com/echolang/ecotest | tail -1
curl -fs "localhost:$PORT/p/echolang/ecotest.json" | grep -qF "$tools" || fail 'ecotest lists no tools'
# the documents are stored: clear them with the tools, as if they were written before pack read tools
docker exec "$NAME" psql -q -U pack -d pack -c 'update versions set tools = null' -c 'delete from package_documents' >/dev/null
curl -fs "localhost:$PORT/p/echolang/ecotest.json" | grep -qF "$tools" && fail 'tools survived being cleared'
./ecobuild/pack reread --package echolang/ecotest >/dev/null
curl -fs "localhost:$PORT/p/echolang/ecotest.json" | grep -qF "$tools" || fail 'reread brought no tools back'
# and so does reading the tags again, as a sync or a publish does
docker exec "$NAME" psql -q -U pack -d pack -c 'update versions set tools = null' -c 'delete from package_documents' >/dev/null
./ecobuild/pack import --repository https://github.com/echolang/ecotest | grep -q 'requires and tools read again' || fail 'an import did not read the tools again'
curl -fs "localhost:$PORT/p/echolang/ecotest.json" | grep -qF "$tools" || fail 'an import brought no tools back'
echo "smoke: ok"
