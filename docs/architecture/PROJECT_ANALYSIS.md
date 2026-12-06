# PROJECT_ANALYSIS.md — BAC Study Workspace (NQraw)

## 1. Nature réelle du mandat

Le document source (`cahier des charges autonome.pdf`, 43 pages) n'est **pas** un cahier des
charges de conception libre. C'est une **spécification de reproduction fidèle** : une application
existante ("BAC Study Workspace · NQraw") a été analysée en lecture seule (archive source non
fournie) et ses écrans, comportements, règles de données et contraintes techniques ont été
transcrits pour permettre à un développeur qui n'a pas accès au code source de reconstruire
une copie fonctionnellement et visuellement identique.

Décision validée avec le demandeur (2026-12-06) : la **couche technologique** (frameworks,
base de données, ORM, hébergement, etc.) est évaluée **indépendamment**, sans présumer que la
stack mentionnée dans le PDF (React 19/Vite/Wouter/tRPC, Express, Drizzle+MySQL/TiDB) est le
meilleur choix pour une nouvelle implémentation. En revanche, le **contenu fonctionnel et
visuel** du cahier reste la référence contractuelle : écrans, textes, règles de gestion, limites de
fichiers, répartition stockage local/serveur, rôles et permissions ne doivent pas être réinterprétés,
simplifiés ni enrichis. Toute divergence fonctionnelle serait un écart de conformité, pas une
amélioration.

## 2. Produit

- **Nom** : BAC Study Workspace (marque NQraw).
- **Cible** : élèves marocains préparant le Baccalauréat 2027, trois filières scientifiques :
  SM (Sciences Mathématiques), PC (Physique-Chimie), SVT (Sciences de la Vie et de la Terre).
- **Compte à rebours fixe** : échéance le **4 juin 2027** (valeur figée, ne pas rendre dynamique).
- **Portée du livrable** : espace étudiant complet + panneau d'administration. Pas d'application
  mobile native dans ce périmètre (un lien vers "l'application mobile" existe dans l'admin, à traiter
  comme une dépendance externe hors scope, pas comme une fonctionnalité à construire ici).

## 3. Rôles

| Rôle | Portée |
|---|---|
| Visiteur | Écran de connexion uniquement. Pas d'accès à My Space ni à l'admin. |
| Élève | Tableau de bord, catalogue Program (lecture), News (lecture), My Space (son propre espace), outils personnels locaux (Planner, Focus timer, Canvas, Notes). |
| Administrateur | Gestion des comptes élèves, publication des ZIP Program par filière, gestion des annonces et de la bibliothèque PDF (News). Aucun accès aux fichiers privés My Space des élèves. |
| Mode démo/preview | Développement uniquement ; jamais actif en production ; ne doit pas être livré comme mécanisme d'authentification réel. |

Règle de session croisée : un navigateur ne doit pas avoir simultanément une session élève et
une session admin "actives sans arbitrage" — si l'autre rôle est déjà connecté, l'UI impose un
écran de changement de compte avant d'autoriser la nouvelle connexion. Les deux sessions sont
techniquement indépendantes (cookies distincts) mais l'UX les traite comme mutuellement
exclusives.

## 4. Espace étudiant — 9 destinations

1. **Home** — tableau de bord : accueil personnalisé, recherche unifiée (matières, tâches,
   blocs de planning, échéances, note courante, fichiers disponibles en état d'écran — jusqu'à
   8 résultats), 5 raccourcis matière, "Latest PDFs" (si historique), récap planning du jour,
   compte à rebours BAC 2027.
2. **Planner** — planning (blocs : titre, matière texte libre, type Deep work/Lesson/
   Practice/Review/Break, date, heure début/fin), échéances (titre, date, type Exam/Assignment/
   Project/Other, cochable), tâches **déjà existantes** affichées (toggle terminé + suppression —
   **aucun formulaire de création de tâche**, ne pas en ajouter). Tout est local par identifiant
   élève.
