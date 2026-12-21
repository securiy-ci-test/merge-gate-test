#!/usr/bin/env bash
# R3-1-F acceptance probes (test only). Prints HTTP codes and labels, never a token.
set -u
MODE="$1"
BASE="${REPORT_BASE:-https://app.staging-securiy.dev}"
PATH_OK="/v1/deploy-ops/deploy-reports/weubseiVngwJTSXPC6zZDA46XM3XxX1z"
PATH_UNKNOWN="/v1/deploy-ops/deploy-reports/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
SHA="$GITHUB_SHA"
OTHER_SHA="$(git rev-parse HEAD~1)"
body() { jq -c -n --arg phase "$1" --arg sha "$2" '{phase:$phase,deployed_sha:$sha}'; }
token_for() { # $1 path, $2 body -> sets TOKEN
  local hash aud enc sep
  hash=$(printf 'POST\n%s\n%s' "$1" "$2" | openssl dgst -sha256); hash="${hash##* }"
  aud="${BASE}/deploy-report/v1/${hash}"; enc=$(jq -rn --arg a "$aud" '$a|@uri')
  sep='?'; case "$ACTIONS_ID_TOKEN_REQUEST_URL" in *\?*) sep='&';; esac
  TOKEN=$(curl -sS -H "Authorization: Bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" -H "Accept: application/json; api-version=2.0" \
    "${ACTIONS_ID_TOKEN_REQUEST_URL}${sep}audience=${enc}" | jq -r '.value // empty')
}
post() { # $1 label, $2 path, $3 body, uses TOKEN
  local code
  code=$(printf '%s' "$3" | curl -sS --max-time 15 -o /dev/null -w '%{http_code}' -X POST \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data-binary @- "${BASE}$2" 2>/dev/null) || code=000
  echo "PROBE $1 -> $code"
}
send() { token_for "$2" "$3"; post "$1" "$2" "$3"; }
case "$MODE" in
  refusals)
    B=$(body started "$SHA")
    ok=0; other=0
    for i in $(seq 1 200); do
      c=$(printf '%s' "$B" | curl -sS --max-time 10 -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer junk.$i.x" \
        -H "Content-Type: application/json" --data-binary @- "${BASE}${PATH_OK}" 2>/dev/null) || c=000
      if [ "$c" = "401" ]; then ok=$((ok+1)); else other=$((other+1)); echo "burst $i -> $c"; fi
    done
    echo "PROBE burst200 401=$ok other=$other"
    send started_good "$PATH_OK" "$B"
    # one byte changed: token made for B, body with the last hex digit of the sha changed
    BAD=$(body started "${SHA:0:39}$( [ "${SHA:39:1}" = 0 ] && echo 1 || echo 0 )")
    token_for "$PATH_OK" "$B"; post body_one_byte "$PATH_OK" "$BAD"
    send unknown_id "$PATH_UNKNOWN" "$B"
    S=$(body succeeded "$SHA")
    send succeeded_good "$PATH_OK" "$S"
    post same_token_again "$PATH_OK" "$S"
    send succeeded_new_token "$PATH_OK" "$S"
    ;;
  conflict)
    send started_good "$PATH_OK" "$(body started "$SHA")"
    send started_other_body "$PATH_OK" "$(body started "$OTHER_SHA")"
    send started_other_body_again "$PATH_OK" "$(body started "$OTHER_SHA")"
    send succeeded_good "$PATH_OK" "$(body succeeded "$SHA")"
    ;;
  failed)
    send started_good "$PATH_OK" "$(body started "$SHA")"
    send failed "$PATH_OK" "$(body failed "$SHA")"
    ;;
  overlap)
    send started_good "$PATH_OK" "$(body started "$SHA")"
    sleep "${OVERLAP_SLEEP:-90}"
    send succeeded_good "$PATH_OK" "$(body succeeded "$SHA")"
    ;;
  expired)
    B=$(body started "$SHA"); token_for "$PATH_OK" "$B"
    echo "PROBE token_taken_at $(date -u +%H:%M:%SZ)"; sleep 990
    post expired_16min "$PATH_OK" "$B"
    ;;
  *) echo "unknown mode"; exit 1;;
esac
exit 0
