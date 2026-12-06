# PROJECT_STRUCTURE.md — BAC Study Workspace

Monorepo pnpm, séparation stricte frontend / API / worker / code partagé.

```
bac-study-workspace/
├── apps/
│   ├── web/                         # SPA React + Vite
│   │   ├── src/
│   │   │   ├── app/                 # Shell, routeur, providers (QueryClient, i18n, Zustand)
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── home/
│   │   │   │   ├── planner/         # 100% local — pas d'appel API
│   │   │   │   ├── program/
│   │   │   │   │   ├── components/
│   │   │   │   │   ├── pdf-viewer/  # PDF.js + virtualisation mémoire
│   │   │   │   │   └── hooks/
│   │   │   │   ├── news/
│   │   │   │   ├── my-space/
│   │   │   │   ├── focus-timer/     # 100% local
│   │   │   │   ├── canvas/          # 100% local
│   │   │   │   ├── notes/           # 100% local
│   │   │   │   ├── settings/
│   │   │   │   └── admin/
│   │   │   │       ├── program/
│   │   │   │       ├── students/
│   │   │   │       ├── announcements/
│   │   │   │       └── pdf-library/
│   │   │   ├── components/ui/       # Primitives Radix + Tailwind (shadcn-style)
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts    # Client REST typé (depuis le schéma OpenAPI)
│   │   │   │   ├── storage/         # Wrappers localStorage typés (Zustand persist)
│   │   │   │   └── i18n/            # react-i18next, locales en/fr/ar, police RTL conditionnelle
│   │   │   └── styles/
│   │   ├── public/
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   ├── api/                         # NestJS — Modular Monolith
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/            # Guards, stratégie de session, session_version
│   │   │   │   ├── students/
│   │   │   │   ├── program/
│   │   │   │   │   ├── program.controller.ts
│   │   │   │   │   ├── program.service.ts
│   │   │   │   │   └── program-publish.types.ts
│   │   │   │   ├── announcements/
│   │   │   │   ├── pdf-library/
│   │   │   │   ├── news/            # Agrège announcements + pdf-library en lecture
│   │   │   │   ├── student-space/
│   │   │   │   ├── storage/         # Interface StorageProvider (R2 | disque local)
│   │   │   │   └── audit-log/
│   │   │   ├── common/
│   │   │   │   ├── guards/          # RolesGuard, SessionVersionGuard
│   │   │   │   ├── filters/         # Enveloppe d'erreur uniforme
│   │   │   │   └── decorators/
│   │   │   ├── database/
│   │   │   │   ├── schema/          # Schéma Drizzle (une table = un fichier)
│   │   │   │   └── migrations/
│   │   │   └── main.ts
│   │   ├── test/                    # Tests d'intégration (Testcontainers)
│   │   └── package.json
│   │
│   └── worker/                      # Processus BullMQ séparé (même base de code que l'API)
│       ├── src/
│       │   ├── processors/
│       │   │   ├── program-publish.processor.ts   # Extraction/validation/publication ZIP
│       │   │   └── program-purge.processor.ts     # Purge différée des anciennes versions
│       │   └── main.ts
│       └── package.json
│
├── packages/
│   └── shared/                      # Schémas Zod, types, constantes partagés web/api/worker
│       ├── src/
│       │   ├── schemas/             # ex. studentCreateSchema, announcementSchema...
│       │   ├── constants/           # Filières, matières, ordre normalisé des dossiers
│       │   └── types/
│       └── package.json
│
├── docker/
│   ├── api.Dockerfile
│   ├── worker.Dockerfile
│   └── docker-compose.yml           # API + worker + PostgreSQL + Redis (dev local)
│
├── .github/workflows/
│   ├── ci.yml                       # lint, typecheck, tests, build (sur PR)
│   └── deploy.yml                   # migrations + build images + déploiement (sur main)
│
├── docs/
│   └── architecture/                # Ce dossier (livrables Phase 6)
│
├── pnpm-workspace.yaml
└── package.json
```

## Principes de structure

- **Un module = un dossier**, aussi bien côté `apps/web/src/modules` que côté
  `apps/api/src/modules` — la correspondance visuelle entre les deux arborescences aide à
  vérifier rapidement qu'un module frontend-only (planner, focus-timer, canvas, notes) n'a
  effectivement aucun dossier miroir côté `api/modules`.
- **Aucune dépendance circulaire** entre modules serveur : les imports inter-modules passent
  uniquement par les classes `*.service.ts` exportées, jamais par un accès direct aux
  repositories d'un autre module.
- **`packages/shared`** est la seule source de vérité pour les règles de validation partagées
  (ex. regex username, format Gmail, longueur minimale de mot de passe) — évite la duplication
  et la divergence entre validation client et serveur.
- **Pas de fichier géant** : un contrôleur NestJS ne dépasse pas une poignée de routes ; la
  logique de construction d'arbre Program, de validation ZIP, etc. vit dans des fichiers de service
  dédiés et testables isolément.
- **Configuration par environnement** : fichiers `.env.*.example` committés (sans valeurs
  réelles), variables injectées par la plateforme d'hébergement en production (jamais de
  fichier `.env` réel committé).
