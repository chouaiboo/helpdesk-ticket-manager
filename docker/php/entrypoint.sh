#!/bin/sh
set -e
cd /var/www/html

# Generate APP_KEY once and persist it in the storage volume (never baked into the image).
if [ -z "$APP_KEY" ]; then
  # Non-backend containers wait for the backend to create the shared key.
  if [ "$1" != "php-fpm" ]; then
    i=0; while [ ! -f storage/app/.app_key ] && [ $i -lt 60 ]; do sleep 2; i=$((i+1)); done
  fi
  if [ -f storage/app/.app_key ]; then
    APP_KEY="$(cat storage/app/.app_key)"
  else
    APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
    mkdir -p storage/app
    printf '%s' "$APP_KEY" > storage/app/.app_key
    chmod 600 storage/app/.app_key || true
  fi
  export APP_KEY
fi

# Only the main backend container migrates/seeds; queue & scheduler wait for it via depends_on
# and simply run their command (they share the same entrypoint, so guard by command).
case "$1" in
  php-fpm)
    echo "Waiting for MySQL at ${DB_HOST:-mysql}:${DB_PORT:-3306}..."
    until php -r 'try { new PDO("mysql:host=".getenv("DB_HOST").";port=".getenv("DB_PORT"), getenv("DB_USERNAME"), getenv("DB_PASSWORD")); exit(0);} catch (Throwable $e) { exit(1); }'; do
      sleep 2
    done
    php artisan migrate --force
    php artisan db:seed --force
    php artisan storage:link || true
    ;;
esac

exec "$@"
