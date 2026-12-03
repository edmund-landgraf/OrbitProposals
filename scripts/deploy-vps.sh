#!/usr/bin/env bash
# Orbit Proposals VPS: pull, import/build app if present, restart orbit-web (+ API/MCP when configured).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DO_MIGRATE=0
SKIP_PULL=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --migrate) DO_MIGRATE=1 ;;
    --skip-pull) SKIP_PULL=1 ;;
    -h|--help)
      echo "Usage: $0 [--skip-pull] [--migrate]"
      exit 0
      ;;
    *) echo "Unknown: $1" >&2; exit 2 ;;
  esac
  shift
done

if [[ "$SKIP_PULL" -eq 0 ]]; then
  git pull --ff-only origin main
fi

if [[ -f app/package.json ]]; then
  echo "==> app npm install"
  npm --prefix app install
  echo "==> unwh-mcp npm install"
  npm --prefix app/unwh-mcp install
  npx --prefix app prisma generate --schema app/prisma/schema.prisma
  if [[ "$DO_MIGRATE" -eq 1 ]]; then
    npx --prefix app prisma migrate deploy --schema app/prisma/schema.prisma
  fi
  npx --prefix app playwright install chromium
  echo "==> app build:all"
  npm --prefix app run build:all
fi

if [[ -f orbit-console/package.json ]]; then
  echo "==> orbit-console npm install"
  npm --prefix orbit-console install
  if [[ "$DO_MIGRATE" -eq 1 ]]; then
    echo "==> orbit-console database migrations"
    npm --prefix orbit-console run db:migrate
  fi
  echo "==> orbit-console build"
  npm --prefix orbit-console run build
fi

echo "==> pm2 restart Orbit Proposals services"
if pm2 describe orbit-web &>/dev/null; then
  pm2 startOrReload ecosystem.config.cjs --update-env
else
  echo "First deploy: sudo bash deploy/install-orbit-proposals.sh" >&2
  exit 1
fi

sleep 2
curl -sS -o /dev/null -w "home %{http_code}\n" http://127.0.0.1:3300/ || true
