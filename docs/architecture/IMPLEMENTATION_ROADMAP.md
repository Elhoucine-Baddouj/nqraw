# IMPLEMENTATION_ROADMAP.md — BAC Study Workspace

## 0. Hypothèses ouvertes à lever avant/pendant la Phase 0

Reprises de PROJECT_ANALYSIS.md §11 — à confirmer avec le demandeur, traitées comme
hypothèses documentées tant qu'aucune réponse n'est obtenue :

1. Volumétrie cible (établissement / régional / national).
2. Quota de stockage My Space par élève (aucune limite totale donnée dans le cahier, seulement
   par fichier).
3. Politique de rétention des anciennes versions Program après publication d'une nouvelle.
4. Usage réel du champ Gmail (contact informatif vs futur OAuth).
5. Portée exacte de "l'application mobile" référencée dans l'admin (lien externe vs futur client
   de l'API).
6. Mécanique exacte de la session 12h (fixe depuis login vs renouvelée par activité — *rolling*).

## Phase 0 — Fondations (prérequis à tout développement)

**Objectif** : socle technique opérationnel, avant tout écran.

- Monorepo (ex. pnpm workspaces) : `apps/web` (SPA), `apps/api` (NestJS), `apps/worker`,
  `packages/shared` (schémas Zod, types partagés, constantes : filières, matières, ordre des
  dossiers normalisés).
- Schéma PostgreSQL initial (Drizzle) : `admins`, `students` — migrations + `drizzle-kit` configuré.
- Module Auth complet : login élève/admin, cookies de session, garde croisée, `session_version`,
  hash Argon2id.
- Abstraction `StorageProvider` (interface commune R2/disque local) avec implémentation disque
  local fonctionnelle pour le développement.
- Pipeline CI de base : lint, typecheck, tests, build.
- Docker Compose local (API, worker, PostgreSQL, Redis).

**Critère de validation de phase** : un compte élève et un compte admin peuvent se connecter/se
déconnecter, avec les gardes de session croisée fonctionnelles et testées (unitaire + intégration).

## Phase 1 — Program (catalogue + publication) et lecteur PDF

**Dépend de** : Phase 0 (Auth, StorageProvider).

- Module serveur Program : tables `program_versions`/`program_files`, endpoint catalogue,
  endpoint de lecture/téléchargement de fichier.
- Pipeline de publication ZIP complet : upload → staging → worker BullMQ (validation anti ZIP-
  Slip, limites de taille/comptage) → transaction d'activation atomique → purge différée de
  l'ancienne version.
- Panneau admin "Program" : upload, statut de version, suivi de job.
- Frontend élève : vue catalogue (3 filières, 5 matières, arbre dérivé des chemins, ordre
  normalisé), polling 30s + focus.
- Lecteur PDF : intégration PDF.js, virtualisation de rendu (fenêtrage mémoire), barre d'outils
  adaptative, gestes tactiles, persistance locale de la progression (page/zoom/scroll, favoris/
  récents).

**Critère de validation de phase** : tous les tests d'intégration de persistance/sécurité Program
(TESTING_STRATEGY.md §2, points 5–7) passent sur base réelle ; un document PDF de plusieurs
centaines de pages se lit sans dégradation mémoire mesurable sur mobile.

## Phase 2 — News (Announcements + PDF library) et Students (admin)

**Dépend de** : Phase 0.

- Modules serveur Announcements, PdfLibrary, News (agrégation lecture).
- Module serveur Students (CRUD, validations username/Gmail/mot de passe).
- Panneaux admin correspondants (formulaires, listings, confirmations de suppression).
- Frontend élève : écran News (deux sections, états vide/erreur/chargement, persistance après
  rechargement — vérifiée par test d'intégration dédié).

**Critère de validation de phase** : scénario "admin publie → élève recharge → contenu toujours
visible" validé en e2e ; toutes les validations de formulaire (username, Gmail, mot de passe
≥12) appliquées **côté serveur**, pas seulement côté client.

## Phase 3 — My Space (isolation stricte)

**Dépend de** : Phase 0 (Auth, StorageProvider).

- Module serveur StudentSpace : dossiers imbriqués, upload (signature binaire vérifiée, limites
  par type), listing, téléchargement, suppression.
