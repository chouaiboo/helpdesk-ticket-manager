# Décisions pour la version 3

## Périmètre

La branche part de `origin/main`, seule branche distante disponible au début de cette livraison. Aucune PR ouverte n’était signalée. Les lots d’outils 2 et 3 restent en attente et sont hors du projet NorthDesk.

Le travail porte sur un prototype de tickets fictifs. Les contrôles d’accès et les notes internes demandés restent hors livraison. L’application ne doit pas servir à des données réelles.

## Données et architecture

Les noms techniques restent en anglais, les libellés de l’interface sont en français. Les états sont représentés par une énumération et les transitions sont centralisées. Un ticket fermé est immuable dans ce prototype. La stratégie d’échéance suit les durées du cahier des charges initial.

Les mutations passent par des actions transactionnelles. Les listes chargent les catégories en une requête groupée et utilisent une pagination. Les catégories sont mises en cache pendant cinq minutes. Les événements de ticket sont traités en file après validation de la transaction.

La comparaison de performances utilise SQLite et des données synthétiques faute de MySQL disponible. Elle mesure l’effet d’un index sur une requête. Aucun temps applicatif initial n’était disponible dans le squelette.

## Interface

L’accueil charge la scène Three.js à la demande. Une représentation simple reste visible si WebGL est indisponible. Les écrans de liste et de saisie utilisent des éléments HTML et du CSS. Les animations respectent la préférence de réduction des mouvements.

## Environnement

La résolution Laravel 11 a été bloquée par Composer. Une copie locale ignorée utilisant Laravel 12 a servi aux vérifications de compatibilité du code métier. Elle ne constitue pas une validation de Laravel 11. Aucun réglage système ni accès administrateur n’a été modifié.

Docker est absent de la machine. Les fichiers Compose sont fournis sans validation du démarrage complet.


