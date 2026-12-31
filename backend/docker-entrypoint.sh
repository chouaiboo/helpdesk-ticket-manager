#!/bin/sh
# Prépare Laravel au démarrage du conteneur, puis lance la commande demandée.
set -e

# Premier démarrage : .env avec MySQL ("db" = service de docker-compose.yml)
if [ ! -f .env ]; then
    sed 's/^DB_CONNECTION=.*/DB_CONNECTION=mysql\nDB_HOST=db\nDB_PORT=3306\nDB_DATABASE=helpdesk\nDB_USERNAME=helpdesk\nDB_PASSWORD=helpdesk/' .env.example > .env
fi

composer install --no-interaction --prefer-dist

grep -q '^APP_KEY=base64:' .env || php artisan key:generate --force

php artisan migrate --force

exec "$@"
