# ADR-0004 — REST + OpenAPI plutôt que tRPC ou GraphQL

**Statut** : Accepté — 2026-12-06

## Contexte

L'application de référence utilise tRPC. Le cahier mentionne un lien vers une "application
mobile" dans l'admin, laissant supposer un futur client non-web de l'API. Le produit manipule
massivement des flux binaires (ZIP, PDF, images).

## Options considérées

1. tRPC (continuité avec la référence).
2. GraphQL.
3. REST + OpenAPI.

## Décision

REST, documenté OpenAPI 3, versionné `/api/v1`.

## Justification

- GraphQL : écarté, aucun besoin de requêtes profondément imbriquées pilotées par le client ;
  coût de résolveurs/mise en cache non justifié par un modèle de données relativement plat.
- tRPC : couple fortement client et serveur au même runtime TypeScript, ce qui devient un frein
  si un client mobile natif (ou toute stack non-TypeScript) doit consommer l'API plus tard ; moins
  naturel pour les flux binaires volumineux et la mise en cache HTTP standard (CDN, reverse
  proxy) que des endpoints REST classiques.
- REST + OpenAPI : interopérable avec tout client, outillable avec les standards existants
  (Postman, passerelles API, limiteurs de débit génériques), génère une documentation
  versionnée, et modélise naturellement les flux d'upload/téléchargement binaires du produit.

## Conséquences

- Pas de partage automatique de types bout-en-bout comme avec tRPC — compensé par des
  schémas Zod partagés dans `packages/shared` entre frontend et backend pour les règles de
  validation, et par la génération d'un client TypeScript à partir du schéma OpenAPI si souhaité.
- Toute évolution non rétrocompatible de l'API passe par `/api/v2`, pas par une modification
  silencieuse de `/api/v1`.
