# TESTING_STRATEGY.md — BAC Study Workspace

## 1. Outils par niveau

| Niveau | Outil | Portée |
|---|---|---|
| Unitaire (front + back) | **Vitest** | Logique pure : réducteurs Zustand, construction d'arbre Program à partir de chemins, validations Zod, fenêtrage de rendu PDF, services NestJS avec dépendances mockées |
| Composants React | **React Testing Library** (sur Vitest) | Rendu, interactions clavier/souris, accessibilité (labels, focus), RTL arabe |
| API / intégration | **Supertest** + **Testcontainers** (PostgreSQL + Redis réels, éphémères) | Routes NestJS de bout en bout sur une vraie base, jamais de mock de base pour ces tests — exigence explicite du cahier (persistance/isolation prouvées, pas simulées) |
| End-to-end | **Playwright** | Parcours complets navigateur réel, viewports desktop (1440×1000) et mobile (390×844) correspondant aux références du cahier, 3 langues |
| Sécurité | `npm audit`/Dependabot, OWASP ZAP baseline scan en CI, suite de tests d'autorisation dédiée | Dépendances vulnérables, routes admin appelées sans rôle, isolation My Space |
| Charge | **k6** | Endpoints critiques : catalogue Program, lecture/téléchargement PDF, upload My Space, publication ZIP |
| Restauration | Script de restauration + vérification d'intégrité, exécuté en staging | Sauvegardes PostgreSQL + versioning R2 |

## 2. Tests d'intégration et de permissions (priorité la plus haute)

Ces tests tournent sur base réelle (Testcontainers), jamais sur des mocks, conformément à
l'exigence explicite du cahier ("Tester séquences upload/édition/suppression sur base réelle puis
relecture depuis une autre session élève") :

1. Élève A crée un dossier + upload un fichier dans My Space → élève B (session distincte)
   tente `GET /student-space/folders/{idDeA}` et `GET /student-space/files/{idDeA}` → attendu
   `404` dans les deux cas.
2. Admin publie une annonce + un livre PDF → élève se connecte (nouvelle session) → `GET
   /news` renvoie les deux éléments → rechargement → toujours présents.
3. Compte élève appelle chacune des routes `/api/v1/admin/*` → `403` systématique.
4. Changement de mot de passe élève → ancien cookie de session → `401` sur la requête
   suivante (vérifie l'invalidation par `session_version`).
5. Upload ZIP contenant une entrée `../../etc/passwd` ou un lien symbolique → job `failed`,
   aucune écriture hors de la racine d'extraction, version précédemment publiée toujours
   servie sans interruption.
6. Upload ZIP dépassant 800 fichiers / 400 Mo décompressés / un fichier individuel > 200 Mo →
   rejet avec message explicite, aucune publication partielle.
7. Publication Program concurrente sur la même filière (deux requêtes quasi simultanées) →
   contrainte d'unicité partielle (`uq_program_versions_active_per_filiere`) garantit qu'une
   seule version reste active, pas d'état incohérent.

## 3. Tests end-to-end (Playwright) — scénarios issus des critères d'acceptation du cahier

- Connexion élève valide → Home avec identité/filière ; identifiants invalides → message
  d'erreur ; profil incomplet → écran dédié, pas le tableau de bord ; session admin active dans le
  même navigateur → écran de changement de compte.
- Home : recherche renvoie les bonnes destinations (jusqu'à 8 résultats) ; clic sur une matière
  ouvre Program sur la bonne matière ; compte à rebours affiche l'échéance du 4 juin 2027.
- Planner : création/ordre/suppression de blocs ; validation heure de fin > heure de début ;
  création/coche/suppression d'échéances ; absence de formulaire de création de tâche
  (test négatif explicite : l'élément n'existe pas dans le DOM) ; persistance après rechargement
  (même navigateur, même compte).
- Program : arborescence strictement dérivée des fichiers publiés ; ordre normalisé respecté
  uniquement pour les dossiers présents ; aucun dossier vide créé ; fil d'Ariane et retour corrects.
- Lecteur PDF : navigation page à page, saisie de numéro de page, zoom, ajustement largeur,
  gestes tactiles (émulation Playwright), reprise de la page/zoom/scroll après fermeture/
  réouverture, état d'erreur si document introuvable.
- Outils locaux : Focus timer continue entre changements de vue et déclenche l'alarme à
  expiration ; Canvas sauvegarde/exporte/rouvre ; Notes archive/supprime, refuse la sauvegarde
  d'une note vide ; "Clear local workspace" ne supprime que le périmètre exact prévu
  (vérification explicite que le thème et le compte ne sont pas affectés).
- Administration : non-admin refusé (UI **et** appel API direct) ; publication ZIP par filière ;
  gestion élèves/annonces/PDF library ; confirmation obligatoire avant chaque suppression.
- Langues : changement de langue persiste après rechargement ; arabe bascule en RTL (vérifié
  sur l'attribut `dir`) ; chaînes longues en arabe/français ne cassent pas la mise en page sur
  mobile (390×844).

## 4. Couverture attendue

- Logique métier serveur (services NestJS, calculs de limites, construction d'arbre) : ≥ 85 %
  de couverture de lignes, sans objectif de pourcentage sur le code UI purement déclaratif.
- Chaque Guard d'autorisation (rôle, propriétaire de ressource) : 100 % de couverture par un
  test explicite positif **et** négatif (c'est la zone de risque la plus coûteuse en cas de défaut).
- Chaque règle de limite de fichier (taille, nombre, type) : un test par limite, à la valeur limite
  et juste au-dessus.

## 5. Critères de validation avant toute mise en production

- `pnpm check` (ou équivalent typecheck), suite de tests complète, et build de production
  réussissent sans erreur — repris tel quel du cahier des charges comme condition de
  livraison.
- Aucune régression sur les scénarios Playwright de la section 3 (suite bloquante en CI avant
  déploiement sur `main`).
- Scan `npm audit`/Dependabot sans vulnérabilité critique non traitée.
- Revue manuelle de la checklist de non-régression visuelle (captures desktop 1440×1000 /
  mobile 390×844, 3 langues) avant chaque publication majeure — en complément de l'e2e
  automatisé, car la fidélité pixel exacte du thème sombre/accents reste en partie une
  vérification humaine.

## 6. Test de restauration des sauvegardes

- Trimestriel, en environnement de staging : restauration complète d'une sauvegarde
  PostgreSQL + vérification d'intégrité référentielle (comptage de lignes attendu, contraintes FK
  valides) + vérification d'accès à un échantillon d'objets R2 référencés par les métadonnées
  restaurées. Résultat documenté (date, durée de restauration observée, anomalies) pour affiner
  le RTO/RPO réel au fil du temps.

## 7. Tests de charge — hypothèses et limites

Conformément à la règle de ne pas promettre de capacité non vérifiée (cf.
INFRASTRUCTURE_AND_DEPLOYMENT.md §1), les scripts k6 mesurent et **rapportent** la latence et
le taux d'erreur sous charge croissante sur les endpoints critiques, sans fixer a priori un chiffre
de "capacité maximale" tant qu'une mesure réelle n'a pas été faite sur l'infrastructure cible
définitive. Les résultats de ces tests, une fois obtenus, remplacent les hypothèses de
dimensionnement provisoires documentées dans INFRASTRUCTURE_AND_DEPLOYMENT.md §1.
