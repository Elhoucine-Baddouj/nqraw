# SECURITY_ARCHITECTURE.md — BAC Study Workspace

## 1. Contexte et enjeu

L'application héberge des données d'élèves (probablement mineurs selon le niveau scolaire visé),
leurs fichiers privés (My Space), et un canal de publication de contenu pédagogique administré.
Les deux surfaces les plus sensibles sont : (1) l'isolation stricte des fichiers entre élèves, et
(2) le pipeline d'upload ZIP administrateur (seule voie d'entrée de fichiers arbitraires à large
échelle dans le système).

## 2. Modèle de menace (résumé STRIDE)

| Catégorie | Menace concrète pour ce produit | Contre-mesure |
|---|---|---|
| Spoofing | Usurpation de session élève/admin via vol de cookie | Cookies HttpOnly+Secure+SameSite=Lax, courte durée (12h), `session_version` vérifié serveur à chaque requête |
| Tampering | Modification de chemins ZIP pour écrire hors du répertoire de destination (ZIP Slip) | Normalisation + rejet de tout chemin contenant `..` résolu hors racine, rejet des liens symboliques, extraction dans un préfixe isolé par job |
| Repudiation | Admin niant avoir publié/supprimé un contenu | `audit_log` transactionnel sur chaque mutation sensible |
| Information disclosure | Élève A accède aux fichiers de l'élève B via manipulation d'ID | Filtrage systématique par `student_id` du cookie authentifié, `404` (pas `403`) sur ressource d'un autre élève, URLs de stockage non devinables + présignées courte durée |
| Denial of service | Upload ZIP volumineux répété saturant mémoire/CPU de l'API | Upload en flux vers staging + traitement par worker dédié (file d'attente bornée), limites de taille vérifiées en streaming avant lecture complète, rate limiting par IP/compte |
| Elevation of privilege | Élève appelant directement une route admin (bypass UI) | `RolesGuard` serveur sur chaque route admin, testé explicitement en CI (compte élève → 403 attendu sur toutes les routes admin) |

## 3. Authentification

