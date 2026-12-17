import { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Brain,
  Calculator,
  CalendarDays,
  Clock3,
  Dna,
  FileText,
  Languages,
  ListChecks,
  Palette,
  Settings,
  Sparkles,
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

const SUBJECT_ICONS: Record<(typeof SUBJECTS)[number], LucideIcon> = {
  math: Calculator,
  physics: Atom,
  svt: Dna,
  english: Languages,
  philosophy: Brain,
};

const QUICK_TOOLS = [
  { key: "focus", to: "/focus", icon: Timer, color: "text-amber-300", tile: "bg-amber-300/10", border: "hover:border-amber-300/30" },
  { key: "notes", to: "/notes", icon: StickyNote, color: "text-rose-300", tile: "bg-rose-300/10", border: "hover:border-rose-300/30" },
  { key: "canvas", to: "/canvas", icon: Palette, color: "text-violet-300", tile: "bg-violet-300/10", border: "hover:border-violet-300/30" },
  { key: "settings", to: "/settings", icon: Settings, color: "text-emerald-300", tile: "bg-emerald-300/10", border: "hover:border-emerald-300/30" },
] as const;

function localDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function HomePage() {
  const { t, i18n } = useTranslation();
  const { data: student } = useStudentMe();
  const navigate = useNavigate();
  const blocks = usePlannerStore((state) => state.blocks);
  const today = localDateIso();
  const todaysBlocks = useMemo(
    () => blocks.filter((block) => block.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [blocks, today],
  );
  const recents = usePdfProgressStore((state) => state.recents);
  const todayLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <div className="space-y-8 sm:space-y-10">
      <section
        className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-black shadow-[0_28px_90px_-45px_rgba(0,0,0,0.9)] sm:rounded-[2rem]"
        aria-labelledby="home-title"
      >
        <div
          className="absolute inset-0 -z-20 bg-cover bg-[center_67%]"
          style={{ backgroundImage: "url('/study-landing-bg-soft.png')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(0,0,0,0.93)_0%,rgba(0,0,0,0.84)_46%,rgba(0,0,0,0.58)_100%)]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full border border-accent-gold/10" aria-hidden="true" />

        <div className="px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          <div className="max-w-4xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent-gold/20 bg-black/25 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-gold sm:text-[11px]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t("home.badge")}
            </div>
            <p className="text-sm font-medium text-white/60">{todayLabel}</p>
            <h1 id="home-title" className="mt-2 text-3xl font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-4xl lg:text-[3.25rem]">
              {t("home.welcomeBack")}<span className="text-accent-gold">, </span><span className="text-white">{student?.fullName || t("home.defaultName")}</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/65 sm:text-base">
              {t("home.heroSubtitle")}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {student?.filiere && (
                <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-xs font-medium text-white/75">
                  {t("home.trackLabel")} <span className="ml-1 font-semibold text-accent-gold">{student.filiere}</span>
                </span>
              )}
              <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-xs font-medium text-white/65">
                {t("home.momentum")}
              </span>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => navigate("/program")}
                className="group inline-flex items-center gap-2 rounded-xl bg-accent-gold px-4 py-3 text-sm font-semibold text-[#171106] shadow-[0_10px_30px_-14px_rgba(243,206,122,0.65)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {t("home.exploreProgram")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
              <button
                onClick={() => navigate("/planner")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm font-medium text-white/85 transition hover:border-accent-gold/35 hover:bg-accent-gold/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70"
              >
                <CalendarDays className="h-4 w-4 text-accent-gold" aria-hidden="true" />
                {t("home.planSession")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <SearchBar className="max-w-md" />

      <section aria-labelledby="subjects-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-gold/80">{t("home.pickUpWhereYouNeed")}</p>
            <h2 id="subjects-heading" className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">{t("home.yourSubjects")}</h2>
          </div>
          <button onClick={() => navigate("/program")} className="group inline-flex items-center gap-1.5 text-sm font-medium text-white/60 transition hover:text-accent-gold">
            {t("home.viewAllResources")}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SUBJECTS.map((subject, index) => {
            const Icon = SUBJECT_ICONS[subject];
            return (
              <button
                key={subject}
                onClick={() => navigate(`/program?subject=${subject}`)}
                className="group relative min-h-[96px] overflow-hidden rounded-2xl border border-white/[0.09] bg-[linear-gradient(145deg,#0b0b0b,#050505)] p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-accent-gold/35 hover:shadow-[0_18px_42px_-28px_rgba(243,206,122,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-4"
              >
                <span className="absolute -right-6 -top-7 h-24 w-24 rounded-full border border-white/[0.04] transition group-hover:border-accent-gold/10" aria-hidden="true" />
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent-gold/20 bg-accent-gold/[0.08] text-accent-gold transition group-hover:bg-accent-gold group-hover:text-[#171106]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-sm font-semibold text-white">{t(`subjects.${subject}`)}</span>
                <span className="mt-0.5 flex items-center justify-between text-[10px] text-white/40">
                  {t("home.openSubject")}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden="true" />
                </span>
                <span className="sr-only">{t("home.subjectOf", { index: index + 1, total: SUBJECTS.length })}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="tools-heading">
        <div className="mb-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-gold/80">{t("home.quickAccess")}</p>
          <h2 id="tools-heading" className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">{t("home.studyTools")}</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {QUICK_TOOLS.map(({ key, to, icon: Icon, color, tile, border }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className={`group flex items-center gap-3 rounded-xl border border-white/[0.09] bg-[#080808] px-3.5 py-3 text-left transition hover:bg-[#0c0c0c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/60 ${border}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tile} ${color}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white/90">{t(`home.tools.${key}.title`)}</span>
                <span className="mt-0.5 block text-xs text-white/40">{t(`home.tools.${key}.detail`)}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-accent-gold/55 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-gold" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <section className="rounded-2xl border border-white/[0.09] bg-[#080808] p-5 sm:rounded-3xl sm:p-6" aria-labelledby="recent-heading">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-gold/20 bg-accent-gold/[0.08] text-accent-gold"><FileText className="h-5 w-5" aria-hidden="true" /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">{t("home.continueLearning")}</p>
                <h2 id="recent-heading" className="mt-0.5 text-base font-semibold text-white">{t("home.recentlyOpened")}</h2>
              </div>
            </div>
            {recents.length > 0 && (
              <button onClick={() => navigate("/program")} className="text-xs font-medium text-accent-gold/80 transition hover:text-accent-gold">{t("home.program")}</button>
            )}
          </div>

          {recents.length === 0 ? (
            <div className="flex min-h-[126px] items-center justify-between gap-4 rounded-xl border border-dashed border-white/10 bg-black/10 px-4 py-4">
              <div>
                <p className="text-sm font-medium text-white/80">{t("home.libraryReadyTitle")}</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-white/45">{t("home.libraryReadyDetail")}</p>
              </div>
              <button onClick={() => navigate("/program")} aria-label={t("home.browseProgram")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent-gold/25 text-accent-gold transition hover:bg-accent-gold hover:text-[#171106]">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <ul className="space-y-2">
              {recents.slice(0, 4).map((recent) => (
                <li key={recent.fileId}>
                  <button
                    onClick={() => navigate(`/program/viewer/${recent.fileId}?filiere=${encodeURIComponent(recent.filiere)}&name=${encodeURIComponent(recent.name)}`)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-transparent bg-white/[0.025] px-3 py-3 text-left transition hover:border-accent-gold/15 hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-white/55 transition group-hover:text-accent-gold"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white/85">{recent.name}</span>
                      <span className="mt-0.5 block text-[10px] uppercase tracking-[0.14em] text-white/35">{recent.filiere} · PDF</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-white/30 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-gold" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.09] bg-[#080808] p-5 sm:rounded-3xl sm:p-6" aria-labelledby="plan-heading">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-gold/20 bg-accent-gold/[0.08] text-accent-gold"><ListChecks className="h-5 w-5" aria-hidden="true" /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">{t("home.oneStepAtATime")}</p>
                <h2 id="plan-heading" className="mt-0.5 text-base font-semibold text-white">{t("home.todaysPlan")}</h2>
              </div>
            </div>
            <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 text-xs font-medium text-accent-gold/80 transition hover:text-accent-gold">
              {t("home.planner")} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {todaysBlocks.length === 0 ? (
            <div className="flex min-h-[126px] items-center justify-between gap-4 rounded-xl border border-dashed border-white/10 bg-black/10 px-4 py-4">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold/75" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-white/80">{t("home.clearDayTitle")}</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-white/45">{t("home.clearDayDetail")}</p>
                </div>
              </div>
              <button onClick={() => navigate("/planner")} className="shrink-0 rounded-lg border border-accent-gold/25 px-3 py-2 text-xs font-semibold text-accent-gold transition hover:bg-accent-gold hover:text-[#171106]">{t("home.openPlanner")}</button>
            </div>
          ) : (
            <ul className="space-y-2">
              {todaysBlocks.slice(0, 4).map((block) => (
                <li key={block.id} className="flex items-center gap-3 rounded-xl border border-transparent bg-white/[0.025] px-3 py-3 transition hover:border-accent-gold/15 hover:bg-white/[0.045]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-gold/[0.08] text-accent-gold"><Clock3 className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white/85">{block.title}</span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.14em] text-white/35">{block.subject} · {block.type}</span>
                  </span>
                  <span className="shrink-0 rounded-lg border border-white/[0.08] bg-black/15 px-2.5 py-1.5 text-[11px] font-medium tabular-nums text-white/60">{block.startTime} - {block.endTime}</span>
                </li>
              ))}
              {todaysBlocks.length > 4 && (
                <li className="pt-1 text-center text-xs text-white/40">{t("home.morePlannedSessions", { count: todaysBlocks.length - 4 })}</li>
              )}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
