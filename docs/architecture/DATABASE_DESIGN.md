# DATABASE_DESIGN.md — BAC Study Workspace

Moteur : **PostgreSQL** (version LTS la plus récente supportée par l'hébergeur managé retenu).
ORM : **Drizzle** (schéma TypeScript, migrations via `drizzle-kit`). Voir TECHNOLOGY_COMPARISON.md
pour la justification.

Rappel important : les tables ci-dessous ne couvrent que les données qui, selon le cahier des
charges, doivent être servies par le serveur. Tâches, planning, échéances, notes, Canvas, Focus
timer et préférences restent exclusivement dans le `localStorage` du navigateur — **aucune table
ne doit être créée pour elles**.

## 1. Enums

```sql
CREATE TYPE filiere AS ENUM ('SM', 'PC', 'SVT');
CREATE TYPE subject AS ENUM ('math', 'physics', 'svt', 'english', 'philosophy');
CREATE TYPE program_version_status AS ENUM ('staging', 'validating', 'published', 'failed');
CREATE TYPE storage_backend AS ENUM ('r2', 'local_disk');
```

## 2. Tables

### 2.1 `admins`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| username | varchar(32) | UNIQUE, NOT NULL |
| password_hash | varchar(255) | NOT NULL (Argon2id, voir ADR-0007) |
| session_version | integer | NOT NULL DEFAULT 1 |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

### 2.2 `students`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| full_name | varchar(120) | NOT NULL |
| phone_number | varchar(32) | NOT NULL |
| gmail | varchar(255) | NOT NULL, CHECK (gmail LIKE '%@gmail.com') |
| username | varchar(32) | UNIQUE, NOT NULL, CHECK (username ~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]$') |
| password_hash | varchar(255) | NOT NULL (Argon2id) |
| filiere | filiere | NOT NULL |
| session_version | integer | NOT NULL DEFAULT 1 |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_students_filiere (filiere)` (filtre admin), `idx_students_full_name_trgm` (recherche
admin par nom, extension `pg_trgm`).

Contrainte de validation reprise du cahier : username 3–32 caractères, alphanumérique + `.-_`,
sans ponctuation en première/dernière position — imposée en base (`CHECK`) **et** côté API
(Zod), pas seulement côté client.

### 2.3 `program_versions`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| filiere | filiere | NOT NULL |
| version_number | integer | NOT NULL |
| status | program_version_status | NOT NULL DEFAULT 'staging' |
| zip_original_filename | varchar(255) | NOT NULL |
| file_count | integer | NOT NULL |
| total_size_bytes | bigint | NOT NULL |
| is_active | boolean | NOT NULL DEFAULT false |
| published_by_admin_id | uuid | FK → admins(id), NULL si échec |
| published_at | timestamptz | NULL jusqu'à publication réussie |
| failure_reason | text | NULL sauf status = 'failed' |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Contrainte d'unicité partielle (une seule version active par filière à la fois) :

```sql
CREATE UNIQUE INDEX uq_program_versions_active_per_filiere
  ON program_versions (filiere) WHERE is_active = true;
```

Index : `idx_program_versions_filiere_version (filiere, version_number DESC)`.

### 2.4 `program_files`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| program_version_id | uuid | FK → program_versions(id) ON DELETE CASCADE, NOT NULL |
| subject | subject | NOT NULL |
| relative_path | text | NOT NULL (chemin complet préservé tel qu'importé, sous-dossiers inclus) |
| folder_category | varchar(64) | NULL — dérivé du premier segment de `relative_path` s'il correspond à l'un des 7 libellés normalisés (Cours, Résumé, Exercices, Corrections des exercices, Devoirs, Corrections des devoirs, Nationaux et corrections), sinon NULL |
| storage_key | text | NOT NULL, UNIQUE |
| mime_type | varchar(128) | NOT NULL (détecté par signature binaire, pas extension) |
| size_bytes | bigint | NOT NULL, CHECK (size_bytes <= 209715200) |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_program_files_version_subject (program_version_id, subject)` — requête principale
de construction d'arbre.

**Pas de table "dossiers"** : l'arborescence est entièrement dérivée de `relative_path` au moment
de la lecture (ou mise en cache applicative), conformément à l'exigence "aucun dossier vide
créé artificiellement".

### 2.5 `announcements`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| title | varchar(200) | NOT NULL |
| message | text | NOT NULL |
| image_storage_key | text | NULL |
| created_by_admin_id | uuid | FK → admins(id), NOT NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_announcements_created_at (created_at DESC)` — ordre d'affichage News.

### 2.6 `pdf_library_items` ("PDF books")

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| title | varchar(200) | NOT NULL |
| description | text | NULL |
| storage_key | text | NOT NULL, UNIQUE |
| size_bytes | bigint | NOT NULL, CHECK (size_bytes <= 209715200) |
| created_by_admin_id | uuid | FK → admins(id), NOT NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_pdf_library_created_at (created_at DESC)`.

### 2.7 `student_space_folders`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| student_id | uuid | FK → students(id) ON DELETE CASCADE, NOT NULL |
| parent_folder_id | uuid | FK → student_space_folders(id) ON DELETE CASCADE, NULL = racine |
| name | varchar(255) | NOT NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_ssf_student_parent (student_id, parent_folder_id)` — requête de listing la plus
fréquente, isole déjà par `student_id` au niveau de l'index.

Contrainte applicative (pas exprimable proprement en CHECK SQL portable) : un dossier ne peut
avoir pour `parent_folder_id` qu'un dossier appartenant au **même** `student_id` — vérifié dans
le service avant insertion/déplacement.

### 2.8 `student_space_files`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| student_id | uuid | FK → students(id) ON DELETE CASCADE, NOT NULL |
| folder_id | uuid | FK → student_space_folders(id) ON DELETE CASCADE, NULL = racine |
| filename | varchar(255) | NOT NULL |
| storage_key | text | NOT NULL, UNIQUE |
| mime_type | varchar(128) | NOT NULL |
| size_bytes | bigint | NOT NULL, CHECK (taille respecte la limite du type : images ≤ 10485760, PDF ≤ 209715200) |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_ssfile_student_folder (student_id, folder_id)`.

**Toute requête de lecture sur ces deux tables doit filtrer par `student_id` issu du cookie
authentifié** — jamais par un identifiant transmis par le client sans vérification de propriété
(cf. SOFTWARE_ARCHITECTURE.md §5 et SECURITY_ARCHITECTURE.md).

### 2.9 `audit_log`

| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| actor_admin_id | uuid | FK → admins(id), NOT NULL |
| action | varchar(64) | NOT NULL (ex. `program.publish`, `student.delete`, `announcement.delete`) |
| target_type | varchar(64) | NOT NULL |
| target_id | uuid | NULL |
| metadata | jsonb | NULL (détails contextuels : filière, taille ZIP, raison d'échec...) |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Index : `idx_audit_log_created_at (created_at DESC)`, `idx_audit_log_actor (actor_admin_id)`.

## 3. Relations — résumé

```
admins (1) ──── (N) announcements
admins (1) ──── (N) pdf_library_items
admins (1) ──── (N) program_versions [published_by]
admins (1) ──── (N) audit_log [actor]

program_versions (1) ──── (N) program_files

students (1) ──── (N) student_space_folders
students (1) ──── (N) student_space_files
student_space_folders (1) ──── (N) student_space_folders [parent, auto-référence]
student_space_folders (1) ──── (N) student_space_files [folder]
```

## 4. Transactions critiques

### 4.1 Publication Program (bascule atomique)

```sql
BEGIN;
  INSERT INTO program_versions (..., status, is_active) VALUES (..., 'published', true);
  INSERT INTO program_files (...) SELECT ... ; -- insertion en lot
  UPDATE program_versions SET is_active = false
    WHERE filiere = :filiere AND id <> :new_version_id AND is_active = true;
  INSERT INTO audit_log (action, target_type, target_id, actor_admin_id, metadata)
    VALUES ('program.publish', 'program_version', :new_version_id, :admin_id, :meta);
COMMIT;
```

L'écriture des octets en stockage objet a lieu **avant** cette transaction (dans le worker) ; si la
transaction échoue après une écriture objet réussie, les objets orphelins sont nettoyés par le job
de purge différée (non transactionnel par conception — cf. cahier, section 7 : "ne pas promettre
un rollback distribué base+objet").

### 4.2 Changement de mot de passe (invalidation de session)

```sql
BEGIN;
  UPDATE students SET password_hash = :new_hash, session_version = session_version + 1,
    updated_at = now() WHERE id = :student_id;
COMMIT;
```

Tout cookie émis avant cet incrément porte un `session_version` désormais obsolète et est
rejeté par l'`AuthGuard` dès la requête suivante — implémente "le changement de mot de passe
invalide les anciennes versions de session" sans table de sessions dédiée.

## 5. Stratégie de migration

- Migrations générées et relues par `drizzle-kit`, commit dans le dépôt, exécutées en étape CI/CD
  dédiée **avant** le déploiement du nouveau code (jamais au démarrage de l'application —
  évite les races entre plusieurs instances qui démarreraient simultanément).
- Toute migration modifiant une colonne NOT NULL sur une table déjà peuplée passe par une
  séquence en 3 temps (ajout nullable → backfill → contrainte NOT NULL) pour rester compatible
  avec un déploiement progressif (rolling deploy) sans interruption de service.
- Les migrations de production sont testées au préalable sur une copie anonymisée/synthétique
  de la base en environnement de staging (voir TESTING_STRATEGY.md, tests de restauration).
