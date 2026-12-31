# Rapport de livraison NorthDesk V3

## Réalisé

- Branche `chouaib-version-3` créée depuis `origin/main`, seule branche distante présente au départ. Aucune PR ouverte n’était signalée.
- Schéma des catégories, tickets et événements, clés étrangères, index, migration réversible et données fictives.
- API de création, consultation, modification et transition. Actions transactionnelles, validation des entrées, états, stratégie de délais, pagination, cache et événements en file.
- Interface française avec tableau de bord, liste filtrable, détail et formulaire. Scène Three.js chargée à la demande sur l’accueil, adaptation aux écrans et réduction des mouvements.
- Fichiers Docker pour l’API, le worker, MySQL, Redis et le front. Documentation de démarrage et du schéma mise à jour.

## Résultats réellement obtenus

| Vérification | Résultat |
| --- | --- |
| Front, Vitest | 3 tests réussis |
| Front, Oxlint | Réussi, aucune alerte |
| Front, TypeScript et Vite | Réussi, fichier Three.js séparé |
| Syntaxe PHP | 54 fichiers vérifiés, aucune erreur |
| Tests métier PHP sur Laravel 12 de compatibilité | 6 tests, 48 assertions réussies |
| Suite PHP complète sur Laravel 12 de compatibilité | 8 tests, 49 assertions, 1 erreur dans le test d’exemple Laravel, clé d’application absente |
| Migration et données fictives sur SQLite avec Laravel 12 | Réussies |
| Retour arrière de la migration métier puis nouvelle application | Réussis sur une base SQLite fictive dédiée |
| HTTP local via Vite et API Laravel 12 | Page 200, résumé de 3 tickets, liste de 2 tickets demandés |
| EXPLAIN SQLite | Recherche avec l’index de couverture confirmée |
| Laravel 11, MySQL 8 et démarrage Docker complet | Non validés |

## Mesures

Le script SQLite en mémoire a utilisé 20 000 lignes fictives et 50 répétitions. La moyenne est passée de 5,783 ms sans index à 0,070 ms avec l’index. Le plan est passé d’un parcours de table avec tri temporaire à une recherche par index de couverture. Cette mesure porte sur une requête synthétique. Aucun temps applicatif initial comparable n’était disponible.

## Travail restant

La résolution Composer de Laravel 11 a été refusée en raison des avis pris en compte par Composer. Le code cible toujours Laravel 11. Les essais Laravel 12 ont été réalisés dans une copie locale séparée et ne valident pas Laravel 11. Docker était absent de la machine. Le plan MySQL, Redis et le démarrage complet restent à vérifier.

Les permissions, la gestion des accès aux tickets, les notes internes, les contrôles de fichiers, la limitation des requêtes et les audits npm et Composer n’ont pas été réalisés. Le prototype ne doit pas être exposé à des utilisateurs réels ni recevoir de données sensibles.

## Décisions et risques

Les détails figurent dans [DECISIONS.md](DECISIONS.md). Les principales incertitudes sont la résolution des dépendances Laravel 11, la compatibilité effective avec MySQL et Redis et l’absence de fonctions de contrôle des accès. Les mesures SQLite ne constituent pas une mesure de production.
