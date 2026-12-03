#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../vm1"
umask 077
set -C
if [ ! -e .env ]; then
  printf 'KRAFT_ID=%s\nPG_SECRET=%s\nS3_SECRET=%s\nSUPERSET_KEY=%s\n' \
    "$(python3 -c 'import uuid,base64; print(base64.urlsafe_b64encode(uuid.uuid4().bytes).decode().rstrip("="))')" \
    "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" "$(openssl rand -hex 40)" > .env
fi
if [ ! -e .docente ]; then openssl rand -hex 20 > .docente; fi
