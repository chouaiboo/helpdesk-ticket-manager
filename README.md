# NorthDesk ITSM

Prototype de gestion de tickets en français, construit avec Laravel 11, React 18, TypeScript, MySQL 8 et Redis. Il permet de consulter, créer, modifier et faire avancer des tickets fictifs.

## Organisation

- `backend/` contient l’API Laravel, les migrations et les traitements en file.
- `frontend/` contient l’interface React et le serveur de développement Vite.
- `docker-compose.yml` décrit MySQL, Redis, l’API, le worker et le front.
- [Schéma de données](docs/schema.md), [décisions](DECISIONS.md) et [rapport de livraison](RAPPORT-V3.md).

## Démarrage local

Prérequis du backend avec PHP 8.2 ou supérieur, Composer et les extensions requises par Laravel. Le front utilise Node.js 20.19 ou supérieur et npm.

Dans `backend`, exécuter `composer install`. La résolution de Laravel 11 a été refusée par la version de Composer utilisée pour cette livraison. Aucun verrou Composer Laravel 11 validé n’est fourni. Cette étape doit réussir avant de lancer l’API.

Avec une base MySQL locale configurée et Redis disponible, lancer `php artisan migrate` puis `php artisan db:seed` pour ajouter les exemples fictifs. Démarrer l’API avec `php artisan serve` et le worker avec `php artisan queue:work`.

Dans `frontend`, lancer `npm ci` puis `npm run dev`. Vite transmet les appels `/api` à `http://127.0.0.1:8000` par défaut. La variable `VITE_API_PROXY_TARGET` permet de choisir une autre adresse.

## Docker

Le fichier Compose attend les variables locales `NORTHDESK_DB_PASSWORD` et `NORTHDESK_DB_ROOT_PASSWORD`. Ne pas les enregistrer dans Git. Une fois les dépendances Composer résolues et les variables disponibles, `docker compose up --build` démarre les services. L’interface est prévue sur `http://127.0.0.1:5173`.

Docker était absent de la machine de validation. Le démarrage complet reste à vérifier.

## Vérifications

Dans `frontend`, lancer `npm run test`, `npm run lint` et `npm run build`.

Dans `backend`, une installation Laravel 11 fonctionnelle permet de lancer `php vendor/bin/phpunit`. Les tests utilisent SQLite en mémoire. `php artisan northdesk:explain` affiche le plan de la requête des tickets ouverts sur la base configurée.

L’API expose `/api/categories`, `/api/summary` et `/api/tickets`. La liste accepte les paramètres `status`, `priority`, `category_id`, `page` et `per_page`. Les transitions passent par `POST /api/tickets/{id}/transition`.

## Limites

Ce prototype ne comporte pas de gestion des autorisations ni de notes internes. Ne pas l’exposer à des utilisateurs réels ou y saisir des données sensibles. Les fonctions et contrôles non livrés sont détaillés dans le rapport.

