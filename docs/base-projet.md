# Base du projet — Helpdesk Ticket Manager

**Auteur :** chouaib elhaddad, technicien service desk L1/L2 (Munisys, mission Attijariwafa Bank)
**Dépôt :** https://github.com/chouaiboo/helpdesk-ticket-manager
**Objectif :** apprendre le DevOps par un projet réel de gestion de tickets, et montrer des preuves aux recruteurs (GitHub, LinkedIn) pour passer de N1 à N2.

---

## 1. Cahier des charges (version simple)

### 1.1 Contexte
Au service desk, les incidents et demandes arrivent par tickets (ServiceNow au travail). Ce projet recrée, en petit, un outil de gestion de tickets moderne, pour apprendre le développement web, Docker, les tests et la CI/CD.

### 1.2 Utilisateurs et rôles
- **Demandeur (client)** : crée un ticket, suit son statut, répond aux questions.
- **Technicien N1** : prend les tickets, fait le premier diagnostic, escalade si besoin.
- **Technicien N2** : diagnostic avancé, cause racine, résolution, documentation.
- **Admin** : gère les utilisateurs, les catégories et les SLA.

### 1.3 Fonctionnalités (MVP)
1. Connexion / inscription (rôles N1, N2, admin, demandeur).
2. Créer un ticket : titre, description, catégorie, priorité (P1 à P4).
3. Liste des tickets avec filtres : statut, priorité, assigné, catégorie.
4. Assigner un ticket à un technicien.
5. Changer le statut : Nouveau → En cours → En attente → Résolu → Fermé.
6. Commentaires : réponse client (visible) et note interne (techniciens seulement).
7. SLA simple : délai cible selon la priorité, alerte si dépassé.
8. Tableau de bord : nombre de tickets par statut et par priorité (graphique).
9. Base de connaissances simple : articles de résolution (titre + solution).

### 1.4 Hors périmètre (plus tard)
Notifications e-mail, chat en direct, application mobile, IA de classement automatique des tickets.

### 1.5 Règles métier
- Un ticket fermé ne peut plus être modifié, seulement rouvert par un N2.
- La note interne n'est jamais visible par le demandeur.
- Priorité P1 = service arrêté, SLA 4 h ; P2 = 8 h ; P3 = 24 h ; P4 = 72 h.
- Aucune donnée réelle de la banque dans le projet : données fictives uniquement.

---

## 2. UML

### 2.1 Diagramme de cas d'utilisation

```mermaid
flowchart LR
    Demandeur --> UC1[Créer un ticket]
    Demandeur --> UC2[Suivre mon ticket]
    Demandeur --> UC3[Répondre au technicien]
    N1[Technicien N1] --> UC4[Prendre en charge]
    N1 --> UC5[Premier diagnostic]
    N1 --> UC6[Escalader en N2]
    N2[Technicien N2] --> UC7[Diagnostic avancé]
    N2 --> UC8[Résoudre et documenter]
    Admin --> UC9[Gérer utilisateurs et SLA]
```

### 2.2 Diagramme de classes

```mermaid
classDiagram
    class User {
        +id
        +nom
        +email
        +role (demandeur/N1/N2/admin)
    }
    class Ticket {
        +id
        +titre
        +description
        +priorite (P1-P4)
        +statut
        +cree_le
        +sla_echeance
    }
    class Commentaire {
        +id
        +texte
        +type (client/interne)
        +cree_le
    }
    class Categorie {
        +id
        +nom
    }
    class ArticleKB {
        +id
        +titre
        +solution
    }
    User "1" --> "*" Ticket : crée
    User "1" --> "*" Ticket : assigné à
    Ticket "*" --> "1" Categorie
    Ticket "1" --> "*" Commentaire
    User "1" --> "*" Commentaire : écrit
    Ticket "*" --> "0..1" ArticleKB : résolu par
```

### 2.3 Diagramme de séquence (création et résolution)

```mermaid
sequenceDiagram
    Demandeur->>Application: Crée un ticket (P2)
    Application->>Base de données: Enregistre + calcule SLA
    Technicien N1->>Application: Prend en charge, diagnostic
    alt Résolu en N1
        Technicien N1->>Application: Résout + commentaire client
    else Escalade
        Technicien N1->>Application: Note interne + assigne N2
        Technicien N2->>Application: Cause racine + résolution + article KB
    end
    Application->>Demandeur: Statut Résolu
```

### 2.4 Cycle de vie d'un ticket

```mermaid
stateDiagram-v2
    Nouveau --> EnCours: prise en charge
    EnCours --> EnAttente: info demandée au client
    EnAttente --> EnCours: réponse client
    EnCours --> Resolu: solution appliquée
    Resolu --> Ferme: validation client
    Resolu --> EnCours: réouverture N2
    Ferme --> EnCours: réouverture N2
```

---

## 3. Outils à travailler

### 3.1 Stack du projet
| Outil | Rôle | À apprendre |
|---|---|---|
| VS Code | Éditeur en local | raccourcis, terminal intégré, extensions |
| Git + GitHub | Versions, dépôt public | commit, branch, push, pull request |
| React (Vite) | Frontend | composants, formulaires, appels API |
| Laravel (PHP) | Backend API | routes, contrôleurs, migrations, Eloquent |
| MySQL | Base de données | tables, relations, requêtes |
| Docker + Docker Compose | Environnement | conteneurs, volumes, .env |
| GitHub Actions | CI/CD | tests automatiques à chaque push |
| Postman | Tester l'API | requêtes GET/POST, token |

### 3.2 Outils de l'agent Chobe (plan 2027)
GitHub (connecté ✅), Google Calendar, Todoist, Notion, Gmail, Google Drive, Google Docs, Slack, Zapier, Parallel MCP, Airtable, API de tickets.
Règle de sécurité : lecture seule quand c'est possible, validation de chaque action, aucune donnée de la banque.

### 3.3 Outils métier à maîtriser pour le N2
ServiceNow (badges obtenus ✅), Jira Service Management (en cours), ITIL Foundation (après), PowerShell, Active Directory, diagnostic réseau (DNS, DHCP, VPN).

---

## 4. Présentation (plan des slides)

1. **Titre** — Helpdesk Ticket Manager, par chouaib elhaddad, technicien service desk L1/L2.
2. **Le problème** — au service desk, tout passe par les tickets ; je voulais comprendre l'outil de l'intérieur.
3. **La solution** — une application de tickets moderne : création, assignation, SLA, notes internes, tableau de bord.
4. **Architecture** — React + Laravel + MySQL, Docker, GitHub Actions.
5. **UML** — cas d'utilisation, classes, cycle de vie du ticket.
6. **Démo** — créer un ticket, l'assigner, le résoudre, voir le dashboard.
7. **Ce que j'ai appris** — Git, Docker, API REST, tests, CI/CD.
8. **Prochaines étapes** — notifications, IA de classement, déploiement cloud.
9. **Merci / questions** — GitHub : github.com/chouaiboo/helpdesk-ticket-manager

---

## 5. Planning simple

- **Demain (Jour 1)** : cloner le dépôt dans VS Code, créer backend Laravel + frontend React, lancer MySQL avec Docker, premier commit poussé.
- **Jour 2** : modèle Ticket + API CRUD + liste React.
- **Jour 3** : statuts, assignation, commentaires client/interne.
- **Jour 4** : SLA + tableau de bord.
- **Jour 5** : tests + GitHub Actions.
- **Jour 6** : README propre + captures + post LinkedIn.
- **Jour 7** : présentation et bilan.
