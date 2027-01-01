#!/bin/bash
# Runs on the server every night, started by cron. Saves an encrypted copy
# of the database to Backblaze B2.
set -euo pipefail
cd "$(dirname "$0")"

export COMPOSE_FILE=docker-compose.prod.yml
export COMPOSE_ENV_FILES=.env.production

# Public key: it can only encrypt. The private key is never on the server.
AGE_KEY=age1...
BUCKET=b2:YOUR-BUCKET-NAME
NAME=betterhealth-$(date -u +%Y-%m-%d).dump.age

# A temporary folder, deleted when the script ends, even after an error.
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

docker compose exec -T db pg_dump -U betterhealth -Fc betterhealth | age -r "$AGE_KEY" > "$TMP/$NAME"
rclone copy "$TMP/$NAME" "$BUCKET"
rclone delete --min-age 30d "$BUCKET"
echo "$(date -u) saved $NAME"