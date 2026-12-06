# API_DESIGN.md — BAC Study Workspace

Style : **REST**, documenté OpenAPI 3 (généré via `@nestjs/swagger`), versionné sous `/api/v1`.
Format d'échange : JSON pour les ressources, `multipart/form-data` ou flux binaire brut pour les
uploads. Toutes les routes mutantes exigent un cookie de session valide + jeton CSRF (sauf
login, qui établit la session).

## 1. Conventions

- Enveloppe d'erreur uniforme :
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [ { "field": "username", "issue": "..." } ] } }
  ```
- Codes HTTP : `400` requête malformée, `401` non authentifié, `403` authentifié mais rôle
  insuffisant, `404` ressource absente **ou appartenant à un autre élève** (jamais `403` dans ce
  dernier cas, pour ne pas révéler l'existence de la ressource), `409` conflit (ex. username déjà
  pris), `422` validation métier, `429` limite de débit dépassée, `500` erreur serveur non attendue.
- Pagination : `?page=&pageSize=` sur les listings admin (Students, Announcements, PDF
  library), réponse `{ items: [...], total, page, pageSize }`.
- Toutes les réponses contenant des données privées (My Space) portent
  `Cache-Control: private, no-store`.

## 2. Auth

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/api/v1/auth/student/login` | public | `{ username, password }` → cookie `sid_student` HttpOnly/Secure/SameSite=Lax, 12h. Si `sid_admin` déjà présent → `409 ADMIN_SESSION_ACTIVE` (le front affiche l'écran de changement de compte). |
| POST | `/api/v1/auth/student/logout` | élève | Invalide le cookie côté client (expiration immédiate). |
| GET | `/api/v1/auth/student/me` | élève | Profil courant (nom, filière). `422 PROFILE_INCOMPLETE` si nom ou filière manquants. |
| POST | `/api/v1/auth/admin/login` | public | `{ username, password }` → cookie `sid_admin`. Même garde croisée que ci-dessus (`STUDENT_SESSION_ACTIVE`). |
| POST | `/api/v1/auth/admin/logout` | admin | — |
| GET | `/api/v1/auth/admin/me` | admin | Identité admin courante. |

Le cookie encode `{ subjectId, role, sessionVersion }` signé (JWT HS256 ou équivalent). Chaque
requête authentifiée recharge `sessionVersion` depuis la table correspondante et rejette (401) si
elle ne correspond plus — implémente l'invalidation décrite dans DATABASE_DESIGN.md §4.2.

## 3. Program (catalogue élève + administration)

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/api/v1/program/{filiere}` | élève | Arbre de dossiers/fichiers de la version active (dérivé de `relative_path`), ordre normalisé appliqué aux dossiers présents. `404` si aucune version publiée (état "non publié", pas une erreur). |
| GET | `/api/v1/program/{filiere}/files/{fileId}` | élève | Redirige (302) vers une URL présignée courte durée pour lecture/téléchargement, ou stream si configuration disque local. |
| GET | `/api/v1/admin/program/{filiere}/status` | admin | Version active : nom ZIP d'origine, nombre de fichiers, taille, date ; ou `null`. |
| POST | `/api/v1/admin/program/{filiere}/upload` | admin | Corps = flux binaire ZIP brut, `Content-Length` requis et validé contre la limite (200 Mo) avant lecture complète. Réponse `202 { jobId }`. |
| GET | `/api/v1/admin/program/jobs/{jobId}` | admin | Statut du pipeline : `staging` → `validating` → `published` / `failed` (+ `failureReason`). |

## 4. Students (administration)

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/api/v1/admin/students?search=&filiere=&page=&pageSize=` | admin | Répertoire filtrable. |
| POST | `/api/v1/admin/students` | admin | `{ fullName, phoneNumber, gmail, username, filiere, password }` — validation Zod partagée (username, gmail, password ≥12). `409 USERNAME_TAKEN` si doublon. |
| PATCH | `/api/v1/admin/students/{id}` | admin | Édition profil (hors mot de passe). |
| POST | `/api/v1/admin/students/{id}/password` | admin | `{ newPassword }` → incrémente `session_version`. |
| DELETE | `/api/v1/admin/students/{id}` | admin | Suppression définitive (cascade sur `student_space_*`), confirmation gérée côté UI, action tracée dans `audit_log`. |

## 5. News (Announcements + PDF library)

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/api/v1/news` | élève | `{ announcements: [...], pdfBooks: [...] }`, triés par date desc. |
| GET | `/api/v1/admin/announcements?page=&pageSize=` | admin | Listing admin. |
| POST | `/api/v1/admin/announcements` | admin | `{ title, message, imageUrl? }` ou `multipart` avec fichier image (≤10 Mo, type vérifié par signature). |
| PATCH | `/api/v1/admin/announcements/{id}` | admin | — |
| DELETE | `/api/v1/admin/announcements/{id}` | admin | Tracé dans `audit_log`. |
| GET | `/api/v1/admin/pdf-library?page=&pageSize=` | admin | Listing admin. |
| POST | `/api/v1/admin/pdf-library` | admin | `multipart` : `title`, `description?`, fichier PDF (≤200 Mo). |
| PATCH | `/api/v1/admin/pdf-library/{id}` | admin | Titre/description uniquement (pas de ré-upload — suppression + recréation si le fichier change). |
| DELETE | `/api/v1/admin/pdf-library/{id}` | admin | Tracé dans `audit_log`. |

## 6. Student Space (My Space)

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/api/v1/student-space/folders/{folderId?}` | élève | Contenu du dossier (racine si omis). `404` si `folderId` n'appartient pas à l'élève courant. |
| POST | `/api/v1/student-space/folders` | élève | `{ name, parentFolderId? }`. |
| DELETE | `/api/v1/student-space/folders/{id}` | élève | Cascade sur sous-dossiers/fichiers du même élève uniquement. |
| POST | `/api/v1/student-space/upload` | élève | `multipart`, un ou plusieurs fichiers + `folderId?`. Validation serveur : extension **et** signature binaire réelle, taille par type (image ≤10 Mo, PDF ≤200 Mo). |
| GET | `/api/v1/student-space/files/{id}` | élève | Téléchargement/lecture — vérifie `student_id` = élève courant avant toute réponse (`404` sinon). `Cache-Control: private, no-store`. |
| DELETE | `/api/v1/student-space/files/{id}` | élève | — |

## 7. En-têtes et sécurité transverses

- `Content-Security-Policy` stricte (pas d'inline script, `frame-ancestors 'none'`).
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
- CSRF : jeton double-soumission (`csrfToken` lu dans un cookie non-HttpOnly + renvoyé en en-tête
  `X-CSRF-Token` sur toute requête mutante) — vérifié par un `Guard` NestJS global sur
  POST/PATCH/DELETE.
- Rate limiting (`@nestjs/throttler`) : 5 tentatives/minute sur les routes de login, 10 req/minute
  sur les routes d'upload, limites plus souples ailleurs.
- Toute route admin applique un `RolesGuard('admin')` **serveur**, indépendant de l'affichage
  client — testé explicitement (voir TESTING_STRATEGY.md) avec un compte élève tentant d'appeler
  directement chaque route admin.

## 8. Évolutivité pour un futur client mobile

Le choix REST + OpenAPI (voir TECHNOLOGY_COMPARISON.md §B.2) permet de générer un client
typé pour une éventuelle application mobile référencée dans l'admin, sans dépendre du runtime
TypeScript du frontend web. Le versionnement `/api/v1` permet d'introduire des changements
non rétrocompatibles sous `/api/v2` sans casser un client existant.
