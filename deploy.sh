#!/bin/bash
# Runs on the server, started by GitHub Actions after main changes.
set -euo pipefail

export COMPOSE_FILE=docker-compose.prod.yml
export COMPOSE_ENV_FILES=.env.production

docker compose pull --quiet
# Before "up": if a migration fails, the script stops here and the old
# version keeps running.
docker compose run --rm -T migrate
docker compose up -d --remove-orphans
docker image prune -f