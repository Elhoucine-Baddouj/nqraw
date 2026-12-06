# ADR-0003 — Drizzle ORM plutôt que Prisma ou TypeORM

**Statut** : Accepté — 2026-12-06

## Contexte

Besoin d'un accès aux données type-safe sur PostgreSQL (ADR-0002), avec des requêtes
sensibles à contrôler précisément : transaction atomique de bascule de version Program,
requêtes d'arbre pour My Space, agrégations pour la construction du catalogue à partir de
`relative_path`.

## Options considérées

1. TypeORM.
2. Prisma.
3. Drizzle.

## Décision

Drizzle ORM.

## Justification

- TypeORM : pattern Active Record vieillissant, historique de fiabilité de migrations discuté,
  écarté pour un projet neuf en 2026.
- Prisma : excellente expérience développeur et migrations fiables, mais moteur de requêtes
  binaire additionnel (coût de cold-start en conteneur léger) et moins de transparence sur le SQL
  généré — gênant pour les requêtes sensibles identifiées ci-dessus où le contrôle exact de la
  transaction compte.
- Drizzle : proche du SQL, pas de moteur binaire séparé, migrations via `drizzle-kit`, permet
  d'écrire explicitement la transaction d'activation atomique (DATABASE_DESIGN.md §4.1) sans
  abstraction opaque.

## Conséquences

- Moins de "magie" / plus de SQL explicite à écrire et relire en revue de code — compromis
  accepté en échange du contrôle transactionnel.
- Schéma Drizzle versionné comme source de vérité unique, migrations générées et relues
  manuellement avant application.
