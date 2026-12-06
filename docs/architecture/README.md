# Dossier d'architecture — BAC Study Workspace (NQraw)

Étude d'architecture logicielle professionnelle, produite à partir de l'analyse intégrale des 43
pages de `cahier des charges autonome.pdf`, avant tout développement. Aucun code applicatif
n'a été écrit à ce stade — conformément au mandat.

**Nature du mandat** : le cahier des charges est une spécification de **reproduction fidèle**
d'une application existante (écrans, comportements, règles de données, limites). La **stack
technique**, elle, a été évaluée **indépendamment** (décision validée avec le demandeur le
2026-12-06) plutôt que reprise par défaut de l'application de référence. Voir
PROJECT_ANALYSIS.md §1 pour le détail de cet arbitrage.

## Sommaire des livrables

1. [PROJECT_ANALYSIS.md](./PROJECT_ANALYSIS.md) — analyse fonctionnelle complète, rôles,
   écrans, contraintes, risques, points ambigus à clarifier.
2. [TECHNOLOGY_COMPARISON.md](./TECHNOLOGY_COMPARISON.md) — comparaison indépendante des
   technologies candidates par couche, justification de chaque choix final.
3. [SOFTWARE_ARCHITECTURE.md](./SOFTWARE_ARCHITECTURE.md) — architecture globale, modules
   métier, diagrammes (global, flux d'upload, interactions, déploiement).
4. [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) — modèle de données relationnel, contraintes,
   index, transactions critiques, stratégie de migration.
5. [API_DESIGN.md](./API_DESIGN.md) — organisation des endpoints REST, contrats, auth,
   autorisations, gestion des erreurs, upload/téléchargement.
6. [SECURITY_ARCHITECTURE.md](./SECURITY_ARCHITECTURE.md) — modèle de menace, stratégie de
   sécurité, protection des données, risques spécifiques et contre-mesures.
7. [INFRASTRUCTURE_AND_DEPLOYMENT.md](./INFRASTRUCTURE_AND_DEPLOYMENT.md) — hébergement,
   conteneurisation, CI/CD, environnements, observabilité, sauvegardes/restauration.
8. [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) — stratégie de tests par niveau, outils,
   couverture attendue, critères de validation.
9. [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) — phases, dépendances entre
   modules, priorités, critères de validation par phase.
10. [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) — structure de dossiers du monorepo.
11. [ARCHITECTURE_DECISION_RECORDS/](./ARCHITECTURE_DECISION_RECORDS/) — 8 ADR documentant
    les décisions structurantes et leurs alternatives.

## Points ambigus nécessitant une réponse du demandeur avant Phase 0

Voir PROJECT_ANALYSIS.md §11 pour le détail complet. En résumé : volumétrie cible, quota de
stockage My Space par élève, politique de rétention des anciennes versions Program, usage
réel du champ Gmail, portée de l'application mobile référencée dans l'admin, mécanique exacte
de la session 12h. Ces points sont traités comme hypothèses documentées, pas comme règles
inventées.

---

# ARCHITECTURE FINALE RECOMMANDÉE

## Stack technologique retenue

| Couche | Choix | Raison en une ligne |
|---|---|---|
| Frontend | React 19 + TypeScript + **Vite** (SPA), **React Router v7**, **TanStack Query**, **Zustand** (+persist), **React Hook Form + Zod**, **Radix UI + Tailwind CSS**, **Lucide**, **react-i18next** | Aucun besoin SEO, séparation stricte frontend/API, outillage le plus mature pour chaque besoin précis |
| Lecteur PDF | **PDF.js** (worker) + virtualisation de rendu personnalisée | Seule option open-source permettant le fenêtrage mémoire exigé |
| Backend | **NestJS**, **REST + OpenAPI** (`/api/v1`), validation **Zod** partagée | Modularité imposée pour 8 domaines métier, RBAC natif, interopérable avec un futur client mobile |
| Traitement asynchrone | **BullMQ + Redis** (worker séparé) | Upload ZIP volumineux hors du cycle de requête HTTP |
| Base de données | **PostgreSQL** | Richesse de types, recherche texte, contraintes d'intégrité fines |
| ORM | **Drizzle** | Transparence SQL, contrôle transactionnel exact (bascule atomique Program) |
| Stockage objet | **Cloudflare R2** (prod), disque local (dev, via abstraction `StorageProvider`) | Coût d'egress nul pour un usage de lecture répétée de PDF |
| Hash mot de passe | **Argon2id** | Recommandation OWASP actuelle, coût de migration nul sur projet neuf |
| Infrastructure | **Modular Monolith** (NestJS) + worker séparé, Docker, **Caddy**, plateforme conteneur managée (Fly.io/Railway), PostgreSQL + Redis managés | Simplicité opérationnelle justifiée, pas de microservices sans besoin démontré |
| CI/CD | **GitHub Actions** | Standard, intégration large |
| Observabilité | **Sentry** + logs structurés hébergés | Couverture suffisante sans stack auto-hébergée disproportionnée |
| Tests | **Vitest**, **React Testing Library**, **Supertest + Testcontainers**, **Playwright**, **k6** | Un outil par niveau, cohérent avec l'écosystème Vite/TypeScript |

## Décisions fondamentales

1. **C'est un mandat de reproduction fonctionnelle et visuelle, pas de redesign.** Tous les
   écrans, règles de gestion, limites de fichiers, rôles et critères d'acceptation du cahier des
   charges restent la référence contractuelle, indépendamment de la stack technique choisie.
2. **La répartition stockage local (navigateur) / serveur est une contrainte fonctionnelle
   absolue** : Planner, Focus timer, Canvas, Notes et les préférences restent exclusivement en
   `localStorage`, sans aucune table serveur ni endpoint API créés pour eux — confondre cette
   frontière est le risque de non-conformité le plus probable et le plus coûteux à corriger tard.
3. **Modular Monolith, pas microservices** : 8 domaines métier serveur dans un seul déployable
   NestJS à frontières de module strictes, avec un seul composant réellement isolé en processus
   séparé (le worker BullMQ de publication ZIP), parce que c'est le seul besoin de scaling
   différencié démontré par les exigences.
4. **Stack technique choisie indépendamment de l'application de référence**, sur critères
   objectifs (fiabilité, sécurité, performance, maintenabilité, maturité, coût) — avec plusieurs
   écarts documentés et justifiés individuellement en ADR : PostgreSQL au lieu de MySQL, REST
   au lieu de tRPC, NestJS au lieu d'Express, Argon2id au lieu de scrypt, Cloudflare R2 comme
   stockage objet.
5. **Isolation des données élèves comme priorité de sécurité n°1** : chaque accès à My Space
   est scopé serveur par l'identité du cookie authentifié, jamais par un paramètre client ; des
   tests d'intégration sur base réelle (pas de mock) prouvent explicitement qu'un élève ne peut
   ni lister ni ouvrir les fichiers d'un autre élève.
6. **Aucune promesse de capacité non vérifiée** : les hypothèses de charge sont documentées
   explicitement comme hypothèses (INFRASTRUCTURE_AND_DEPLOYMENT.md §1) et doivent être
   confirmées par un test de charge réel avant toute communication de capacité au demandeur.
7. **Feuille de route en 7 phases** (Fondations → Program/PDF → News/Students → My Space →
   Outils locaux → Qualité/durcissement → Production), avec My Space traité en priorité haute
   dès que les fondations sont posées, car c'est la surface de risque de confidentialité la plus
   élevée du produit.

Cette étude est prête à servir de point de départ à une équipe de développement. Les six
points ambigus listés dans PROJECT_ANALYSIS.md §11 doivent être clarifiés avec le demandeur
avant ou pendant la Phase 0 ; aucune implémentation ne devrait démarrer sur la base d'une
hypothèse non confirmée quand une clarification est possible.