3. **Program** — catalogue de cours par filière (SM/PC/SVT), 5 matières fixes dans un ordre
   fixe (Math, Physics, SVT, English, Philosophy), arbre de dossiers **dérivé des chemins réels des
   fichiers publiés** (pas de dossiers vides artificiels), ordre normalisé des dossiers quand ils
   existent (Cours → Résumé → Exercices → Corrections des exercices → Devoirs →
   Corrections des devoirs → Nationaux et corrections), lecteur PDF interne, polling 30s +
   refetch au focus fenêtre.
4. **News** — "Latest updates" (annonces admin) + "PDF books" (bibliothèque PDF admin),
   contenu serveur partagé, polling 30s + focus.
5. **My Space** — bibliothèque privée par élève, dossiers imbriqués, upload multiple,
   formats PDF + images (PNG/JPEG/WebP/GIF/HEIC/AVIF/BMP), limites 10 Mo (image) / 200 Mo
   (PDF), isolation stricte par élève, persistance serveur (DB + stockage objet).
6. **Focus timer** — minuteur à anneau de progression, durées rapides (5/10/15/25/45/60 min)
   + personnalisée (1–720 min), persiste à travers les changements de vue, alarme AudioContext,
   état 100% local.
7. **Canvas** — dessin libre (couleur, épaisseur), Clear/Save/Download PNG, galerie
   d'instantanés horodatés locaux.
8. **Notes** — note rapide + compteur de caractères, archive locale, alimente la recherche
   Home. Sauvegarde d'une note vide refusée ; pas de doublon d'une copie déjà sauvegardée.
9. **Settings** — langue (EN/FR/AR), ligne "Local storage", "Clear local workspace" (vide
   uniquement tâches/planning/échéances/note courante+archives/instantanés Canvas — périmètre
   exact à respecter), Sign out. **Thème sombre uniquement** dans le rendu actuel (la ligne
   "Appearance" existe dans la structure du composant mais est masquée par la feuille de style
   active — comportement actuel à reproduire tel quel, pas de sélecteur de thème fonctionnel à
   exposer).

Shell : header collant + 5 destinations principales + recherche + déconnexion sur grand écran ;
tiroir + barre de navigation basse à 5 destinations sur petit écran (le tiroir expose les 9
destinations). Le lecteur PDF garde l'historique de navigation et le contexte Program plutôt que
de recharger l'application. Animations réduites si `prefers-reduced-motion`.

## 5. Lecteur PDF (exigence transverse critique)

- Rendu via **PDF.js**, défilement vertical continu, centré.
- **Fenêtrage mémoire obligatoire** : ne garder en mémoire que la page visible + une fenêtre de
  pages voisines ; libérer les canvases éloignés. C'est une exigence de performance explicite, pas
  un détail d'implémentation libre — un rendu "tout en mémoire" est un écart de conformité sur un
  document de 200 Mo / centaines de pages.
- Barre d'outils adaptative (mobile/desktop) : retour, titre/chemin, page courante/total, saisie de
  page, précédent/suivant, zoom −/+, ajustement largeur, fermeture.
- Gestes tactiles : pinch-to-zoom, double-tap, pan, swipe horizontal entre pages ; barre masquable
  au scroll.
- Persistance locale par élève **et par PDF** : page, zoom, position de scroll ; favoris et récents
  (plafond 6) également locaux.
- Minuteur Focus actif pendant la lecture (aucune occlusion du document).
- Fermeture/Back restaure exactement dossier, fil d'Ariane, position, sans rechargement complet.

## 6. Administration

- **Accès** : identifiants serveur, garde de rôle **client + serveur** (ne jamais se fier au seul
  masquage UI), session admin isolée.
- **Program** : 3 catégories (SM/PC/SVT) indépendantes, upload ZIP (drag-and-drop), structure
  attendue = 5 dossiers matière, limites **200 Mo compressé / 400 Mo décompressé / 200 Mo par
  fichier / 800 fichiers**, pipeline Reading → validation/extraction/publication → succès/erreur,
  **bascule atomique côté métadonnées DB**, écritures d'octets en stockage objet traitées comme
  une opération séparée (pas de promesse de rollback distribué base+objet). La version publiée
  reste visible/servie jusqu'à la fin effective de la publication suivante.
