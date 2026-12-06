# BAC Study Workspace (NQraw)

Reproduction fonctionnelle et visuelle fidèle d'une plateforme de préparation au Bac marocain
2027 (filières SM/PC/SVT), à partir du cahier des charges fourni. Voir
[docs/architecture/README.md](docs/architecture/README.md) pour l'étude d'architecture complète
(stack, modèle de données, sécurité, infrastructure, feuille de route).

## État actuel — Phase 0 (Fondations)

- Monorepo pnpm : `apps/web` (React/Vite), `apps/api` (NestJS), `apps/worker` (BullMQ),
  `packages/shared` (schémas Zod + constantes partagés).
- Module Auth complet (élève + admin) : cookies HttpOnly, hash Argon2id, invalidation de
  session par `session_version`, garde croisée élève/admin.
- Schéma de base `admins` / `students` (Drizzle sur PostgreSQL).
- Abstraction `StorageProvider` avec implémentation disque local (repli dev).
- Frontend : écrans de connexion élève/admin réels, connectés à l'API, plus des pages
  protégées placeholder (Home, Admin Program) prouvant le flux de bout en bout.

Les autres modules (Program/ZIP, News, My Space, outils personnels locaux, écrans complets)
arrivent dans les phases suivantes — voir
[docs/architecture/IMPLEMENTATION_ROADMAP.md](docs/architecture/IMPLEMENTATION_ROADMAP.md).

## Prérequis locaux

- Node.js ≥ 22, pnpm ≥ 9.
- PostgreSQL et Redis accessibles (via `docker compose -f docker/docker-compose.yml up -d`,
  ou des instances déjà existantes).

> Note d'environnement de développement : sur la machine où ce scaffold a été produit, ni
> Docker ni Node.js n'étaient préinstallés. Node.js/pnpm ont été installés dans cette session ;
> **Docker n'a pas pu être installé ni vérifié** (nécessite probablement une installation
> manuelle de Docker Desktop par l'utilisateur). Tant que Docker n'est pas disponible, démarrer
> PostgreSQL/Redis par un autre moyen (installation native, ou une instance distante) pour
> pouvoir exécuter les migrations et lancer l'API.

## Démarrage

```bash
pnpm install

cp apps/api/.env.example apps/api/.env
# renseigner DATABASE_URL, SESSION_SIGNING_SECRET, etc. dans apps/api/.env

pnpm --filter @bac/api db:generate   # génère les migrations à partir du schéma Drizzle
pnpm db:migrate                       # applique les migrations

ADMIN_USERNAME=admin ADMIN_PASSWORD=change-me-now-12345 \
  DATABASE_URL=postgres://postgres:postgres@localhost:5432/bac_study_workspace \
  pnpm --filter @bac/api db:seed:admin   # crée le premier compte admin

pnpm dev:api     # http://localhost:4000 (Swagger : /api/docs)
pnpm dev:web     # http://localhost:5173
pnpm dev:worker  # écoute Redis, aucun job réel avant la Phase 1
```

Il n'existe pas encore de compte élève : à créer plus tard via le module Students admin
(Phase 2) ou directement en base pour les tests manuels de Phase 0.

## Documentation

Toute décision d'architecture, de sécurité et de feuille de route est documentée dans
[docs/architecture/](docs/architecture/) — à lire avant toute modification structurante.
