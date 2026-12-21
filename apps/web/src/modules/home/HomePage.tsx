import { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Brain,
  Calculator,
  CalendarDays,
  Clock3,
  Dna,
  FileText,
  Languages,
  ListChecks,
  Palette,
  Plus,
  Settings,
  StickyNote,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { SUBJECTS } from "@bac/shared";
import { useStudentMe } from "../auth/useAuth";
import { usePlannerStore } from "../planner/plannerStore";
import { usePdfProgressStore } from "../program/pdfProgressStore";
import { SearchBar } from "../student-shell/SearchBar";
import { StudyStatsSection } from "../stats/StudyStatsSection";
import { useCountdown } from "./useCountdown";

const SUBJECT_ICONS: Record<(typeof SUBJECTS)[number], LucideIcon> = {
  math: Calculator,
  physics: Atom,
  svt: Dna,
  english: Languages,
  philosophy: Brain,
};

const SUBJECT_STYLES: Record<(typeof SUBJECTS)[number], string> = {
  math: "bg-cyan-400/10 text-cyan-400",
  physics: "bg-emerald-400/10 text-emerald-400",
  svt: "bg-amber-400/10 text-amber-400",
  english: "bg-violet-400/10 text-violet-300",
  philosophy: "bg-blue-400/10 text-blue-400",
};

const QUICK_TOOLS = [
  { key: "focus", to: "/focus", icon: Timer, color: "text-amber-400", tile: "bg-amber-400/10" },
  { key: "notes", to: "/notes", icon: StickyNote, color: "text-rose-400", tile: "bg-rose-400/10" },
  { key: "canvas", to: "/canvas", icon: Palette, color: "text-violet-300", tile: "bg-violet-300/10" },
  { key: "settings", to: "/settings", icon: Settings, color: "text-emerald-400", tile: "bg-emerald-400/10" },
] as const;

function localDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function HomeOrbitIllustration() {
  return (
    <svg className="home-orbit-art" viewBox="0 0 400 320" aria-hidden="true">
      <defs>
        <linearGradient id="home-orbit-line" x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="#d6caff" stopOpacity="0.18" />
          <stop offset="48%" stopColor="#b7a0ff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#8d70f2" stopOpacity="0.24" />
        </linearGradient>
        <radialGradient id="home-planet-fill" cx="30%" cy="26%" r="76%">
          <stop offset="0%" stopColor="#e3d9ff" />
          <stop offset="13%" stopColor="#a890ff" />
          <stop offset="48%" stopColor="#6950c5" />
          <stop offset="82%" stopColor="#34236f" />
          <stop offset="100%" stopColor="#100c22" />
        </radialGradient>
        <radialGradient id="home-planet-shadow" cx="34%" cy="28%" r="72%">
          <stop offset="48%" stopColor="#06050b" stopOpacity="0" />
          <stop offset="100%" stopColor="#050409" stopOpacity="0.92" />
        </radialGradient>
        <filter id="home-planet-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <clipPath id="home-planet-clip"><circle cx="200" cy="160" r="57" /></clipPath>
      </defs>

      <circle className="home-orbit-dots" cx="200" cy="160" r="145" />
      <ellipse className="home-orbit-ring home-orbit-ring--back" cx="200" cy="160" rx="168" ry="52" transform="rotate(-18 200 160)" />
      <ellipse className="home-orbit-ring home-orbit-ring--back home-orbit-ring--tilt" cx="200" cy="160" rx="145" ry="78" transform="rotate(22 200 160)" />

      <g className="home-orbit-planet">
        <circle cx="200" cy="160" r="59" fill="#8870e8" opacity="0.24" filter="url(#home-planet-glow)" />
        <circle cx="200" cy="160" r="57" fill="url(#home-planet-fill)" />
        <g clipPath="url(#home-planet-clip)" className="home-planet-bands">
          <path d="M130 132 C166 118 226 124 270 108" />
          <path d="M129 149 C169 135 232 140 271 127" />
          <path d="M128 173 C171 158 230 166 273 151" />
          <path d="M135 194 C172 180 229 187 267 175" />
        </g>
        <circle cx="200" cy="160" r="57" fill="url(#home-planet-shadow)" />
        <circle cx="200" cy="160" r="56" fill="none" stroke="#ded4ff" strokeOpacity="0.35" strokeWidth="1.2" />
      </g>

      <ellipse className="home-orbit-ring home-orbit-ring--front" cx="200" cy="160" rx="168" ry="52" transform="rotate(-18 200 160)" />
      <ellipse className="home-orbit-ring home-orbit-ring--front home-orbit-ring--tilt" cx="200" cy="160" rx="145" ry="78" transform="rotate(22 200 160)" />

      <g className="home-satellite-orbit">
        <g className="home-satellite" transform="translate(342 62) rotate(42)">
          <rect x="-7" y="-7" width="14" height="14" rx="2" fill="#b9a6ff" stroke="#f0eaff" strokeWidth="1.3" />
          <rect x="-25" y="-3.5" width="12" height="7" rx="1" fill="#7156c7" stroke="#d5c8ff" strokeWidth="1" />
          <rect x="13" y="-3.5" width="12" height="7" rx="1" fill="#7156c7" stroke="#d5c8ff" strokeWidth="1" />
          <path d="M0 -8 L0 -16 M-3 -16 L3 -16" fill="none" stroke="#ece6ff" strokeWidth="1.4" strokeLinecap="round" />
          <circle cy="-17" r="1.6" fill="#f7f3ff" />
        </g>
      </g>

      <circle className="home-orbit-star home-orbit-star--one" cx="55" cy="74" r="3" />
      <circle className="home-orbit-star home-orbit-star--two" cx="80" cy="227" r="4" />
      <circle className="home-orbit-star home-orbit-star--three" cx="342" cy="236" r="2.5" />
      <circle className="home-orbit-star home-orbit-star--four" cx="202" cy="306" r="5" />
    </svg>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  const { data: student } = useStudentMe();
  const navigate = useNavigate();
  const blocks = usePlannerStore((state) => state.blocks);
  const deadlines = usePlannerStore((state) => state.deadlines);
  const today = localDateIso();
  const todaysBlocks = useMemo(
    () => blocks.filter((block) => block.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [blocks, today],
  );
  const nextBlocks = useMemo(
    () => blocks.filter((block) => block.date >= today).sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
    [blocks, today],
  );
  const upcomingDeadlines = useMemo(
    () => deadlines.filter((deadline) => !deadline.done && deadline.date >= today).sort((a, b) => a.date.localeCompare(b.date)),
    [deadlines, today],
  );
  const recents = usePdfProgressStore((state) => state.recents);
  const countdown = useCountdown("2027-06-04T00:00:00");
  const formattedDays = new Intl.NumberFormat().format(countdown.days);

  return (
    <div className="space-y-7 sm:space-y-8">
      <section
        className="home-hero relative isolate grid min-h-[300px] overflow-hidden rounded-[28px] border md:grid-cols-[0.9fr_1.1fr] lg:min-h-[340px]"
        aria-labelledby="home-title"
      >
        <div className="home-orbit-stage pointer-events-none flex items-center justify-center px-4 pt-3 md:px-7 md:py-5">
          <HomeOrbitIllustration />
        </div>
        <div className="flex flex-col justify-center px-5 pb-4 sm:px-8 sm:pb-5 md:py-4 md:pr-10 lg:pr-12">
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/85 sm:text-[10px]">{t("home.badge")}</p>
          <h1 id="home-title" className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[34px] font-bold leading-[1.02] tracking-[-0.055em] text-white sm:text-[42px] md:text-[46px] lg:text-[52px]">
            <span>{t("home.welcomeBack")}</span>
            <span>{student?.fullName || t("home.defaultName")}!</span>
          </h1>
          {student?.filiere && (
            <span className="mt-2 w-fit rounded-full border border-white/[0.15] bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/80">
              {t("home.trackLabel")} <span className="ml-1 text-white">{student.filiere}</span>
            </span>
          )}
          <p className="mt-2 max-w-[500px] text-xs leading-5 text-white/75 sm:text-sm sm:leading-6">{t("home.heroSubtitle")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => navigate("/planner")}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-lavender-strong px-4 py-2.5 text-xs font-semibold text-black shadow-[0_8px_25px_-12px_rgba(143,123,255,0.85)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/80"
            >
              <Plus className="h-4 w-4 text-violet-200" aria-hidden="true" />{t("home.planSession")}
            </button>
            <button
              onClick={() => navigate("/news")}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.2] bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/70"
            >
              <CalendarDays className="h-4 w-4 text-violet-300" aria-hidden="true" />{t("home.openNews")}
            </button>
          </div>
        </div>
      </section>

      <StudyStatsSection />

      <section aria-label={t("home.yourSubjects")} className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300/75">{t("home.quickAccess")}</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">{t("home.yourSubjects")}</h2>
          </div>
          <SearchBar className="w-full sm:max-w-[390px]" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {SUBJECTS.map((subject, index) => {
          const Icon = SUBJECT_ICONS[subject];
          return (
            <button
              key={subject}
              onClick={() => navigate(`/program?subject=${subject}`)}
              className="home-subject-card group min-h-[92px] rounded-2xl p-3 text-left transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 sm:min-h-[84px] sm:p-3.5"
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${SUBJECT_STYLES[subject]}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2 block text-xs font-semibold text-white">{t(`subjects.${subject}`)}</span>
              <span className="mt-0.5 block text-[9px] text-white/55">{t("home.openSubject")}</span>
              <span className="sr-only">{t("home.subjectOf", { index: index + 1, total: SUBJECTS.length })}</span>
            </button>
          );
        })}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]" aria-label={t("home.quickAccess")}>
      <section className="home-dashboard-panel rounded-[22px] p-4 sm:p-5" aria-labelledby="tools-heading">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300/75">{t("home.quickAccess")}</p>
            <h2 id="tools-heading" className="mt-1 text-lg font-semibold tracking-tight text-white">{t("home.studyTools")}</h2>
          </div>
          <span className="hidden text-[10px] text-white/35 sm:block">{QUICK_TOOLS.length} tools</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {QUICK_TOOLS.map(({ key, to, icon: Icon, color, tile }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="home-tool-card group flex min-h-[60px] items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:border-violet-300/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60 sm:px-3.5"
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tile} ${color}`}><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold text-white/90">{t(`home.tools.${key}.title`)}</span>
                <span className="mt-0.5 block truncate text-[9px] text-white/45">{t(`home.tools.${key}.detail`)}</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-violet-300/80 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

        <section className="home-dashboard-panel rounded-[22px] p-4 sm:p-5" aria-labelledby="recent-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300/75">{t("home.continueLearning")}</p>
              <h2 id="recent-heading" className="mt-1 text-lg font-semibold text-white">{t("home.recentlyOpened")}</h2>
            </div>
            <button onClick={() => navigate("/program")} className="text-[10px] font-semibold text-violet-300 hover:text-white">{t("home.program")}</button>
          </div>
          {recents.length ? (
            <ul className="space-y-2">
              {recents.slice(0, 4).map((recent) => (
                <li key={recent.fileId}>
                  <button
                    onClick={() => navigate(`/program/viewer/${recent.fileId}?filiere=${encodeURIComponent(recent.filiere)}&name=${encodeURIComponent(recent.name)}${recent.subject ? `&subject=${encodeURIComponent(recent.subject)}` : ""}`)}
                    className="home-tool-card flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:border-violet-300/35"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-xs text-white/85">{recent.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-[142px] flex-col items-start justify-center rounded-xl border border-dashed border-white/[0.12] bg-black/20 px-4 py-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-300/[0.09] text-violet-300"><FileText className="h-4 w-4" /></span>
              <p className="mt-3 text-sm font-medium text-white/85">{t("home.libraryReadyTitle")}</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-white/45">{t("home.libraryReadyDetail")}</p>
            </div>
          )}
        </section>
      </section>

      <section aria-labelledby="pulse-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300/75">{t("home.today")}</p>
            <h2 id="pulse-heading" className="mt-1 text-xl font-semibold tracking-tight text-white">{t("home.studyPulse")}</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="home-countdown-badge flex items-center gap-2 rounded-xl px-3 py-2" aria-label={t("home.daysRemaining")} title={t("home.untilJune2027")}>
              <Clock3 className="h-4 w-4 text-violet-300" aria-hidden="true" />
              <span className="text-sm font-bold tabular-nums text-white">{formattedDays}</span>
              <span className="text-[10px] text-white/50">{t("home.days")}</span>
            </div>
            <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-[10px] font-semibold text-white/65 transition hover:bg-white/[0.04] hover:text-white">{t("home.openPlanner")} <ArrowRight className="h-3.5 w-3.5 text-violet-300" /></button>
          </div>
        </div>

        <button onClick={() => navigate("/planner")} className="home-today-card flex w-full items-center gap-3 rounded-[20px] p-4 text-left transition sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.1] text-violet-200"><CalendarDays className="h-5 w-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-violet-200/75">{t("home.yourSchedule")}</span>
            <span className="mt-1 block truncate text-base font-semibold text-white">{todaysBlocks[0]?.title ?? t("home.noSessionPlanned")}</span>
            <span className="mt-0.5 block truncate text-[10px] text-white/50">{todaysBlocks[0] ? `${todaysBlocks[0].startTime} · ${todaysBlocks[0].subject || t("home.general")}` : t("home.addSessionHint")}</span>
          </span>
          <span className="hidden items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.035] px-3 py-2 text-[10px] font-semibold text-white/65 sm:inline-flex">{t("home.openPlanner")}<ArrowRight className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" /></span>
        </button>

        <div className="grid gap-3 lg:grid-cols-2">
          <section className="home-dashboard-panel rounded-[20px] p-4 sm:p-5" aria-labelledby="next-heading">
            <div className="flex items-center justify-between gap-3">
              <h3 id="next-heading" className="text-base font-semibold text-white">{t("home.nextUp")}</h3>
              <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/70">{t("home.seeAll")} <ArrowRight className="h-3 w-3 text-violet-300" /></button>
            </div>
            {nextBlocks.length ? (
              <ul className="mt-3 space-y-2">
                {nextBlocks.slice(0, 3).map((block) => (
                  <li key={block.id} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-black/50 px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-300/[0.08] text-violet-300"><Clock3 className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-white/90">{block.title}</span><span className="mt-0.5 block text-[9px] text-white/45">{block.date} · {block.startTime}</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex min-h-[135px] flex-col items-center justify-center text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-violet-300"><CalendarDays className="h-5 w-5" /></span>
                <p className="mt-2.5 text-xs font-medium text-white/85">{t("home.dayIsOpen")}</p>
                <p className="mt-1 text-[9px] text-white/50">{t("home.firstBlockHint")}</p>
                <button onClick={() => navigate("/planner")} className="mt-3 rounded-lg border border-white/[0.14] bg-[#191919] px-3 py-2 text-[10px] font-semibold text-white/85 hover:border-violet-300/30">{t("home.planSession")}</button>
              </div>
            )}
          </section>

          <section className="home-dashboard-panel rounded-[20px] p-4 sm:p-5" aria-labelledby="horizon-heading">
            <div className="flex items-center justify-between gap-3">
              <h3 id="horizon-heading" className="text-base font-semibold text-white">{t("home.onTheHorizon")}</h3>
              <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/70">{t("home.seeAll")} <ArrowRight className="h-3 w-3 text-violet-300" /></button>
            </div>
            {upcomingDeadlines.length ? (
              <ul className="mt-3 space-y-2">
                {upcomingDeadlines.slice(0, 3).map((deadline) => (
                  <li key={deadline.id} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-black/50 px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/10 text-amber-400"><ListChecks className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-white/90">{deadline.title}</span><span className="mt-0.5 block text-[9px] text-white/45">{deadline.type} · {deadline.date}</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex min-h-[135px] flex-col items-center justify-center text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-violet-300"><Clock3 className="h-5 w-5" /></span>
                <p className="mt-2.5 text-xs font-medium text-white/85">{t("home.noUpcomingDeadlines")}</p>
                <p className="mt-1 text-[9px] text-white/50">{t("home.deadlinesHint")}</p>
                <button onClick={() => navigate("/planner")} className="mt-3 rounded-lg border border-white/[0.14] bg-[#191919] px-3 py-2 text-[10px] font-semibold text-white/85 hover:border-violet-300/30">{t("home.openPlanner")}</button>
              </div>
            )}
          </section>
        </div>

      </section>

      <section
        className="home-countdown-banner relative isolate overflow-hidden rounded-[22px] p-5 sm:p-7"
        aria-labelledby="countdown-banner-heading"
      >
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-violet-300/75">{t("home.baccalaureate2027")}</p>
            <h2 id="countdown-banner-heading" className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
              {t("home.daysRemaining")}
            </h2>
            <p className="mt-1 text-xs text-white/50">{t("home.untilJune2027")}</p>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold tabular-nums leading-none tracking-tight text-white sm:text-6xl">{formattedDays}</span>
            <span className="text-sm font-medium text-white/50">{t("home.days")}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