- **Students** : création (nom complet, téléphone, Gmail en `@gmail.com`, username unique
  3–32 caractères alphanumérique+`.-_` sans ponctuation en tête/fin, filière SM/PC/SVT, mot de
  passe ≥ 12 caractères), répertoire avec recherche/filtre filière, édition, changement de mot de
  passe, suppression avec confirmation.
- **Announcements** : titre + message requis, image optionnelle (PNG/JPEG/WebP/GIF ≤ 10 Mo)
  ou URL, CRUD + publication dans le flux News partagé.
- **PDF library** : titre requis, description optionnelle, PDF ≤ 200 Mo, CRUD, publication dans
  "PDF books" de News.

## 7. Règle de persistance — contrainte fonctionnelle non négociable

| Catégorie de donnée | Stockage obligatoire | Conséquence |
|---|---|---|
| Tâches, planning, échéances, note courante + archives, instantanés Canvas, état Focus timer | **Local uniquement** (par identifiant élève) | Pas de synchronisation multi-appareil ; ne jamais créer d'API serveur pour ces données. |
| Préférences (langue, filière Program choisie, favoris/récents/page/zoom/scroll PDF) | **Local/navigateur** | Idem — comportement de reprise locale, pas serveur. |
| Comptes élèves, rôles, contenu Program publié | **Base de données serveur** | Persiste tous appareils/sessions. |
| Octets des cours, livres PDF, images, fichiers My Space | **Stockage objet en production**, disque de repli en dev | DB = métadonnées/références ; objets privés protégés, relecture via serveur uniquement. |
| Annonces / PDF books (News) | **Base de données serveur** | Doit rester visible après rechargement et pour tout élève autorisé. |
| My Space | **DB + stockage fichier serveur** | Isolation stricte par élève, aucun accès croisé. |

C'est la contrainte la plus importante à préserver quelle que soit la stack retenue : **les outils
personnels (Planner, Focus timer, Canvas, Notes, préférences) ne doivent jamais devenir des
données synchronisées côté serveur**, même si l'architecture technique choisie rendrait cela
"facile". Ignorer cette règle est explicitement listé comme un écart interdit par le demandeur.

## 8. Exigences non fonctionnelles clés

- **Visuel** : thème sombre fixe (`#09090f` fond, `#12121a`/`#191923` surfaces, accents lavande
  `#a091ff`/`#a18cff`, accent or `#f3ce7a`), police Inter (latin), Baloo Bhaijaan 2 + RTL en arabe.
  Logo NQraw (PNG transparent 1147×585) intégré.
- **Responsive** : compositions desktop (référence 1440×1000) et mobile (référence 390×844)
  dédiées, pas de simple mise à l'échelle.
- **i18n** : EN/FR/AR sélectionnables et mémorisés ; `lang`/`dir` mis à jour ; ne jamais traduire les
  données saisies par l'élève (noms de fichiers, identifiants, contenu PDF restent lisibles en RTL).
- **Accessibilité** : labels, alertes d'erreur, focus clavier visible, navigation clavier du dépôt ZIP,
  `prefers-reduced-motion`.
- **Fiabilité** : chaque écran doit avoir ses états chargement/vide/erreur-retry/succès/accès-refusé/
  profil-incomplet — pas de données de démonstration maquillées en données de production.
