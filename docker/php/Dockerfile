# syntax=docker/dockerfile:1
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock* ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

FROM php:8.3-fpm-alpine
RUN apk add --no-cache mysql-client icu-libs libzip oniguruma \
 && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev libzip-dev oniguruma-dev \
 && docker-php-ext-install pdo_mysql mbstring bcmath intl zip pcntl opcache \
 && pecl install redis && docker-php-ext-enable redis \
 && apk del .build-deps
WORKDIR /var/www/html
COPY backend/ ./
COPY --from=vendor /app/vendor ./vendor
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
RUN rm -f bootstrap/cache/*.php storage/logs/*.log  && rm -rf storage/framework/cache/data/* storage/framework/sessions/* storage/framework/views/*.php  && composer dump-autoload --optimize --no-scripts \
 && php artisan package:discover --ansi \
 && mkdir -p storage/app/public storage/framework/{cache,sessions,views} storage/logs bootstrap/cache \
 && chown -R www-data:www-data storage bootstrap/cache \
 && chmod -R ug+rwX storage bootstrap/cache
COPY docker/php/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint
USER www-data
ENTRYPOINT ["entrypoint"]
CMD ["php-fpm"]
