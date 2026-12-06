# SOFTWARE_ARCHITECTURE.md — BAC Study Workspace

## 1. Style architectural : Modular Monolith

Un seul service déployable côté serveur (API NestJS), découpé en modules métier à frontières
strictes (chacun avec son propre contrôleur, service, DTOs, et accès aux données via un
repository dédié), plus un worker asynchrone (BullMQ) pour les tâches lourdes. Voir ADR-0001
pour la justification complète face aux microservices.

Principe directeur essentiel, propre à ce produit : **une partie des "modules métier" listés dans
le brief n'existent QUE côté client**, car le cahier interdit explicitement de synchroniser les
outils personnels vers le serveur. Confondre cette frontière serait une non-conformité
fonctionnelle majeure (cf. PROJECT_ANALYSIS.md §7).

## 2. Carte des modules

### 2.1 Modules serveur (API, dans le monolithe modulaire)

| Module | Responsabilité | Données possédées |
|---|---|---|
| **Auth** | Connexion/déconnexion élève et admin, émission/validation des cookies de session, invalidation par `session_version`, garde de session croisée élève/admin | `students.password_hash`, `students.session_version`, `admins.*` |
| **Students** (Admin Management + profil élève) | CRUD élèves (admin), lecture du profil courant (élève) | `students` |
| **Program** | Catalogue par filière, construction d'arbre à partir des chemins publiés, pipeline de publication ZIP (validation → extraction → bascule atomique), statut de version | `program_versions`, `program_files` |
| **Announcements** | CRUD annonces, publication dans le flux News | `announcements` |
| **PdfLibrary** | CRUD "PDF books", publication dans News | `pdf_library_items` |
| **News** (agrégation en lecture) | Fusionne Announcements + PdfLibrary pour le flux élève | lecture seule sur les deux modules ci-dessus |
| **StudentSpace** (File Management privé) | Dossiers imbriqués, upload, listing, téléchargement, isolation stricte par élève | `student_space_folders`, `student_space_files` |
| **Files/Storage** (transverse) | Abstraction `StorageProvider` (R2 en prod, disque en dev), URLs présignées, validation de signature binaire | aucune table propre — service transverse utilisé par Program/Announcements/PdfLibrary/StudentSpace |
| **AuditLog** (transverse) | Journal des opérations sensibles (publication Program, suppression élève, suppression de contenu) | `audit_log` |
| **Jobs** (worker BullMQ) | Extraction/validation ZIP, purge différée des anciennes versions Program | consomme/produit des événements, pas de table propre |

Module explicitement **absent côté serveur**, par exigence fonctionnelle : **Search**. La recherche
Home agrège des données déjà chargées côté client (matières statiques, tâches/planning/
échéances/note courante locaux, et fichiers déjà présents dans l'état de l'écran) — elle est
implémentée en frontend, sans endpoint `/api/search` dédié. Créer un tel endpoint reviendrait à
indexer des données qui doivent rester locales.

### 2.2 Modules frontend (dont certains sont purement locaux, sans contrepartie serveur)

