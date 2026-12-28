#!/bin/sh
set -e
cd /var/www/html
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost}}"
export APP_KEY="${APP_KEY:-base64:$(php -r 'echo base64_encode(random_bytes(32));')}"
if [ -n "$DATABASE_URL" ]; then
  # Persistent hosted database (e.g. Render Postgres): data survives restarts.
  export DB_CONNECTION=pgsql DB_URL="$DATABASE_URL"
else
  touch database/database.sqlite
fi
# Migrate + seed on every boot (seeders are idempotent; existing tickets are kept).
php artisan migrate --force
php artisan db:seed --force
php artisan config:cache || true
php artisan route:cache || true
# SLA recalculation + weekly report in the background.
php artisan schedule:work &
exec php artisan serve --host=0.0.0.0 --port="${PORT:-10000}"
