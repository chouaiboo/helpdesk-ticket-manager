# Single-container hosted demo: React build served by Laravel, SQLite seeded on boot.
# For the full production stack (MySQL/Redis/MailHog/queue/scheduler) use docker-compose.yml.
FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY frontend/ ./
ENV VITE_API_URL=/api VITE_DEMO_MODE=false
RUN npm run build

FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock* ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

FROM php:8.3-cli-alpine
RUN apk add --no-cache icu-libs libzip oniguruma sqlite-libs libpq \
 && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev libzip-dev oniguruma-dev sqlite-dev libpq-dev \
 && docker-php-ext-install pdo_sqlite pdo_mysql pdo_pgsql mbstring bcmath intl zip pcntl opcache \
 && apk del .build-deps
WORKDIR /var/www/html
COPY backend/ ./
COPY --from=vendor /app/vendor ./vendor
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=frontend-build /app/dist/ ./public/
RUN rm -f bootstrap/cache/*.php storage/logs/*.log  && rm -rf storage/framework/cache/data/* storage/framework/sessions/* storage/framework/views/*.php  && composer dump-autoload --optimize --no-scripts \
 && php artisan package:discover --ansi \
 && mkdir -p storage/app/public storage/framework/{cache,sessions,views} storage/logs bootstrap/cache database \
 && chmod -R ug+rwX storage bootstrap/cache database
COPY deploy/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint
ENV APP_ENV=production APP_DEBUG=false \
    DB_CONNECTION=sqlite DB_DATABASE=/var/www/html/database/database.sqlite \
    CACHE_STORE=file SESSION_DRIVER=file QUEUE_CONNECTION=sync MAIL_MAILER=log \
    PHP_CLI_SERVER_WORKERS=4
EXPOSE 10000
ENTRYPOINT ["entrypoint"]
