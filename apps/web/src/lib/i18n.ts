import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const SUPPORTED_LANGUAGES = ["en", "fr", "ar"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const RTL_LANGUAGES: readonly SupportedLanguage[] = ["ar"];

/**
 * Préférence de langue : un seul réglage par navigateur (pas par identifiant élève), à la
 * différence du Planner/Notes/Canvas — la langue de l'interface n'est pas une donnée d'étude.
 */
const STORAGE_KEY = "nqraw:language";

const resources = {
  en: {
    translation: {
      common: { retry: "Try again" },
      nav: {
        home: "Home",
        planner: "Planner",
        program: "Program",
        news: "News",
        mySpace: "My Space",
        focusTimer: "Focus timer",
        canvas: "Canvas",
        notes: "Notes",
        aiAssistant: "AI Assistant",
        settings: "Settings",
        studentWorkspace: "Student workspace",
        studentHome: "NQraw student home",
        more: "More",
        navigate: "Navigate",
        openMenu: "Open menu",
        closeMenu: "Close menu",
        signOut: "Sign out",
        signOutWithName: "Sign out ({{name}})",
        ai: "AI",
        openAiAssistant: "Open AI assistant",
      },
      search: {
        placeholder: "Search subjects, tasks, notes...",
        noResults: "No results yet.",
      },
      settings: {
        eyebrow: "Workspace preferences",
        title: "Settings",
        account: {
          eyebrow: "Account",
          defaultTitle: "Your account",
          description: "Your student workspace is connected to this account.",
          signOut: "Sign out",
        },
        language: {
          eyebrow: "Preferences",
          title: "Language",
          description: "Choose the language you prefer for this workspace.",
          en: "English",
          fr: "Français",
          ar: "العربية",
        },
        storage: {
          eyebrow: "This device",
          title: "Local storage",
          description: "Your planner, notes, and canvas snapshots are stored in this browser.",
          warning:
            "Planner, Notes and Canvas data lives only in this browser, for this account. Clearing it cannot be undone. Your Focus timer state is not affected.",
          clearButton: "Clear local workspace",
          confirmPrompt: "Clear tasks, planning, deadlines, notes and canvas snapshots?",
          confirm: "Confirm",
          cancel: "Cancel",
          cleared: "Local workspace cleared.",
        },
      },
      home: {
        badge: "Your BAC 2027 study space",
        welcomeBack: "Welcome back",
        defaultName: "student",
        heroSubtitle:
          "A focused session today brings you one step closer to your goal. Your revision space is ready when you are.",
        trackLabel: "Track",
        momentum: "Keep your momentum",
        exploreProgram: "Explore the program",
        planSession: "Plan a session",
        pickUpWhereYouNeed: "Pick up where you need",
        yourSubjects: "Your subjects",
        viewAllResources: "View all resources",
        openSubject: "Open subject",
        subjectOf: "Subject {{index}} of {{total}}",
        quickAccess: "Quick access",
        studyTools: "Study tools",
        continueLearning: "Continue learning",
        recentlyOpened: "Recently opened",
        program: "Program",
        libraryReadyTitle: "Your study library is ready",
        libraryReadyDetail: "Open a lesson or PDF in Program and it will appear here for quick access.",
        browseProgram: "Browse program",
        oneStepAtATime: "One step at a time",
        todaysPlan: "Today's plan",
        planner: "Planner",
        clearDayTitle: "A clear day is a fresh start",
        clearDayDetail: "Add a study block and give your next session a place in the day.",
        openPlanner: "Open planner",
        morePlannedSessions_one: "+ {{count}} more planned session",
        morePlannedSessions_other: "+ {{count}} more planned sessions",
        tools: {
          focus: { title: "Focus timer", detail: "Start a focused session" },
          notes: { title: "Notes", detail: "Write a personal note" },
          canvas: { title: "Canvas", detail: "Sketch and think visually" },
          settings: { title: "Settings", detail: "Workspace preferences" },
        },
      },
      subjects: {
        math: "Math",
        physics: "Physics",
        svt: "SVT",
        english: "English",
        philosophy: "Philosophy",
      },
      news: {
        eyebrow: "From your school",
        title: "News",
        description: "Announcements and PDF books shared with you by the administration.",
        checking: "Checking your updates…",
        loadError: "News could not load.",
        retry: "Try again",
        announcement: "Announcement",
        new: "New",
        justNow: "Just now",
        minutesAgo: "{{count}}m ago",
        hoursAgo: "{{count}}h ago",
        daysAgo: "{{count}}d ago",
        bulletin: {
          eyebrow: "School bulletin",
          title: "Latest updates",
          description: "Important announcements and messages from your school.",
          empty: { title: "No announcements yet", description: "When the administration shares a contest or important message, it will appear here." },
        },
        books: {
          eyebrow: "Your reference shelf",
          title: "PDF books",
          description: "Books shared by the administration stay available here.",
          empty: { title: "Your book library is empty", description: "PDF books pushed by the administration will remain available here." },
          defaultDescription: "PDF book shared by the administration",
          open: "Open",
        },
      },
    },
  },
  fr: {
    translation: {
      common: { retry: "Réessayer" },
      nav: {
        home: "Accueil",
        planner: "Planning",
        program: "Programme",
        news: "Actualités",
        mySpace: "Mon espace",
        focusTimer: "Minuteur Focus",
        canvas: "Canvas",
        notes: "Notes",
        aiAssistant: "Assistant IA",
        settings: "Paramètres",
        studentWorkspace: "Espace élève",
        studentHome: "Accueil élève NQraw",
        more: "Plus",
        navigate: "Navigation",
        openMenu: "Ouvrir le menu",
        closeMenu: "Fermer le menu",
        signOut: "Se déconnecter",
        signOutWithName: "Se déconnecter ({{name}})",
        ai: "IA",
        openAiAssistant: "Ouvrir l'assistant IA",
      },
      search: {
        placeholder: "Rechercher matières, tâches, notes...",
        noResults: "Aucun résultat pour l'instant.",
      },
      settings: {
        eyebrow: "Préférences de l'espace",
        title: "Paramètres",
        account: {
          eyebrow: "Compte",
          defaultTitle: "Votre compte",
          description: "Votre espace élève est connecté à ce compte.",
          signOut: "Se déconnecter",
        },
        language: {
          eyebrow: "Préférences",
          title: "Langue",
          description: "Choisissez la langue que vous préférez pour cet espace.",
          en: "English",
          fr: "Français",
          ar: "العربية",
        },
        storage: {
          eyebrow: "Cet appareil",
          title: "Stockage local",
          description: "Votre planning, vos notes et vos captures Canvas sont stockés dans ce navigateur.",
          warning:
            "Les données du Planning, des Notes et du Canvas n'existent que dans ce navigateur, pour ce compte. La suppression est définitive. L'état du minuteur Focus n'est pas affecté.",
          clearButton: "Vider l'espace local",
          confirmPrompt: "Supprimer les tâches, le planning, les échéances, les notes et les captures Canvas ?",
          confirm: "Confirmer",
          cancel: "Annuler",
          cleared: "Espace local vidé.",
        },
      },
      home: {
        badge: "Ton espace de révision BAC 2027",
        welcomeBack: "Content de te revoir",
        defaultName: "élève",
        heroSubtitle:
          "Une session de travail aujourd'hui te rapproche un peu plus de ton objectif. Ton espace de révision est prêt quand tu l'es.",
        trackLabel: "Filière",
        momentum: "Garde ton élan",
        exploreProgram: "Explorer le programme",
        planSession: "Planifier une session",
        pickUpWhereYouNeed: "Reprends là où tu en as besoin",
        yourSubjects: "Tes matières",
        viewAllResources: "Voir toutes les ressources",
        openSubject: "Ouvrir la matière",
        subjectOf: "Matière {{index}} sur {{total}}",
        quickAccess: "Accès rapide",
        studyTools: "Outils d'étude",
        continueLearning: "Continuer à apprendre",
        recentlyOpened: "Récemment ouverts",
        program: "Programme",
        libraryReadyTitle: "Ta bibliothèque d'étude est prête",
        libraryReadyDetail: "Ouvre un cours ou un PDF dans Programme et il apparaîtra ici pour un accès rapide.",
        browseProgram: "Parcourir le programme",
        oneStepAtATime: "Pas à pas",
        todaysPlan: "Plan du jour",
        planner: "Planning",
        clearDayTitle: "Une journée libre, un nouveau départ",
        clearDayDetail: "Ajoute un créneau d'étude et donne une place à ta prochaine session dans la journée.",
        openPlanner: "Ouvrir le planning",
        morePlannedSessions_one: "+ {{count}} autre session planifiée",
        morePlannedSessions_other: "+ {{count}} autres sessions planifiées",
        tools: {
          focus: { title: "Minuteur Focus", detail: "Démarre une session de concentration" },
          notes: { title: "Notes", detail: "Écris une note personnelle" },
          canvas: { title: "Canvas", detail: "Dessine et réfléchis visuellement" },
          settings: { title: "Paramètres", detail: "Préférences de l'espace" },
        },
      },
      subjects: {
        math: "Maths",
        physics: "Physique",
        svt: "SVT",
        english: "Anglais",
        philosophy: "Philosophie",
      },
      news: {
        eyebrow: "De ton établissement",
        title: "Actualités",
        description: "Annonces et livres PDF partagés avec toi par l'administration.",
        checking: "Vérification des mises à jour…",
        loadError: "Impossible de charger les actualités.",
        retry: "Réessayer",
        announcement: "Annonce",
        new: "Nouveau",
        justNow: "À l'instant",
        minutesAgo: "il y a {{count}} min",
        hoursAgo: "il y a {{count}} h",
        daysAgo: "il y a {{count}} j",
        bulletin: {
          eyebrow: "Bulletin de l'établissement",
          title: "Dernières mises à jour",
          description: "Annonces et messages importants de ton établissement.",
          empty: { title: "Aucune annonce pour l'instant", description: "Quand l'administration partage un concours ou un message important, il apparaîtra ici." },
        },
        books: {
          eyebrow: "Ton étagère de référence",
          title: "Livres PDF",
          description: "Les livres partagés par l'administration restent disponibles ici.",
          empty: { title: "Ta bibliothèque de livres est vide", description: "Les livres PDF publiés par l'administration resteront disponibles ici." },
          defaultDescription: "Livre PDF partagé par l'administration",
          open: "Ouvrir",
        },
      },
    },
  },
  ar: {
    translation: {
      common: { retry: "إعادة المحاولة" },
      nav: {
        home: "الرئيسية",
        planner: "المخطط",
        program: "البرنامج",
        news: "الأخبار",
        mySpace: "مساحتي",
        focusTimer: "مؤقت التركيز",
        canvas: "اللوحة",
        notes: "الملاحظات",
        aiAssistant: "المساعد الذكي",
        settings: "الإعدادات",
        studentWorkspace: "مساحة الطالب",
        studentHome: "الصفحة الرئيسية للطالب - NQraw",
        more: "المزيد",
        navigate: "التنقل",
        openMenu: "فتح القائمة",
        closeMenu: "إغلاق القائمة",
        signOut: "تسجيل الخروج",
        signOutWithName: "تسجيل الخروج ({{name}})",
        ai: "ذكاء",
        openAiAssistant: "فتح المساعد الذكي",
      },
      search: {
        placeholder: "ابحث عن المواد، المهام، الملاحظات...",
        noResults: "لا توجد نتائج بعد.",
      },
      settings: {
        eyebrow: "تفضيلات المساحة",
        title: "الإعدادات",
        account: {
          eyebrow: "الحساب",
          defaultTitle: "حسابك",
          description: "مساحتك الدراسية مرتبطة بهذا الحساب.",
          signOut: "تسجيل الخروج",
        },
        language: {
          eyebrow: "التفضيلات",
          title: "اللغة",
          description: "اختر اللغة التي تفضلها لهذه المساحة.",
          en: "English",
          fr: "Français",
          ar: "العربية",
        },
        storage: {
          eyebrow: "هذا الجهاز",
          title: "التخزين المحلي",
          description: "يتم تخزين مخططك وملاحظاتك ولقطات اللوحة في هذا المتصفح.",
          warning:
            "بيانات المخطط والملاحظات واللوحة موجودة فقط في هذا المتصفح، لهذا الحساب. لا يمكن التراجع عن الحذف. حالة مؤقت التركيز لا تتأثر.",
          clearButton: "مسح المساحة المحلية",
          confirmPrompt: "هل تريد مسح المهام والمخطط والمواعيد النهائية والملاحظات ولقطات اللوحة؟",
          confirm: "تأكيد",
          cancel: "إلغاء",
          cleared: "تم مسح المساحة المحلية.",
        },
      },
      home: {
        badge: "مساحتك لمراجعة البكالوريا 2027",
        welcomeBack: "مرحبًا بعودتك",
        defaultName: "الطالب",
        heroSubtitle: "جلسة تركيز اليوم تقربك خطوة من هدفك. مساحة مراجعتك جاهزة عندما تكون مستعدًا.",
        trackLabel: "الشعبة",
        momentum: "حافظ على زخمك",
        exploreProgram: "استكشف البرنامج",
        planSession: "خطط لجلسة",
        pickUpWhereYouNeed: "تابع من حيث تحتاج",
        yourSubjects: "موادك",
        viewAllResources: "عرض جميع الموارد",
        openSubject: "فتح المادة",
        subjectOf: "المادة {{index}} من {{total}}",
        quickAccess: "وصول سريع",
        studyTools: "أدوات الدراسة",
        continueLearning: "واصل التعلم",
        recentlyOpened: "تم فتحها مؤخرًا",
        program: "البرنامج",
        libraryReadyTitle: "مكتبتك الدراسية جاهزة",
        libraryReadyDetail: "افتح درسًا أو ملف PDF في البرنامج وسيظهر هنا للوصول السريع.",
        browseProgram: "تصفح البرنامج",
        oneStepAtATime: "خطوة بخطوة",
        todaysPlan: "خطة اليوم",
        planner: "المخطط",
        clearDayTitle: "يوم فارغ هو بداية جديدة",
        clearDayDetail: "أضف فترة دراسة وامنح جلستك القادمة مكانًا في يومك.",
        openPlanner: "فتح المخطط",
        morePlannedSessions_one: "+ {{count}} جلسة مخططة أخرى",
        morePlannedSessions_other: "+ {{count}} جلسات مخططة أخرى",
        tools: {
          focus: { title: "مؤقت التركيز", detail: "ابدأ جلسة تركيز" },
          notes: { title: "الملاحظات", detail: "اكتب ملاحظة شخصية" },
          canvas: { title: "اللوحة", detail: "ارسم وفكر بصريًا" },
          settings: { title: "الإعدادات", detail: "تفضيلات المساحة" },
        },
      },
      subjects: {
        math: "الرياضيات",
        physics: "الفيزياء",
        svt: "علوم الحياة والأرض",
        english: "الإنجليزية",
        philosophy: "الفلسفة",
      },
      news: {
        eyebrow: "من مؤسستك",
        title: "الأخبار",
        description: "الإعلانات وكتب PDF التي شاركتها الإدارة معك.",
        checking: "جارٍ التحقق من التحديثات…",
        loadError: "تعذر تحميل الأخبار.",
        retry: "إعادة المحاولة",
        announcement: "إعلان",
        new: "جديد",
        justNow: "الآن",
        minutesAgo: "قبل {{count}} د",
        hoursAgo: "قبل {{count}} س",
        daysAgo: "قبل {{count}} يوم",
        bulletin: {
          eyebrow: "نشرة المؤسسة",
          title: "آخر التحديثات",
          description: "إعلانات ورسائل مهمة من مؤسستك.",
          empty: { title: "لا توجد إعلانات بعد", description: "عندما تشارك الإدارة مسابقة أو رسالة مهمة، ستظهر هنا." },
        },
        books: {
          eyebrow: "رف مراجعك",
          title: "كتب PDF",
          description: "الكتب التي تشاركها الإدارة تبقى متاحة هنا.",
          empty: { title: "مكتبة كتبك فارغة", description: "كتب PDF التي تنشرها الإدارة ستبقى متاحة هنا." },
          defaultDescription: "كتاب PDF شاركته الإدارة",
          open: "فتح",
        },
      },
    },
  },
} satisfies Record<SupportedLanguage, { translation: Record<string, unknown> }>;

function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(value ?? "");
}

function applyDirection(language: SupportedLanguage): void {
  const dir = RTL_LANGUAGES.includes(language) ? "rtl" : "ltr";
  document.documentElement.lang = language;
  document.documentElement.dir = dir;
  document.documentElement.classList.toggle("font-arabic", language === "ar");
}

const storedLanguage = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
const initialLanguage: SupportedLanguage = isSupportedLanguage(storedLanguage) ? storedLanguage : "en";

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: "en",
  supportedLngs: SUPPORTED_LANGUAGES,
  interpolation: { escapeValue: false },
});

applyDirection(initialLanguage);

i18n.on("languageChanged", (language) => {
  if (isSupportedLanguage(language)) {
    localStorage.setItem(STORAGE_KEY, language);
    applyDirection(language);
  }
});

export default i18n;
