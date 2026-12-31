# helpdesk-ticket-manager
[![CI](https://github.com/chouaiboo/helpdesk-ticket-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/chouaiboo/helpdesk-ticket-manager/actions/workflows/ci.yml)

Application de gestion de tickets help desk — React + Laravel + MySQL, Docker, projet DevOps de chouaib elhaddad, technicien service desk L1/L2.

## Démarrer sans Docker (SQLite)

Prérequis : PHP 8.4.1 ou plus, Composer, Node.js 22.22 ou plus.

Première fois :

```bash
cd backend
composer run setup
cd ../frontend
npm ci
```

Remplir la base avec les données fictives (efface les données existantes) :

```bash
cd backend
php artisan migrate:fresh --seed
```

Ensuite, sous Windows : double-cliquer sur `dev.bat` (dépendances, migrations, tests, puis les deux serveurs).

Ou à la main, dans deux terminaux :

```bash
cd backend
php artisan serve
```

```bash
cd frontend
npm run dev
```

Tests : `php artisan test` dans `backend`.

## Démarrer avec Docker (MySQL)

Prérequis : Docker Desktop lancé. Si `backend/.env` existe déjà (mode sans Docker), le supprimer : Docker en recrée un configuré pour MySQL.

```bash
docker compose up --build
docker compose exec backend php artisan migrate:fresh --seed
docker compose exec backend php artisan test
docker compose down
```

## Comptes de démonstration

Mot de passe pour tous : `password`

| Rôle | E-mail |
|---|---|
| Admin | admin@helpdesk.test |
| Technicien N1 | n1@helpdesk.test |
| Technicien N2 | n2@helpdesk.test |
| Demandeur | demandeur@helpdesk.test |

## Adresses

| Service | Adresse |
|---|---|
| Application React | http://localhost:5173 |
| API Laravel | http://localhost:8000/api/health |
| MySQL (Docker seulement) | `localhost:3307`, base / utilisateur / mot de passe : `helpdesk` |

## API

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/inscription` | public, crée un demandeur |
| POST | `/api/connexion` | public, renvoie un token valable 8 h |
| GET | `/api/moi` | connecté |
| POST | `/api/deconnexion` | connecté, annule le token |
| GET | `/api/tickets` | demandeur : ses tickets ; autres rôles : tous |
| POST | `/api/tickets` | demandeur |
| GET | `/api/tickets/{id}` | propriétaire, techniciens, admin |
| PUT | `/api/tickets/{id}` | demandeur tant que le ticket n'est pas pris en charge ; techniciens et admin sauf ticket fermé |
| PUT | `/api/tickets/{id}/assignation` | techniciens et admin, `technicien_id` ou `null` ; un N1 n'assigne qu'à un N1 |
| PUT | `/api/tickets/{id}/statut` | voir le tableau ci-dessous |
| POST | `/api/tickets/{id}/escalade` | N1 assigné, `technicien_id` (N2) et `note` |
| GET | `/api/tickets/{id}/commentaires` | comme le ticket ; le demandeur ne reçoit pas les notes internes |
| POST | `/api/tickets/{id}/commentaires` | `texte` et `type` (`client` ou `interne`) ; demandeur : toujours `client` ; refusé si fermé |
| DELETE | `/api/tickets/{id}` | admin |
| GET | `/api/categories` | connecté |
| GET | `/api/techniciens` | techniciens et admin |
| PUT | `/api/tickets/{id}/article` | technicien assigné, `article_kb_id` ou `null` |
| GET | `/api/articles`, `/api/articles/{id}` | techniciens et admin ; filtre `recherche` |
| POST, PUT, DELETE | `/api/articles` | N2 et admin ; `ticket_id` facultatif à la création |
| GET | `/api/statistiques` | demandeur : ses tickets ; autres rôles : tous |
| GET, POST, PUT, DELETE | `/api/utilisateurs` | admin |
| POST, PUT, DELETE | `/api/categories` | admin |
| GET, PUT | `/api/slas`, `/api/slas/{priorite}` | admin |

Filtres de la liste : `statut`, `priorite`, `categorie_id`, `technicien_id` (un id ou `aucun`), `en_retard` (`1`), `recherche`, `page`.

| Passage de statut | Qui |
|---|---|
| Nouveau → En cours | technicien assigné, ou n'importe quel technicien si personne n'est assigné |
| En cours → En attente, En cours → Résolu, En attente → En cours | technicien assigné |
| En attente → En cours | aussi automatique quand le demandeur répond |
| Résolu → Fermé | demandeur du ticket ou admin |
| Résolu → En cours, Fermé → En cours (réouverture) | N2 |

Collection Postman à importer : `docs/postman_collection.json`. Lancer d'abord « Connexion », le token est gardé pour les autres requêtes.

Sinon, en-têtes à envoyer : `Accept: application/json` et `Authorization: Bearer <token>`.

## Intégration continue

À chaque push, GitHub Actions (`.github/workflows/ci.yml`) lance :

1. **API** : style du code (Pint), puis tous les tests sur SQLite et sur MySQL.
2. **Interface** : lint et build de production.
3. **Docker** : démarrage des trois conteneurs, puis connexion à l'application à travers React, Laravel et MySQL.

## Structure

- `backend/` : API Laravel
- `frontend/` : interface React (Vite)
- `docs/` : cahier des charges et UML
