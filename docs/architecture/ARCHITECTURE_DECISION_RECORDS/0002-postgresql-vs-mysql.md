# ADR-0002 — PostgreSQL plutôt que MySQL/TiDB

**Statut** : Accepté — 2026-12-06

## Contexte

L'application de référence analysée utilise MySQL/TiDB. Aucune exigence fonctionnelle du cahier
n'impose ce moteur spécifiquement ; le choix a été évalué indépendamment (décision du
demandeur de ne pas présumer la stack de référence optimale).

## Options considérées

1. MySQL / TiDB (continuité avec la référence).
2. PostgreSQL.

## Décision

PostgreSQL.

## Justification

- Besoins identifiés : recherche texte (Home), contraintes d'intégrité fines (unicité partielle
  "une version active par filière"), arbres (My Space, dossiers Program dérivés). PostgreSQL
  couvre nativement ces besoins (`pg_trgm`, index partiels, CTE récursives) plus directement que
  MySQL.
- Aucune fonctionnalité MySQL-spécifique (ex. réplication TiDB distribuée) n'est requise par le
  cahier ; son usage dans la référence relève probablement d'un gabarit de projet préexistant,
  pas d'une contrainte métier.
- Écosystème managé équivalent des deux côtés (pas un facteur différenciant ici).

## Conséquences

- Le schéma et les requêtes Drizzle sont écrits directement pour PostgreSQL (types `jsonb`,
  `timestamptz`, index partiels) — pas de portabilité multi-SGBD recherchée, ce qui simplifie le
  schéma.
- Nécessite un hébergeur PostgreSQL managé avec sauvegardes automatiques (voir
  INFRASTRUCTURE_AND_DEPLOYMENT.md).
