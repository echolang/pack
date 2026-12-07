# Helpers for talking to pack's API over curl: every request under /api/v1 is signed with a session.
# Sourced by smoke.sh; set `base` (http://127.0.0.1:<port>) before calling them.
#
#   sess="$(opensession)"                       # a session for nobody
#   sess="$(opensession pack_...)"              # a session for an API token's owner
#   as "$sess" GET /api/v1/me ''                # a signed request: method, target, body

field() { sed -n "s/.*\"$1\":\"\([^\"]*\)\".*/\1/p"; }

# opens a session, for nobody or, given a pack_ token as $1, for its owner; prints "<id> <secret>"
opensession() {
    local s data='{}'
    [ -n "${1:-}" ] && data="{\"token\":\"$1\"}"
    s="$(curl -s -X POST -H 'Content-Type: application/json' --data-binary "${data}" "${base}/api/v1/auth/session")"
    printf '%s %s' "$(printf '%s' "${s}" | field id)" "$(printf '%s' "${s}" | field secret)"
}

# the Authorization header of a request signed with session $1: method, target (path and query as
# sent), body, and optionally the unix time to sign with
authz() {
    local sid="${1%% *}" secret="${1#* }" method="$2" target="$3" body="$4" ts="${5:-$(date +%s)}" digest sig
    digest="$(printf '%s' "${body}" | openssl dgst -sha256 -hex | awk '{print $NF}')"
    sig="$(printf '%s\n%s\n%s\n%s' "${method}" "${target}" "${ts}" "${digest}" | openssl dgst -sha256 -hmac "${secret}" -hex | awk '{print $NF}')"
    printf 'Authorization: Nexus-Sig id=%s,ts=%s,sig=%s' "${sid}" "${ts}" "${sig}"
}

# curl signed with session $1: method $2, target $3, JSON body $4 (empty for none), any more curl
# arguments after
as() {
    local sess="$1" method="$2" target="$3" data="$4"
    shift 4
    local args=(-s -X "${method}" -H "$(authz "${sess}" "${method}" "${target}" "${data}")")
    [ -n "${data}" ] && args+=(-H 'Content-Type: application/json' --data-binary "${data}")
    curl "${args[@]}" "$@" "${base}${target}"
}
scode() { as "$@" -o /dev/null -w '%{http_code}'; }
