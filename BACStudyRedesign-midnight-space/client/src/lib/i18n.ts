export type AppLanguage = "en" | "fr";

const STORAGE_KEY = "bac-language";
const french: Readonly<Record<string, string>> = {
  _blank: "_blank",
  ". Categories stay completely separate.":
    ". Les catégories restent complètement séparées.",
  ". Its five subject folders become the student's live Program catalog automatically.":
    ". Ses cinq dossiers de matière deviennent automatiquement le catalogue Program actif de l'élève.",
  ".pdf": ".pdf",
  "· Added": "· Ajouté",
  "· Image ready": "· Image prête",
  "· Read in app": "· Lu dans l'application",
  "· Ready to publish": "· Prêt à publier",
  "· Ready to validate and synchronize": "· Prêt à valider et synchroniser",
  "← All subjects": "← Toutes les matières",
  "← Back to folders": "← Retour aux dossiers",
  "01": "01",
  "02": "02",
  "03": "03",
  "04": "04",
  "05 · NEWS LIBRARY": "05 · BIBLIOTHÈQUE DES ACTUALITÉS",
  "A small plan makes starting much easier.":
    "Un petit plan facilite le démarrage.",
  "ACCESS RESTRICTED": "ACCÈS RESTREINT",
  "Activate the complete release so students never see a half-finished update.":
    "Activez la version complète pour que les élèves ne voient jamais une mise à jour à moitié terminée.",
  active: "actif",
  "ACTIVE RELEASE": "VERSION ACTIVE",
  "Add a date, title, and time first":
    "Ajoutez d'abord une date, un titre et une heure.",
  "Add a PDF book to the student library. It is published as an update and stays accessible in News.":
    "Ajoutez un livre PDF à la bibliothèque étudiante. Il est publié comme mise à jour et reste accessible dans les actualités.",
  "Add a session to see when your day starts.":
    "Ajoutez une session pour voir quand commence votre journée.",
  "Add a study block": "Ajoutez un bloc d'étude",
  "Add a task, exam, or deadline to build your list.":
    "Ajoutez une tâche, un examen ou une échéance pour constituer votre liste.",
  "Add a title and message first.": "Ajoutez d'abord un titre et un message.",
  "Add an exam or deadline title first":
    "Ajoutez d'abord un titre d'examen ou d'échéance.",
  "Add date": "Ajouter une date",
  "Add to planner": "Ajouter au planning",
  "Add your first study block to see it here.":
    "Ajoutez votre premier bloc d'étude pour le voir ici.",
  Administrator: "Administrateur",
  "Administrator permission required.": "Autorisation administrateur requise.",
  "alarm-backdrop": "alarm-backdrop",
  "alarm-card": "alarm-card",
  "alarm-icon": "alarm-icon",
  alert: "alert",
  announcement: "announcement",
  Announcement: "Annonce",
  "Announcement could not be sent": "L'annonce n'a pas pu être envoyée",
  "Announcement sent to News": "Annonce publiée dans les actualités",
  "Announcement title": "Titre de l'annonce",
  Announcements: "Annonces",
  "Announcements, concours information, images, and PDF books shared with you by the administration.":
    "Annonces, informations sur les concours, images et livres PDF partagés par l'administration.",
  Appearance: "Apparence",
  "application/pdf": "application/pdf",
  Assignment: "Devoir",
  "AUTOMATIC PIPELINE": "PIPELINE AUTOMATIQUE",
  "Awaiting first upload": "En attente du premier téléchargement",
  "BAC 2027": "BAC 2027",
  "BAC 2027 · YOUR STUDY SPACE": "BAC 2027 · VOTRE ESPACE D'ÉTUDE",
  "BAC 2027 countdown": "Compte à rebours BAC 2027",
  "BAC Study Workspace": "BAC Study Workspace",
  "BACCALAUREATE 2027": "BACCALAURÉAT 2027",
  Back: "Retour",
  "Back and close PDF": "Retour et fermeture du PDF",
  book: "Livre",
  "Book could not be published": "Le livre n'a pas pu être publié",
  "Book title": "Titre du livre",
  "bottom-link": "bottom-link",
  "bottom-link active": "bottom-link active",
  Break: "Pause",
  Brush: "Pinceau",
  "Build a clear rhythm for today. Your files, updates, and next steps are ready in one place.":
    "Établissez un rythme clair pour aujourd'hui. Vos fichiers, mises à jour et prochaines étapes sont disponibles au même endroit.",
  "A little focus goes a long way. Your subjects, resources, and next steps are ready when you are.":
    "Quelques instants de concentration peuvent faire la différence. Vos matières, ressources et prochaines étapes vous attendent ici.",
  "YOUR NORTH STAR": "VOTRE CAP DU JOUR",
  "One step at a time": "Un pas à la fois",
  "Your next session.": "Votre prochaine session.",
  "Starts right here.": "Commence ici.",
  "Use the username and password shared by your school to enter your study space.":
    "Utilisez le nom d’utilisateur et le mot de passe fournis par votre établissement pour accéder à votre espace d’étude.",
  "Made for BAC 2027 students": "Pensé pour les élèves du BAC 2027",
  button: "bouton",
  Cancel: "Annuler",
  Canvas: "Toile",
  "Canvas list": "Liste de toiles",
  "Canvas removed": "Toile supprimée",
  "Canvas saved locally": "Toile enregistrée localement",
  "Canvas snapshot": "Instantané de la toile",
  "CAPTURE THE IDEA": "CAPTUREZ L'IDÉE",
  "category-chip": "category-chip",
  characters: "caractères",
  "check-button": "check-button",
  "Checking the latest": "Vérification des nouveautés",
  "Checking your updates…": "Vérification de vos mises à jour…",
  "Choose a date first": "Choisissez d'abord une date",
  "Choose a focus duration": "Choisissez une durée de concentration",
  "Choose a focus duration between 1 and 720 minutes.":
    "Choisissez une durée de concentration entre 1 et 720 minutes.",
  "Choose a PDF and add a title first.":
    "Choisissez un PDF et ajoutez d'abord un titre.",
  "Choose a PDF book": "Choisissez un livre PDF",
  "Choose a session": "Choisissez une session",
  "Choose a subject to open the latest materials published for":
    "Choisissez une matière pour ouvrir les derniers contenus publiés",
  "Choose a ZIP archive": "Choisissez une archive ZIP",
  "Choose folder": "Choisissez un dossier",
  "Choose ZIP": "Choisissez un ZIP",
  Clear: "Effacer",
  "Clear canvas": "Effacer la toile",
  "Clear local workspace": "Effacer l'espace de travail local",
  "Clear note": "Effacer la note",
  "Clear your saved BAC workspace?":
    "Effacer votre espace de travail BAC sauvegardé ?",
  "Close alarm": "Fermer l'alarme",
  "Close duration choices": "Fermer les choix de durée",
  "Close PDF reader": "Fermer le lecteur PDF",
  "Close PDF viewer": "Fermer le visualiseur PDF",
  "Close this study session on this device":
    "Fermer cette session d'étude sur cet appareil",
  "Completed dates stay in your Planner checklist.":
    "Les dates complétées restent dans la checklist de votre Planner.",
  "Content command": "Commande de contenu",
  "CONTINUE READING": "CONTINUER LA LECTURE",
  "Continue your saved note": "Continuer votre note sauvegardée",
  "Could not sign out": "Impossible de se déconnecter",
  currentColor: "currentColor",
  "Custom minutes": "Minutes personnalisées",
  Dark: "Sombre",
  "Dark ocean": "Océan sombre",
  "date-tile": "date-tile",
  "Day, month, and year": "Jour, mois et année",
  "day remaining": "jour restant",
  days: "jours",
  "Days remaining": "Jours restants",
  "days remaining": "jours restants",
  "hour remaining": "heure restante",
  "hours remaining": "heures restantes",
  "Deadline type": "Type d'échéance",
  "deadline-list": "deadline-list",
  "deadline-row": "deadline-row",
  "deadline-task-copy": "deadline-task-copy",
  "Deep work": "Travail en profondeur",
  "Delete deadline": "Supprimer l'échéance",
  "Delete saved canvas": "Supprimer la toile sauvegardée",
  "Delete saved note": "Supprimer la note sauvegardée",
  "Delete study block": "Supprimer le bloc d'étude",
  "Delete task": "Supprimer la tâche",
  Description: "Description",
  "Download file": "Télécharger le fichier",
  "Download PNG": "Télécharger le PNG",
  "drawer-link": "drawer-link",
  "drawer-link active": "drawer-link active",
  "Drop a folder or choose one": "Déposez un dossier ou choisissez-en un",
  "Drop the": "Déposez le",
  Due: "À rendre",
  "e.g. Algebra exercises": "ex. Exercices d'algèbre",
  "Edit announcement": "Modifier l'annonce",
  "Edit or remove every announcement and PDF book visible to students.":
    "Modifier ou supprimer chaque annonce et livre PDF visible par les étudiants.",
  "Edit PDF book": "Modifier le livre PDF",
  en: "en",
  "End time must be after start time":
    "L'heure de fin doit être après l'heure de début",
  Ends: "Se termine",
  Enter: "Entrer",
  "Enter study space": "Entrer dans l'espace d'étude",
  "Enter your details to open a calmer, clearer space for learning.":
    "Saisissez vos informations pour ouvrir un espace d'apprentissage plus calme et plus clair.",
  "Enter your password": "Saisissez votre mot de passe",
  "Enter your username": "Saisissez votre nom d'utilisateur",
  "event-line": "event-line",
  "event-time": "event-time",
  "Everything for your next focused session.":
    "Tout pour votre prochaine session de concentration.",
  "Edit or remove books available in the student library.":
    "Modifiez ou supprimez les livres de la bibliothèque des élèves.",
  "Edit or remove messages shared with students.":
    "Modifiez ou supprimez les messages partagés avec les élèves.",
  Exam: "Examen",
  "Exam or deadline": "Examen ou date limite",
  "Exam or deadline added": "Examen ou date limite ajouté",
  "Exam or deadline date": "Date de l'examen ou de la date limite",
  "Exam or deadline title": "Titre de l'examen ou de la date limite",
  "Exams & deadlines": "Examens et échéances",
  eyebrow: "eyebrow",
  "Favorite PDF": "PDF favori",
  "Favorite PDFs": "PDF favoris",
  file: "fichier",
  "file-icon": "file-icon",
  "file-list": "file-list",
  "file-ready": "file-ready",
  "file-row": "file-row",
  "file-viewer": "file-viewer",
  "file-viewer program-pdf-viewer": "file-viewer program-pdf-viewer",
  files: "fichiers",
  Files: "Fichiers",
  "files ·": "Fichiers ·",
  "Finished for today": "Terminé pour aujourd'hui",
  Focus: "Concentration",
  "Focus session": "Session de concentration",
  "Focus session complete": "Session de concentration terminée",
  "Focus time is over": "Le temps de concentration est écoulé",
  "Focus timer": "Minuteur de concentration",
  "Focus timer started": "Minuteur de concentration démarré",
  "Go to home": "Aller à l'accueil",
  "Good morning,": "Bonjour,",
  home: "Accueil",
  "icon-button": "icon-button",
  "icon-button danger": "icon-button danger",
  "icon-button subtle": "icon-button subtle",
  idle: "Inactif",
  "Image URL or /manus-storage path": "URL de l'image ou chemin /manus-storage",
  "image/": "image/",
  "Import a folder or a few files to get started.":
    "Importez un dossier ou quelques fichiers pour commencer.",
  "Import folder": "Importer un dossier",
  "Import PDFs, slides, images, videos, and documents together":
    "Importer des PDF, diapositives, images, vidéos et documents ensemble",
  "IN PROGRESS · ENDS IN": "EN COURS · SE TERMINE DANS",
  "in progress · stays active": "en cours · reste actif",
  "Incorrect username or password.":
    "Nom d'utilisateur ou mot de passe incorrect.",
  Ink: "Encre",
  "Keep every nested folder and relative path under its subject.":
    "Conservez tous les dossiers imbriqués et les chemins relatifs sous leur matière.",
  "Keep the session running while you move around the app. Your timer is saved locally.":
    "Laissez la session active pendant que vous naviguez dans l'application. Votre minuteur est enregistré localement.",
  "Keep your": "Gardez votre",
  "Last synchronized": "Dernière synchronisation",
  "Latest PDFs": "Derniers PDF",
  "Latest updates": "Dernières mises à jour",
  Lesson: "Leçon",
  Light: "Clair",
  "Light ocean": "Océan clair",
  "list-main": "list-main",
  "list-row": "list-row",
  "list-stack": "list-stack",
  "LIVE MAPPING": "MAPPAGE EN DIRECT",
  "Loading PDF data…": "Chargement des données PDF…",
  "Loading published content…": "Chargement du contenu publié…",
  "Local storage": "Stockage local",
  "Local workspace ready": "Espace de travail local prêt",
  "login-error": "login-error",
  "Main navigation": "Navigation principale",
  "Manage published content": "Gérer le contenu publié",
  "manager-actions": "manager-actions",
  "manager-column": "manager-column",
  "manager-column-title": "manager-column-title",
  "manager-columns": "manager-columns",
  "manager-edit-card": "manager-edit-card",
  "manager-empty": "manager-empty",
  "manager-file-icon": "manager-file-icon",
  "manager-item": "manager-item",
  "manager-item-main": "manager-item-main",
  "Mark deadline complete": "Marquer l'échéance comme terminée",
  "Mark task complete": "Marquer la tâche comme terminée",
  Mathematics: "Sciences mathématiques",
  Maximum: "Maximum",
  MB: "Mo",
  Message: "Message",
  min: "min",
  "Mobile application": "Application mobile",
  "Mobile navigation": "Navigation mobile",
  "Mobile Program /": "Program mobile /",
  momentum: "momentum",
  "muted-label": "muted-label",
  "My Space": "Mon espace",
  News: "Actualités",
  "News could not load": "Impossible de charger les actualités",
  "News item removed": "Élément retiré des actualités",
  "News item updated": "Élément des actualités mis à jour",
  "YOUR PRIVATE LIBRARY": "VOTRE BIBLIOTHÈQUE PRIVÉE",
  "Keep your study files together. Create folders, then upload images and PDFs from your phone or laptop.":
    "Rassemblez vos fichiers de révision. Créez des dossiers, puis ajoutez des images et des PDF depuis votre téléphone ou votre ordinateur.",
  "Files are kept in your My Space library and can be opened again from your account.":
    "Vos fichiers restent dans votre espace privé et peuvent être consultés depuis votre compte.",
  "Preview storage uses the app instance's local disk and may not survive a reset or redeploy.":
    "Dans l’aperçu, les fichiers sont conservés sur le disque de l’application et peuvent être perdus lors d’une réinitialisation ou d’un redéploiement.",
  "Folder name": "Nom du dossier",
  "For example: Physics notes": "Exemple : notes de physique",
  "Create folder": "Créer le dossier",
  "Folder path": "Chemin du dossier",
  "Choose images or PDF files": "Choisir des images ou des fichiers PDF",
  "Loading your files…": "Chargement de vos fichiers…",
  "This folder is empty": "Ce dossier est vide",
  "Create a folder to organize your materials, or upload your first image or PDF.":
    "Créez un dossier pour organiser vos documents ou ajoutez votre première image ou votre premier PDF.",
  "New folder": "Nouveau dossier",
  Folders: "Dossiers",
  "Open file": "Ouvrir le fichier",
  Image: "Image",
  PDF: "PDF",
  "Supported formats: PDF, PNG, JPG, WebP, GIF, HEIC, AVIF and BMP. Images up to 10 MB; PDFs up to 200 MB.":
    "Formats acceptés : PDF, PNG, JPG, WebP, GIF, HEIC, AVIF et BMP. Images jusqu’à 10 Mo ; PDF jusqu’à 200 Mo.",
  "Upload files": "Téléverser des fichiers",
  "Uploading…": "Téléversement…",
  "file uploaded.": "fichier téléversé.",
  "files uploaded.": "fichiers téléversés.",
  "NEWS LIBRARY": "BIBLIOTHÈQUE DES ACTUALITÉS",
  "NEWS NOTIFICATION": "NOTIFICATION D’ACTUALITÉ",
  "my-space-book-icon": "my-space-book-icon",
  "my-space-books": "my-space-books",
  "my-space-card-head": "my-space-card-head",
  "my-space-feed": "my-space-feed",
  "my-space-type": "my-space-type",
  "nav-link": "nav-link",
  "nav-link active": "nav-link active",
  "NEXT SESSION · STARTS IN": "PROCHAINE SESSION · DÉMARRE DANS",
  "Next up": "À venir",
  "next-event": "next-event",
  "No announcements published.": "Aucune annonce publiée.",
  "No announcements yet": "Pas encore d'annonces",
  "No matches found for “": "Aucun résultat pour “",
  "No PDF books published.": "Aucun livre PDF publié.",
  "No published files yet": "Aucun fichier publié pour le moment",
  "No saved canvases yet": "Aucun canevas enregistré pour le moment",
  "No saved notes yet": "Aucune note enregistrée pour le moment",
  "No study session planned": "Aucune session d'étude prévue",
  "No upcoming deadlines": "Aucune échéance à venir",
  none: "aucun",
  noreferrer: "noreferrer",
  "Not published yet": "Pas encore publié",
  "Note removed": "Note supprimée",
  "Note already saved": "Cette note est déjà enregistrée",
  "Note saved locally": "Note enregistrée localement",
  Notes: "Notes",
  "Nothing planned yet": "Rien de prévu pour le moment",
  NOTIFICATIONS: "NOTIFICATIONS",
  NQraw: "NQraw",
  "NQRAW ADMINISTRATION": "Administration NQraw",
  of: "de",
  "On the horizon": "À venir",
  "ONE THING AT A TIME": "Une chose à la fois",
  "Open menu": "Ouvrir le menu",
  "Open News": "Ouvrir les actualités",
  "Open PDF separately": "Ouvrir le PDF séparément",
  "Open planner": "Ouvrir le planificateur",
  "Open Program": "Ouvrir Program",
  "Open search": "Ouvrir la recherche",
  "Open subject": "Ouvrir la matière",
  Opened: "Ouvert",
  "Opening administration…": "Ouverture de l'administration…",
  "Optional image URL": "URL de l'image (optionnelle)",
  "Or attach an image": "Ou joignez une image",
  "or choose it from your device · maximum":
    "ou choisissez-la depuis votre appareil · maximum",
  Other: "Autre",
  Password: "Mot de passe",
  Pause: "Pause",
  "PDF book": "Livre PDF",
  "PDF book added to News": "Livre PDF ajouté aux actualités",
  "PDF book shared by the administration":
    "Livre PDF partagé par l'administration",
  "PDF books": "Livres PDF",
  "PDF books pushed by the administration will remain available here.":
    "Les livres PDF envoyés par l'administration resteront disponibles ici.",
  "PDF could not be measured": "Le PDF n'a pas pu être mesuré",
  "PDF could not be opened": "Le PDF n'a pas pu être ouvert",
  "PDF page could not be rendered": "La page du PDF n'a pas pu être affichée",
  "pdf-favorite-toggle": "pdf-favorite-toggle",
  "pdf-focus-option": "pdf-focus-option",
  "pdf-viewer": "pdf-viewer",
  Personal: "Personnel",
  "Personal study": "Étude personnelle",
  PERSONALIZE: "Personnaliser",
  "Pick a quick session or enter your own number of minutes.":
    "Choisissez une session rapide ou saisissez votre propre durée en minutes.",
  "Plan a session": "Planifier une session",
  planner: "planificateur",
  Planner: "Planning",
  "Platform owner": "Propriétaire de la plateforme",
  "PNG, JPEG, WebP, or GIF · maximum": "PNG, JPEG, WebP ou GIF · maximum",
  Practice: "Exercice",
  "Preparing secure administration…":
    "Préparation de l'administration sécurisée…",
  "Preserve structure": "Conserver la structure",
  preset: "préréglage",
  "preset active": "Préréglage actif",
  "Preview is ready for this file.": "L'aperçu est prêt pour ce fichier.",
  "primary-button": "primary-button",
  Program: "Programme",
  "PROGRAM CATEGORIES": "CATÉGORIES DE Program",
  "Program could not sync": "Impossible de synchroniser Program",
  "PROGRAM DISTRIBUTION ·": "DISTRIBUTION DE Program ·",
  "Program package": "Package de Program",
  "program-file-actions": "program-file-actions",
  "program-file-icon": "program-file-icon",
  "program-file-list": "program-file-list",
  "program-file-row": "program-file-row",
  "program-folder-card": "program-folder-card",
  "program-folder-empty": "program-folder-empty",
  "program-folder-list": "program-folder-list",
  "program-folder-section open": "program-folder-section open",
  "program-subject-title": "program-subject-title",
  "program-updated": "program-updated",
  Project: "Projet",
  "Publish a contest, reminder, or message. It appears immediately in every student’s News feed.":
    "Publiez un concours, un rappel ou un message. Il apparaît immédiatement dans le fil d’actualités de chaque élève.",
  "Publish once.": "Publier une fois.",
  "published file": "fichier publié",
  "Publishing book…": "Publication du livre…",
  "Push a PDF book": "Envoyer un livre PDF",
  "Push book to News": "Publier le livre dans les actualités",
  "QUICK ACCESS": "ACCÈS RAPIDE",
  "Quick note": "Note rapide",
  reading: "lecture",
  "Reading archive…": "Lecture de l’archive…",
  "ready when you are": "Prêt quand vous l'êtes",
  "recent-pdf-card": "recent-pdf-card",
  "recent-pdf-grid": "recent-pdf-grid",
  "recent-pdf-icon": "recent-pdf-icon",
  "recent-pdfs-section": "recent-pdfs-section",
  "recent-pdfs-section quick-access-section":
    "recent-pdfs-section quick-access-section",
  recently: "récemment",
  Refresh: "Actualiser",
  "Reject unsafe paths, invalid formats, missing folders, and oversized files.":
    "Rejeter les chemins non sécurisés, formats invalides, dossiers manquants et fichiers trop volumineux.",
  "release.": "publication.",
  "Remove announcement": "Supprimer l'annonce",
  "Remove failed": "Échec de la suppression",
  "Remove PDF book": "Supprimer le livre PDF",
  "Remove PDF favorite": "Supprimer le favori PDF",
  "Remove tasks, plans, deadlines, and notes":
    "Supprimer les tâches, plans, échéances et notes",
  "Remove this item from News? This cannot be undone.":
    "Supprimer cet élément des actualités ? Cette action est irréversible.",
  "Rendering PDF…": "Génération du PDF…",
  "Reopen deadline": "Rouvrir l'échéance",
  "Reopen task": "Rouvrir la tâche",
  "REQUIRED FOLDER STRUCTURE": "STRUCTURE DE DOSSIERS REQUISE",
  "Reset timer": "Réinitialiser le minuteur",
  "Return to application": "Retour à l'application",
  Review: "Examiner",
  s: "s",
  Save: "Enregistrer",
  "Save a note and it will appear here with the date and time.":
    "Enregistrez une note ; elle apparaîtra ici avec la date et l'heure.",
  "Save canvas": "Enregistrer le canevas",
  "Save note": "Enregistrer la note",
  "Save your drawing and it will appear here with the date and time.":
    "Enregistrez votre dessin ; il apparaîtra ici avec la date et l'heure.",
  Saved: "Enregistré",
  "Saved canvas": "Canevas enregistré",
  "SAVED CANVASES": "CANEVAS ENREGISTRÉS",
  "SAVED NOTES": "NOTES ENREGISTRÉES",
  "Saved on this device": "Enregistré sur cet appareil",
  "saved-canvas-list": "saved-canvas-list",
  "saved-canvas-open": "saved-canvas-open",
  "saved-note-delete": "saved-note-delete",
  "saved-note-icon": "saved-note-icon",
  "saved-note-open": "saved-note-open",
  "saved-notes-list": "saved-notes-list",
  "Search files, notes, or subjects":
    "Rechercher des fichiers, des notes ou des matières",
  "Search your files": "Recherchez vos fichiers",
  "search-empty": "search-empty",
  "search-result": "search-result",
  "search-results": "search-results",
  "secondary-button": "secondary-button",
  "Secure Program publishing.": "Publication sécurisée du Program.",
  "See all": "Voir tout",
  "Send an announcement": "Envoyer une annonce",
  "Send to News": "Publier dans les actualités",
  "Sending…": "Envoi…",
  Settings: "Paramètres",
  "Shared backend online": "Back-end partagé en ligne",
  short: "court",
  "Short description (optional)": "Brève description (optionnelle)",
  "Sign in as the platform owner to manage the SM, PC, and SVT catalogs shared with the mobile application.":
    "Connectez-vous en tant que propriétaire de la plateforme pour gérer les catalogues SM, PC et SVT partagés avec l'application mobile.",
  "Sign in securely": "Se connecter en toute sécurité",
  "Sign out": "Se déconnecter",
  "Signed out": "Déconnecté",
  "Sketch and think visually": "Esquissez et pensez visuellement",
  spin: "spin",
  "Start a focused session": "Démarrer une session de concentration",
  "Start custom": "Démarrer personnalisé",
  "Start focus": "Démarrer la concentration",
  "Start your": "Commencez votre",
  Starts: "Commence",
  "Store a new version": "Enregistrer une nouvelle version",
  "Study block added": "Bloc d'étude ajouté",
  "Study category": "Catégorie d'étude",
  "Study notes": "Notes d'étude",
  "Study notes list": "Liste des notes d'étude",
  "study rhythm.": "rythme d'étude.",
  "Study tools": "Outils d'étude",
  Subject: "Matière",
  "subject-card": "subject-card",
  "subject-grid": "subject-grid",
  "surface-card my-space-announcement": "surface-card my-space-announcement",
  "surface-card my-space-book": "surface-card my-space-book",
  "surface-card my-space-empty": "surface-card my-space-empty",
  "surface-card my-space-empty saved-notes-empty":
    "surface-card my-space-empty saved-notes-empty",
  "surface-card program-error": "surface-card program-error",
  "surface-card program-loading": "surface-card program-loading",
  "surface-card saved-canvas-row": "surface-card saved-canvas-row",
  "surface-card saved-note-row": "surface-card saved-note-row",
  "surface-card subject-detail program-detail":
    "surface-card subject-detail program-detail",
  "Switch atomically": "Basculer de manière atomique",
  "Sync everywhere.": "Synchronisez partout.",
  "Syncing your program…": "Synchronisation de votre Program…",
  tag: "tag",
  "Task ·": "Tâche ·",
  "task-row deadline-task-row": "task-row deadline-task-row",
  "task-row deadline-task-row done": "task-row deadline-task-row done",
  "text-button": "text-button",
  "The current release remains live until every new file is stored and the replacement is complete.":
    "La version actuelle reste en ligne jusqu'à ce que chaque nouveau fichier soit stocké et que le remplacement soit terminé.",
  "The mobile app will show empty subject folders.":
    "L'application mobile affichera des dossiers de matières vides.",
  theme: "Thème",
  "Theme and workspace controls":
    "Contrôles du thème et de l'espace de travail",
  "THINK VISUALLY": "PENSEZ VISUELLEMENT",
  "This account cannot replace Program content. Ask the platform owner for access.":
    "Ce compte ne peut pas remplacer le contenu de Program. Demandez l'accès au propriétaire de la plateforme.",
  "This folder is empty.": "Ce dossier est vide.",
  "time-pill": "time-pill",
  Title: "Titre",
  Today: "Aujourd'hui",
  TODAY: "AUJOURD'HUI",
  "TODAY · COMPLETED": "AUJOURD'HUI · TERMINÉ",
  "Toggle theme": "Basculer le thème",
  "Try again": "Réessayer",
  "Turn your intention into a date, time, and place.":
    "Transformez votre intention en date, heure et lieu.",
  Type: "Type",
  "Until 4 June 2027": "Jusqu'au 4 juin 2027",
  "Untitled note": "Note sans titre",
  "UP NEXT": "À VENIR",
  "Update failed": "Échec de la mise à jour",
  Updated: "Mis à jour",
  "Updates from NQraw": "Mises à jour de NQraw",
  "UPLOAD ARCHIVE": "TÉLÉVERSER L'ARCHIVE",
  "Upload failed": "Échec du téléversement",
  "Upload files to category-isolated object storage without touching the live release.":
    "Téléversez des fichiers vers un stockage d'objets isolé par catégorie sans toucher la version en ligne.",
  "Upload one ZIP for": "Téléversez un ZIP pour",
  uploading: "téléversement",
  "Uploading book…": "Téléversement du livre…",
  "Use custom time": "Utiliser une heure personnalisée",
  "For administrator access, use the credentials configured for your account.":
    "Pour l'accès administrateur, utilisez les identifiants configurés pour votre compte.",
  Username: "Nom d'utilisateur",
  "Validate the ZIP": "Valider le ZIP",
  "Validating, extracting & publishing…":
    "Validation, extraction et publication…",
  "video/": "video/",
  "viewer-backdrop": "viewer-backdrop",
  "viewer-head": "viewer-head",
  "viewer-path": "viewer-path",
  "viewer-placeholder": "viewer-placeholder",
  "What are you studying?": "Qu'étudies-tu ?",
  "What happens next": "Que se passe-t-il ensuite",
  "When the administration shares a contest or important message, it will appear here.":
    "Lorsque l'administration partage un concours ou un message important, il apparaîtra ici.",
  "When the timer ends, NQraw will notify you with the alarm.":
    "Quand le minuteur se termine, NQraw vous avertira par une alarme.",
  "Workspace cleared": "Espace de travail vidé",
  "Write a formula, reminder, question, or idea…":
    "Écrivez une formule, un rappel, une question ou une idée…",
  "Write a personal note": "Écrivez une note personnelle",
  "Write something before saving": "Écrivez quelque chose avant d'enregistrer",
  "Write the message or concours details…":
    "Rédigez le message ou les détails du concours…",
  "Your blocks": "Vos blocs",
  "Your book library is empty": "Votre bibliothèque de livres est vide",
  "Your category": "Votre catégorie",
  "YOUR DAY": "VOTRE JOURNÉE",
  "Your day is open": "Votre journée est ouverte",
  "YOUR LIBRARY": "VOTRE BIBLIOTHÈQUE",
  "Your library is empty": "Votre bibliothèque est vide",
  "Your list is clear": "Votre liste est vide",
  "YOUR MATERIALS": "VOS MATÉRIAUX",
  "Your plans and notes are saved locally":
    "Vos plans et notes sont enregistrés localement",
  "YOUR SCHEDULE": "VOTRE EMPLOI DU TEMPS",
  "Your session has finished. The alarm will keep beeping until you close it.":
    "Votre session est terminée. L'alarme continuera de sonner jusqu'à ce que vous la fermiez.",
  "Your study pulse": "Votre rythme d'étude",
  "Your workspace stays on this device":
    "Votre espace de travail reste sur cet appareil",
  "ZIP here": "Déposez le ZIP ici",
  "ZIP is too large": "Le ZIP est trop volumineux",
  "ZIP processing returned no category.":
    "Le traitement du ZIP n'a renvoyé aucune catégorie.",
  "ZIP selected": "ZIP sélectionné",
  "Zoom in": "Agrandir",
  "Zoom out": "Dézoomer",
  Home: "Accueil",
  "Application language": "Langue de l’application",
  "Choose the application language.": "Choisissez la langue de l’application.",
  English: "English",
  French: "Français",
  Language: "Langue",
  "Application language changed": "Langue de l’application modifiée",
  "Close menu": "Fermer le menu",
  "Study note": "Note d’étude",
  "Imported file": "Fichier importé",
  "Physical Sciences": "Sciences physiques",
  "Life and Earth Sciences": "Sciences de la vie et de la Terre",
  "Please try again.": "Veuillez réessayer.",
  "Only .zip files are accepted.": "Seuls les fichiers .zip sont acceptés.",
  "An unexpected error occurred.": "Une erreur inattendue s’est produite.",
  "Reload Page": "Recharger la page",
  KB: "Ko",
  GB: "Go",
  "Incorrect administrator credentials.":
    "Identifiants administrateur incorrects.",
  "Please upload a .zip file.": "Veuillez téléverser un fichier .zip.",
  "The uploaded ZIP is empty.": "L’archive ZIP téléversée est vide.",
  "The ZIP archive is empty.": "L’archive ZIP est vide.",
  "The selected file is not a valid ZIP archive.":
    "Le fichier sélectionné n’est pas une archive ZIP valide.",
  "The extracted archive is too large.":
    "L’archive extraite est trop volumineuse.",
  "ADMIN MENU": "MENU ADMIN",
  "Administration pages": "Pages d’administration",
  "Manage subject ZIPs": "Gérer les ZIP par matière",
  "Share student updates": "Partager des actualités avec les élèves",
  "PDF library": "Bibliothèque PDF",
  "Manage study materials": "Gérer les ressources d’étude",
  "Choose a subject": "Choisissez une matière",
  "Each subject has its own separate catalog.":
    "Chaque matière dispose de son propre catalogue.",
  "PROGRAM DISTRIBUTION": "DISTRIBUTION DU PROGRAMME",
  "Choose a subject, then replace its ZIP release. Students see the complete update when it is ready.":
    "Choisissez une matière, puis remplacez son archive ZIP. Les élèves verront la mise à jour complète lorsqu’elle sera prête.",
  NEWS: "ACTUALITÉS",
  "Publish contests, reminders, and messages for students. You can edit or remove anything already shared.":
    "Publiez des concours, rappels et messages pour les élèves. Vous pouvez modifier ou supprimer les éléments déjà partagés.",
  "Add a PDF book": "Ajouter un livre PDF",
  "Add books for students and keep the published library organized in one place.":
    "Ajoutez des livres pour les élèves et gérez la bibliothèque publiée au même endroit.",
  "Add book to News": "Ajouter le livre aux actualités",
  "PUBLISHED ANNOUNCEMENTS": "ANNONCES PUBLIÉES",
  "PUBLISHED BOOKS": "LIVRES PUBLIÉS",
  "Manage announcements": "Gérer les annonces",
  "Manage PDF books": "Gérer les livres PDF",
  "STUDENT MANAGEMENT": "GESTION DES ÉLÈVES",
  Students: "Élèves",
  "Create student accounts, organize learners by filière, and keep their access details up to date.":
    "Créez des comptes élèves, classez les apprenants par filière et gardez leurs accès à jour.",
  "Manage student accounts": "Gérer les comptes élèves",
  "NEW ACCOUNT": "NOUVEAU COMPTE",
  "Create student account": "Créer un compte élève",
  students: "élèves",
  "Add a learner to the BAC Study Workspace. The username must be unique.":
    "Ajoutez un élève à l’espace BAC Study. Le nom d’utilisateur doit être unique.",
  "Student credentials are managed securely by the server.":
    "Les identifiants des élèves sont gérés de manière sécurisée par le serveur.",
  "Creating…": "Création…",
  "Create student": "Créer l’élève",
  "STUDENT DIRECTORY": "ANNUAIRE DES ÉLÈVES",
  "Manage students": "Gérer les élèves",
  "Search by name or username, or narrow the list by filière.":
    "Recherchez par nom ou nom d’utilisateur, ou filtrez par filière.",
  "Search by name or username": "Rechercher par nom ou nom d’utilisateur",
  "Search by name or username…": "Rechercher par nom ou nom d’utilisateur…",
  "Filter by filière": "Filtrer par filière",
  "All filières": "Toutes les filières",
  shown: "affichés",
  "Loading students…": "Chargement des élèves…",
  "Students could not be loaded": "Impossible de charger les élèves",
  "Database is not available.": "La base de données n’est pas disponible.",
  "No students yet": "Aucun élève pour l’instant",
  "No matching students": "Aucun élève correspondant",
  "Create the first student account using the form above.":
    "Créez le premier compte élève avec le formulaire ci-dessus.",
  "Change the search or filière filter and try again.":
    "Modifiez la recherche ou le filtre de filière, puis réessayez.",
  Student: "Élève",
  Contact: "Contact",
  Filière: "Filière",
  Actions: "Actions",
  "Student account": "Compte élève",
  "No phone on file": "Aucun numéro de téléphone",
  "No Gmail on file": "Aucune adresse Gmail",
  "Edit student": "Modifier l’élève",
  "Change password for": "Changer le mot de passe de",
  "Change password": "Changer le mot de passe",
  Edit: "Modifier",
  Delete: "Supprimer",
  "Update details for": "Mettre à jour le compte de",
  "Save changes": "Enregistrer les modifications",
  "Change student password": "Changer le mot de passe de l’élève",
  "Set a new password for": "Définir un nouveau mot de passe pour",
  "New password": "Nouveau mot de passe",
  "Confirm new password": "Confirmer le nouveau mot de passe",
  "Use at least 8 characters.": "Utilisez au moins 8 caractères.",
  "Update password": "Mettre à jour le mot de passe",
  "Full name": "Nom complet",
  "Phone number": "Numéro de téléphone",
  "Gmail address": "Adresse Gmail",
  "Unique username": "Nom d’utilisateur unique",
  "e.g. Sara El Amrani": "ex. Sara El Amrani",
  "Enter a valid @gmail.com address.":
    "Saisissez une adresse @gmail.com valide.",
  "Use 3–40 letters, numbers, dots, underscores, or hyphens.":
    "Utilisez 3 à 40 lettres, chiffres, points, tirets bas ou tirets.",
  "At least 8 characters": "Au moins 8 caractères",
  "Student request failed": "La requête élève a échoué",
  "Student data is incomplete": "Les données de l’élève sont incomplètes",
  "Student list response is invalid":
    "La réponse de la liste des élèves est invalide",
  "Student added": "Élève ajouté",
  "Student could not be added": "Impossible d’ajouter l’élève",
  "Student details updated": "Informations de l’élève mises à jour",
  "Student could not be updated": "Impossible de modifier l’élève",
  "Student password changed": "Mot de passe de l’élève modifié",
  "Password could not be changed": "Impossible de modifier le mot de passe",
  "Student removed": "Élève supprimé",
  "Student could not be removed": "Impossible de supprimer l’élève",
  "Username already exists": "Ce nom d’utilisateur existe déjà",
  "Passwords do not match": "Les mots de passe ne correspondent pas",
  "Remove student": "Supprimer l’élève",
  "This action cannot be undone.": "Cette action est irréversible.",
  "Use at least 12 characters.": "Utilisez au moins 12 caractères.",
  "At least 12 characters": "Au moins 12 caractères",
  "Use 3–32 letters, numbers, dots, underscores, or hyphens; start and end with a letter or number.":
    "Utilisez 3 à 32 lettres, chiffres, points, tirets bas ou tirets ; commencez et terminez par une lettre ou un chiffre.",
  "That username is already in use.": "Ce nom d’utilisateur est déjà utilisé.",
  "Username must be at least 3 characters.":
    "Le nom d’utilisateur doit contenir au moins 3 caractères.",
  "Username must be at most 32 characters.":
    "Le nom d’utilisateur ne doit pas dépasser 32 caractères.",
  "Password must be at least 12 characters.":
    "Le mot de passe doit contenir au moins 12 caractères.",
  "Student record is missing required fields":
    "Il manque des champs obligatoires dans la fiche de l’élève",
  "Hello,": "Bonjour,",
  "Sign in with the username and password assigned by your administration.":
    "Connectez-vous avec le nom d’utilisateur et le mot de passe fournis par l’administration.",
  "Temporary preview only: use any valid username and a non-empty password. This is not a real student account; preview files are saved on the current app instance.":
    "Aperçu temporaire uniquement : utilisez un nom d’utilisateur valide et un mot de passe non vide. Ce n’est pas un vrai compte élève ; les fichiers de l’aperçu sont conservés sur l’instance actuelle de l’application.",
  "Browser storage is unavailable, so the temporary demo session could not be saved.":
    "Le stockage du navigateur est indisponible ; la session de démonstration temporaire n’a pas pu être enregistrée.",
  "Enter both your username and password.":
    "Saisissez votre nom d’utilisateur et votre mot de passe.",
  "Checking your details…": "Vérification de vos identifiants…",
  "Restoring your study session…": "Restauration de votre session d’étude…",
  "Loading your personal study space…":
    "Chargement de votre espace d’étude personnel…",
  "Student profile incomplete": "Profil élève incomplet",
  "Your account needs a full name and filière. Please ask your administrator to update your profile.":
    "Votre compte doit contenir votre nom complet et votre filière. Demandez à l’administrateur de mettre votre profil à jour.",
  "Administrator sign in": "Connexion administrateur",
  "Student profile could not be loaded.":
    "Impossible de charger le profil de l’élève.",
  "Switch account": "Changer de compte",
  "Signing out…": "Déconnexion…",
  "An administrator session is active. Sign out of it before signing in to a student account.":
    "Une session administrateur est active. Déconnectez-vous avant d’ouvrir un compte élève.",
  "Sign out of administrator and continue":
    "Se déconnecter de l’administration et continuer",
  "A student session is active. Sign out of it before signing in as an administrator.":
    "Une session élève est active. Déconnectez-vous avant d’ouvrir la session administrateur.",
  "Sign out of student and continue":
    "Se déconnecter du compte élève et continuer",
  "A student session is active in this browser. Sign out of it before proceeding to administration.":
    "Une session élève est active dans ce navigateur. Déconnectez-vous avant d’accéder à l’administration.",
  "Sign out of student session": "Se déconnecter de la session élève",
};