- **Comptes élèves** : mot de passe haché **Argon2id** (paramètres recommandés OWASP 2024+ :
  mémoire ≥ 19 Mo, itérations ≥ 2, parallélisme 1, ajustés après test de charge sur
  l'infrastructure cible). Amélioration délibérée par rapport au scrypt de l'application de
  référence (voir ADR-0007) — coût de migration négligeable, bénéfice de robustesse réel.
- **Comptes admin** : identifiants provisionnés côté serveur (pas d'auto-inscription admin),
  même politique de hash, secrets jamais exposés au bundle JavaScript client.
- **Session** : jeton signé (HS256 avec secret serveur rotatif, ou RS256 si rotation de clé
  publique souhaitée plus tard) porté par un cookie `HttpOnly; Secure; SameSite=Lax`, durée 12h.
  Le serveur revérifie `session_version` à chaque requête — un changement de mot de passe ou
  une révocation admin invalide immédiatement toutes les sessions existantes sans nécessiter de
  table de sessions active à purger.
- **Garde croisée élève/admin** : détection de l'autre cookie de rôle actif, réponse `409` dédiée
  consommée par le frontend pour afficher l'écran de changement de compte (comportement
  fonctionnel exigé par le cahier, implémenté comme un contrôle serveur, pas une convention UI).
- **Mode démo/preview** : flag d'environnement (`ALLOW_PREVIEW_LOGIN`) désactivé par défaut et
  **absent de la configuration de production** — vérifié par un test de déploiement qui échoue si
  la variable est positionnée en environnement prod (voir TESTING_STRATEGY.md et
  INFRASTRUCTURE_AND_DEPLOYMENT.md).

## 4. Autorisation

- RBAC à deux rôles (élève, admin), appliqué par des `Guards` NestJS sur **chaque** route, pas
  uniquement les routes "sensibles" visibles — y compris les routes de lecture (un élève ne doit
  pas pouvoir lire `/api/v1/admin/students` même en lecture).
- Isolation par propriétaire pour My Space : requêtes systématiquement scopées par
  `student_id` extrait du cookie, jamais d'un paramètre client. Tests d'intégration dédiés
  (élève A ne peut ni lister ni ouvrir un fichier de l'élève B) exécutés en CI sur base réelle.
- Aucun secret d'autorisation (clé API de stockage, secret de signature de session) n'est
  accessible depuis le bundle frontend — audit automatisé du bundle en CI (recherche de motifs
  de secrets connus) avant déploiement.

## 5. Sécurité applicative

- **CSRF** : jeton double-soumission sur toute requête mutante (voir API_DESIGN.md §7).
- **XSS** : React échappe par défaut ; aucune insertion de HTML non échappé pour le contenu
  élève/admin (titres, messages d'annonce) ; `Content-Security-Policy` stricte sans
  `unsafe-inline`.
- **Injection SQL** : exclue par construction (Drizzle = requêtes paramétrées ; aucune
  concaténation de SQL brut avec une entrée utilisateur).
- **Validation des entrées** : schémas Zod partagés frontend/backend, revalidés côté serveur
  indépendamment du frontend (jamais de confiance dans une validation déjà faite côté client).
- **Rate limiting** : `@nestjs/throttler`, seuils resserrés sur login et upload (voir API_DESIGN.md §7).
- **Sécurité des uploads** :
  - Vérification du **type réel du fichier par signature binaire** (magic bytes), pas seulement
    extension/`Content-Type` déclaré par le client — rejet si incohérence (ex. exécutable renommé
    en `.pdf`).
  - **Anti ZIP-Slip** : chaque entrée d'archive est résolue en chemin absolu et comparée à la
    racine d'extraction ; toute entrée hors racine (`..`, chemin absolu, lien symbolique) est
    rejetée et l'ensemble du job est marqué `failed` sans écriture partielle définitive.
  - Limites strictes et vérifiées **en streaming** (pas après lecture complète en mémoire) :
    200 Mo compressé / 400 Mo décompressé / 200 Mo par fichier / 800 fichiers pour Program ;
    10 Mo image / 200 Mo PDF pour Announcements/PDF library/My Space.
  - Antivirus optionnel (ClamAV) recommandé en amélioration continue si le budget
    d'exploitation le permet — documenté comme recommandation, pas comme prérequis bloquant
    (arbitrage coût/risque à valider avec le demandeur).
- **Gestion des secrets** : variables d'environnement injectées par la plateforme d'hébergement
  au déploiement, jamais committées ; séparation stricte des environnements (dev/staging/prod)
  avec secrets distincts ; aucune valeur de secret journalisée (filtrage des logs).

## 6. Infrastructure

- **HTTPS** obligatoire partout, TLS géré automatiquement par le reverse proxy (Caddy) ou la
  plateforme d'hébergement ; cookies `Secure` forcés dès que l'environnement est HTTPS.
- **Sauvegardes** : PostgreSQL quotidien automatisé (rétention ≥ 14 jours), versioning activé sur
  le bucket R2 (protection suppression/écrasement accidentel).
- **Logs d'audit** : toute opération sensible (publication Program, création/suppression élève,
  suppression annonce/PDF) écrite dans `audit_log`, consultable par l'équipe d'exploitation,
  non modifiable depuis l'application (pas d'endpoint DELETE sur `audit_log`).
- **Surveillance des erreurs** : Sentry (front + back), alertes sur taux d'erreur anormal
  (notamment échecs répétés de login = possible brute force, et échecs de publication Program).
- **Mise à jour des dépendances** : Dependabot/Renovate activé, revue hebdomadaire, CI bloquant
  sur vulnérabilité critique non patchée (`npm audit` / `pnpm audit` en étape de pipeline).

## 7. Risques spécifiques à ce produit et mesures concrètes

| Risque spécifique | Mesure concrète |
|---|---|
| Élèves mineurs : exposition de données personnelles (nom, téléphone, Gmail) en cas de fuite admin | Accès admin aux listes élèves journalisé (`audit_log` sur consultation en lot si export ajouté plus tard), export de données non exposé tel quel sans confirmation explicite |
| Confusion "donnée locale vs serveur" menant un développeur à exposer par erreur une donnée censée rester locale | Revue de code systématique bloquant toute route serveur touchant Planner/Focus/Canvas/Notes (règle documentée dans SOFTWARE_ARCHITECTURE.md §8) |
| Pic de charge en période d'examen sur le lecteur PDF et My Space | Tests de charge ciblés avant chaque session d'examen (voir TESTING_STRATEGY.md), autoscaling horizontal de l'API stateless |
| Admin unique point de compromission (accès à la publication de contenu vu par tous les élèves) | Mot de passe admin fort imposé, option 2FA recommandée en amélioration continue (TOTP), rotation de secrets documentée en procédure d'exploitation |
