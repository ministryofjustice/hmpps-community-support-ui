#!/usr/bin/env bash
# Usage: ./scripts/seed-ndelius-person.sh [CRN]
# Requires jq, curl and WireMock running at http://localhost:9091.
# Saves crn-<CRN>.json and imports it without restarting WireMock.
# Existing files are never overwritten. On import failure, the saved file is
# retained; retry with:
#   curl --fail-with-body -H 'Content-Type: application/json' \
#     --data-binary @wiremock_mappings/crn-<CRN>.json \
#     http://localhost:9091/__admin/mappings/import

set -euo pipefail

if [[ $# -gt 1 || ${1:-} == --help || ${1:-} == -h ]]; then
  echo "Usage: $0 [CRN] (default: generate X followed by six digits)"
  [[ $# -le 1 ]]
  exit
fi

for command in jq curl; do
  if ! command -v "$command" > /dev/null 2>&1; then
    echo "ERROR: $command is required." >&2
    exit 1
  fi
done

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
MAPPINGS_DIR="$SCRIPT_DIR/../wiremock_mappings"
CRN="${1:-}"

if [[ $# -eq 0 ]]; then
  while :; do
    printf -v CRN 'X%06d' "$(((RANDOM * 32768 + RANDOM) % 1000000))"
    [[ -e "$MAPPINGS_DIR/crn-$CRN.json" || -L "$MAPPINGS_DIR/crn-$CRN.json" ]] || break
  done
elif [[ ! "$CRN" =~ ^[[:alnum:]]+$ ]]; then
  echo "ERROR: CRN must contain only letters and digits." >&2
  exit 1
fi

OUTPUT="$MAPPINGS_DIR/crn-$CRN.json"
if [[ -e "$OUTPUT" || -L "$OUTPUT" ]]; then
  echo "ERROR: $OUTPUT already exists; choose a different CRN." >&2
  exit 1
fi

TEMP_FILE="$(mktemp "$MAPPINGS_DIR/.ndelius-person.XXXXXX")"
trap 'rm -f -- "$TEMP_FILE"' EXIT

jq -n --arg crn "$CRN" -f "$SCRIPT_DIR/ndelius-person.jq" > "$TEMP_FILE"
if ! ln "$TEMP_FILE" "$OUTPUT"; then
  echo "ERROR: Could not create $OUTPUT; existing files are never overwritten." >&2
  exit 1
fi
echo "Saved $OUTPUT (CRN: $CRN)"

if ! curl --fail-with-body --silent --show-error \
  --connect-timeout 5 --max-time 30 \
  -H 'Content-Type: application/json' \
  --data-binary "@$OUTPUT" \
  http://localhost:9091/__admin/mappings/import; then
  echo "ERROR: WireMock import failed for CRN $CRN. The JSON file has been retained at $OUTPUT; see the script header for the retry command." >&2
  exit 1
fi

printf '\nLoaded nDelius mappings for CRN %s.\n' "$CRN"
