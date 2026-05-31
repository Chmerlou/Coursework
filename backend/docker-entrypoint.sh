#!/bin/sh
set -e

echo "[entrypoint] Waiting for PostgreSQL..."
until pg_isready -h db -U fishfleet -d fishfleet > /dev/null 2>&1; do
  sleep 1
done
echo "[entrypoint] PostgreSQL is ready."

echo "[entrypoint] Applying Prisma migrations..."
npx prisma migrate deploy

echo "[entrypoint] Applying SQL triggers..."
PGPASSWORD=fishfleet psql -h db -U fishfleet -d fishfleet -f prisma/triggers.sql -v ON_ERROR_STOP=1 > /dev/null
echo "[entrypoint] Triggers applied."

if [ "$AUTO_SEED" = "true" ]; then
  COUNT=$(PGPASSWORD=fishfleet psql -h db -U fishfleet -d fishfleet -tAc "SELECT COUNT(*) FROM users" 2>/dev/null || echo "0")
  if [ "$COUNT" = "0" ]; then
    echo "[entrypoint] Database is empty — running seed..."
    node prisma/seed.js
  else
    echo "[entrypoint] Database already contains $COUNT users — skipping seed."
  fi
fi

echo "[entrypoint] Starting application: $@"
exec "$@"
