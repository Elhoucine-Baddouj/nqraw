# TECHNOLOGY_COMPARISON.md — BAC Study Workspace

> Évaluation indépendante, non contrainte par la stack de l'application de référence (décision
> validée avec le demandeur). Chaque choix est justifié par les exigences réelles du projet
> (voir PROJECT_ANALYSIS.md), pas par la popularité. Quand la stack retenue coïncide avec celle
> de l'application de référence, c'est une coïncidence de mérite, pas une reprise par défaut —
> la justification est reconstruite indépendamment dans chaque cas.

## A. Frontend

### A.1 Framework : React + Vite (SPA) vs Next.js vs SvelteKit

| Critère | React + Vite (SPA) | Next.js | SvelteKit |
|---|---|---|---|
| Besoin SEO | Nul (app entièrement derrière connexion, sauf l'écran de login) | Fort atout inutilisé ici | Fort atout inutilisé ici |
| Séparation frontend/API exigée (Phase 3) | Native : le build est un artefact statique indépendant | Floue : routes API/SSR recouplent souvent logique serveur et UI | Idem React/Vite, séparation nette |
| Maturité écosystème composants (Radix, PDF.js, Canvas, D&D) | Très élevée | Élevée mais contraintes SSR (hydratation, "window undefined") sur Canvas/PDF.js | Élevée, écosystème plus restreint pour composants complexes type Radix |
| Complexité opérationnelle | Faible (fichiers statiques + CDN) | Plus élevée (runtime Node ou edge pour SSR/ISR) | Faible |
| Coût d'infra | Minimal (hébergement statique) | Nécessite un runtime serveur ou une offre spécialisée | Minimal |
| Recrutement | Très large bassin React | Large bassin | Bassin plus restreint |

**Décision : React 19 + TypeScript + Vite, SPA pur.** L'application est un espace connecté
(dashboard + outils + lecteur PDF + admin), sans contenu public à indexer. Le SSR/streaming de
Next.js n'apporte aucun bénéfice mesurable ici et complique l'hydratation de composants
intrinsèquement côté client (Canvas de dessin, PDF.js, stores localStorage) ainsi que la
séparation stricte frontend/API requise par l'architecture. Vite donne le meilleur temps de build/
HMR du marché pour ce profil d'application.

### A.2 Routage : React Router v7 vs Wouter vs TanStack Router

Wouter (utilisé par la référence) est minimaliste (~1,5 Ko) mais offre peu de garanties de types,
peu d'outillage (pas de data loaders, pas de gestion d'erreurs de route intégrée) et une
communauté réduite — risque de maintenabilité à moyen terme. TanStack Router est
prometteur (routage typé de bout en bout) mais encore jeune comparé à React Router.

