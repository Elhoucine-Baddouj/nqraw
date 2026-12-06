# ADR-0001 — Modular Monolith plutôt que Microservices

**Statut** : Accepté — 2026-12-06

## Contexte

Le produit compte 8 domaines métier serveur (Auth, Students, Program, Announcements,
PdfLibrary, StudentSpace, Files/Storage, AuditLog) plus un worker asynchrone. Aucune échelle
d'utilisateurs confirmée (voir PROJECT_ANALYSIS.md §11).

## Options considérées

1. Microservices (un service déployable par domaine).
2. Modular Monolith (un seul déployable API + un worker séparé, frontières de module strictes).

## Décision

Modular Monolith (NestJS, modules à frontières strictes), worker BullMQ déjà isolé en processus
séparé pour les tâches lourdes (extraction ZIP).

## Justification

- Aucun des modules n'a un profil de charge radicalement différent des autres à ce stade
  (hormis le traitement ZIP, déjà isolé en file d'attente/worker, ce qui couvre le seul vrai besoin
  de scaling différencié identifié).
- Les microservices ajoutent un coût d'exploitation disproportionné (observabilité distribuée,
  réseau inter-services, cohérence éventuelle, déploiements coordonnés) sans bénéfice
  démontré pour ce volume de domaines et cette taille d'équipe probable.
- Règle explicite du mandat : ne pas choisir les microservices "pour donner une impression de
  professionnalisme".
- Les frontières de module imposées par NestJS permettent une extraction ultérieure module par
  module si un besoin réel de mise à l'échelle différenciée apparaît, sans réécriture complète.

## Conséquences

- Un seul pipeline de déploiement à maintenir pour l'API.
- Vigilance nécessaire pour ne pas laisser les modules communiquer par accès direct aux tables
  d'un autre module (toujours via les services, cf. SOFTWARE_ARCHITECTURE.md §8).
- Réévaluation prévue si un module précis démontre, par métrique réelle, un besoin de scaling
  indépendant non couvert par l'extraction du worker.