- **Sécurité** : secrets serveur uniquement, hash de mot de passe, cookies HttpOnly/Secure/
  SameSite, validation serveur systématique (même si l'UI masque déjà les boutons), signatures
  de fichier réelles vérifiées, réponses privées `no-store` pour les fichiers élèves, CSRF, chemins
  ZIP sûrs (anti ZIP-Slip).

## 9. Critères d'acceptation (extraits contractuels)

- Vérification de persistance critique : admin publie annonce + livre → élève se reconnecte/
  recharge → les deux restent visibles ; élève A ajoute un fichier privé → élève B ne peut ni le
  lister ni l'ouvrir par URL/API directe.
- Program : arborescence strictement dérivée des chemins publiés, ordre normalisé respecté
  uniquement pour les dossiers présents, aucun dossier vide créé artificiellement.
- Planner : pas de formulaire de création de tâche ajouté ; validation heure de fin > heure de
  début ; état restauré après rechargement, même navigateur, même compte.
- Qualité de livraison : contrôle de types, suite de tests et build de production doivent réussir ;
  aucune erreur console bloquante sur les parcours validés.

## 10. Risques identifiés

| Risque | Impact | Mitigation retenue (voir SECURITY_ARCHITECTURE / INFRASTRUCTURE docs) |
|---|---|---|
| Upload ZIP volumineux (jusqu'à 200 Mo, 800 fichiers) bloquant l'event loop / timeout HTTP | Publication Program indisponible, requêtes admin qui échouent | Traitement en file d'attente asynchrone (worker), streaming d'extraction, limites vérifiées progressivement. |
| ZIP Slip / chemins dangereux dans l'archive | Écriture de fichiers hors du répertoire prévu, compromission du stockage | Normalisation + rejet strict des chemins, pas de suivi de symlink, extraction dans un préfixe isolé. |
| Confusion entre données locales et serveur si un développeur "simplifie" en synchronisant tout | Non-conformité fonctionnelle majeure, et dérive de coûts/complexité serveur | Séparation stricte Frontend-only store vs modules API, documentée dans SOFTWARE_ARCHITECTURE.md. |
| Isolation My Space insuffisante (accès croisé élève A/B) | Violation de confidentialité, risque réputationnel et légal (données d'élèves mineurs probables) | Autorisation serveur systématique par propriétaire, clés de stockage non devinables, URLs signées courtes. |
| Lecteur PDF consommant toute la mémoire sur mobile | Crash navigateur sur gros documents, mauvaise expérience en période d'examen (pic d'usage) | Fenêtrage de rendu, libération des canvases, tests de charge documents volumineux. |
| Absence de données réelles en environnement de prévisualisation confondue avec un bug | Fausse perception de non-fonctionnement | États vides explicites et distincts des états d'erreur, documentés dans les critères d'acceptation. |
| Capacité réelle inconnue (aucun chiffre d'utilisateurs donné) | Sur- ou sous-dimensionnement de l'infrastructure | Hypothèses de charge documentées explicitement (voir INFRASTRUCTURE_AND_DEPLOYMENT.md) plutôt que des promesses non vérifiées. |

## 11. Points ambigus / questions à clarifier avec le demandeur

Ces points ne sont pas déterminés par le PDF et ne doivent pas être tranchés par supposition :

1. **Volumétrie attendue** : nombre d'élèves simultanés visé (un établissement ? une région ?
   national ?), impactant directement le choix d'hébergement et les quotas de stockage par élève.
2. **Quota de stockage My Space par élève** : le cahier donne des limites par fichier (10 Mo image /
   200 Mo PDF) mais pas de quota total par élève — à définir pour éviter un coût de stockage non
   borné.
3. **Rétention des anciennes versions Program** : après publication d'une nouvelle version ZIP,
   l'ancienne version (fichiers objet) doit-elle être purgée immédiatement, conservée un temps,
   ou jamais ? Le cahier ne tranche pas ce point (seule l'atomicité des métadonnées est spécifiée).
4. **Compte Gmail** : le cahier exige un format `@gmail.com` mais ne précise pas s'il sert à
   l'authentification (OAuth) ou n'est qu'un champ de contact informatif — à confirmer, car cela
   change fortement la conception du module Auth.
5. **Application mobile** référencée dans l'admin : simple lien externe (hors périmètre) ou futur
   client consommant la même API (impact sur le choix "REST vs tRPC", voir TECHNOLOGY_COMPARISON.md) ?
6. **Durée de session de 12h** : renouvelable par activité (rolling) ou fixe depuis la connexion ? Le
   cahier ne précise pas le mécanisme de renouvellement.

Ces six points sont traités comme hypothèses documentées (section correspondante dans
IMPLEMENTATION_ROADMAP.md) en attendant confirmation, et n'ont pas été résolus par
invention de règle métier.