| Module frontend | Contrepartie serveur ? | Stockage |
|---|---|---|
| Auth (shell, routes protégées) | Oui — module Auth | Cookie HttpOnly + état Zustand éphémère |
| Home (dashboard + recherche) | Lecture : Program (résumé), News | Agrégation client ; recherche 100% locale sur données déjà en mémoire |
| Planner | **Aucune** | `localStorage` via Zustand `persist`, par identifiant élève |
| Program (vue catalogue + lecteur) | Oui — module Program | Cache TanStack Query (polling 30s + focus) ; progrès de lecture PDF en local |
| News | Oui — module News | Cache TanStack Query (polling 30s + focus) |
| My Space | Oui — module StudentSpace | Aucune donnée locale persistée (tout transite par l'API) |
| Focus timer | **Aucune** | `localStorage` |
| Canvas | **Aucune** | `localStorage` (images encodées) |
| Notes | **Aucune** | `localStorage` |
| Settings | Non (sauf déconnexion → appel Auth) | `localStorage` (langue, apparence) + action serveur pour "Sign out" |

## 3. Diagramme d'architecture globale

```
                                   ┌───────────────────────────┐
                                   │        Navigateur          │
                                   │                             │
                                   │  ┌───────────────────────┐  │
                                   │  │   SPA React/Vite       │  │
                                   │  │  - TanStack Query      │  │
                                   │  │  - Zustand (+persist)  │  │
                                   │  │  - PDF.js (worker)     │  │
                                   │  │  - localStorage        │◄─┼── Planner, Focus, Canvas,
                                   │  │    (outils personnels) │  │   Notes, préférences,
                                   │  └───────────┬───────────┘  │   progression PDF (JAMAIS
                                   └──────────────┼──────────────┘   envoyés au serveur)
                                                  │ HTTPS (cookies HttpOnly, CSRF)
                                                  ▼
                                   ┌───────────────────────────┐
                                   │     Reverse proxy (Caddy)   │
                                   └──────────────┬──────────────┘
                                                  ▼
                        ┌─────────────────────────────────────────────┐
                        │         API NestJS (Modular Monolith)         │
                        │ ┌──────┐┌────────┐┌───────┐┌──────────────┐  │
                        │ │ Auth ││Students││Program││Announcements │  │
                        │ └──────┘└────────┘└───┬───┘└──────┬───────┘  │
                        │ ┌───────────┐┌────────▼──┐┌───────▼──────┐  │
                        │ │PdfLibrary ││StudentSpace││ News (read)  │  │
                        │ └─────┬─────┘└─────┬──────┘└──────────────┘  │
                        │       └───────┬────┴─────────┐               │
                        │        ┌──────▼──────┐ ┌──────▼──────┐       │
                        │        │Files/Storage │ │  AuditLog   │       │
                        │        └──────┬──────┘ └─────────────┘       │
                        └───────────────┼──────────────┬───────────────┘
                                         │              │ enqueue
                                         │              ▼
                         ┌───────────────▼───┐   ┌──────────────────┐
                         │   PostgreSQL        │   │  Redis + BullMQ  │
                         │ (Drizzle ORM)       │   │  Worker (ZIP     │
                         │ students, admins,   │   │  extraction,     │
                         │ program_*, news_*,  │   │  purge différée) │
                         │ student_space_*,    │   └─────────┬────────┘
                         │ audit_log           │             │
                         └─────────────────────┘             ▼
                                                   ┌──────────────────────┐
                                                   │  Stockage objet        │
                                                   │  Cloudflare R2 (prod)  │
                                                   │  Disque local (dev)    │
                                                   └──────────────────────┘
```

## 4. Flux d'upload et de publication (Program ZIP)

```
Admin (navigateur)
   │ 1. POST /api/v1/admin/program/{filiere}/upload  (multipart, flux ZIP)
   ▼
API NestJS — ProgramController
   │ 2. Vérifie rôle admin (Guard) + taille déclarée ≤ 200 Mo
   │ 3. Flux écrit dans une zone de staging (disque temporaire ou préfixe "staging/" objet)
   │ 4. Enqueue job BullMQ { filiere, stagingKey, adminId }
   │ 5. Répond 202 Accepted { jobId }  ← pas de traitement bloquant en requête HTTP
   ▼
Worker BullMQ — ProgramPublishProcessor
   │ 6. Relit le flux ZIP en streaming (jamais tout en mémoire)
   │ 7. Valide : décompressé ≤ 400 Mo, ≤ 800 fichiers, ≤ 200 Mo/fichier,
   │            chemins normalisés et confinés (anti ZIP-Slip), 5 dossiers matière attendus
   │ 8. Si invalide → statut job = failed, raison explicite, AUCUNE écriture définitive,
   │                   version actuellement publiée reste servie sans interruption
   │ 9. Si valide → écrit chaque fichier dans le stockage objet sous un préfixe
   │               versionné immuable (ex. program/{filiere}/v{N}/...)
   ▼
Transaction PostgreSQL (Drizzle)
   │ 10. INSERT program_versions (status=published, version=N)
   │ 11. INSERT program_files (un enregistrement par fichier, relative_path préservé)
   │ 12. UPDATE pointeur "version active" de la filière → N   ── tout dans UNE transaction
   │     (bascule atomique côté métadonnées, conforme à l'exigence du cahier)
   ▼
   │ 13. Job marqué "completed" ; l'ancienne version (N-1) est planifiée pour purge
   │     différée des objets (job séparé, non bloquant, non transactionnel avec la DB —
   │     respecte explicitement la règle : pas de promesse de rollback distribué base+objet)
   ▼
Élèves (polling 30s / focus fenêtre)
   │ 14. GET /api/v1/program/{filiere} → lit la version active (N), construit l'arbre
   │     à partir des relative_path, retourne l'ordre normalisé pour les dossiers présents
```

## 5. Interactions frontend/backend — exemple My Space (isolation stricte)

```
Élève connecté (cookie sid_student signé, contient studentId + session_version)
   │
   ▼
GET /api/v1/student-space/folders/{folderId}
   │
   ▼
AuthGuard (NestJS) → vérifie signature + session_version contre la table students
   │
   ▼
StudentSpaceController → StudentSpaceService.listFolder(studentId, folderId)
   │  ── le studentId utilisé est TOUJOURS celui du cookie authentifié,
   │     jamais un paramètre de requête fourni par le client
   ▼
Repository : WHERE student_space_folders.student_id = :studentId AND id = :folderId
   │  ── si folderId appartient à un autre élève → 404 (pas 403, pour ne pas révéler
   │     l'existence du dossier à un tiers)
   ▼
Réponse avec en-têtes Cache-Control: private, no-store (fichiers/dossiers privés)
```

Ce flux matérialise l'exigence contractuelle : "élève A ajoute un fichier privé → élève B ne peut
ni le lister, ni l'ouvrir par URL/API" — l'isolation est appliquée **au niveau requête serveur**, pas
seulement par absence de lien dans l'UI.

## 6. Modèle de données relationnel — vue d'ensemble

(Détail complet des colonnes, contraintes et index dans DATABASE_DESIGN.md.)

```
admins ──1:N──► announcements
admins ──1:N──► pdf_library_items
admins ──1:N──► program_versions (published_by)

students ──1:N──► student_space_folders ──1:N(self)──► student_space_folders (arborescence)
students ──1:N──► student_space_files ──N:1──► student_space_folders (nullable = racine)

program_versions ──1:N──► program_files
(une seule ligne "active" par filiere à un instant donné, contrainte applicative + index partiel)

audit_log ──N:1──► admins (acteur)
```

Tables **absentes par conception** (exigence fonctionnelle, pas un oubli) : `tasks`, `planner_blocks`,
`deadlines`, `notes`, `canvas_snapshots`, `focus_sessions`, `user_preferences`. Ces données
n'existent que dans le `localStorage` du navigateur de l'élève.

## 7. Diagramme de déploiement

```
┌────────────────────────────┐        ┌──────────────────────────────┐
│   CDN / Hébergement statique │        │     Plateforme conteneur       │
│   (SPA build Vite)           │        │     (Fly.io / Railway)         │
│   - Cloudflare Pages ou       │        │  ┌────────────┐ ┌───────────┐ │
│     équivalent                │        │  │ API NestJS  │ │  Worker   │ │
└──────────────┬───────────────┘        │  │ (N instances│ │  BullMQ   │ │
               │ HTTPS                   │  │  stateless) │ │           │ │
               │                         │  └──────┬──────┘ └─────┬─────┘ │
               ▼                         └─────────┼──────────────┼───────┘
     Utilisateur (élève/admin)                     │              │
                                                     ▼              ▼
                                          ┌─────────────────┐ ┌──────────┐
                                          │ PostgreSQL managé │ │  Redis   │
                                          │ (sauvegardes auto)│ │ (managé) │
                                          └─────────────────┘ └──────────┘
                                                     │
                                                     ▼
                                          ┌─────────────────────┐
                                          │  Cloudflare R2        │
                                          │  (stockage objet)     │
                                          └─────────────────────┘
```

L'API est **stateless** (session dans un cookie signé + vérification DB), ce qui permet d'exécuter
plusieurs instances derrière un load balancer sans session affinity — condition nécessaire pour
absorber les pics prévisibles en période d'examens sans changement d'architecture.

## 8. Règles de conception transverses

- Chaque module serveur n'accède à sa(ses) propre(s) table(s) qu'au travers de son propre
  repository ; aucune requête inter-module directe en base — les interactions passent par les
  services (ex. `NewsService` appelle `AnnouncementsService` et `PdfLibraryService`, jamais de
  jointure SQL cross-module ad hoc).
- Toute mutation sensible (publication Program, suppression élève, suppression de contenu
  publié) écrit une entrée `audit_log` (acteur, action, cible, horodatage) dans la même transaction
  que la mutation elle-même.
- Le frontend ne contient aucune logique d'autorisation faisant foi : les boutons/sections
  masqués sont une aide UX, jamais le seul contrôle (repris explicitement du cahier).
- Aucun module frontend "local-only" n'expose de code d'appel réseau vers un endpoint qui
  n'existe pas dans la carte des modules serveur ci-dessus — une revue de code doit bloquer
  toute tentative de créer un tel endpoint pour Planner/Focus/Canvas/Notes.
