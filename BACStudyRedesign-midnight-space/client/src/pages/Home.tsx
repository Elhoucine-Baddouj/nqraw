import {
  appLocale,
  errorText,
  getAppLanguage,
  setAppLanguage,
  t,
  type AppLanguage,
} from "@/lib/i18n";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
  type DragEvent,
  type ReactNode,
  type FormEvent,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardList,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Home as HomeIcon,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  Menu,
  Moon,
  MoreHorizontal,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  Video,
  X,
  Zap,
  LogOut,
  Bell,
  Megaphone,
  Star,
  Atom,
  Languages,
  Leaf,
  Lightbulb,
  Sigma,
} from "lucide-react";
import { toast } from "sonner";
import AccountSwitchGate from "@/components/AccountSwitchGate";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { trpc } from "@/lib/trpc";
import {
  PROGRAM_CATEGORIES,
  isProgramCategory,
  rememberRecentProgramPdf,
  type ProgramCategory,
  type ProgramCatalogFile,
  type RecentProgramPdf,
  type ProgramSubject,
} from "@shared/program";
import {
  clampPdfZoom,
  fitPdfZoom,
  getPdfRenderWindow,
  initialPdfScroll,
  scrollForContentAnchor,
  scrollForZoom,
  zoomForPinch,
  zoomForWheel,
} from "@shared/pdfViewer";
import BrandLogo from "@/components/BrandLogo";
import StudentSpace from "@/components/StudentSpace";

type Tab =
  | "home"
  | "planner"
  | "files"
  | "my-space"
  | "student-space"
  | "focus"
  | "canvas"
  | "notes"
  | "settings";
type Task = {
  id: string;
  title: string;
  subject: string;
  due: string;
  done: boolean;
};
type Plan = {
  id: string;
  title: string;
  subject: string;
  date?: string;
  start: string;
  end: string;
  kind: string;
};
type Deadline = {
  id: string;
  title: string;
  date: string;
  type: string;
  done?: boolean;
};
type LocalFile = {
  id: string;
  name: string;
  path: string;
  size: number;
  type: string;
  url: string;
};
type StudyNote = { id: string; content: string; savedAt: number };
type CanvasSnapshot = { id: string; dataUrl: string; savedAt: number };

const tabs: { id: Tab; label: string; icon: typeof HomeIcon }[] = [
  { id: "home", label: "Home", icon: HomeIcon },
  { id: "planner", label: "Planner", icon: CalendarDays },
  { id: "files", label: "Program", icon: BookOpen },
  { id: "my-space", label: "News", icon: Bell },
  { id: "student-space", label: "My Space", icon: FolderOpen },
  { id: "focus", label: "Focus timer", icon: Target },
  { id: "canvas", label: "Canvas", icon: Palette },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

const id = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const read = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || "") as T;
  } catch {
    return fallback;
  }
};
const studentStorageKey = (studentId: number, key: string) =>
  `bac-student:${studentId}:${key}`;
const formatBytes = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} ${t("KB")}`
    : `${(bytes / 1024 / 1024).toFixed(1)} ${t("MB")}`;
const timeMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};
const dateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const planDateTime = (plan: Plan, end = false) => {
  const [year, month, day] = (plan.date || dateKey()).split("-").map(Number);
  const [hours, minutes] = (end ? plan.end : plan.start).split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes).getTime();
};
const remainingTimeLabel = (milliseconds: number) => {
  const totalHours = Math.max(1, Math.ceil(milliseconds / 3600000));
  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    return `${days} ${t(days === 1 ? "day remaining" : "days remaining")}`;
  }
  return `${totalHours} ${t(totalHours === 1 ? "hour remaining" : "hours remaining")}`;
};
const planRemainingLabel = (plan: Plan, nowMs: number) => {
  const startAt = planDateTime(plan);
  const endAt = planDateTime(plan, true);
  if (startAt > nowMs) return remainingTimeLabel(startAt - nowMs);
  if (endAt > nowMs) return remainingTimeLabel(endAt - nowMs);
  return t("Completed");
};
const deadlineRemainingLabel = (date: string, nowMs: number) => {
  const milliseconds = new Date(date).getTime() - nowMs;
  return milliseconds > 0 ? remainingTimeLabel(milliseconds) : t("Completed");
};
const displayDate = (value?: string) =>
  new Date(`${value || dateKey()}T12:00:00`).toLocaleDateString(appLocale(), {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const countdown = (seconds: number) => {
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return hours
    ? `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`
    : `${String(minutes).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
};