export function getAppLanguage(): AppLanguage {
  try {
    return localStorage.getItem(STORAGE_KEY) === "fr" ? "fr" : "en";
  } catch {
    return "en";
  }
}

export function setAppLanguage(language: AppLanguage): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Keep the current session usable if browser storage is unavailable.
  }
  if (typeof document !== "undefined")
    document.documentElement.lang = language === "fr" ? "fr" : "en";
}

export function appLocale(): string {
  return getAppLanguage() === "fr" ? "fr-FR" : "en-US";
}

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function dynamicFrench(source: string): string | undefined {
  let match = /^(\d+) remaining$/.exec(source);
  if (match) {
    const count = Number(match[1]);
    return `${count} élément${count === 1 ? "" : "s"} restant${count === 1 ? "" : "s"}`;
  }
  match = /^(\d+) minutes · visible while you read$/.exec(source);
  if (match) return `${match[1]} minutes · visible pendant la lecture`;
  match = /^Change focus duration, (.+) remaining$/.exec(source);
  if (match)
    return `Modifier la durée de concentration · temps restant : ${match[1]}`;
  match = /^Start a (\d+)-minute focus session$/.exec(source);
  if (match) return `Démarrer une session de concentration de ${match[1]} min`;
  match = /^Could not create a canvas for page (\d+)$/.exec(source);
  if (match) return `Impossible de créer un canevas pour la page ${match[1]}`;
  match = /^(\d+) synchronized files$/.exec(source);
  if (match) return `${match[1]} fichiers synchronisés`;
  match = /^(\d+) files? · synchronized$/.exec(source);
  if (match)
    return `${match[1]} fichier${source.startsWith("1 ") ? "" : "s"} · synchronisé${source.startsWith("1 ") ? "" : "s"}`;
  match = /^(\d+) files? imported$/.exec(source);
  if (match)
    return `${match[1]} fichier${source.startsWith("1 ") ? "" : "s"} importé${source.startsWith("1 ") ? "" : "s"}`;
  match = /^(\d+) published files?$/.exec(source);
  if (match)
    return `${match[1]} fichier${source.startsWith("1 ") ? "" : "s"} publié${source.startsWith("1 ") ? "" : "s"}`;
  match = /^Deadline · (.+)$/.exec(source);
  if (match) return `Échéance · ${french[match[1]] ?? match[1]}`;
  match = /^Task · (.+)$/.exec(source);
  if (match) return `Tâche · ${french[match[1]] ?? match[1]}`;
  match = /^(\d+) files published to the mobile Program section\.$/.exec(
    source
  );
  if (match)
    return `${match[1]} fichier${Number(match[1]) === 1 ? "" : "s"} publié${Number(match[1]) === 1 ? "" : "s"} dans la section Programme mobile.`;
  match = /^(.+) synchronized$/.exec(source);
  if (match) return `Synchronisation de ${match[1]} terminée`;
  match = /^(Replace|Publish) (.+) content$/.exec(source);
  if (match)
    return `${match[1] === "Replace" ? "Remplacer" : "Publier"} le contenu ${match[2]}`;
  match = /^Drop the (.+) ZIP here$/.exec(source);
  if (match) return `Déposez l’archive ZIP ${match[1]} ici`;
  match = /^PROGRAM DISTRIBUTION · (.+)$/.exec(source);
  if (match) return `DISTRIBUTION DU PROGRAMME · ${match[1]}`;
  match = /^Maximum compressed size is ([\d.,]+) MB\.$/.exec(source);
  if (match) return `Taille maximale de l’archive compressée : ${match[1]} Mo.`;
  match = /^The ZIP exceeds the ([\d.,]+) MB limit\.$/.exec(source);
  if (match) return `L’archive ZIP dépasse la limite de ${match[1]} Mo.`;
  if (match) return `L’archive ZIP dépasse la limite de ${match[1]} Mo.`;
  match = /^Unsafe archive path: (.+)$/.exec(source);
  if (match) return `Chemin non autorisé dans l’archive : ${match[1]}`;
  match =
    /^Unexpected top-level item "(.+)"\. Only the five subject folders are allowed\.$/.exec(
      source
    );
  if (match)
    return `Élément inattendu à la racine : « ${match[1]} ». Seuls les cinq dossiers de matière sont autorisés.`;
  match = /^Files must be inside a subject folder: (.+)$/.exec(source);
  if (match)
    return `Les fichiers doivent se trouver dans un dossier de matière : ${match[1]}`;
  match = /^"(.+)" is larger than the per-file limit\.$/.exec(source);
  if (match)
    return `« ${match[1]} » dépasse la taille maximale autorisée par fichier.`;
  match = /^Missing required subject folders?: (.+)\.$/.exec(source);
  if (match) return `Dossiers de matière requis manquants : ${match[1]}.`;
  match = /^The ZIP contains too many files\. Maximum: ([\d,]+)\.$/.exec(
    source
  );
  if (match)
    return `L’archive ZIP contient trop de fichiers. Maximum : ${match[1]}.`;
  match = /^Image upload failed \((\d+)\)\.$/.exec(source);
  if (match) return `Échec du téléversement de l’image (code ${match[1]}).`;
  match = /^PDF upload failed \((\d+)\)\.$/.exec(source);
  if (match) return `Échec du téléversement du PDF (code ${match[1]}).`;
  match = /^ZIP storage upload failed \((\d+)\)\.$/.exec(source);
  if (match)
    return `Échec du téléversement de l’archive ZIP vers le stockage (code ${match[1]}).`;
  return undefined;
}

export function t(source: string): string {
  if (getAppLanguage() !== "fr") return source;
  const key = normalize(source);
  const translated = french[key] ?? dynamicFrench(key);
  if (!translated) return source;
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  return `${leading}${translated}${trailing}`;
}

export function errorText(source: string): string {
  if (getAppLanguage() !== "fr") return source;
  const translated = t(source);
  return translated === source
    ? "Une erreur est survenue. Veuillez réessayer."
    : translated;
}