**Décision : React Router v7** (mode bibliothèque/SPA, sans son mode "framework" serveur). Le
plus mature, le mieux documenté, large adoption en production, intégration naturelle avec le
shell à onglets internes décrit dans le cahier (routes peu nombreuses, navigation interne au shell
plutôt qu'une route par écran — cf. règle "ne pas transformer chaque onglet en route séparée").

### A.3 État serveur : TanStack Query (React Query)

Choix confirmé indépendamment : c'est l'outil le plus mature pour le pattern exact requis par le
cahier — polling (30 s pour Program/News), refetch au retour de focus fenêtre, états
chargement/erreur/retry normalisés, cache partagé entre vues. Aucune alternative (SWR, Apollo
Client sans GraphQL, RTK Query) n'apporte d'avantage pour ce besoin précis ; SWR est une
alternative viable mais moins outillée pour les mutations complexes (upload ZIP, CRUD admin).

### A.4 État local/UI : Zustand vs Redux Toolkit vs Context API

Redux Toolkit est capable mais verbeux pour un besoin de taille modeste (état de shell, drawer
mobile, sélections UI). Context API seul devient vite un problème de re-render pour un état
partagé fréquent (ex. filière Program sélectionnée, consultée par plusieurs vues).

**Décision : Zustand**, avec son middleware `persist` pour les données qui doivent explicitement
rester locales (Planner, Notes, Canvas, préférences PDF, filière choisie) — ce qui matérialise dans
le code la règle de persistance locale (section 7 de PROJECT_ANALYSIS.md) plutôt que de la
laisser implicite.

### A.5 Formulaires et validation : React Hook Form + Zod

Comparé à Formik (plus de re-renders, API plus datée) et aux formulaires contrôlés manuels
(prolifération de code dupliqué pour les nombreux formulaires admin : élèves, annonces, PDF
library, ZIP upload). React Hook Form minimise les re-renders, s'intègre nativement aux
`Resolver` Zod, et le même schéma Zod peut être réutilisé côté serveur (validation DTO) pour une
seule source de vérité des règles (ex. username 3–32 caractères, Gmail `@gmail.com`, mot de
passe ≥ 12 caractères).

### A.6 Composants UI : Radix UI (primitives non stylées) + Tailwind CSS

Alternatives : Mantine, Chakra UI, MUI. Toutes imposent un système de design par défaut qu'il
faudrait fortement surcharger pour atteindre le thème exact exigé (fond quasi-noir, accents
lavande/or, navigation translucide). Radix fournit l'accessibilité (focus, clavier, ARIA) sans imposer
de style — exactement l'exigence d'accessibilité du cahier combinée à une identité visuelle
propriétaire stricte. Tailwind accélère l'implémentation pixel-fidèle et gère nativement RTL via les
propriétés logiques (`ms-`, `me-`, `dir`).

**Décision : Radix UI + Tailwind CSS** (pattern shadcn/ui pour la génération des composants de
base, personnalisés ensuite).

### A.7 Icônes : Lucide — confirmé, cohérent, tree-shakeable, large couverture.

### A.8 Internationalisation : react-i18next vs FormatJS (react-intl) vs Lingui

react-i18next a l'écosystème le plus large, un support RTL éprouvé, le chargement paresseux de
namespaces par module (Home, Planner, Program, Admin...) et une intégration simple avec la
détection de langue + persistance. FormatJS a une API plus verbeuse pour la pluralisation simple
dont ce projet a besoin ; Lingui a un bassin de contributeurs plus restreint.

**Décision : react-i18next**, avec polices conditionnelles (Inter pour latin, Baloo Bhaijaan 2 pour
l'arabe) chargées selon la langue active pour ne pas pénaliser les utilisateurs EN/FR.

### A.9 Lecteur PDF : PDF.js (brut, virtualisation custom) vs react-pdf vs solutions commerciales

PDF.js est la seule option open-source mature avec rendu par worker, nécessaire pour respecter
l'exigence explicite de fenêtrage mémoire (rendu des pages visibles + voisines, libération des
canvases). Les wrappers React existants (`react-pdf`) simplifient l'intégration de base mais ne
fournissent pas nativement la gestion fine de fenêtrage/libération mémoire exigée — une couche
de virtualisation personnalisée (basée sur `IntersectionObserver` + un cache LRU de canvases)
est nécessaire quel que soit le wrapper choisi. Les solutions commerciales (PSPDFKit, Apryse)
apportent un support payant et des fonctionnalités avancées (annotation, formulaires) non
demandées ici, pour un coût récurrent non justifié par le périmètre.

**Décision : PDF.js direct (worker), virtualisation de rendu personnalisée.**

### A.10 Build/outillage : Vite — confirmé (voir A.1). Linting/format : ESLint + Prettier (Biome envisagé en V2 pour la vitesse, non bloquant pour V1).

---

## B. Backend

### B.1 Framework : NestJS vs Express vs Fastify vs Hono

| Critère | NestJS | Express | Fastify | Hono |
|---|---|---|---|---|
| Architecture modulaire imposée | Oui (modules, DI) — correspond directement aux "modules métier indépendants" exigés en Phase 3 | Non, à construire à la main | Plugins avec encapsulation, mais pas de DI standard | Minimaliste, pas de structure imposée |
| RBAC / Guards natifs | Oui (Guards + décorateurs de rôles) | À construire (middleware manuel) | À construire | À construire |
| Validation intégrée | Oui (Pipes + class-validator/Zod) | Manuel | Manuel (schémas JSON Fastify, performants mais verbeux) | Manuel |
| Documentation API (OpenAPI) | Génération native (`@nestjs/swagger`) | Manuel | Plugin disponible | Manuel |
| Performance brute | Bonne (adaptateur Express par défaut, adaptateur Fastify disponible si besoin) | Bonne | Meilleure (benchmarks bruts) | Excellente (edge-first) mais écosystème Node plus jeune |
| Maturité tests | Jest intégré, TestingModule dédié | À assembler | À assembler | À assembler |
| Risque de dérive ("big ball of mud") à 9+ domaines métier | Faible — frontières de modules imposées | Élevé sans discipline d'équipe stricte | Moyen | Élevé |

**Décision : NestJS.** Le projet a explicitement 8 domaines métier serveur identifiés (Auth,
Students, Program, Announcements, PDF Library, Student Space, et transversalement
Audit/Files) qui doivent rester indépendants et testables (exigence Phase 3 et Phase 5). NestJS
impose cette modularité par construction plutôt que par convention d'équipe, fournit des Guards
natifs pour le RBAC strict exigé ("les endpoints et procédures contrôlent aussi le rôle", pas
seulement l'UI), et génère une documentation OpenAPI versionnée sans outillage supplémentaire.
Le gain de débit brut de Fastify ne compense pas, à ce stade, la perte de structure — NestJS
conserve la possibilité de basculer sur l'adaptateur Fastify sous-jacent plus tard sans réécriture
(ADR-0008 documente ce chemin de secours).

### B.2 Style d'API : REST vs tRPC vs GraphQL

- **GraphQL** : rejeté. Le modèle de données n'a pas de besoin de requêtes profondément
  imbriquées pilotées par le client ; GraphQL ajouterait un coût de résolveurs, de mitigation N+1
  et de mise en cache sans bénéfice identifié.
- **tRPC** (utilisé par la référence) : excellent pour la vélocité intra-monorepo TypeScript, mais
  couple fortement client et serveur au même runtime/langage, complique la mise en cache HTTP
  standard et la distribution d'API publique/documentée. Le cahier mentionne explicitement un
  lien vers une **application mobile** dans l'admin : si un client mobile (natif ou autre stack)
  doit un jour consommer cette API, tRPC devient un frein plutôt qu'un atout.
- **REST + OpenAPI** : interopérable, debuggable avec les outils standard (curl, Postman,
  passerelles API, limiteurs de débit), adapté nativement aux flux binaires (upload ZIP, PDF,
  images) qui sont au cœur de ce produit, et documenté formellement — exigence explicite de la
  Phase 2 ("Documentation et versionnement des API").

**Décision : REST, documenté OpenAPI/Swagger, versionné (`/api/v1`).**

### B.3 Validation des entrées : Zod (DTO), partagé avec le frontend via un package TypeScript commun dans un monorepo — une seule définition de règle (ex. filière ∈ {SM, PC, SVT}) utilisée des deux côtés.

### B.4 Traitement asynchrone : BullMQ (file d'attente) + Redis

L'upload/publication ZIP (jusqu'à 200 Mo compressés, 800 fichiers) ne doit pas bloquer la boucle
d'événements Node ni risquer un timeout HTTP. Alternatives : traitement synchrone (rejeté —
viole l'exigence de fiabilité et de limites de requête/timeout) ; un système de files plus lourd
(RabbitMQ, SQS) apporterait une complexité opérationnelle disproportionnée pour ce volume de
tâches. BullMQ sur Redis est le standard Node mature, avec reprise sur échec, concurrence
contrôlée et une interface d'administration (Bull Board) pour le support.

**Décision : BullMQ + Redis** pour : extraction/validation/publication ZIP, génération de miniatures
d'images d'annonces (si besoin), purge différée des anciennes versions Program.

---

## C. Base de données et accès aux données

### C.1 Moteur : PostgreSQL vs MySQL vs autres

| Critère | PostgreSQL | MySQL/TiDB (référence) |
|---|---|---|
| Richesse de types (JSONB indexé, tableaux, contraintes CHECK) | Forte | Plus limitée |
| Recherche texte (recherche Home multi-entités) | `pg_trgm`/`tsvector` natifs | Full-text plus rudimentaire |
| Transactions/contraintes d'intégrité avancées | Référence du marché | Bonnes mais historiquement moins strictes par défaut |
| Écosystème managé (Neon, Supabase, RDS, Cloud SQL) | Excellent, y compris offres serverless modernes | Excellent également (PlanetScale, RDS) |
| Nécessité métier d'un moteur spécifiquement MySQL | Aucune identifiée dans le cahier | — |

Aucune exigence fonctionnelle du cahier n'impose MySQL ; ce choix dans la référence relève
probablement d'un gabarit de projet existant plutôt que d'une contrainte métier. PostgreSQL est
objectivement plus riche pour les besoins identifiés (arbre de dossiers Program dérivé de
chemins, recherche, contraintes d'intégrité sur les relations élèves/fichiers).

**Décision : PostgreSQL** (version LTS la plus récente supportée par l'hébergeur managé choisi).

### C.2 ORM/Query builder : Drizzle vs Prisma vs TypeORM

- **TypeORM** : écarté — pattern Active Record vieillissant, historique de fiabilité des migrations
  discuté dans la communauté, moins aligné avec les besoins de requêtes fines sur arbres de
  fichiers.
- **Prisma** : excellente expérience développeur et migrations fiables (`prisma migrate`), mais
  moteur de requêtes binaire additionnel (coût de cold-start en environnement serverless/
  conteneur léger) et moins de transparence sur le SQL généré pour les requêtes de construction
  d'arbre à partir de `relative_path`.
- **Drizzle ORM** : proche du SQL, zéro moteur binaire, migrations via `drizzle-kit`, contrôle total
  des requêtes pour les cas sensibles (transaction atomique de bascule de version Program,
  requêtes récursives pour l'arbre My Space). Maturité suffisante en 2025/2026 pour un usage
  production avec PostgreSQL comme cible de premier rang.

**Décision : Drizzle ORM sur PostgreSQL.** Choix indépendant confirmé par les mêmes critères
objectifs que la référence, mais reconstruit sur Postgres plutôt que MySQL — transparence SQL
et contrôle transactionnel fin, nécessaires pour respecter exactement la sémantique "DB
transactionnelle / écritures objet séparées" exigée pour la publication Program.

### C.3 Migrations : `drizzle-kit`, exécutées en étape de déploiement CI/CD dédiée (jamais au démarrage de l'application), avec vérification de compatibilité ascendante avant bascule de trafic.

---

## D. Stockage de fichiers

### D.1 Fournisseur objet : AWS S3 vs Cloudflare R2 vs MinIO auto-hébergé

| Critère | AWS S3 | Cloudflare R2 | MinIO auto-hébergé |
|---|---|---|---|
| Compatibilité API S3 | Référence | Compatible S3 (SDK AWS réutilisable) | Compatible S3 |
| Coût de sortie (egress) | Facturé, significatif pour un usage de streaming PDF répété | **Nul** | Nul (mais coût serveur/bande passante à charge) |
| Charge de travail attendue | — | Lecture dominante (élèves rouvrent les mêmes PDF/cours en boucle, pics en période d'examen) | — |
| Charge opérationnelle | Faible (managé) | Faible (managé) | Élevée (patching, scaling, sauvegardes à gérer soi-même) |
| URLs présignées | Oui | Oui | Oui |

Le profil d'usage (élèves relisant les mêmes cours/PDF de façon répétée, pics prévisibles en
période d'examens) rend le coût de sortie déterminant. R2 élimine ce poste de coût tout en
conservant l'API S3 standard (portabilité du code, pas de verrouillage propriétaire fort).

**Décision : Cloudflare R2** en production, pilotée via le SDK S3 standard ; **stockage disque local**
(derrière la même interface d'abstraction `StorageProvider`) en développement/CI, conformément
à l'exigence fonctionnelle de repli disque.

### D.2 Stratégie d'upload

- **My Space (élève)** et **images d'annonces** : upload via URL présignée directe vers R2 quand la
  taille le justifie, avec une étape de confirmation côté API qui vérifie taille/type réel (signature
  binaire, pas seulement l'extension) avant d'enregistrer les métadonnées — évite de saturer la
  mémoire/le réseau de l'API avec des binaires volumineux.
- **ZIP Program (admin)** : upload **via l'API** (jamais direct-to-storage), car la validation de
  structure, le contrôle ZIP Slip et les limites de comptage de fichiers doivent s'exécuter côté
  serveur avant toute écriture définitive ; le fichier est reçu en flux, mis en zone de staging, puis
  traité par le worker BullMQ (voir B.4).

---

## E. Infrastructure et déploiement

### E.1 Style architectural : Modular Monolith vs Microservices

Le volume de domaines (8 modules serveur) et l'absence de besoins différenciés de mise à
l'échelle indépendante (aucun module n'a un profil de charge radicalement différent des autres,
hors le worker ZIP déjà isolé en file d'attente) ne justifient pas le coût opérationnel des
microservices (observabilité distribuée, orchestration réseau, cohérence éventuelle multi-
services, complexité de déploiement). Un monolithe modulaire NestJS avec des frontières de
module strictes donne la même clarté de responsabilités **sans** la charge d'exploitation
distribuée, et peut être scindé plus tard module par module si un besoin réel de mise à l'échelle
différenciée apparaît (ex. extraire le worker ZIP en service séparé si le volume le justifie —
chemin déjà préparé par son isolement en file d'attente).

**Décision : Modular Monolith** (voir ADR-0001).

### E.2 Conteneurisation et proxy : Docker + Docker Compose (dev/staging) ; Caddy comme reverse proxy en production (TLS automatique via Let's Encrypt, configuration minimale) plutôt que Nginx — l'équipe cible est petite et bénéficie davantage de la simplicité de Caddy que de la flexibilité additionnelle de Nginx, non requise ici. Nginx reste un remplacement direct si l'équipe en a déjà l'expertise (ADR documenté).

### E.3 Hébergement : plateforme conteneur managée (Fly.io ou Railway) pour l'API + worker, hébergement statique/CDN (Cloudflare Pages ou équivalent) pour le SPA, base de données PostgreSQL managée (ex. Neon ou offre équivalente avec sauvegardes automatiques), Redis managé pour BullMQ. Kubernetes explicitement écarté à ce stade (aucun besoin d'orchestration multi-nœuds démontré — règle anti-sur-ingénierie de la Phase 2).

### E.4 CI/CD : GitHub Actions — lint, typecheck, tests (unitaires + intégration + e2e ciblés), build, migration de schéma en étape dédiée, puis déploiement ; environnements de prévisualisation par pull request.

### E.5 Observabilité : Sentry (erreurs front + back) + solution de logs structurés hébergée (ex. Axiom ou équivalent) plutôt qu'une stack Prometheus/Grafana/Loki auto-hébergée — complexité d'exploitation non justifiée pour la taille actuelle de l'équipe ; chemin d'évolution documenté si la maturité ops augmente.

### E.6 Sauvegardes : sauvegardes automatiques quotidiennes de PostgreSQL (fonctionnalité native de l'hébergeur managé) + versioning de bucket R2 (protection contre suppression accidentelle) + exercice de restauration testé (voir TESTING_STRATEGY.md).

---

## F. Synthèse des écarts avec la stack de l'application de référence

| Couche | Référence (archive analysée) | Choix indépendant retenu | Raison principale |
|---|---|---|---|
| Frontend framework | React + Vite + Wouter + tRPC | React + Vite + React Router v7 | Maturité/outillage du routeur, découplage REST |
| Style d'API | tRPC | REST + OpenAPI | Interopérabilité (mobile futur), cache HTTP standard |
| Backend framework | Express | NestJS | Modularité imposée, RBAC natif, requis par 8 domaines métier |
| Base de données | MySQL/TiDB | PostgreSQL | Richesse de types, recherche texte, aucune contrainte métier imposant MySQL |
| ORM | Drizzle (sur MySQL) | Drizzle (sur PostgreSQL) | Le choix d'outil est confirmé indépendamment ; la cible SQL change |
| Stockage objet | Non spécifié (API générique + repli disque) | Cloudflare R2 | Coût d'egress nul pour un usage de lecture répétée de PDF |
| Hash mot de passe | scrypt | Argon2id | Recommandation OWASP actuelle, coût de migration négligeable (voir ADR-0007) |

Toutes les autres exigences (UI/UX, règles de gestion, répartition stockage local/serveur, limites
de fichiers, rôles, critères d'acceptation) restent celles du cahier des charges, inchangées par ces
choix technologiques.
