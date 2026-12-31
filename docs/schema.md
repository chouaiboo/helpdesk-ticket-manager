# Données NorthDesk

## Tables métier

| Table | Contenu |
| --- | --- |
| `categories` | Identifiant, nom unique, dates de création et modification |
| `tickets` | Catégorie, titre, description, état, priorité, échéance et dates |
| `ticket_events` | Ticket, type d’événement, détail facultatif et date |

Un ticket appartient à une catégorie. La suppression d’une catégorie référencée est refusée par la clé étrangère. Un ticket possède plusieurs événements, supprimés avec lui par la clé étrangère. Les migrations de ce domaine créent les tables dans cet ordre et les retirent dans l’ordre inverse lors du retour arrière.

Les tables Laravel de cache, de files et d’utilisateurs proviennent du squelette. Le prototype métier n’utilise pas encore les utilisateurs.

## Index

Les index de tickets associent la catégorie, l’état ou la priorité à la date de création et à l’identifiant. Ils accompagnent les filtres et le tri décroissant. Un index sur le ticket et la date facilite la lecture des événements.

La commande `php artisan northdesk:explain` affiche le plan sur la connexion configurée. Le script `php tools/benchmark-sqlite.php` compare une requête sur 20 000 lignes fictives en mémoire avec et sans index. Ses résultats ne prédisent pas les performances de MySQL.

## États et échéances

Un ticket ouvert passe en cours. Il peut ensuite être mis en attente ou résolu. Un ticket en attente retourne en cours. Un ticket résolu peut retourner en cours ou être fermé. Un ticket fermé ne peut plus être modifié.

La stratégie par priorité fixe une échéance de 72 h, 24 h, 8 h ou 4 h pour les priorités basse, normale, haute ou urgente. Les durées sont calculées depuis la création du ticket.

Les exemples de `NorthDeskSeeder` sont fictifs et peuvent être réexécutés sans dupliquer les exemples existants.