- Frontend élève : navigation par fil d'Ariane, upload multiple, prévisualisation image, états
  vide/chargement/erreur/succès de dépôt.
- Suite de tests d'isolation (TESTING_STRATEGY.md §2, point 1) — **bloquante** avant d'avancer :
  c'est la surface de risque de confidentialité la plus élevée du produit.

**Critère de validation de phase** : aucun accès croisé possible, démontré par test automatisé
sur base réelle, pas seulement par revue de code.

## Phase 4 — Outils personnels locaux (Planner, Focus timer, Canvas, Notes, Settings)

**Dépend de** : Phase 0 (shell, i18n, Zustand configuré). **Indépendant** des phases 1–3 côté
serveur — aucun appel API nécessaire pour ces modules, ce qui permet de les développer en
parallèle de la Phase 1/2/3 par une autre partie de l'équipe si les ressources le permettent.

- Planner : blocs de planning, échéances, tâches (affichage/toggle/suppression des tâches déjà
  présentes, **sans formulaire de création** — vigilance explicite en revue).
- Focus timer, Canvas, Notes : logique 100% locale, `localStorage` via Zustand `persist`.
- Settings : langue (EN/FR/AR + RTL), "Clear local workspace" avec périmètre exact, Sign out.
- Recherche Home : agrégation client des données ci-dessus + résumé Program/News déjà en
  cache TanStack Query (pas de nouvel endpoint serveur).

**Critère de validation de phase** : tous les outils fonctionnent sans aucune requête réseau
visible dans l'onglet réseau du navigateur (hors Auth/Program/News déjà chargés par ailleurs) —
vérification explicite qu'aucune synchronisation serveur n'a été introduite par erreur.

## Phase 5 — Qualité, durcissement, observabilité

**Dépend de** : Phases 1–4 fonctionnellement complètes.

- Couverture de tests complète (unitaire/intégration/e2e) selon TESTING_STRATEGY.md.
- Scan de sécurité (dépendances, OWASP ZAP baseline), revue de la checklist de sécurité
  (SECURITY_ARCHITECTURE.md) point par point.
- Mise en place Sentry + logs structurés + alerting.
- Test de charge k6 sur les endpoints critiques, ajustement des hypothèses de dimensionnement
  (INFRASTRUCTURE_AND_DEPLOYMENT.md §1) avec des chiffres mesurés.
- Premier exercice de restauration de sauvegarde en staging.

**Critère de validation de phase** : tous les critères d'acceptation exact-match du cahier des
charges (section 9 du PDF) démontrés sur une instance configurée avec données/identifiants
réels — pas seulement en mode preview.

## Phase 6 — Mise en production

- Provisionnement infrastructure définitive (hébergement conteneur, PostgreSQL managé, Redis
  managé, bucket R2), secrets de production, `ALLOW_PREVIEW_LOGIN` absent/false vérifié par le
  garde-fou de déploiement.
- Migration de schéma en production, comptes admin initiaux provisionnés de façon sécurisée
  (hors dépôt de code).
- Déploiement progressif, vérification de santé post-déploiement.
- Communication des limites honnêtes au demandeur (section 11 du cahier) : ce qui a été
  reproduit depuis les spécifications, ce qui reste à valider à l'usage réel (pics de charge non
  encore observés en conditions réelles, quotas My Space à affiner après observation d'usage).

## Dépendances entre modules — vue synthétique

```
Phase 0 (Auth + Storage) ──┬──► Phase 1 (Program + PDF)
                            ├──► Phase 2 (News + Students)
                            ├──► Phase 3 (My Space)
                            └──► Phase 4 (Outils locaux) ── peut démarrer en parallèle, aucune dépendance serveur
Phases 1+2+3+4 ──► Phase 5 (Qualité/durcissement) ──► Phase 6 (Production)
```

## Priorisation si les ressources sont limitées

Si l'équipe doit séquencer strictement (pas de parallélisation), l'ordre de risque décroissant
recommandé est : **Phase 0 → Phase 3 (My Space, risque de confidentialité le plus élevé) →
Phase 1 (Program/PDF, le plus complexe techniquement) → Phase 2 (News/Students, le plus
simple des modules serveur) → Phase 4 (outils locaux, aucune dépendance serveur, peut aussi
être fait en tout dernier sans bloquer le reste) → Phase 5 → Phase 6.**
