#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -n "${PYTHON_BIN:-}" ]; then
  PY="$PYTHON_BIN"
elif [ -x "$ROOT_DIR/.venv/bin/python" ]; then
  PY="$ROOT_DIR/.venv/bin/python"
elif command -v python3 >/dev/null 2>&1; then
  PY="python3"
else
  PY="python"
fi

export DIAGNOSIA_DB="${DIAGNOSIA_DB:-/tmp/diagnosia_runtime/db/diagnosia.db}"
export DIAGNOSIA_DOCUMENTS="${DIAGNOSIA_DOCUMENTS:-/tmp/diagnosia_runtime/documents}"
export DIAGNOSIA_DOCUMENT_KEY_FILE="${DIAGNOSIA_DOCUMENT_KEY_FILE:-/tmp/diagnosia_keys/document-keys.json}"

mkdir -p "$(dirname "$DIAGNOSIA_DB")" "$DIAGNOSIA_DOCUMENTS" "$(dirname "$DIAGNOSIA_DOCUMENT_KEY_FILE")"

if [ ! -f "$DIAGNOSIA_DOCUMENT_KEY_FILE" ]; then
  "$PY" -m backend.operator_cli generate-key --path "$DIAGNOSIA_DOCUMENT_KEY_FILE"
fi
chmod 600 "$DIAGNOSIA_DOCUMENT_KEY_FILE"

SEED_MARKER="${DIAGNOSIA_DB}.seeded"
if [ ! -f "$SEED_MARKER" ]; then
  echo "Seeding synthetic hospital accounts into $DIAGNOSIA_DB..."
  if DIAGNOSIA_ENV=development DIAGNOSIA_HTTPS=0 "$PY" -m backend.synthetic.seed_accounts --patients 24 --with-login 10; then
    touch "$SEED_MARKER"
  else
    rm -f "$DIAGNOSIA_DB"
    exit 1
  fi
fi

export DIAGNOSIA_ENV="${DIAGNOSIA_ENV:-staging}"
export DIAGNOSIA_HTTPS="${DIAGNOSIA_HTTPS:-1}"
export DIAGNOSIA_DEMO_MODE="${DIAGNOSIA_DEMO_MODE:-1}"
export DIAGNOSIA_DEMO_OUTSIDE_DEVELOPMENT="${DIAGNOSIA_DEMO_OUTSIDE_DEVELOPMENT:-1}"

exec "$PY" -m uvicorn backend.app:app \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --workers 1 \
  --proxy-headers \
  --forwarded-allow-ips='*'