function AppHeader({
  tab,
  onTab,
  onMenu,
  dark,
  onTheme,
  onSearch,
  onSignOut,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onMenu: () => void;
  dark: boolean;
  onTheme: () => void;
  onSearch: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="app-header">
      <button
        className="icon-button mobile-only"
        onClick={onMenu}
        aria-label={t("Open menu")}
      >
        <Menu size={21} />
      </button>
      <button
        className="brand"
        onClick={() => onTab("home")}
        aria-label={t("Go to home")}
      >
        <BrandLogo />
      </button>
      <nav className="desktop-nav" aria-label={t("Main navigation")}>
        {tabs.slice(0, 5).map(({ id: item, label, icon: Icon }) => (
          <button
            key={item}
            className={tab === item ? "nav-link active" : "nav-link"}
            onClick={() => onTab(item)}
          >
            <Icon size={16} />
            {t(label)}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button
          className="icon-button"
          onClick={onSearch}
          aria-label={t("Open search")}
        >
          <Search size={19} />
        </button>
        <button
          className="icon-button header-signout"
          onClick={onSignOut}
          aria-label={t("Sign out")}
          title={t("Sign out")}
        >
          <LogOut size={18} />
        </button>
        <button
          className="icon-button theme-toggle"
          onClick={onTheme}
          aria-label={t("Toggle theme")}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}

function BottomNav({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label={t("Mobile navigation")}>
      {tabs.slice(0, 5).map(({ id: item, label, icon: Icon }) => (
        <button
          key={item}
          className={tab === item ? "bottom-link active" : "bottom-link"}
          onClick={() => onTab(item)}
        >
          <Icon size={20} />
          <span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );
}

function SideMenu({
  tab,
  onTab,
  open,
  onClose,
}: {
  tab: Tab;
  onTab: (tab: Tab) => void;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className={open ? "drawer-overlay visible" : "drawer-overlay"}
        onClick={onClose}
      />
      <aside className={open ? "side-menu open" : "side-menu"}>
        <div className="drawer-head">
          <div className="drawer-brand">
            <BrandLogo />
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label={t("Close menu")}
          >
            <X size={19} />
          </button>
        </div>
        <p className="drawer-caption">
          {t("Everything for your next focused session.")}
        </p>
        <div className="drawer-links">
          {tabs.map(({ id: item, label, icon: Icon }) => (
            <button
              key={item}
              className={tab === item ? "drawer-link active" : "drawer-link"}
              onClick={() => {
                onTab(item);
                onClose();
              }}
            >
              <Icon size={18} />
              <span>{t(label)}</span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <div className="drawer-foot">
          <span className="status-dot" />
          {t("Local workspace ready")}
        </div>
      </aside>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  action,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-button" onClick={onAction}>
          {action}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}

type StudentProfile = {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  filiere: string;
  role: "student";
};

const PREVIEW_DEMO_SESSION_KEY = "bac-preview-demo-student-session";

function readPreviewDemoProfile(): StudentProfile | null {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(PREVIEW_DEMO_SESSION_KEY) || "null"
    );
    if (!value || typeof value !== "object") return null;
    const profile = value as Partial<StudentProfile> & { serverIssued?: boolean };
    return Number.isSafeInteger(profile.id) &&
      (profile.id as number) < 0 &&
      profile.serverIssued === true &&
      typeof profile.username === "string" &&
      typeof profile.fullName === "string" &&
      (profile.email === null || typeof profile.email === "string") &&
      (profile.phoneNumber === null ||
        typeof profile.phoneNumber === "string") &&
      typeof profile.filiere === "string" &&
      isProgramCategory(profile.filiere) &&
      profile.role === "student"
      ? (profile as StudentProfile)
      : null;
  } catch {
    return null;
  }
}

function HomeScreen({
  tasks,
  plans,
  deadlines,
  note,
  files,
  recentPdfs,
  favoritePdfs,
  studentName,
  filiere,
  onTab,
  onSubject,
  onOpenPdf,
  searchOpen,
}: {
  tasks: Task[];
  plans: Plan[];
  deadlines: Deadline[];
  note: string;
  files: LocalFile[];
  recentPdfs: RecentProgramPdf[];
  favoritePdfs: RecentProgramPdf[];
  studentName: string;
  filiere: string;
  onTab: (tab: Tab) => void;
  onSubject: (subject: string) => void;
  onOpenPdf: (file: ProgramCatalogFile) => void;
  searchOpen: boolean;
}) {
  const [, setClock] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);
  const schedule = useMemo(
    () => [...plans].sort((a, b) => planDateTime(a) - planDateTime(b)),
    [plans]
  );
  const openDeadlines = deadlines.filter(item => !item.done);
  const now = new Date();
  const nowTime = now.getTime();
  const today = dateKey(now);
  const todaySchedule = schedule.filter(item => (item.date || today) === today);
  const activePlan = schedule.find(
    item => nowTime >= planDateTime(item) && nowTime < planDateTime(item, true)
  );
  const nextPlan =
    activePlan || schedule.find(item => planDateTime(item) > nowTime);
  const lastToday = todaySchedule[todaySchedule.length - 1];
  const shownPlan =
    activePlan ||
    todaySchedule.find(item => planDateTime(item) > nowTime) ||
    lastToday ||
    nextPlan;
  const completedToday = Boolean(
    shownPlan &&
      !activePlan &&
      (shownPlan.date || today) === today &&
      planDateTime(shownPlan, true) <= nowTime
  );
  const secondsToStart = nextPlan
    ? Math.max(0, Math.floor((planDateTime(nextPlan) - nowTime) / 1000))
    : 0;
  const secondsToEnd = activePlan
    ? Math.max(0, Math.floor((planDateTime(activePlan, true) - nowTime) / 1000))
    : 0;
  const examDate = new Date("2027-06-04T00:00:00");
  const daysRemaining = Math.max(
    0,
    Math.ceil((examDate.getTime() - Date.now()) / 86400000)
  );
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const searchResults = normalizedQuery
    ? [
        ...programSubjects.map(item => ({
          id: `subject-${item.name}`,
          label: item.name,
          detail: "Subject program",
          tab: "files" as Tab,
        })),
        ...tasks.map(item => ({
          id: `task-${item.id}`,
          label: item.title,
          detail: `Task · ${item.subject}`,
          tab: "planner" as Tab,
        })),
        ...plans.map(item => ({
          id: `plan-${item.id}`,
          label: item.title,
          detail: `Planner · ${item.subject || "Personal study"}`,
          tab: "planner" as Tab,
        })),
        ...openDeadlines.map(item => ({
          id: `deadline-${item.id}`,
          label: item.title,
          detail: `Deadline · ${item.type}`,
          tab: "planner" as Tab,
        })),
        ...(note
          ? [
              {
                id: "note",
                label: note.slice(0, 70),
                detail: "Study note",
                tab: "notes" as Tab,
              },
            ]
          : []),
        ...files.map(item => ({
          id: `file-${item.id}`,
          label: item.name,
          detail: "Imported file",
          tab: "files" as Tab,
        })),
      ]
        .filter(item =>
          `${item.label} ${item.detail}`.toLowerCase().includes(normalizedQuery)
        )
        .slice(0, 8)
    : [];
  return (
    <div className="screen home-screen">
      <section className="welcome-card">
        <div className="welcome-orb orb-one" />
        <div className="welcome-orb orb-two" />
        <div className="welcome-illustration" aria-hidden="true">
          <svg viewBox="0 0 360 260" role="presentation">
            <circle className="welcome-orbit-ring" cx="180" cy="130" r="108" />
            <ellipse
              className="welcome-orbit-ring welcome-orbit-ring-inner"
              cx="180"
              cy="130"
              rx="108"
              ry="38"
              transform="rotate(-22 180 130)"
            />
            <ellipse
              className="welcome-orbit-ring welcome-orbit-ring-inner"
              cx="180"
              cy="130"
              rx="82"
              ry="28"
              transform="rotate(28 180 130)"
            />
            <g className="welcome-orbit-dot">
              <circle cx="288" cy="130" r="4.5" />
            </g>
            <g className="welcome-orbit-dot welcome-orbit-dot-reverse">
              <circle cx="104" cy="82" r="3.5" />
            </g>
            <circle className="welcome-spark" cx="75" cy="54" r="2.5" />
            <circle className="welcome-spark" cx="275" cy="202" r="2" />
            <circle className="welcome-spark" cx="305" cy="62" r="1.8" />
            <g className="welcome-planet">
              <circle
                className="welcome-planet-glow"
                cx="180"
                cy="130"
                r="59"
              />
              <circle
                className="welcome-planet-body"
                cx="180"
                cy="130"
                r="42"
              />
              <path
                className="welcome-planet-crater"
                d="M151 116c13-9 28-10 43-5M151 143c15 8 31 9 49 2M171 91c-7 11-7 21-1 29M205 145c-7 10-7 18-1 26"
              />
              <ellipse
                className="welcome-planet-ring"
                cx="180"
                cy="130"
                rx="68"
                ry="16"
                transform="rotate(-18 180 130)"
              />
            </g>
            <g className="welcome-satellite">
              <path d="M263 78l18-11 8 8-18 13z" />
              <circle cx="270" cy="80" r="5" />
              <path d="M265 77l-10-9M278 86l10 9" />
            </g>
          </svg>
        </div>
        <div className="welcome-copy">
          <span className="eyebrow mint">
            {t("BAC 2027 · YOUR STUDY SPACE")}
          </span>
          <h1>
            {t("Hello,")}
            <br />
            <em>{studentName}!</em>
          </h1>
          <p className="welcome-filiere">
            <strong>{t("Filière")}</strong>
            <span>{filiere}</span>
          </p>
          <p>
            {t(
              "A little focus goes a long way. Your subjects, resources, and next steps are ready when you are."
            )}
          </p>
          <div className="welcome-actions">
            <button className="primary-button" onClick={() => onTab("planner")}>
              <Plus size={17} /> {t("Plan a session")}
            </button>
            <button
              className="ghost-button light"
              onClick={() => onTab("my-space")}
            >
              <Bell size={17} /> {t("Open News")}
            </button>
          </div>
        </div>
        <div className="welcome-badge">
          <Star size={17} fill="currentColor" />
          <span>
            {t("YOUR NORTH STAR")}
            <br />
            <strong>{t("One step at a time")}</strong>
          </span>
        </div>
      </section>
      <div
        className={searchOpen ? "workspace-bar search-open" : "workspace-bar"}
      >
        <div className="home-search">
          <label className="search-bar">
            <Search size={18} />
            <input
              ref={searchInput}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t("Search files, notes, or subjects")}
              aria-label={t("Search files, notes, or subjects")}
            />
          </label>
          {searchQuery && (
            <div className="search-results">
              {searchResults.length ? (
                searchResults.map(result => (
                  <button
                    key={result.id}
                    className="search-result"
                    onClick={() => {
                      onTab(result.tab);
                      setSearchQuery("");
                    }}
                  >
                    <span>
                      <strong>{result.label}</strong>
                      <small>{t(result.detail)}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))
              ) : (
                <p className="search-empty">
                  {t("No matches found for “")}
                  {searchQuery}
                  {t("”.")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="quick-grid subject-quick-grid">
        {programSubjects.map(item => (
          <button
            key={item.name}
            className={`quick-card ${item.tone}`}
            onClick={() => onSubject(item.name)}
          >
            <span>{item.icon}</span>
            <b>{item.name}</b>
            <small>{t("Open subject")}</small>
          </button>
        ))}
      </div>
      {recentPdfs.length > 0 && (
        <section className="recent-pdfs-section">
          <SectionHeading
            eyebrow={t("CONTINUE READING")}
            title={t("Latest PDFs")}
            action={t("Open Program")}
            onAction={() => onTab("files")}
          />
          <div className="recent-pdf-grid">
            {recentPdfs.slice(0, 4).map(pdf => (
              <button
                className="recent-pdf-card"
                key={pdf.id}
                onClick={() => onOpenPdf(pdf)}
              >
                <span className="recent-pdf-icon">
                  <FileText size={19} />
                </span>
                <span>
                  <strong>{pdf.name}</strong>
                  <small>{pdf.relativePath}</small>
                  <em>
                    {t("Opened ")}
                    {new Date(pdf.openedAt).toLocaleDateString(appLocale())}
                  </em>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </section>
      )}
      {favoritePdfs.length > 0 && (
        <section className="recent-pdfs-section quick-access-section">
          <SectionHeading
            eyebrow={t("QUICK ACCESS")}
            title={t("Favorite PDFs")}
            action={t("Open Program")}
            onAction={() => onTab("files")}
          />
          <div className="recent-pdf-grid">
            {favoritePdfs.map(pdf => (
              <button
                className="recent-pdf-card"
                key={pdf.id}
                onClick={() => onOpenPdf(pdf)}
              >
                <span className="recent-pdf-icon">
                  <Star size={19} fill="currentColor" />
                </span>
                <span>
                  <strong>{pdf.name}</strong>
                  <small>{pdf.relativePath}</small>
                  <em>{t("Favorite PDF")}</em>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="surface-card home-tools-card">
        <SectionHeading eyebrow={t("QUICK ACCESS")} title={t("Study tools")} />
        <div className="home-tools-grid">
          <button onClick={() => onTab("focus")}>
            <Target size={19} />
            <span>
              <strong>{t("Focus timer")}</strong>
              <small>{t("Start a focused session")}</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button onClick={() => onTab("notes")}>
            <FileText size={19} />
            <span>
              <strong>{t("Notes")}</strong>
              <small>
                {note
                  ? t("Continue your saved note")
                  : t("Write a personal note")}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button onClick={() => onTab("canvas")}>
            <Palette size={19} />
            <span>
              <strong>{t("Canvas")}</strong>
              <small>{t("Sketch and think visually")}</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button onClick={() => onTab("settings")}>
            <Settings size={19} />
            <span>
              <strong>{t("Settings")}</strong>
              <small>{t("Theme and workspace controls")}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      </section>
      <SectionHeading
        eyebrow={t("TODAY")}
        title={t("Your study pulse")}
        action={t("Open planner")}
        onAction={() => onTab("planner")}
      />
      <div className="pulse-schedule">
        <button
          className={
            activePlan
              ? "pulse-card live"
              : completedToday
                ? "pulse-card completed"
                : "pulse-card"
          }
          onClick={() => onTab("planner")}
        >
          <span className="stat-icon blue">
            {activePlan ? <Play size={18} /> : <CalendarDays size={18} />}
          </span>
          <div className="pulse-copy">
            {shownPlan ? (
              <>
                <small>
                  {activePlan
                    ? t("IN PROGRESS · ENDS IN")
                    : completedToday
                      ? t("TODAY · COMPLETED")
                      : t("NEXT SESSION · STARTS IN")}
                </small>
                <strong>
                  {activePlan
                    ? countdown(secondsToEnd)
                    : completedToday
                      ? t("Finished for today")
                      : countdown(secondsToStart)}
                </strong>
                <span>
                  {displayDate(shownPlan.date)} {t("· ")}
                  {shownPlan.start} {t("– ")}
                  {shownPlan.end} {t("· ")}
                  {shownPlan.title}
                </span>
              </>
            ) : (
              <>
                <small>{t("YOUR SCHEDULE")}</small>
                <strong>{t("No study session planned")}</strong>
                <span>{t("Add a session to see when your day starts.")}</span>
              </>
            )}
          </div>
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="home-columns">
        <section className="surface-card next-card">
          <SectionHeading
            title={t("Next up")}
            action={t("See all")}
            onAction={() => onTab("planner")}
          />
          {shownPlan ? (
            <div className="next-event">
              <div className="event-time">
                <strong>{shownPlan.start}</strong>
                <span>{shownPlan.end}</span>
              </div>
              <div className="event-line" />
              <div>
                <span className="tag">{t(shownPlan.kind)}</span>
                <h3>{shownPlan.title}</h3>
                <small className="schedule-remaining">
                  {planRemainingLabel(shownPlan, nowTime)}
                </small>
                <p>
                  {displayDate(shownPlan.date)} {t("· ")}
                  {shownPlan.subject}
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<CalendarDays size={20} />}
              title={t("Your day is open")}
              text={t("Add your first study block to see it here.")}
              action={t("Plan a session")}
              onAction={() => onTab("planner")}
            />
          )}
        </section>
        <section className="surface-card deadline-card">
          <SectionHeading
            title={t("On the horizon")}
            action={t("See all")}
            onAction={() => onTab("planner")}
          />
          {openDeadlines.length ? (
            openDeadlines.slice(0, 2).map(item => (
              <div className="deadline-row" key={item.id}>
                <span className="date-tile">
                  <strong>{new Date(item.date).getDate()}</strong>
                  <small>
                    {new Date(item.date).toLocaleString(appLocale(), {
                      month: "short",
                    })}
                  </small>
                </span>
                <div>
                  <span className="muted-label">{t(item.type)}</span>
                  <h3>{item.title}</h3>
                  <small className="schedule-remaining">
                    {deadlineRemainingLabel(item.date, nowTime)}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon={<Clock3 size={20} />}
              title={t("No upcoming deadlines")}
              text={t("Completed dates stay in your Planner checklist.")}
              action={t("Open planner")}
              onAction={() => onTab("planner")}
            />
          )}
        </section>
      </div>
      <section className="countdown-card" aria-label={t("BAC 2027 countdown")}>
        <div>
          <span className="countdown-eyebrow">{t("BACCALAUREATE 2027")}</span>
          <h2>{t("Days remaining")}</h2>
          <p>{t("Until 4 June 2027")}</p>
        </div>
        <div className="countdown-number">
          <strong>{daysRemaining}</strong>
          <span>{t("days")}</span>
        </div>
      </section>
    </div>
  );
}

const programSubjects: Array<{
  name: ProgramSubject;
  tone: string;
  icon: ReactNode;
}> = [
  { name: "Math", tone: "aqua", icon: <Sigma size={22} strokeWidth={2.2} /> },
  {
    name: "Physics",
    tone: "green",
    icon: <Atom size={22} strokeWidth={2.2} />,
  },
  { name: "SVT", tone: "orange", icon: <Leaf size={22} strokeWidth={2.2} /> },
  {
    name: "English",
    tone: "violet",
    icon: <Languages size={22} strokeWidth={2.2} />,
  },
  {
    name: "Philosophy",
    tone: "blue",
    icon: <Lightbulb size={22} strokeWidth={2.2} />,
  },
];

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

function PdfJsViewer({
  dataBase64,
  title,
  fileId,
  studentId,
  onClose,
  focusRemaining,
  onStartFocus,
}: {
  dataBase64: string;
  title: string;
  fileId: number;
  studentId: number;
  onClose: () => void;
  focusRemaining: number | null;
  onStartFocus: (minutes: number) => void;
}) {
  type PageState = {
    page: number;
    scrollLeft: number;
    scrollTop: number;
    zoom: number;
  };
  type Point = { x: number; y: number };
  type PinchState = Point & {
    distance: number;
    zoom: number;
    scrollLeft: number;
    scrollTop: number;
    contentX: number;
    contentY: number;
  };

  const pagesRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  const pinchStart = useRef<PinchState | null>(null);
  const panStart = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const zoomFrame = useRef<number | null>(null);
  const zoomRef = useRef(1);
  const savedState = useRef<PageState | null>(null);
  const restoredScroll = useRef(false);
  const renderingPages = useRef(new Map<number, number>());
  const renderedZooms = useRef(new Map<number, number>());
  const pageMeta = useRef(new Map<number, { width: number; height: number }>());
  const pagePromises = useRef(new Map<number, Promise<any>>());
  const renderTasks = useRef(new Map<number, any>());
  const requestVisibleRenders = useRef<() => void>(() => undefined);
  const metadataTimer = useRef<number | null>(null);
  const storageKey = studentStorageKey(studentId, `pdf-view-${fileId}`);
  if (savedState.current === null) {
    try {
      savedState.current = JSON.parse(
        localStorage.getItem(storageKey) || "null"
      );
    } catch {
      savedState.current = null;
    }
  }
  const isNarrowViewport =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 760px)").matches;
  const userZoomed = useRef(
    Boolean(savedState.current?.zoom) && !isNarrowViewport
  );
  const [pdfDocument, setPdfDocument] = useState<any>(null);
  const [zoom, setZoom] = useState(() =>
    clampPdfZoom(!isNarrowViewport ? savedState.current?.zoom || 1 : 1)
  );
  const [currentPage, setCurrentPage] = useState(() =>
    Math.max(1, savedState.current?.page || 1)
  );
  const [fitReady, setFitReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [focusPickerOpen, setFocusPickerOpen] = useState(false);
  const [pageInput, setPageInput] = useState("1");
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [pdfOnlyMode, setPdfOnlyMode] = useState(false);
  const toolbarTimer = useRef<number | null>(null);
  zoomRef.current = zoom;

  const updatePageLayout = (targetZoom: number) => {
    const container = pagesRef.current;
    if (!container) return;
    const styles = window.getComputedStyle(container);
    const horizontalPadding =
      (Number.parseFloat(styles.paddingLeft) || 0) +
      (Number.parseFloat(styles.paddingRight) || 0);
    const availableWidth = Math.max(
      240,
      container.clientWidth - horizontalPadding
    );
    const fallback = pageMeta.current.get(1);
    const shells = Array.from(
      container.querySelectorAll<HTMLElement>(".pdfjs-page-shell")
    );
    shells.forEach(shell => {
      const meta = pageMeta.current.get(Number(shell.dataset.pageNumber));
      const baseWidth =
        meta?.width || Number(shell.dataset.baseWidth) || fallback?.width;
      const baseHeight =
        meta?.height || Number(shell.dataset.baseHeight) || fallback?.height;
      if (!baseWidth || !baseHeight) return;
      shell.dataset.baseWidth = String(baseWidth);
      shell.dataset.baseHeight = String(baseHeight);
      shell.style.boxSizing = "border-box";
      shell.style.width = `${Math.ceil(Math.max(availableWidth, baseWidth * targetZoom))}px`;
      shell.style.height = `${Math.ceil(baseHeight * targetZoom)}px`;
      const canvas = shell.querySelector<HTMLCanvasElement>("canvas");
      if (canvas) {
        canvas.style.width = `${baseWidth * targetZoom}px`;
        canvas.style.height = `${baseHeight * targetZoom}px`;
      }
    });
  };

  const scheduleZoom = (value: number) => {
    zoomRef.current = clampPdfZoom(value);
    if (zoomFrame.current !== null) return;
    zoomFrame.current = window.requestAnimationFrame(() => {
      zoomFrame.current = null;
      setZoom(zoomRef.current);
    });
  };

  const applyZoomWithAnchor = (
    nextValue: number,
    anchorX: number,
    anchorY: number,
    contentX?: number,
    contentY?: number,
    startZoom = zoomRef.current,
    startScrollLeft = pagesRef.current?.scrollLeft || 0,
    startScrollTop = pagesRef.current?.scrollTop || 0
  ) => {
    const container = pagesRef.current;
    if (!container) return;
    const nextZoom = clampPdfZoom(nextValue);
    const currentZoom = zoomRef.current;
    if (nextZoom === currentZoom && contentX === undefined) return;
    const rect = container.getBoundingClientRect();
    const target =
      contentX === undefined || contentY === undefined
        ? scrollForZoom({
            scrollLeft: container.scrollLeft,
            scrollTop: container.scrollTop,
            viewportLeft: rect.left,
            viewportTop: rect.top,
            anchorX,
            anchorY,
            startZoom: currentZoom,
            nextZoom,
          })
        : scrollForContentAnchor({
            anchorContentX: contentX,
            anchorContentY: contentY,
            viewportLeft: rect.left,
            viewportTop: rect.top,
            anchorX,
            anchorY,
            startZoom,
            nextZoom,
          });
    userZoomed.current = true;
    zoomRef.current = nextZoom;
    updatePageLayout(nextZoom);
    scheduleZoom(nextZoom);
    window.requestAnimationFrame(() => {
      const current = pagesRef.current;
      if (!current) return;
      current.scrollLeft = Math.max(0, target.scrollLeft);
      current.scrollTop = Math.max(0, target.scrollTop);
    });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setPdfDocument(null);
    setFitReady(false);
    restoredScroll.current = false;
    renderedZooms.current.clear();
    renderingPages.current.clear();
    pageMeta.current.clear();
    pagePromises.current.clear();
    const binary = atob(dataBase64);
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const loadingTask = pdfjsLib.getDocument({ data: bytes });
    loadingTask.promise
      .then(pdf => {
        if (active) {
          setPdfDocument(pdf);
          setCurrentPage(Math.max(1, savedState.current?.page || 1));
          setLoading(false);
        }
      })
      .catch(reason => {
        if (active) {
          setError(
            t(
              reason instanceof Error
                ? reason.message
                : "PDF could not be opened"
            )
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
      void loadingTask.destroy();
    };
  }, [dataBase64]);

  useEffect(() => {
    if (!pdfDocument || !pagesRef.current) return;
    let active = true;
    const fitToDevice = async () => {
      const firstPage = await pdfDocument.getPage(1);
      if (!active || !pagesRef.current) return;
      if (savedState.current?.zoom && !window.matchMedia("(max-width: 760px)").matches) {
        userZoomed.current = true;
        setZoom(clampPdfZoom(savedState.current.zoom));
      } else if (!userZoomed.current) {
        const naturalViewport = firstPage.getViewport({ scale: 1 });
        setZoom(
          fitPdfZoom(naturalViewport.width, pagesRef.current.clientWidth)
        );
      }
      setFitReady(true);
    };
    void fitToDevice().catch(reason => {
      if (active)
        setError(
          t(
            reason instanceof Error
              ? reason.message
              : "PDF could not be measured"
          )
        );
    });
    const handleResize = () => {
      if (!userZoomed.current) void fitToDevice();
      else updatePageLayout(zoomRef.current);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      active = false;
      window.removeEventListener("resize", handleResize);
    };
  }, [pdfDocument]);

  useEffect(() => {
    if (!pdfDocument || !pagesRef.current || !fitReady) return;
    let active = true;
    const container = pagesRef.current;
    container.replaceChildren();
    for (
      let pageNumber = 1;
      pageNumber <= pdfDocument.numPages;
      pageNumber += 1
    ) {
      const pageShell = window.document.createElement("div");
      pageShell.className = "pdfjs-page-shell";
      pageShell.dataset.pageNumber = String(pageNumber);
      const canvas = window.document.createElement("canvas");
      canvas.className = "pdfjs-page";
      canvas.setAttribute("aria-label", `${title}, page ${pageNumber}`);
      pageShell.appendChild(canvas);
      container.appendChild(pageShell);
    }

    const setPageMeta = (pageNumber: number, page: any) => {
      const viewport = page.getViewport({ scale: 1 });
      pageMeta.current.set(pageNumber, {
        width: viewport.width,
        height: viewport.height,
      });
      const shell = container.children[pageNumber - 1] as
        | HTMLElement
        | undefined;
      if (shell) {
        shell.dataset.baseWidth = String(viewport.width);
        shell.dataset.baseHeight = String(viewport.height);
      }
      updatePageLayout(zoomRef.current);
      return viewport;
    };
    const getPage = (pageNumber: number) => {
      const cached = pagePromises.current.get(pageNumber);
      if (cached) return cached;
      const promise = pdfDocument.getPage(pageNumber).then((page: any) => {
        setPageMeta(pageNumber, page);
        return page;
      });
      pagePromises.current.set(pageNumber, promise);
      return promise;
    };
    const restoreScroll = () => {
      if (restoredScroll.current || !savedState.current) return;
      updatePageLayout(zoomRef.current);
      const maxLeft = Math.max(
        0,
        container.scrollWidth - container.clientWidth
      );
      const maxTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      container.scrollLeft = Math.min(
        maxLeft,
        Math.max(0, savedState.current.scrollLeft)
      );
      container.scrollTop = Math.min(
        maxTop,
        Math.max(0, savedState.current.scrollTop)
      );
      restoredScroll.current = true;
    };
    const renderPage = async (pageNumber: number, targetZoom: number) => {
      const normalizedZoom = clampPdfZoom(targetZoom);
      const shell = container.children[pageNumber - 1] as
        | HTMLElement
        | undefined;
      if (!shell) return;
      const finishedZoom = renderedZooms.current.get(pageNumber);
      if (
        finishedZoom !== undefined &&
        Math.abs(finishedZoom - normalizedZoom) < 0.004
      )
        return;
      const activeRender = renderingPages.current.get(pageNumber);
      if (activeRender !== undefined) return;
      renderingPages.current.set(pageNumber, normalizedZoom);
      try {
        const page = await getPage(pageNumber);
        if (!active) return;
        const viewport = page.getViewport({ scale: normalizedZoom });
        const pixelRatio = Math.min(
          Math.max(window.devicePixelRatio || 1, 1),
          2.5
        );
        const renderViewport = page.getViewport({
          scale: normalizedZoom * pixelRatio,
        });
        const nextCanvas = window.document.createElement("canvas");
        nextCanvas.className = "pdfjs-page";
        nextCanvas.setAttribute("aria-label", `${title}, page ${pageNumber}`);
        nextCanvas.width = Math.ceil(renderViewport.width);
        nextCanvas.height = Math.ceil(renderViewport.height);
        nextCanvas.style.width = `${viewport.width}px`;
        nextCanvas.style.height = `${viewport.height}px`;
        const context = nextCanvas.getContext("2d", { alpha: false });
        if (!context)
          throw new Error(
            t(`Could not create a canvas for page ${pageNumber}`)
          );
        const renderTask = page.render({
          canvasContext: context,
          viewport: renderViewport,
        });
        renderTasks.current.set(pageNumber, renderTask);
        await renderTask.promise;
        if (!active || Math.abs(zoomRef.current - normalizedZoom) > 0.04)
          return;
        shell.replaceChildren(nextCanvas);
        renderedZooms.current.set(pageNumber, normalizedZoom);
        updatePageLayout(zoomRef.current);
      } finally {
        renderingPages.current.delete(pageNumber);
        renderTasks.current.delete(pageNumber);
        if (active && Math.abs(zoomRef.current - normalizedZoom) > 0.04)
          window.setTimeout(() => requestVisibleRenders.current(), 0);
      }
    };
    const renderVisiblePages = () => {
      const viewportRect = container.getBoundingClientRect();
      let firstVisible = Number.POSITIVE_INFINITY;
      let lastVisible = 0;
      Array.from(container.children).forEach((child, index) => {
        const rect = (child as HTMLElement).getBoundingClientRect();
        if (
          rect.bottom >= viewportRect.top &&
          rect.top <= viewportRect.bottom
        ) {
          firstVisible = Math.min(firstVisible, index + 1);
          lastVisible = Math.max(lastVisible, index + 1);
        }
      });
      if (!Number.isFinite(firstVisible))
        firstVisible = Math.max(1, currentPage);
      if (!lastVisible) lastVisible = firstVisible;
      const targets = new Set(
        getPdfRenderWindow(pdfDocument.numPages, firstVisible, lastVisible, 2)
      );
      Array.from(container.children).forEach((child, index) => {
        if (
          !targets.has(index + 1) &&
          (child as HTMLElement).querySelector("canvas")
        ) {
          (child as HTMLElement).replaceChildren();
          renderedZooms.current.delete(index + 1);
        }
      });
      targets.forEach(pageNumber => {
        void renderPage(pageNumber, zoomRef.current).catch(reason => {
          if (active)
            setError(
              t(
                reason instanceof Error
                  ? reason.message
                  : "PDF page could not be rendered"
              )
            );
        });
      });
    };
    requestVisibleRenders.current = renderVisiblePages;
    const observer = new IntersectionObserver(
      entries => {
        entries
          .filter(entry => entry.isIntersecting)
          .forEach(entry => {
            const pageNumber = Number(
              (entry.target as HTMLElement).dataset.pageNumber
            );
            void renderPage(pageNumber, zoomRef.current).catch(reason => {
              if (active)
                setError(
                  t(
                    reason instanceof Error
                      ? reason.message
                      : "PDF page could not be rendered"
                  )
                );
            });
          });
      },
      { root: container, rootMargin: "900px 0px" }
    );
    Array.from(container.children).forEach(child => observer.observe(child));

    const initialize = async () => {
      await getPage(1);
      updatePageLayout(zoomRef.current);
      const initialPages = new Set<number>();
      for (
        let pageNumber = 1;
        pageNumber <= Math.min(pdfDocument.numPages, 2);
        pageNumber += 1
      )
        initialPages.add(pageNumber);
      if (savedState.current?.page)
        initialPages.add(
          Math.min(pdfDocument.numPages, Math.max(1, savedState.current.page))
        );
      await Promise.all(
        Array.from(initialPages).map(pageNumber =>
          renderPage(pageNumber, zoomRef.current)
        )
      );
      if (!savedState.current) {
        const initialScroll = initialPdfScroll();
        container.scrollLeft = initialScroll.scrollLeft;
        container.scrollTop = initialScroll.scrollTop;
        restoredScroll.current = true;
      }
      restoreScroll();
      renderVisiblePages();
    };
    void initialize().catch(reason => {
      if (active)
        setError(
          t(
            reason instanceof Error
              ? reason.message
              : "PDF page could not be rendered"
          )
        );
    });

    let metadataCursor = 1;
    const loadMetadataChunk = async () => {
      if (!active || !savedState.current) return;
      const end = Math.min(pdfDocument.numPages, metadataCursor + 7);
      const numbers = Array.from(
        { length: end - metadataCursor + 1 },
        (_, index) => metadataCursor + index
      );
      metadataCursor = end + 1;
      await Promise.all(numbers.map(pageNumber => getPage(pageNumber)));
      updatePageLayout(zoomRef.current);
      if (metadataCursor <= pdfDocument.numPages)
        metadataTimer.current = window.setTimeout(
          () => void loadMetadataChunk(),
          0
        );
      else {
        restoreScroll();
        renderVisiblePages();
      }
    };
    if (savedState.current)
      metadataTimer.current = window.setTimeout(
        () => void loadMetadataChunk(),
        0
      );

    return () => {
      active = false;
      observer.disconnect();
      requestVisibleRenders.current = () => undefined;
      if (metadataTimer.current !== null)
        window.clearTimeout(metadataTimer.current);
      renderTasks.current.forEach(task => {
        try {
          task.cancel();
        } catch {
          /* best effort */
        }
      });
      renderTasks.current.clear();
    };
  }, [pdfDocument, fitReady, title]);

  useEffect(() => {
    if (!pdfDocument || !fitReady) return;
    updatePageLayout(zoom);
    const frame = window.requestAnimationFrame(() =>
      requestVisibleRenders.current()
    );
    return () => window.cancelAnimationFrame(frame);
  }, [pdfDocument, fitReady, zoom]);

  useEffect(() => {
    const container = pagesRef.current;
    if (!container) return;
    let renderFrame: number | null = null;
    const persist = () => {
      if (savedState.current && !restoredScroll.current) return;
      const shells = Array.from(
        container.querySelectorAll<HTMLElement>(".pdfjs-page-shell")
      );
      const containerRect = container.getBoundingClientRect();
      const current = shells.findIndex(
        shell => shell.getBoundingClientRect().bottom > containerRect.top + 8
      );
      const page = Math.max(1, current + 1);
      setCurrentPage(previous => (previous === page ? previous : page));
      setPageInput(String(page));
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          page,
          scrollLeft: container.scrollLeft,
          scrollTop: container.scrollTop,
          zoom: zoomRef.current,
        })
      );
      if (renderFrame === null) {
        renderFrame = window.requestAnimationFrame(() => {
          renderFrame = null;
          requestVisibleRenders.current();
        });
      }
    };
    container.addEventListener("scroll", persist, { passive: true });
    return () => {
      persist();
      container.removeEventListener("scroll", persist);
      if (renderFrame !== null) window.cancelAnimationFrame(renderFrame);
      if (zoomFrame.current !== null)
        window.cancelAnimationFrame(zoomFrame.current);
    };
  }, [storageKey, pdfDocument]);

  const pointerCenter = () => {
    const points = Array.from(pointers.current.values());
    if (points.length < 2) return null;
    return {
      x: (points[0].x + points[1].x) / 2,
      y: (points[0].y + points[1].y) / 2,
    };
  };
  const pointerDistance = () => {
    const points = Array.from(pointers.current.values());
    if (points.length < 2) return 0;
    return Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
  };
  const startPinch = () => {
    const container = pagesRef.current;
    const center = pointerCenter();
    const distance = pointerDistance();
    if (!container || !center || distance <= 0) return;
    const rect = container.getBoundingClientRect();
    pinchStart.current = {
      ...center,
      distance,
      zoom: zoomRef.current,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
      contentX: container.scrollLeft + center.x - rect.left,
      contentY: container.scrollTop + center.y - rect.top,
    };
    panStart.current = null;
  };
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.pointerType === "touch") {
      const now = performance.now();
      const previousTap = lastTap.current;
      if (
        previousTap &&
        now - previousTap.time < 320 &&
        Math.hypot(
          event.clientX - previousTap.x,
          event.clientY - previousTap.y
        ) < 28
      ) {
        event.preventDefault();
        const nextZoom =
          zoomRef.current < 1.25 ? clampPdfZoom(zoomRef.current * 2) : 1;
        applyZoomWithAnchor(nextZoom, event.clientX, event.clientY);
        lastTap.current = null;
      } else {
        lastTap.current = { time: now, x: event.clientX, y: event.clientY };
      }
    }
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size >= 2) {
      userZoomed.current = true;
      startPinch();
    } else if (pagesRef.current)
      panStart.current = {
        x: event.clientX,
        y: event.clientY,
        left: pagesRef.current.scrollLeft,
        top: pagesRef.current.scrollTop,
      };
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const container = pagesRef.current;
    if (!container) return;
    if (pinchStart.current && pointers.current.size >= 2) {
      event.preventDefault();
      const center = pointerCenter();
      const distance = pointerDistance();
      if (!center || distance <= 0) return;
      const nextZoom = zoomForPinch(
        pinchStart.current.zoom,
        pinchStart.current.distance,
        distance
      );
      applyZoomWithAnchor(
        nextZoom,
        center.x,
        center.y,
        pinchStart.current.contentX,
        pinchStart.current.contentY,
        pinchStart.current.zoom,
        pinchStart.current.scrollLeft,
        pinchStart.current.scrollTop
      );
      return;
    }
    if (panStart.current) {
      event.preventDefault();
      container.scrollLeft =
        panStart.current.left - (event.clientX - panStart.current.x);
      container.scrollTop =
        panStart.current.top - (event.clientY - panStart.current.y);
    }
  };
  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 1) {
      const remaining = Array.from(pointers.current.values())[0];
      const container = pagesRef.current;
      if (container && remaining)
        panStart.current = {
          x: remaining.x,
          y: remaining.y,
          left: container.scrollLeft,
          top: container.scrollTop,
        };
    } else if (!pointers.current.size) panStart.current = null;
  };
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    applyZoomWithAnchor(
      zoomForWheel(zoomRef.current, event.deltaY),
      event.clientX,
      event.clientY
    );
  };
  const zoomFromCenter = (direction: -1 | 1) => {
    const container = pagesRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    applyZoomWithAnchor(
      clampPdfZoom(zoomRef.current + direction * 0.1),
      rect.left + rect.width / 2,
      rect.top + rect.height / 2
    );
  };
  const goToPage = (page: number) => {
    if (!pdfDocument || !pagesRef.current) return;
    const nextPage = Math.min(pdfDocument.numPages, Math.max(1, Math.round(page)));
    const shell = pagesRef.current.querySelector<HTMLElement>(`[data-page-number="${nextPage}"]`);
    if (shell) pagesRef.current.scrollTo({ top: Math.max(0, shell.offsetTop - 18), behavior: "smooth" });
    setCurrentPage(nextPage);
    setPageInput(String(nextPage));
    requestVisibleRenders.current();
  };
  const fitToWidth = async () => {
    if (!pdfDocument || !pagesRef.current) return;
    const firstPage = await pdfDocument.getPage(1);
    const naturalViewport = firstPage.getViewport({ scale: 1 });
    const nextZoom = fitPdfZoom(naturalViewport.width, pagesRef.current.clientWidth);
    userZoomed.current = false;
    zoomRef.current = nextZoom;
    setZoom(nextZoom);
    updatePageLayout(nextZoom);
    requestVisibleRenders.current();
  };
  const showReaderToolbar = () => {
    if (pdfOnlyMode) return;
    setToolbarVisible(true);
    if (toolbarTimer.current !== null) window.clearTimeout(toolbarTimer.current);
    toolbarTimer.current = window.setTimeout(() => setToolbarVisible(false), 2200);
  };

  useEffect(() => {
    showReaderToolbar();
    return () => {
      if (toolbarTimer.current !== null) window.clearTimeout(toolbarTimer.current);
    };
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setPdfOnlyMode(false);
        showReaderToolbar();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setPdfOnlyMode(false);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [pdfOnlyMode]);

  const enterPdfOnlyMode = async () => {
    setPdfOnlyMode(true);
    if (readerRef.current?.requestFullscreen) {
      try {
        await readerRef.current.requestFullscreen();
      } catch {
        // The fixed-position fallback still provides a PDF-only view.
      }
    }
  };

  useEffect(() => {
    if (window.matchMedia("(max-width: 760px)").matches) void enterPdfOnlyMode();
  }, [dataBase64]);

  if (loading)
    return (
      <div className="viewer-placeholder">
        <Loader2 className="spin" size={32} />
        <p>{t("Rendering PDF…")}</p>
      </div>
    );
  if (error)
    return (
      <div className="viewer-placeholder">
        <AlertCircle size={32} />
        <p>{error}</p>
      </div>
    );
  return (
    <div className={`pdfjs-reader${pdfOnlyMode ? " pdf-only-mode" : ""}`} ref={readerRef}>
      <div className={`pdfjs-toolbar${toolbarVisible && !pdfOnlyMode ? "" : " is-hidden"}`} onPointerEnter={showReaderToolbar}>
        <button
          className="pdf-back-button"
          onClick={onClose}
          aria-label={t("Back and close PDF")}
        >
          <ArrowLeft size={16} />
          <span>{t("Back")}</span>
        </button>
        <span className="pdfjs-title">
          <FileText size={16} />
          <strong>{title}</strong>
          <small>
            {currentPage} {t("of ")}
            {pdfDocument?.numPages ?? 0}
          </small>
        </span>
        <div className="pdfjs-toolbar-actions">
          <button
            type="button"
            className={
              focusRemaining !== null && focusRemaining > 0
                ? "pdf-focus-timer"
                : "pdf-focus-start"
            }
            onClick={() => setFocusPickerOpen(true)}
            title={t("Choose a focus duration")}
            aria-label={
              focusRemaining !== null && focusRemaining > 0
                ? t(
                    `Change focus duration, ${countdown(focusRemaining)} remaining`
                  )
                : t("Choose a focus duration")
            }
          >
            <Target size={15} />
            {focusRemaining !== null && focusRemaining > 0 ? (
              <strong>{countdown(focusRemaining)}</strong>
            ) : (
              <span>{t("Focus")}</span>
            )}
          </button>
          <button
            type="button"
            className="secondary-button pdf-reader-icon-control"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label={t("Previous page")}
          >
            <ArrowLeft size={15} />
          </button>
          <form className="pdfjs-page-control" onSubmit={event => { event.preventDefault(); goToPage(Number(pageInput)); }}>
            <input aria-label={t("Page number")} inputMode="numeric" value={pageInput} onChange={event => setPageInput(event.target.value.replace(/[^0-9]/g, ""))} />
            <span>{t("of ")}{pdfDocument?.numPages ?? 0}</span>
          </form>
          <button
            type="button"
            className="secondary-button pdf-reader-icon-control"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= (pdfDocument?.numPages ?? 0)}
            aria-label={t("Next page")}
          >
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            className="secondary-button pdf-reader-fit-control"
            onClick={() => void fitToWidth()}
            aria-label={t("Fit PDF to width")}
          >
            {t("Fit")}
          </button>
          <button
            className="secondary-button"
            onClick={() => zoomFromCenter(-1)}
            aria-label={t("Zoom out")}
          >
            {t("−")}
          </button>
          <strong>
            {Math.round(zoom * 100)}
            {t("%")}
          </strong>
          <button
            className="secondary-button"
            onClick={() => zoomFromCenter(1)}
            aria-label={t("Zoom in")}
          >
            {t("+")}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={t("Close PDF viewer")}
          >
            <X size={18} />
          </button>
        </div>
      </div>
      <div
        ref={pagesRef}
        className={userZoomed.current ? "pdfjs-pages is-zoomed" : "pdfjs-pages"}
        onPointerDown={event => { showReaderToolbar(); handlePointerDown(event); }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
        onDoubleClick={() => void enterPdfOnlyMode()}
      />
      {focusPickerOpen && (
        <PdfFocusDurationPicker
          onClose={() => setFocusPickerOpen(false)}
          onStartFocus={onStartFocus}
        />
      )}
    </div>
  );
}

function PdfFocusDurationPicker({
  onClose,
  onStartFocus,
}: {
  onClose: () => void;
  onStartFocus: (minutes: number) => void;
}) {
  const presets = [5, 10, 20, 30, 45, 60];
  const [customMinutes, setCustomMinutes] = useState("25");
  const parsedMinutes = Number(customMinutes);
  const canStartCustom =
    /^\d+$/.test(customMinutes) &&
    Number.isInteger(parsedMinutes) &&
    parsedMinutes >= 1 &&
    parsedMinutes <= 720;
  const start = (minutes: number) => {
    onStartFocus(minutes);
    onClose();
  };
  return (
    <div className="pdf-focus-picker-backdrop" onClick={onClose}>
      <section
        className="pdf-focus-picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-focus-picker-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="pdf-focus-picker-header">
          <span className="eyebrow">{t("Focus session")}</span>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label={t("Close duration choices")}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="pdf-focus-picker-title">{t("Choose a focus duration")}</h2>
        <p>{t("Pick a quick session or enter your own number of minutes.")}</p>
        <div className="pdf-focus-options">
          {presets.map(minutes => (
            <button
              className="pdf-focus-option"
              key={minutes}
              type="button"
              onClick={() => start(minutes)}
              aria-label={t(`Start a ${minutes}-minute focus session`)}
            >
              <strong>{minutes}</strong>
              <span>{t("min")}</span>
            </button>
          ))}
        </div>
        <form
          className="pdf-focus-custom"
          onSubmit={event => {
            event.preventDefault();
            if (canStartCustom) start(parsedMinutes);
          }}
        >
          <label htmlFor="pdf-focus-custom-minutes">
            {t("Custom minutes")}
          </label>
          <div className="pdf-focus-custom-row">
            <input
              id="pdf-focus-custom-minutes"
              type="number"
              min="1"
              max="720"
              step="1"
              inputMode="numeric"
              value={customMinutes}
              onChange={event => setCustomMinutes(event.target.value)}
            />
            <button
              className="primary-button"
              type="submit"
              disabled={!canStartCustom}
            >
              {t("Start custom")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

type ProgramFolderNode = {
  name: string;
  path: string;
  children: ProgramFolderNode[];
  files: ProgramCatalogFile[];
};

function buildProgramFolderTree(files: ProgramCatalogFile[]): ProgramFolderNode {
  const root: ProgramFolderNode = { name: "", path: "", children: [], files: [] };
  for (const file of files) {
    const parts = file.relativePath.split("/").filter(Boolean);
    const folderParts = parts.slice(0, -1);
    let node = root;
    folderParts.forEach((name, index) => {
      const folderPath = folderParts.slice(0, index + 1).join("/");
      let child = node.children.find(item => item.name === name);
      if (!child) {
        child = { name, path: folderPath, children: [], files: [] };
        node.children.push(child);
      }
      node = child;
    });
    node.files.push(file);
  }
  return root;
}

function findProgramFolder(root: ProgramFolderNode, folderPath: string): ProgramFolderNode {
  if (!folderPath) return root;
  return folderPath.split("/").reduce(
    (node, name) => node.children.find(child => child.name === name) ?? node,
    root,
  );
}

function countProgramFolderFiles(node: ProgramFolderNode): number {
  return node.files.length + node.children.reduce((sum, child) => sum + countProgramFolderFiles(child), 0);
}

function ProgramFolderTree({
  files,
  folderPath,
  onFolderPathChange,
  onOpenPdf,
  onToggleFavorite,
  favoriteIds,
}: {
  files: ProgramCatalogFile[];
  folderPath: string;
  onFolderPathChange: (path: string) => void;
  onOpenPdf: (file: ProgramCatalogFile) => void;
  onToggleFavorite: (file: ProgramCatalogFile) => void;
  favoriteIds: number[];
}) {
  const tree = useMemo(() => buildProgramFolderTree(files), [files]);
  const activeFolder = findProgramFolder(tree, folderPath);

  return (
    <div className="program-folder-browser">
      {activeFolder.children.length > 0 && (
        <div className="program-folder-list">
          {activeFolder.children.map(folder => (
            <button
              className="program-folder-card"
              type="button"
              key={folder.path}
              onClick={() => onFolderPathChange(folder.path)}
              aria-label={`${folder.name}, ${countProgramFolderFiles(folder)} ${t("file")}`}
            >
              <FolderOpen size={18} />
              <span>
                <strong>{folder.name}</strong>
                <small>
                  {countProgramFolderFiles(folder)} {t("file")}
                  {countProgramFolderFiles(folder) === 1 ? t("") : t("s")}
                </small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      )}
      {activeFolder.files.length > 0 && (
        <div className="program-file-list">
          {activeFolder.files.map(file => {
            const isPdf = file.mimeType === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
            if (!isPdf) {
              return (
                <a className="program-file-row" href={file.url} target="_blank" rel="noreferrer" key={file.id}>
                  <span className="program-file-icon"><FileText size={20} /></span>
                  <span><strong>{file.name}</strong><small>{file.relativePath} {t("· ")}{formatBytes(file.size)}</small></span>
                  <span className="program-file-actions"><Download size={17} /><ExternalLink size={16} /></span>
                </a>
              );
            }
            return (
              <button
                className="program-file-row"
                type="button"
                onClick={() => onOpenPdf(file)}
                key={file.id}
              >
                <span className="program-file-icon"><FileText size={20} /></span>
                <span><strong>{file.name}</strong><small>{file.relativePath} {t("· ")}{formatBytes(file.size)} {t("· Read in app")}</small></span>
                <span className="program-file-actions">
                  <span
                    className="pdf-favorite-toggle"
                    role="button"
                    tabIndex={0}
                    aria-label={favoriteIds.includes(file.id) ? t("Remove PDF favorite") : t("Favorite PDF")}
                    onClick={event => { event.stopPropagation(); onToggleFavorite(file); }}
                    onKeyDown={event => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        onToggleFavorite(file);
                      }
                    }}
                  >
                    <Star size={17} fill={favoriteIds.includes(file.id) ? "currentColor" : "none"} />
                  </span>
                  <FileText size={17} />
                </span>
              </button>
            );
          })}
        </div>
      )}
      {!activeFolder.children.length && !activeFolder.files.length && (
        <p className="program-folder-empty">{t("This folder is empty.")}</p>
      )}
    </div>
  );
}

function ProgramScreen({
  studentId,
  initialSubject,
  requestedPdf,
  onOpenPdf,
  onToggleFavorite,
  favoriteIds,
  onClearRequest,
  focusRemaining,
  onStartFocus,
  folderPath,
  onFolderPathChange,
  onBackToSubjects,
  onSubjectChange,
  onClosePdf,
}: {
  studentId: number;
  initialSubject?: string | null;
  requestedPdf: RecentProgramPdf | null;
  folderPath: string;
  onFolderPathChange: (path: string) => void;
  onBackToSubjects: () => void;
  onSubjectChange: (subject: string | null) => void;
  onOpenPdf: (file: ProgramCatalogFile) => void;
  onToggleFavorite: (file: ProgramCatalogFile) => void;
  favoriteIds: number[];
  onClearRequest: () => void;
  onClosePdf: () => void;
  focusRemaining: number | null;
  onStartFocus: (minutes: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(
    initialSubject || null
  );
  const [pdfFile, setPdfFile] = useState<{
    id: number;
    name: string;
    relativePath: string;
    url: string;
  } | null>(null);
  const categoryStorageKey = studentStorageKey(studentId, "program-category");
  const [category, setCategory] = useState<ProgramCategory>(() => {
    const saved = localStorage.getItem(categoryStorageKey) || "SM";
    return isProgramCategory(saved) ? saved : "SM";
  });
  const catalogInput = useMemo(() => ({ category }), [category]);
  const catalog = trpc.program.catalog.useQuery(catalogInput, {
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const pdfInput = useMemo(() => ({ id: pdfFile?.id ?? 0 }), [pdfFile?.id]);
  const pdfData = trpc.program.file.useQuery(pdfInput, {
    enabled: Boolean(pdfFile),
    retry: 1,
  });
  const closePdf = () => {
    onClosePdf();
  };
  useEffect(() => {
    setSelected(initialSubject || null);
  }, [initialSubject]);
  useEffect(() => {
    localStorage.setItem(categoryStorageKey, category);
    setSelected(null);
  }, [category, categoryStorageKey]);
  useEffect(() => {
    setPdfFile(requestedPdf);
  }, [requestedPdf]);
  const subject = programSubjects.find(item => item.name === selected);
  const files =
    subject && catalog.data ? catalog.data.subjects[subject.name] : [];
  return (
    <div className="screen program-screen">
      <SectionHeading eyebrow={t("BAC 2027")} title={t("Program")} />
      <div className="program-category-bar" aria-label={t("Study category")}>
        <div>
          <span>{t("Your category")}</span>
          <strong>{category}</strong>
        </div>
        <div className="program-category-tabs">
          {PROGRAM_CATEGORIES.map(item => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <p className="program-intro">
        {t("Choose a subject to open the latest materials published for ")}
        {category}
        {t(". Categories stay completely separate.")}
      </p>
      {catalog.isLoading ? (
        <section className="surface-card program-loading">
          <Loader2 className="spin" size={22} />
          <strong>{t("Syncing your program…")}</strong>
          <span>
            {t("Checking the latest ")}
            {category} {t("release.")}
          </span>
        </section>
      ) : catalog.isError ? (
        <section className="surface-card program-error">
          <AlertCircle size={22} />
          <div>
            <strong>{t("Program could not sync")}</strong>
            <span>{errorText(catalog.error.message)}</span>
          </div>
          <button
            className="secondary-button"
            onClick={() => catalog.refetch()}
          >
            {t("Try again")}
          </button>
        </section>
      ) : subject ? (
        <section className="surface-card subject-detail program-detail">
          <button
            className="text-button"
            onClick={() => { setSelected(null); onSubjectChange(null); }}
          >
            {t("← All subjects")}
          </button>
          <div className="program-subject-title">
            <div className={`subject-emblem ${subject.tone}`}>
              {subject.icon}
            </div>
            <div>
              <span className="category-chip">{category}</span>
              <h2>{subject.name}</h2>
              <p>
                {files.length} {t("published file")}
                {files.length === 1 ? t("") : t("s")}
              </p>
            </div>
          </div>
          <div className="program-folder-breadcrumb" aria-label={t("Folder location")}>
            <button className="breadcrumb-link" type="button" onClick={onBackToSubjects}>{t("Home")}</button>
            <span aria-hidden="true">›</span>
            <button className="breadcrumb-link" type="button" onClick={() => onFolderPathChange("")}>{subject.name}</button>
            {folderPath.split("/").filter(Boolean).map((part, index, parts) => {
              const path = parts.slice(0, index + 1).join("/");
              return <span className="breadcrumb-segment" key={path}><span aria-hidden="true">›</span><button className="breadcrumb-link" type="button" onClick={() => onFolderPathChange(path)}>{part}</button></span>;
            })}
          </div>
          <ProgramFolderTree
            files={files}
            folderPath={folderPath}
            onFolderPathChange={onFolderPathChange}
            onOpenPdf={file => {
              onOpenPdf(file);
              setPdfFile({ id: file.id, name: file.name, relativePath: file.relativePath, url: file.url });
            }}
            onToggleFavorite={onToggleFavorite}
            favoriteIds={favoriteIds}
          />
          {catalog.data?.updatedAtMs && (
            <p className="program-updated">
              {t("Last synchronized ")}
              {new Date(catalog.data.updatedAtMs).toLocaleString(appLocale())}
            </p>
          )}
        </section>
      ) : (
        <div className="subject-grid">
          {programSubjects.map(item => {
            const count = catalog.data?.subjects[item.name].length ?? 0;
            return (
              <button
                key={item.name}
                className="subject-card"
                onClick={() => { setSelected(item.name); onSubjectChange(item.name); }}
              >
                <span className={`subject-emblem ${item.tone}`}>
                  {item.icon}
                </span>
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {count
                      ? t(
                          `${count} file${count === 1 ? "" : "s"} · synchronized`
                        )
                      : t("No published files yet")}
                  </small>
                </span>
                <ChevronRight size={17} />
              </button>
            );
          })}
        </div>
      )}
      {pdfFile && createPortal(
        <div className="viewer-backdrop" onClick={closePdf}>
          <div
            className="file-viewer program-pdf-viewer"
            onClick={event => event.stopPropagation()}
          >
            <div className="viewer-head">
              <div>
                <strong>{pdfFile.name}</strong>
                <small className="viewer-path">{pdfFile.relativePath}</small>
              </div>
              <button
                className="icon-button"
                onClick={closePdf}
                aria-label={t("Close PDF reader")}
              >
                <X size={18} />
              </button>
            </div>
            {pdfData.isLoading ? (
              <div className="viewer-placeholder">
                <Loader2 className="spin" size={32} />
                <p>{t("Loading PDF data…")}</p>
              </div>
            ) : pdfData.isError ? (
              <div className="viewer-placeholder">
                <AlertCircle size={32} />
                <p>{errorText(pdfData.error.message)}</p>
                <a href={pdfFile.url} target="_blank" rel="noreferrer">
                  {t("Open PDF separately")}
                </a>
              </div>
            ) : pdfData.data ? (
              <PdfJsViewer
                dataBase64={pdfData.data.dataBase64}
                title={pdfFile.name}
                fileId={pdfFile.id}
                studentId={studentId}
                onClose={closePdf}
                focusRemaining={focusRemaining}
                onStartFocus={onStartFocus}
              />
            ) : null}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="secondary-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

function PlannerScreen({
  plans,
  setPlans,
  tasks,
  setTasks,
  deadlines,
  setDeadlines,
}: {
  plans: Plan[];
  setPlans: (items: Plan[]) => void;
  tasks: Task[];
  setTasks: (items: Task[]) => void;
  deadlines: Deadline[];
  setDeadlines: (items: Deadline[]) => void;
}) {
  return (
    <>
      <PlannerScheduleScreen plans={plans} setPlans={setPlans} />
      <TasksScreen
        tasks={tasks}
        setTasks={setTasks}
        deadlines={deadlines}
        setDeadlines={setDeadlines}
      />
    </>
  );
}

function PlannerScheduleScreen({
  plans,
  setPlans,
}: {
  plans: Plan[];
  setPlans: (items: Plan[]) => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [form, setForm] = useState({
    title: "",
    subject: "",
    date: dateKey(),
    start: "",
    end: "",
    kind: "Deep work",
  });
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.date || !form.start || !form.end)
      return toast.error(t("Add a date, title, and time first"));
    if (planDateTime(form as Plan, true) <= planDateTime(form as Plan))
      return toast.error(t("End time must be after start time"));
    setPlans([{ ...form, id: id() }, ...plans]);
    setForm({
      title: "",
      subject: "",
      date: dateKey(),
      start: "",
      end: "",
      kind: "Deep work",
    });
    toast.success(t("Study block added"));
  };
  const orderedPlans = [...plans].sort(
    (a, b) => planDateTime(a) - planDateTime(b)
  );
  const today = new Date();
  return (
    <div className="screen">
      <SectionHeading
        eyebrow={t("YOUR DAY")}
        title={t("Planner")}
        action={t("Today")}
      />
      <div className="date-strip">
        <span>
          {today
            .toLocaleDateString(appLocale(), { weekday: "short" })
            .toUpperCase()}
        </span>
        <strong>{today.getDate()}</strong>
        <span>
          {today
            .toLocaleDateString(appLocale(), { month: "short" })
            .toUpperCase()}
        </span>
        <small>{today.getFullYear()}</small>
      </div>
      <section className="surface-card form-card">
        <div className="card-title">
          <span className="card-icon blue">
            <Plus size={18} />
          </span>
          <div>
            <h3>{t("Add a study block")}</h3>
            <p>{t("Turn your intention into a date, time, and place.")}</p>
          </div>
        </div>
        <form className="form-grid" onSubmit={add}>
          <label className="full">
            {t("What are you studying?")}
            <input
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder={t("e.g. Algebra exercises")}
            />
          </label>
          <label>
            {t("Subject")}
            <input
              value={form.subject}
              onChange={e => setForm({ ...form, subject: e.target.value })}
              placeholder={t("Mathematics")}
            />
          </label>
          <label>
            {t("Type")}
            <select
              value={form.kind}
              onChange={e => setForm({ ...form, kind: e.target.value })}
            >
              <option>{t("Deep work")}</option>
              <option>{t("Lesson")}</option>
              <option>{t("Practice")}</option>
              <option>{t("Review")}</option>
              <option>{t("Break")}</option>
            </select>
          </label>
          <label className="full">
            {t("Day, month, and year")}
            <input
              type="date"
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label>
            {t("Starts")}
            <input
              type="time"
              value={form.start}
              onChange={e => setForm({ ...form, start: e.target.value })}
            />
          </label>
          <label>
            {t("Ends")}
            <input
              type="time"
              value={form.end}
              onChange={e => setForm({ ...form, end: e.target.value })}
            />
          </label>
          <button className="primary-button full" type="submit">
            <Plus size={17} /> {t("Add to planner")}
          </button>
        </form>
      </section>
      <SectionHeading eyebrow={t("UP NEXT")} title={t("Your blocks")} />
      {orderedPlans.length ? (
        <div className="list-stack">
          {orderedPlans.map(item => (
            <article className="list-row" key={item.id}>
              <div className="time-pill">
                <strong>{item.start}</strong>
                <span>{item.end}</span>
              </div>
              <div className="list-main">
                <span className="tag">{t(item.kind)}</span>
                <h3>{item.title}</h3>
                <p>
                  {displayDate(item.date)} {t("· ")}
                  {item.subject || t("Personal study")}
                </p>
                <small className="schedule-remaining">
                  {planRemainingLabel(item, nowMs)}
                </small>
              </div>
              <button
                className="icon-button subtle"
                onClick={() => setPlans(plans.filter(x => x.id !== item.id))}
                aria-label={t("Delete study block")}
              >
                <Trash2 size={17} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<CalendarDays size={20} />}
          title={t("Nothing planned yet")}
          text={t("A small plan makes starting much easier.")}
        />
      )}
    </div>
  );
}

function TasksScreen({
  tasks,
  setTasks,
  deadlines,
  setDeadlines,
}: {
  tasks: Task[];
  setTasks: (items: Task[]) => void;
  deadlines: Deadline[];
  setDeadlines: (items: Deadline[]) => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState(dateKey());
  const [examType, setExamType] = useState("Exam");
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const addDeadline = (e: FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) {
      toast.error(t("Add an exam or deadline title first"));
      return;
    }
    if (!examDate) {
      toast.error(t("Choose a date first"));
      return;
    }
    setDeadlines([
      {
        id: id(),
        title: examTitle.trim(),
        date: new Date(`${examDate}T12:00:00`).toISOString(),
        type: examType,
        done: false,
      },
      ...deadlines,
    ]);
    setExamTitle("");
    setExamDate(dateKey());
    setExamType("Exam");
    toast.success(t("Exam or deadline added"));
  };
  const toggleDeadline = (deadlineId: string) =>
    setDeadlines(
      deadlines.map(item =>
        item.id === deadlineId ? { ...item, done: !item.done } : item
      )
    );
  const deleteDeadline = (deadlineId: string) =>
    setDeadlines(deadlines.filter(item => item.id !== deadlineId));
  return (
    <div className="screen">
      <section className="surface-card deadlines-panel">
        <SectionHeading
          title={t("Exams & deadlines")}
          action={t(
            `${tasks.filter(task => !task.done).length + deadlines.filter(item => !item.done).length} remaining`
          )}
        />
        <form className="form-inline deadline-form" onSubmit={addDeadline}>
          <input
            aria-label={t("Exam or deadline title")}
            value={examTitle}
            onChange={e => setExamTitle(e.target.value)}
            placeholder={t("Exam or deadline")}
          />
          <input
            aria-label={t("Exam or deadline date")}
            type="date"
            value={examDate}
            onChange={e => setExamDate(e.target.value)}
          />
          <select
            aria-label={t("Deadline type")}
            value={examType}
            onChange={e => setExamType(e.target.value)}
          >
            <option>{t("Exam")}</option>
            <option>{t("Assignment")}</option>
            <option>{t("Project")}</option>
            <option>{t("Other")}</option>
          </select>
          <button className="primary-button" type="submit">
            <Plus size={16} /> {t("Add date")}
          </button>
        </form>
        {tasks.length || deadlines.length ? (
          <div className="deadline-list">
            {tasks.map(task => (
              <div
                className={
                  task.done
                    ? "task-row deadline-task-row done"
                    : "task-row deadline-task-row"
                }
                key={`task-${task.id}`}
                onClick={() =>
                  setTasks(
                    tasks.map(item =>
                      item.id === task.id ? { ...item, done: !item.done } : item
                    )
                  )
                }
              >
                <button
                  type="button"
                  className="check-button"
                  aria-label={
                    task.done ? t("Reopen task") : t("Mark task complete")
                  }
                >
                  {task.done ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <Circle size={22} />
                  )}
                </button>
                <div className="deadline-task-copy">
                  <span className="muted-label">
                    {t("Task · ")}
                    {task.subject || t("Personal")}
                  </span>
                  <strong>{task.title}</strong>
                  {task.due && (
                    <small>
                      {t("Due ")}
                      {displayDate(task.due)}
                    </small>
                  )}
                </div>
                <button
                  type="button"
                  className="icon-button subtle"
                  onClick={e => {
                    e.stopPropagation();
                    setTasks(tasks.filter(item => item.id !== task.id));
                  }}
                  aria-label={t("Delete task")}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {deadlines.map(item => (
              <div
                className={
                  item.done
                    ? "task-row deadline-task-row done"
                    : "task-row deadline-task-row"
                }
                key={`deadline-${item.id}`}
                onClick={() => toggleDeadline(item.id)}
              >
                <button
                  type="button"
                  className="check-button"
                  aria-label={
                    item.done
                      ? t("Reopen deadline")
                      : t("Mark deadline complete")
                  }
                >
                  {item.done ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <Circle size={22} />
                  )}
                </button>
                <span
                  className="date-tile"
                  aria-label={new Date(item.date).toLocaleDateString(
                    appLocale()
                  )}
                >
                  <strong>{new Date(item.date).getDate()}</strong>
                  <small>
                    {new Date(item.date).toLocaleString(appLocale(), {
                      month: "short",
                    })}
                  </small>
                </span>
                <div className="deadline-task-copy">
                  <span className="muted-label">{t(item.type)}</span>
                  <strong>{item.title}</strong>
                  <small className="schedule-remaining">
                    {deadlineRemainingLabel(item.date, nowMs)}
                  </small>
                </div>
                <button
                  type="button"
                  className="icon-button subtle"
                  onClick={e => {
                    e.stopPropagation();
                    deleteDeadline(item.id);
                  }}
                  aria-label={t("Delete deadline")}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<ClipboardList size={20} />}
            title={t("Your list is clear")}
            text={t("Add a task, exam, or deadline to build your list.")}
          />
        )}
      </section>
    </div>
  );
}

function FilesScreen({
  files,
  setFiles,
}: {
  files: LocalFile[];
  setFiles: (items: LocalFile[]) => void;
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<LocalFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const addFiles = (source: File[]) => {
    const next = source.map(file => ({
      id: id(),
      name: file.name,
      path:
        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
        file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
    }));
    if (next.length) {
      setFiles([...next, ...files]);
      toast.success(
        t(`${next.length} file${next.length > 1 ? "s" : ""} imported`)
      );
    }
  };
  const importFiles = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };
  const dropFiles = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };
  const visible = files.filter(file =>
    file.name.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div className="screen">
      <SectionHeading
        eyebrow={t("YOUR MATERIALS")}
        title={t("Files")}
        action={t("Import folder")}
        onAction={() => input.current?.click()}
      />
      <input
        ref={input}
        hidden
        type="file"
        multiple
        onChange={importFiles}
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
      />
      <div
        className={dragging ? "drop-zone dragging" : "drop-zone"}
        onClick={() => input.current?.click()}
        onDragEnter={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={e => e.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={dropFiles}
      >
        <Upload size={24} />
        <strong>{t("Drop a folder or choose one")}</strong>
        <span>
          {t("Import PDFs, slides, images, videos, and documents together")}
        </span>
        <button className="secondary-button" type="button">
          {t("Choose folder")}
        </button>
      </div>
      <div className="search-field">
        <Search size={18} />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={t("Search your files")}
        />
      </div>
      {visible.length ? (
        <div className="file-list">
          {visible.map(file => (
            <div
              className="file-row"
              key={file.id}
              onClick={() => setSelected(file)}
            >
              <span className="file-icon">
                {file.type.startsWith("image/") ? (
                  <ImageIcon size={20} />
                ) : file.type.startsWith("video/") ? (
                  <Video size={20} />
                ) : (
                  <FileText size={20} />
                )}
              </span>
              <div>
                <strong>{file.name}</strong>
                <small title={file.path}>
                  {file.path} {t("· ")}
                  {formatBytes(file.size)}
                </small>
              </div>
              <MoreHorizontal size={18} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Archive size={20} />}
          title={t("Your library is empty")}
          text={t("Import a folder or a few files to get started.")}
        />
      )}
      {selected && (
        <div className="viewer-backdrop" onClick={() => setSelected(null)}>
          <div className="file-viewer" onClick={e => e.stopPropagation()}>
            <div className="viewer-head">
              <div>
                <strong>{selected.name}</strong>
                <small className="viewer-path">{selected.path}</small>
              </div>
              <button className="icon-button" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>
            {selected.type === "application/pdf" ||
            selected.name.toLowerCase().endsWith(".pdf") ? (
              <iframe
                className="pdf-viewer"
                src={selected.url}
                title={selected.name}
              />
            ) : selected.type.startsWith("image/") ? (
              <img src={selected.url} alt={selected.name} />
            ) : selected.type.startsWith("video/") ? (
              <video src={selected.url} controls />
            ) : (
              <div className="viewer-placeholder">
                <FileText size={38} />
                <p>{t("Preview is ready for this file.")}</p>
                <a href={selected.url} download={selected.name}>
                  {t("Download file")}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MySpaceScreen() {
  const feed = trpc.mySpace.feed.useQuery(undefined, {
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const announcements = feed.data?.announcements || [];
  const books = feed.data?.books || [];
  return (
    <div className="screen my-space-screen">
      <SectionHeading
        eyebrow={t("NEWS")}
        title={t("News")}
      />
      <section className="my-space-intro">
        <div className="my-space-intro-icon">
          <Bell size={22} />
        </div>
        <div>
          <h2>{t("Updates from NQraw")}</h2>
          <p>
            {t(
              "Announcements, concours information, images, and PDF books shared with you by the administration."
            )}
          </p>
        </div>
      </section>
      {feed.isLoading ? (
        <section className="surface-card my-space-empty">
          <Loader2 className="spin" size={22} />
          <strong>{t("Checking your updates…")}</strong>
        </section>
      ) : feed.isError ? (
        <section className="surface-card my-space-empty">
          <AlertCircle size={22} />
          <strong>{t("News could not load")}</strong>
          <p>{errorText(feed.error.message)}</p>
          <button className="secondary-button" onClick={() => feed.refetch()}>
            {t("Try again")}
          </button>
        </section>
      ) : (
        <>
          <SectionHeading
            eyebrow={t("NOTIFICATIONS")}
            title={t("Latest updates")}
          />
          {announcements.length ? (
            <div className="my-space-feed">
              {announcements.map(item => (
                <article
                  className="surface-card my-space-announcement"
                  key={item.id}
                >
                  <div className="my-space-card-head">
                    <span className="my-space-type">
                      <Megaphone size={15} /> {t("Announcement")}
                    </span>
                    <time>
                      {new Date(item.publishedAtMs).toLocaleDateString(
                        appLocale()
                      )}
                    </time>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={t("Announcement")} />
                  )}
                </article>
              ))}
            </div>
          ) : (
            <section className="surface-card my-space-empty">
              <Bell size={25} />
              <strong>{t("No announcements yet")}</strong>
              <p>
                {t(
                  "When the administration shares a contest or important message, it will appear here."
                )}
              </p>
            </section>
          )}
          <SectionHeading eyebrow={t("YOUR LIBRARY")} title={t("PDF books")} />
          {books.length ? (
            <div className="my-space-books">
              {books.map(book => (
                <a
                  className="surface-card my-space-book"
                  href={book.url}
                  target="_blank"
                  rel="noreferrer"
                  key={book.id}
                >
                  <span className="my-space-book-icon">
                    <FileText size={22} />
                  </span>
                  <span>
                    <strong>{book.title}</strong>
                    <small>
                      {book.description ||
                        t("PDF book shared by the administration")}
                    </small>
                    <em>
                      {formatBytes(book.size)} {t("· Added ")}
                      {new Date(book.publishedAtMs).toLocaleDateString(
                        appLocale()
                      )}
                    </em>
                  </span>
                  <ExternalLink size={17} />
                </a>
              ))}
            </div>
          ) : (
            <section className="surface-card my-space-empty">
              <BookOpen size={25} />
              <strong>{t("Your book library is empty")}</strong>
              <p>
                {t(
                  "PDF books pushed by the administration will remain available here."
                )}
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function FocusScreen({
  selected,
  setSelected,
  seconds,
  setSeconds,
  running,
  setRunning,
  endAt,
  setEndAt,
}: {
  selected: number;
  setSelected: (value: number) => void;
  seconds: number;
  setSeconds: (value: number) => void;
  running: boolean;
  setRunning: (value: boolean) => void;
  endAt: number | null;
  setEndAt: (value: number | null) => void;
}) {
  const presets = [5, 10, 15, 25, 45, 60];
  const [customMinutes, setCustomMinutes] = useState(90);
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  const progress = selected ? seconds / (selected * 60) : 0;
  return (
    <div className="screen focus-screen">
      <div className="focus-hero">
        <span className="eyebrow mint">{t("ONE THING AT A TIME")}</span>
        <h1>{t("Focus timer")}</h1>
        <p>
          {t(
            "Keep the session running while you move around the app. Your timer is saved locally."
          )}
        </p>
        <div
          className="timer-ring"
          style={{ "--progress": `${progress * 100}%` } as CSSProperties}
        >
          <div>
            <strong>
              {mins}
              {t(":")}
              {secs}
            </strong>
            <span>
              {running
                ? t("in progress · stays active")
                : t("ready when you are")}
            </span>
          </div>
        </div>
        <div className="focus-controls">
          <button
            className="primary-button"
            onClick={() => {
              if (running && endAt) {
                setSeconds(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
                setEndAt(null);
                setRunning(false);
              } else if (seconds > 0) {
                setEndAt(Date.now() + seconds * 1000);
                setRunning(true);
              }
            }}
          >
            {running ? <Pause size={18} /> : <Play size={18} />}
            {running ? t("Pause") : t("Start focus")}
          </button>
          <button
            className="icon-button large"
            onClick={() => {
              setRunning(false);
              setEndAt(null);
              setSeconds(selected * 60);
            }}
            aria-label={t("Reset timer")}
          >
            <RotateCcw size={19} />
          </button>
        </div>
      </div>
      <section className="surface-card preset-card">
        <SectionHeading title={t("Choose a session")} />
        <div className="preset-grid">
          {presets.map(value => (
            <button
              key={value}
              className={selected === value ? "preset active" : "preset"}
              onClick={() => {
                setSelected(value);
                setSeconds(value * 60);
                setEndAt(null);
                setRunning(false);
              }}
            >
              <strong>{value}</strong>
              <span>{t("min")}</span>
            </button>
          ))}
        </div>
        <div className="custom-duration">
          <label>
            {t("Custom minutes")}
            <input
              type="number"
              min="1"
              max="720"
              value={customMinutes}
              onChange={e =>
                setCustomMinutes(Math.max(1, Number(e.target.value) || 1))
              }
            />
          </label>
          <button
            className="secondary-button"
            onClick={() => {
              setSelected(customMinutes);
              setSeconds(customMinutes * 60);
              setEndAt(null);
              setRunning(false);
            }}
          >
            {t("Use custom time")}
          </button>
        </div>
        <p className="focus-tip">
          <Zap size={16} />{" "}
          {t("When the timer ends, NQraw will notify you with the alarm.")}
        </p>
      </section>
    </div>
  );
}

function CanvasScreen({
  snapshots,
  onSave,
  onDelete,
}: {
  snapshots: CanvasSnapshot[];
  onSave: (dataUrl: string) => void;
  onDelete: (snapshotId: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState("#ffffff");
  const [size, setSize] = useState(5);
  const drawing = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const ratio = window.devicePixelRatio || 1;
    node.width = node.clientWidth * ratio;
    node.height = node.clientHeight * ratio;
    const ctx = node.getContext("2d");
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, node.clientWidth, node.clientHeight);
    }
  }, []);
  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = point(e);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const next = point(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    last.current = next;
  };
  const clear = () => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (node && ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, node.clientWidth, node.clientHeight);
    }
  };
  const download = () => {
    const a = document.createElement("a");
    a.download = "bac-study-canvas.png";
    a.href = canvas.current?.toDataURL("image/png") || "";
    a.click();
  };
  const saveSnapshot = () => {
    const dataUrl = canvas.current?.toDataURL("image/png");
    if (!dataUrl) return;
    onSave(dataUrl);
    toast.success(t("Canvas saved locally"));
  };
  const loadSnapshot = (dataUrl: string) => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const image = new Image();
    image.onload = () => {
      ctx.clearRect(0, 0, node.clientWidth, node.clientHeight);
      ctx.drawImage(image, 0, 0, node.clientWidth, node.clientHeight);
    };
    image.src = dataUrl;
  };
  return (
    <div className="screen">
      <SectionHeading
        eyebrow={t("THINK VISUALLY")}
        title={t("Canvas")}
        action={t("Clear")}
        onAction={clear}
      />
      <section className="surface-card canvas-card">
        <div className="canvas-tools">
          <label>
            {t("Ink")}
            <input
              type="color"
              value={color}
              onChange={e => setColor(e.target.value)}
            />
          </label>
          <label>
            {t("Brush")}
            <input
              type="range"
              min="1"
              max="30"
              value={size}
              onChange={e => setSize(Number(e.target.value))}
            />
          </label>
          <button className="secondary-button" onClick={clear}>
            {t("Clear canvas")}
          </button>
          <button className="secondary-button" onClick={saveSnapshot}>
            {t("Save canvas")}
          </button>
          <button className="primary-button" onClick={download}>
            {t("Download PNG")}
          </button>
        </div>
        <canvas
          ref={canvas}
          className="study-canvas"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => {
            drawing.current = false;
          }}
          onPointerCancel={() => {
            drawing.current = false;
          }}
        />
      </section>
      <SectionHeading eyebrow={t("SAVED CANVASES")} title={t("Canvas list")} />
      {snapshots.length ? (
        <div className="saved-canvas-list">
          {snapshots.map(item => (
            <article className="surface-card saved-canvas-row" key={item.id}>
              <button
                className="saved-canvas-open"
                onClick={() => loadSnapshot(item.dataUrl)}
              >
                <img src={item.dataUrl} alt={t("Saved canvas")} />
                <span>
                  <strong>{t("Canvas snapshot")}</strong>
                  <em>
                    <Clock3 size={12} /> {t("Saved ")}
                    {new Date(item.savedAt).toLocaleString(appLocale())}
                  </em>
                </span>
              </button>
              <button
                className="saved-note-delete"
                onClick={() => {
                  onDelete(item.id);
                  toast.success(t("Canvas removed"));
                }}
                aria-label={t("Delete saved canvas")}
                title={t("Delete saved canvas")}
              >
                <Trash2 size={16} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <section className="surface-card my-space-empty saved-notes-empty">
          <Palette size={24} />
          <strong>{t("No saved canvases yet")}</strong>
          <p>
            {t(
              "Save your drawing and it will appear here with the date and time."
            )}
          </p>
        </section>
      )}
    </div>
  );
}

function NotesScreen({
  note,
  setNote,
  savedNotes,
  onSave,
  onDelete,
}: {
  note: string;
  setNote: (note: string) => void;
  savedNotes: StudyNote[];
  onSave: (content: string) => void;
  onDelete: (noteId: string) => void;
}) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="screen">
      <SectionHeading
        eyebrow={t("CAPTURE THE IDEA")}
        title={t("Study notes")}
        action={saved ? t("Saved") : t("Save note")}
        onAction={() => {
          if (!note.trim()) {
            toast.error(t("Write something before saving"));
            return;
          }
          const normalizedNote = note.trim().replace(/\r\n/g, "\n");
          const alreadySaved = savedNotes.some(
            item =>
              item.content.trim().replace(/\r\n/g, "\n") === normalizedNote
          );
          setNote("");
          setSaved(false);
          if (alreadySaved) {
            toast.info(t("Note already saved"));
            return;
          }
          onSave(normalizedNote);
          toast.success(t("Note saved locally"));
        }}
      />
      <section className="surface-card notes-card">
        <div className="notes-toolbar">
          <span>
            <FileText size={18} /> {t("Quick note")}
          </span>
          <span>
            {note.length} {t("characters")}
          </span>
        </div>
        <textarea
          value={note}
          onChange={e => {
            setNote(e.target.value);
            setSaved(false);
          }}
          placeholder={t("Write a formula, reminder, question, or idea…")}
        />
        <div className="notes-footer">
          <span>{t("Saved on this device")}</span>
          <button
            className="text-button"
            onClick={() => {
              setNote("");
              setSaved(false);
            }}
          >
            {t("Clear note ")}
            <Trash2 size={15} />
          </button>
        </div>
      </section>
      <SectionHeading
        eyebrow={t("SAVED NOTES")}
        title={t("Study notes list")}
      />
      {savedNotes.length ? (
        <div className="saved-notes-list">
          {savedNotes.map(item => (
            <article className="surface-card saved-note-row" key={item.id}>
              <button
                className="saved-note-open"
                onClick={() => {
                  setNote(item.content);
                  setSaved(true);
                }}
              >
                <span className="saved-note-icon">
                  <FileText size={18} />
                </span>
                <span>
                  <strong>
                    {item.content.split("\n")[0].slice(0, 80) ||
                      t("Untitled note")}
                  </strong>
                  <small>{item.content}</small>
                  <em>
                    <Clock3 size={12} /> {t("Saved ")}
                    {new Date(item.savedAt).toLocaleString(appLocale())}
                  </em>
                </span>
              </button>
              <button
                className="saved-note-delete"
                onClick={() => {
                  onDelete(item.id);
                  toast.success(t("Note removed"));
                }}
                aria-label={t("Delete saved note")}
                title={t("Delete saved note")}
              >
                <Trash2 size={16} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <section className="surface-card my-space-empty saved-notes-empty">
          <FileText size={24} />
          <strong>{t("No saved notes yet")}</strong>
          <p>
            {t("Save a note and it will appear here with the date and time.")}
          </p>
        </section>
      )}
    </div>
  );
}

function SettingsScreen({
  dark,
  language,
  onLanguage,
  onTheme,
  onClear,
  onSignOut,
}: {
  dark: boolean;
  language: AppLanguage;
  onLanguage: (language: AppLanguage) => void;
  onTheme: () => void;
  onClear: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="screen">
      <SectionHeading eyebrow={t("PERSONALIZE")} title={t("Settings")} />
      <section className="surface-card settings-card">
        <button className="setting-row theme-setting" onClick={onTheme}>
          <span className="setting-icon">
            <Sun size={18} />
          </span>
          <div>
            <strong>{t("Appearance")}</strong>
            <small>
              {dark ? t("Dark ocean") : t("Light ocean")} {t("theme")}
            </small>
          </div>
          <span className="setting-value">
            {dark ? t("Dark") : t("Light")}
            <ChevronRight size={16} />
          </span>
        </button>
        <label className="setting-row language-setting-row">
          <span className="setting-icon">
            <Languages size={18} />
          </span>
          <span className="language-setting-copy">
            <strong>{t("Application language")}</strong>
            <small>{t("Choose the application language.")}</small>
          </span>
          <select
            aria-label={t("Application language")}
            value={language}
            onChange={event => onLanguage(event.target.value as AppLanguage)}
          >
            <option value="en">{t("English")}</option>
            <option value="fr">{t("French")}</option>
          </select>
        </label>
        <button
          className="setting-row"
          onClick={() => toast(t("Your workspace stays on this device"))}
        >
          <span className="setting-icon">
            <Archive size={18} />
          </span>
          <div>
            <strong>{t("Local storage")}</strong>
            <small>{t("Your plans and notes are saved locally")}</small>
          </div>
          <ChevronRight size={16} />
        </button>
        <button className="setting-row danger" onClick={onClear}>
          <span className="setting-icon">
            <Trash2 size={18} />
          </span>
          <div>
            <strong>{t("Clear local workspace")}</strong>
            <small>{t("Remove tasks, plans, deadlines, and notes")}</small>
          </div>
          <ChevronRight size={16} />
        </button>
        <button className="setting-row danger" onClick={onSignOut}>
          <span className="setting-icon">
            <LogOut size={18} />
          </span>
          <div>
            <strong>{t("Sign out")}</strong>
            <small>{t("Close this study session on this device")}</small>
          </div>
          <ChevronRight size={16} />
        </button>
      </section>
      <div className="about-card">
        <Sparkles size={18} />
        <div>
          <strong>{t("BAC Study Workspace")}</strong>
          <p>{t("Made for BAC 2027 students")}</p>
        </div>
      </div>
    </div>
  );
}

function LoginScreen({
  pending,
  error,
  demoEnabled,
  onLogin,
}: {
  pending: boolean;
  error: string;
  demoEnabled: boolean;
  onLogin: (username: string, password: string) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError("");
    if (!username.trim() || !password) {
      setValidationError(t("Enter both your username and password."));
      return;
    }
    onLogin(username.trim(), password);
  };
  const message = validationError || error;
  return (
    <main className="login-shell">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />
      <section className="login-card">
        <div className="login-brand">
          <BrandLogo />
        </div>
        <div className="login-copy">
          <span className="eyebrow mint">
            {t("BAC 2027 · YOUR STUDY SPACE")}
          </span>
          <h1>
            {t("Your next session.")}
            <br />
            <em>{t("Starts right here.")}</em>
          </h1>
          <p>
            {demoEnabled
              ? t(
                  "Temporary preview only: use any valid username and a non-empty password. This is not a real student account; preview files are saved on the current app instance."
                )
              : t(
                  "Use the username and password shared by your school to enter your study space."
                )}
          </p>
        </div>
        <form className="login-form" onSubmit={submit}>
          <label>
            {t("Username")}
            <input
              autoComplete="username"
              value={username}
              onChange={e => {
                setUsername(e.target.value);
                setValidationError("");
              }}
              placeholder={t("Enter your username")}
            />
          </label>
          <label>
            {t("Password")}
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                setValidationError("");
              }}
              placeholder={t("Enter your password")}
            />
          </label>
          {message && (
            <p className="login-error" role="alert">
              {message}
            </p>
          )}
          <button className="primary-button" type="submit" disabled={pending}>
            {pending ? (
              t("Checking your details…")
            ) : (
              <>
                {t("Enter study space ")}
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
        <p className="login-caption">
          <a href="/admin/program">{t("Administrator sign in")}</a>
        </p>
      </section>
    </main>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("home");
  const [drawer, setDrawer] = useState(false);
  const [dark, setDark] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [programFolderPath, setProgramFolderPath] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(getAppLanguage);
  const [signedOut, setSignedOut] = useState(false);
  const [previewDemoEnabled, setPreviewDemoEnabled] = useState<boolean | null>(
    () => (import.meta.env.DEV ? null : false)
  );
  const [previewDemoSession, setPreviewDemoSession] =
    useState<StudentProfile | null>(null);
  const [loginError, setLoginError] = useState("");
  const [switchError, setSwitchError] = useState("");
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let active = true;
    fetch("/api/preview-config", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async response =>
        response.ok
          ? ((await response.json()) as { demoStudentAuth?: boolean })
          : null
      )
      .then(config => {
        if (active) setPreviewDemoEnabled(config?.demoStudentAuth === true);
      })
      .catch(() => {
        if (active) setPreviewDemoEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    setPreviewDemoSession(previewDemoEnabled ? readPreviewDemoProfile() : null);
  }, [previewDemoEnabled]);
  const utils = trpc.useUtils();
  const adminSessionQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: true,
  });
  const profileQuery = trpc.students.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: true,
  });
  const profile: StudentProfile | null = !signedOut
    ? (profileQuery.data ?? (previewDemoEnabled ? previewDemoSession : null))
    : null;
  const studentId = profile?.id;
  const studentLogin = trpc.auth.studentLogin.useMutation({
    onSuccess: async () => {
      setLoginError("");
      const result = await profileQuery.refetch();
      if (result.error || !result.data) {
        setLoginError(
          errorText(
            result.error?.message || t("Student profile could not be loaded.")
          )
        );
        return;
      }
      setSignedOut(false);
    },
    onError: error => setLoginError(errorText(error.message)),
  });
  const handleStudentLogin = (username: string, password: string) => {
    if (previewDemoEnabled && password.length > 0) {
      void (async () => {
        try {
          const response = await fetch("/api/preview/student-login", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          });
          const result = (await response.json()) as {
            student?: StudentProfile;
            token?: string;
            error?: string;
          };
          if (!response.ok || !result.student || !result.token) {
            setLoginError(errorText(result.error || t("Preview sign-in is unavailable.")));
            return;
          }
          try {
            localStorage.setItem(
              PREVIEW_DEMO_SESSION_KEY,
              JSON.stringify({ ...result.student, serverIssued: true })
            );
            sessionStorage.setItem("bac-preview-student-token", result.token);
          } catch {
            setLoginError(t("Browser storage is unavailable, so the temporary demo session could not be saved."));
            return;
          }
          setPreviewDemoSession(result.student);
          setSignedOut(false);
          setLoginError("");
          const profileResult = await profileQuery.refetch();
          if (profileResult.error || !profileResult.data) {
            try {
              localStorage.removeItem(PREVIEW_DEMO_SESSION_KEY);
              sessionStorage.removeItem("bac-preview-student-token");
            } catch {
              // The login error remains visible if browser storage is unavailable.
            }
            setPreviewDemoSession(null);
            setSignedOut(true);
            setLoginError(errorText(profileResult.error?.message || t("Student profile could not be loaded.")));
          }
        } catch (error) {
          setLoginError(errorText(error instanceof Error ? error.message : t("Preview sign-in is unavailable.")));
        }
      })();
      return;
    }
    studentLogin.mutate({ username, password });
  };
  const switchFromAdmin = trpc.auth.adminLogout.useMutation({
    onSuccess: async () => {
      setSignedOut(true);
      setSwitchError("");
      utils.auth.me.setData(undefined, null);
      await Promise.all([adminSessionQuery.refetch(), profileQuery.refetch()]);
    },
    onError: error => setSwitchError(errorText(error.message)),
  });
  const [workspaceLoadedFor, setWorkspaceLoadedFor] = useState<number | null>(
    null
  );
  const [tasks, setTasks] = useState<Task[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [note, setNote] = useState("");
  const [savedNotes, setSavedNotes] = useState<StudyNote[]>([]);
  const [canvasSnapshots, setCanvasSnapshots] = useState<CanvasSnapshot[]>([]);
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [recentPdfs, setRecentPdfs] = useState<RecentProgramPdf[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [requestedPdf, setRequestedPdf] = useState<RecentProgramPdf | null>(
    null
  );
  type WorkspaceHistoryState = {
    tab: Tab;
    selectedSubject: string | null;
    folderPath: string;
    requestedPdf: RecentProgramPdf | null;
    scrollY: number;
  };
  const workspaceHistory = useCallback((): WorkspaceHistoryState => ({
    tab,
    selectedSubject,
    folderPath: programFolderPath,
    requestedPdf,
    scrollY: window.scrollY,
  }), [tab, selectedSubject, programFolderPath, requestedPdf]);
  const applyWorkspaceHistory = useCallback((state: WorkspaceHistoryState) => {
    setTab(state.tab || "home");
    setSelectedSubject(state.selectedSubject || null);
    setProgramFolderPath(state.folderPath || "");
    setRequestedPdf(state.requestedPdf || null);
    window.setTimeout(() => window.scrollTo({ top: state.scrollY || 0, behavior: "auto" }), 0);
  }, []);
  const pushWorkspaceHistory = useCallback((next: Partial<WorkspaceHistoryState>) => {
    const state = { ...workspaceHistory(), ...next };
    window.history.pushState({ ...(window.history.state || {}), bacStudy: state }, "", window.location.href);
    applyWorkspaceHistory(state);
  }, [applyWorkspaceHistory, workspaceHistory]);
  useEffect(() => {
    const current = workspaceHistory();
    if (!window.history.state?.bacStudy) {
      window.history.replaceState({ ...(window.history.state || {}), bacStudy: current }, "", window.location.href);
    }
    const onPopState = (event: PopStateEvent) => {
      const state = event.state?.bacStudy as WorkspaceHistoryState | undefined;
      if (state) applyWorkspaceHistory(state);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [applyWorkspaceHistory, workspaceHistory]);

  const [alarm, setAlarm] = useState(false);
  const [focusSelected, setFocusSelected] = useState(25);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusEndAt, setFocusEndAt] = useState<number | null>(null);
  const serverLogout = trpc.auth.studentLogout.useMutation({
    onSuccess: async () => {
      setSignedOut(true);
      setTab("home");
      if (studentId) {
        localStorage.setItem(
          studentStorageKey(studentId, "focus-running"),
          JSON.stringify(false)
        );
        localStorage.setItem(
          studentStorageKey(studentId, "focus-seconds"),
          JSON.stringify(focusSelected * 60)
        );
        localStorage.removeItem(studentStorageKey(studentId, "focus-end-at"));
      }
      setFocusRunning(false);
      setFocusSeconds(focusSelected * 60);
      setFocusEndAt(null);
      setAlarm(false);
      setWorkspaceLoadedFor(null);
      await profileQuery.refetch();
      toast.success(t("Signed out"));
    },
    onError: error =>
      toast.error(t("Could not sign out"), {
        description: errorText(error.message),
      }),
  });
  const signOut = useCallback(() => {
    if (
      !previewDemoEnabled ||
      !previewDemoSession ||
      profile?.id !== previewDemoSession.id
    ) {
      serverLogout.mutate();
      return;
    }
    try {
      localStorage.removeItem(PREVIEW_DEMO_SESSION_KEY);
    } catch {
      /* close the in-memory demo session anyway */
    }
    try {
      sessionStorage.removeItem("bac-preview-student-token");
    } catch {
      /* remove the in-memory token anyway */
    }
    serverLogout.mutate();
    setPreviewDemoSession(null);
    setSignedOut(true);
    setTab("home");
    if (studentId) {
      localStorage.setItem(
        studentStorageKey(studentId, "focus-running"),
        JSON.stringify(false)
      );
      localStorage.setItem(
        studentStorageKey(studentId, "focus-seconds"),
        JSON.stringify(focusSelected * 60)
      );
      localStorage.removeItem(studentStorageKey(studentId, "focus-end-at"));
    }
    setFocusRunning(false);
    setFocusSeconds(focusSelected * 60);
    setFocusEndAt(null);
    setAlarm(false);
    setWorkspaceLoadedFor(null);
    toast.success(t("Signed out"));
  }, [
    previewDemoEnabled,
    previewDemoSession,
    profile?.id,
    serverLogout,
    studentId,
    focusSelected,
  ]);
  const logout = useMemo(() => ({ mutate: signOut }), [signOut]);
  useEffect(() => {
    if (!studentId) return;
    setWorkspaceLoadedFor(null);
    setTab("home");
    setDrawer(false);
    setSelectedSubject(null);
    setRequestedPdf(null);
    setFiles([]);
    setTasks(read(studentStorageKey(studentId, "tasks"), []));
    setPlans(read(studentStorageKey(studentId, "plans"), []));
    setDeadlines(read(studentStorageKey(studentId, "deadlines"), []));
    setNote(localStorage.getItem(studentStorageKey(studentId, "note")) || "");
    setSavedNotes(read(studentStorageKey(studentId, "study-notes"), []));
    setCanvasSnapshots(
      read(studentStorageKey(studentId, "canvas-snapshots"), [])
    );
    setRecentPdfs(read(studentStorageKey(studentId, "recent-pdfs"), []));
    setFavoriteIds(read(studentStorageKey(studentId, "favorite-pdfs"), []));
    setFocusSelected(read(studentStorageKey(studentId, "focus-selected"), 25));
    setFocusSeconds(
      read(studentStorageKey(studentId, "focus-seconds"), 25 * 60)
    );
    setFocusRunning(read(studentStorageKey(studentId, "focus-running"), false));
    setFocusEndAt(read(studentStorageKey(studentId, "focus-end-at"), null));
    setWorkspaceLoadedFor(studentId);
  }, [studentId]);
  const startFocusSession = useCallback((minutes: number) => {
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) {
      toast.error(t("Choose a focus duration between 1 and 720 minutes."));
      return;
    }
    const durationSeconds = minutes * 60;
    setAlarm(false);
    setFocusSelected(minutes);
    setFocusSeconds(durationSeconds);
    setFocusEndAt(Date.now() + durationSeconds * 1000);
    setFocusRunning(true);
    toast.success(t("Focus timer started"), {
      description: t(`${minutes} minutes · visible while you read`),
    });
  }, []);
  useEffect(() => {
    if (!studentId || workspaceLoadedFor !== studentId) return;
    localStorage.setItem(
      studentStorageKey(studentId, "focus-selected"),
      JSON.stringify(focusSelected)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "focus-seconds"),
      JSON.stringify(focusSeconds)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "focus-running"),
      JSON.stringify(focusRunning)
    );
    if (focusEndAt)
      localStorage.setItem(
        studentStorageKey(studentId, "focus-end-at"),
        JSON.stringify(focusEndAt)
      );
    else localStorage.removeItem(studentStorageKey(studentId, "focus-end-at"));
  }, [
    studentId,
    workspaceLoadedFor,
    focusSelected,
    focusSeconds,
    focusRunning,
    focusEndAt,
  ]);
  useEffect(() => {
    if (!focusRunning || !focusEndAt) return;
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((focusEndAt - Date.now()) / 1000)
      );
      setFocusSeconds(remaining);
      if (remaining === 0) {
        setFocusRunning(false);
        setFocusEndAt(null);
        setAlarm(true);
        toast.success(t("Focus session complete"));
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [focusRunning, focusEndAt]);
  const handleTab = (nextTab: Tab) => {
    const nextSubject = nextTab === "files" ? selectedSubject : null;
    pushWorkspaceHistory({ tab: nextTab, selectedSubject: nextSubject, requestedPdf: null });
  };
  const openPdf = (file: ProgramCatalogFile) => {
    const remembered = { ...file, openedAt: Date.now() };
    setRecentPdfs(history => rememberRecentProgramPdf(history, file, remembered.openedAt));
    pushWorkspaceHistory({ tab: "files", requestedPdf: remembered });
  };
  const changeProgramFolder = (path: string) => {
    if (path === programFolderPath) return;
    pushWorkspaceHistory({ tab: "files", folderPath: path, requestedPdf: null });
  };
  const backToSubjects = () => {
    pushWorkspaceHistory({ tab: "files", selectedSubject: null, folderPath: "", requestedPdf: null });
  };
  const closePdf = () => {
    if (window.history.state?.bacStudy?.requestedPdf) window.history.back();
    else setRequestedPdf(null);
  };
  const toggleFavorite = (file: ProgramCatalogFile) =>
    setFavoriteIds(current => {
      const isFavorite = current.includes(file.id);
      if (!isFavorite)
        setRecentPdfs(history =>
          rememberRecentProgramPdf(history, file, Date.now())
        );
      return isFavorite
        ? current.filter(id => id !== file.id)
        : [...current, file.id];
    });
  const favoritePdfs = recentPdfs.filter(pdf => favoriteIds.includes(pdf.id));
  const saveNote = (content: string) =>
    setSavedNotes(notes => {
      const normalized = content.trim().replace(/\r\n/g, "\n");
      if (
        notes.some(
          item => item.content.trim().replace(/\r\n/g, "\n") === normalized
        )
      )
        return notes;
      return [{ id: id(), content: normalized, savedAt: Date.now() }, ...notes];
    });
  const deleteNote = (noteId: string) =>
    setSavedNotes(notes => notes.filter(item => item.id !== noteId));
  const saveCanvas = (dataUrl: string) =>
    setCanvasSnapshots(items => [
      { id: id(), dataUrl, savedAt: Date.now() },
      ...items,
    ]);
  const deleteCanvas = (snapshotId: string) =>
    setCanvasSnapshots(items => items.filter(item => item.id !== snapshotId));
  useEffect(() => {
    setAppLanguage(language);
  }, [language]);
  useEffect(() => {
    if (!studentId || workspaceLoadedFor !== studentId) return;
    localStorage.setItem(
      studentStorageKey(studentId, "tasks"),
      JSON.stringify(tasks)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "plans"),
      JSON.stringify(plans)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "deadlines"),
      JSON.stringify(deadlines)
    );
    localStorage.setItem(studentStorageKey(studentId, "note"), note);
    localStorage.setItem(
      studentStorageKey(studentId, "study-notes"),
      JSON.stringify(savedNotes)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "canvas-snapshots"),
      JSON.stringify(canvasSnapshots)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "recent-pdfs"),
      JSON.stringify(recentPdfs)
    );
    localStorage.setItem(
      studentStorageKey(studentId, "favorite-pdfs"),
      JSON.stringify(favoriteIds)
    );
  }, [
    studentId,
    workspaceLoadedFor,
    tasks,
    plans,
    deadlines,
    note,
    savedNotes,
    canvasSnapshots,
    recentPdfs,
    favoriteIds,
  ]);
  useEffect(() => {
    document.documentElement.classList.add("dark");
    localStorage.setItem("bac-theme", "dark");
  }, [dark]);
  useEffect(() => {
    if (!alarm) return;
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const beep = () => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.currentTime + 0.28
      );
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    };
    beep();
    const timer = window.setInterval(beep, 900);
    return () => {
      window.clearInterval(timer);
      void context.close();
    };
  }, [alarm]);
  const screen = useMemo(
    () => ({
      home: (
        <HomeScreen
          tasks={tasks}
          plans={plans}
          deadlines={deadlines}
          note={note}
          files={files}
          recentPdfs={recentPdfs}
          favoritePdfs={favoritePdfs}
          studentName={profile?.fullName || ""}
          filiere={profile?.filiere || ""}
          onTab={setTab}
          onSubject={subject => {
            pushWorkspaceHistory({ tab: "files", selectedSubject: subject, folderPath: "", requestedPdf: null });
            setSearchOpen(false);
          }}
          onOpenPdf={openPdf}
          searchOpen={searchOpen}
        />
      ),
      planner: (
        <PlannerScreen
          plans={plans}
          setPlans={setPlans}
          tasks={tasks}
          setTasks={setTasks}
          deadlines={deadlines}
          setDeadlines={setDeadlines}
        />
      ),
      files: (
        <ProgramScreen
          key={profile?.id}
          studentId={profile?.id || 0}
          initialSubject={selectedSubject}
          requestedPdf={requestedPdf}
          folderPath={programFolderPath}
          onFolderPathChange={changeProgramFolder}
          onBackToSubjects={backToSubjects}
          onSubjectChange={subject => pushWorkspaceHistory({ tab: "files", selectedSubject: subject, folderPath: "", requestedPdf: null })}
          onOpenPdf={openPdf}
          onToggleFavorite={toggleFavorite}
          favoriteIds={favoriteIds}
          onClearRequest={() => setRequestedPdf(null)}
          onClosePdf={closePdf}
          focusRemaining={focusRunning && focusEndAt ? focusSeconds : null}
          onStartFocus={startFocusSession}
        />
      ),
      "my-space": <MySpaceScreen />,
      "student-space": <StudentSpace />,
      focus: (
        <FocusScreen
          selected={focusSelected}
          setSelected={setFocusSelected}
          seconds={focusSeconds}
          setSeconds={setFocusSeconds}
          running={focusRunning}
          setRunning={setFocusRunning}
          endAt={focusEndAt}
          setEndAt={setFocusEndAt}
        />
      ),
      canvas: (
        <CanvasScreen
          snapshots={canvasSnapshots}
          onSave={saveCanvas}
          onDelete={deleteCanvas}
        />
      ),
      notes: (
        <NotesScreen
          note={note}
          setNote={setNote}
          savedNotes={savedNotes}
          onSave={saveNote}
          onDelete={deleteNote}
        />
      ),
      settings: (
        <SettingsScreen
          dark={dark}
          language={language}
          onLanguage={nextLanguage => {
            setAppLanguage(nextLanguage);
            setLanguage(nextLanguage);
          }}
          onTheme={() => setDark(true)}
          onClear={() => {
            if (window.confirm(t("Clear your saved BAC workspace?"))) {
              setTasks([]);
              setPlans([]);
              setDeadlines([]);
              setNote("");
              setSavedNotes([]);
              setCanvasSnapshots([]);
              toast.success(t("Workspace cleared"));
            }
          }}
          onSignOut={() => logout.mutate()}
        />
      ),
    }),
    [
      tasks,
      plans,
      deadlines,
      files,
      note,
      savedNotes,
      canvasSnapshots,
      recentPdfs,
      favoritePdfs,
      favoriteIds,
      requestedPdf,
      dark,
      language,
      selectedSubject,
      searchOpen,
      logout,
      focusSelected,
      focusSeconds,
      focusRunning,
      focusEndAt,
      startFocusSession,
      profile,
    ]
  );
  if (
    previewDemoEnabled === null ||
    ((profileQuery.isLoading || adminSessionQuery.isLoading) && !signedOut)
  )
    return (
      <main className="login-shell">
        <section className="login-card login-loading">
          <Loader2 className="spin" size={26} />
          <p>{t("Restoring your study session…")}</p>
        </section>
      </main>
    );
  if (adminSessionQuery.data?.role === "admin")
    return (
      <AccountSwitchGate
        message={t(
          "An administrator session is active. Sign out of it before signing in to a student account."
        )}
        buttonText={t("Sign out of administrator and continue")}
        pending={switchFromAdmin.isPending}
        error={switchError}
        onContinue={() => {
          setSwitchError("");
          switchFromAdmin.mutate();
        }}
      />
    );
  if (!profile)
    return (
      <LoginScreen
        pending={studentLogin.isPending}
        error={loginError}
        demoEnabled={previewDemoEnabled === true}
        onLogin={(username, password) => {
          setLoginError("");
          handleStudentLogin(username, password);
        }}
      />
    );
  if (workspaceLoadedFor !== profile.id)
    return (
      <main className="login-shell">
        <section className="login-card login-loading">
          <Loader2 className="spin" size={26} />
          <p>{t("Loading your personal study space…")}</p>
        </section>
      </main>
    );
  if (
    typeof profile.fullName !== "string" ||
    !profile.fullName.trim() ||
    typeof profile.filiere !== "string" ||
    !profile.filiere.trim()
  )
    return (
      <main className="login-shell">
        <section className="login-card">
          <div className="login-brand">
            <BrandLogo />
          </div>
          <h1>{t("Student profile incomplete")}</h1>
          <p>
            {t(
              "Your account needs a full name and filière. Please ask your administrator to update your profile."
            )}
          </p>
          <button className="primary-button" onClick={() => logout.mutate()}>
            {t("Sign out")}
          </button>
        </section>
      </main>
    );
  return (
    <div className="app-shell">
      {!requestedPdf && (
        <AppHeader
          tab={tab}
          onTab={handleTab}
          onMenu={() => setDrawer(true)}
          dark={dark}
          onTheme={() => setDark(true)}
          onSearch={() => {
            setSearchOpen(true);
            setSelectedSubject(null);
            setTab("home");
          }}
          onSignOut={() => logout.mutate()}
        />
      )}
      <SideMenu
        tab={tab}
        onTab={handleTab}
        open={drawer}
        onClose={() => setDrawer(false)}
      />
      <main className="main-content">
        <div className="tab-transition" key={tab}>
          {screen[tab]}
        </div>
      </main>
      <BottomNav tab={tab} onTab={handleTab} />
      {alarm && (
        <div className="alarm-backdrop">
          <div className="alarm-card">
            <span className="alarm-icon">
              <Zap size={24} />
            </span>
            <h2>{t("Focus time is over")}</h2>
            <p>
              {t(
                "Your session has finished. The alarm will keep beeping until you close it."
              )}
            </p>
            <button className="primary-button" onClick={() => setAlarm(false)}>
              <Check size={17} /> {t("Close alarm")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
