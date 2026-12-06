# INFRASTRUCTURE_AND_DEPLOYMENT.md — BAC Study Workspace

## 1. Hypothèses de charge (explicites, non vérifiées par mesure réelle)

Le cahier des charges ne donne aucun chiffre d'effectif. Faute de donnée, les hypothèses
suivantes sont posées **explicitement comme hypothèses à valider avec le demandeur**
(cf. PROJECT_ANALYSIS.md §11, point 1), afin de ne pas promettre de capacité non vérifiée :

- Échelle cible initiale supposée : quelques centaines à ~5 000 élèves actifs, trafic concentré en
  pics (après les cours, veille d'examens) plutôt que constant.
- Dimensionnement initial : 2 instances API (haute dispo minimale), 1 worker, base PostgreSQL
  managée taille "petite" avec capacité de montée en gamme verticale sans changement
  d'architecture.
- Ces hypothèses doivent être revalidées par un test de charge réel (k6, voir
  TESTING_STRATEGY.md) avant toute communication de capacité au demandeur.

## 2. Topologie

- **Frontend** : build statique Vite → hébergement CDN (ex. Cloudflare Pages ou équivalent) avec
  invalidation de cache à chaque déploiement.
- **API** : conteneur Docker NestJS, stateless, exécuté sur une plateforme conteneur managée
  (Fly.io ou Railway), ≥2 instances derrière un load balancer pour la haute disponibilité et les
  déploiements sans coupure (rolling).
- **Worker** : conteneur Docker séparé (même image, entrypoint différent), consommateur BullMQ,
  scalable indépendamment de l'API (utile si le volume de publications ZIP augmente sans que le
  trafic élève augmente dans les mêmes proportions).
- **PostgreSQL** : service managé avec sauvegardes automatiques, haute disponibilité en option
  selon le budget retenu.
- **Redis** : service managé (file BullMQ).
- **Stockage objet** : Cloudflare R2 (voir TECHNOLOGY_COMPARISON.md §D.1).
- **Reverse proxy** : Caddy devant l'API (TLS automatique) — ou directement géré par la
  plateforme conteneur si elle fournit déjà TLS/routage en natif (à arbitrer selon le fournisseur
  final retenu).

## 3. Conteneurisation

- Image Docker **multi-stage** pour l'API : étape de build (install + compile TypeScript) puis
  étape d'exécution minimale (`node:lts-slim`, dépendances de production uniquement,
  utilisateur non-root).
- `docker-compose.yml` pour le développement local : API, worker, PostgreSQL, Redis, et un
  service `minio` ou simplement le répertoire disque local pour simuler le stockage objet en dev
  (interface `StorageProvider` commutable par variable d'environnement).
- Aucune orchestration Kubernetes à ce stade (voir TECHNOLOGY_COMPARISON.md §E.3) — réévaluer
  uniquement si un besoin réel de scaling multi-région ou de centaines d'instances apparaît,
  démontré par des métriques, pas par anticipation.

## 4. Environnements

| Environnement | Objectif | Particularités |
|---|---|---|
| Local (dev) | Développement quotidien | Stockage disque local, mode preview login autorisé, données synthétiques |
| Staging | Validation avant mise en production, tests de migration, tests de charge | Données anonymisées/synthétiques, mode preview **désactivé** pour tester le comportement réel |
| Production | Élèves et admin réels | Mode preview impossible à activer (vérifié par un test de déploiement, voir §7) |

## 5. Gestion des secrets

- Variables requises au minimum (reprises et complétées depuis le cahier, section 7) :
  `NODE_ENV`, `PORT`, `DATABASE_URL`, `REDIS_URL`, `SESSION_SIGNING_SECRET`,
  `ADMIN_BOOTSTRAP_USERNAME`/`ADMIN_BOOTSTRAP_PASSWORD_HASH` (provisionnement initial),
  `STORAGE_PROVIDER` (`r2` | `local_disk`), `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET`, `R2_ENDPOINT`, `SENTRY_DSN`, `ALLOW_PREVIEW_LOGIN` (absent/false en prod).
- Injectées par la plateforme d'hébergement au déploiement (jamais commitées), secrets distincts
  par environnement, rotation documentée en procédure d'exploitation (au minimum annuelle ou
  immédiate en cas de suspicion de fuite).

## 6. CI/CD (GitHub Actions)

Pipeline sur chaque pull request :
1. Install (cache pnpm/npm).
2. Lint + typecheck (`tsc --noEmit`).
3. Tests unitaires + intégration (base PostgreSQL éphémère via service container).
4. Build frontend + backend.
5. Déploiement d'un environnement de prévisualisation éphémère (optionnel, si budget/outillage
   le permet) pour revue visuelle avant merge.

Pipeline sur merge vers `main` :
1. Toutes les étapes ci-dessus.
2. Exécution des migrations de base de données (étape dédiée, avant bascule de trafic).
3. Build et publication des images Docker (API, worker).
4. Déploiement progressif (rolling) sur la plateforme conteneur.
5. Déploiement du build statique frontend sur le CDN.
6. Vérification de santé post-déploiement (`/health`) avant bascule complète du trafic.

## 7. Garde-fous de déploiement

- Échec de build/déploiement si `ALLOW_PREVIEW_LOGIN=true` est détecté en environnement
  `production` — matérialise l'exigence du cahier "désactiver la connexion démo en production".
- Échec de build si un secret connu (motif de clé API) est détecté dans le bundle frontend généré.
- Migration de schéma exécutée et validée (`drizzle-kit check`) avant tout déploiement de code
  applicatif qui en dépend.

## 8. Observabilité

- **Erreurs** : Sentry, frontend et backend, avec regroupement par release pour détecter les
  régressions introduites par un déploiement donné.
- **Logs structurés** : sortie JSON, centralisés via un service hébergé (ex. Axiom ou équivalent
  choisi selon le fournisseur d'hébergement final) — évite d'opérer une stack Prometheus/
  Grafana/Loki complète tant que la taille de l'équipe ne le justifie pas.
- **Alerting** : seuils sur taux d'erreur 5xx, latence P95 de l'API, échecs de jobs BullMQ
  (publication Program), espace de stockage disque en environnement de repli dev/staging.
- **Métriques métier minimales** à exposer en tableau de bord interne (pas nécessairement un
  outil dédié au départ) : nombre d'élèves actifs, volume de stockage My Space consommé,
  nombre de publications Program réussies/échouées sur 30 jours.

## 9. Sauvegardes et plan de restauration

- PostgreSQL : sauvegarde automatique quotidienne (fonctionnalité native de l'hébergeur
  managé retenu), rétention ≥ 14 jours, restauration testée **trimestriellement** en
  environnement de staging (voir TESTING_STRATEGY.md §6).
- Stockage objet : versioning de bucket R2 activé, politique de rétention des versions
  précédentes définie une fois la réponse au point ouvert "rétention des anciennes versions
  Program" obtenue du demandeur (cf. PROJECT_ANALYSIS.md §11, point 3).
- Procédure documentée de restauration complète (DB + objets) avec un objectif de temps de
  restauration (RTO) et de perte de données maximale acceptable (RPO) à définir avec le
  demandeur une fois la volumétrie réelle connue.
