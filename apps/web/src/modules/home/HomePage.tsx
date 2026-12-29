import { useMemo } from "react";
import {
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CalendarDays,
  Clock3,
  FileText,
  Palette,
  Plus,
  StickyNote,
  Timer,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { isRtlLanguage } from "../../lib/i18n";
import { useStudentMe } from "../auth/useAuth";
import { type PlanningBlock, usePlannerStore } from "../planner/plannerStore";
import { type ScheduleSlot, useScheduleStore } from "../planner/scheduleStore";
import { usePdfProgressStore } from "../program/pdfProgressStore";
import { StudyStatsSection } from "../stats/StudyStatsSection";
import { useCountdown } from "./useCountdown";

const QUICK_TOOLS = [
  { key: "focus", to: "/focus", icon: Timer, color: "text-amber-400", tile: "bg-amber-400/10" },
  { key: "notes", to: "/notes", icon: StickyNote, color: "text-rose-400", tile: "bg-rose-400/10" },
  { key: "canvas", to: "/canvas", icon: Palette, color: "text-violet-300", tile: "bg-violet-300/10" },
  { key: "calculator", to: "/calculator", icon: Calculator, color: "text-sky-400", tile: "bg-sky-400/10" },
] as const;

/** Index = Date#getDay() (0 = dimanche .. 6 = samedi). */
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
/** Lundi en premier, dimanche en dernier — ordre d'affichage d'un emploi du temps classique. */
const DAY_ROWS = [1, 2, 3, 4, 5, 6, 0];
const HOUR_COLUMN_WIDTH = 64;
const DAY_LABEL_WIDTH = 44;
const DEFAULT_RANGE_START_HOUR = 8;
const DEFAULT_RANGE_END_HOUR = 18;

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

/** Position physique (depuis la gauche de la piste horaire) d'un point exprimé en pixels "chronologiques"
 * (0 = début de la plage affichée). En arabe (RTL), on inverse nous-mêmes cette position — plutôt que de
 * s'appuyer sur `dir` pour un positionnement absolu, qui reste toujours physique — afin que l'axe horaire
 * se lise bien de droite à gauche, aux côtés des heures et des blocs qui restent alignés entre eux. */
function mirroredLeft(chronologicalLeft: number, trackWidth: number, isRtl: boolean): number {
  return isRtl ? trackWidth - chronologicalLeft : chronologicalLeft;
}

/** Vrai emploi du temps : les jours en lignes, un axe horaire partagé en colonnes — chaque séance
 * est positionnée/dimensionnée en pixels selon son heure réelle, pas listée comme une simple carte. */
function WeeklyScheduleGrid({ slots }: { slots: ScheduleSlot[] }) {
  const { t, i18n } = useTranslation();
  const isRtl = isRtlLanguage(i18n.resolvedLanguage);
  // Les noms de jours arabes complets ("الأربعاء"...) sont bien plus larges que les abréviations
  // latines ("Wed") : la colonne des jours doit s'élargir en conséquence, sinon le texte déborde.
  const dayLabelWidth = isRtl ? 84 : DAY_LABEL_WIDTH;
  const times = slots.flatMap((slot) => [parseTimeToMinutes(slot.startTime), parseTimeToMinutes(slot.endTime)]);
  const rangeStartHour = times.length ? Math.floor(Math.min(...times) / 60) : DEFAULT_RANGE_START_HOUR;
  const rangeEndHour = times.length ? Math.max(Math.ceil(Math.max(...times) / 60), rangeStartHour + 1) : DEFAULT_RANGE_END_HOUR;
  const hourSpan = rangeEndHour - rangeStartHour;
  const trackWidth = hourSpan * HOUR_COLUMN_WIDTH;
  // Un repère par limite d'heure (hourSpan + 1), pas un par colonne : l'étiquette "08:00" est
  // ancrée exactement sur le trait vertical qui marque 8h, plutôt que centrée dans une case —
  // on peut donc lire une séance "8:00 à 10:00" directement sur les repères, sans approximation.
  const ticks = Array.from({ length: hourSpan + 1 }, (_, index) => rangeStartHour + index);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowDay = now.getDay();
  const showNowLine = nowMinutes >= rangeStartHour * 60 && nowMinutes <= rangeEndHour * 60;
  const nowLeft = mirroredLeft(((nowMinutes - rangeStartHour * 60) / 60) * HOUR_COLUMN_WIDTH, trackWidth, isRtl);

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="overflow-x-auto">
      <div style={{ width: dayLabelWidth + trackWidth }}>
        <div className="flex">
          <div style={{ width: dayLabelWidth }} className="shrink-0" />
          <div className="relative shrink-0" style={{ width: trackWidth, height: 16 }}>
            {ticks.map((hour, index) => {
              const pos = mirroredLeft(index * HOUR_COLUMN_WIDTH, trackWidth, isRtl);
              const translate = pos <= 0 ? "0%" : pos >= trackWidth ? "-100%" : "-50%";
              return (
                <span
                  key={hour}
                  className="absolute top-0 text-[9px] font-semibold tabular-nums text-white/45"
                  style={{ left: pos, transform: `translateX(${translate})` }}
                >
                  {String(hour % 24).padStart(2, "0")}:00
                </span>
              );
            })}
          </div>
        </div>
        {DAY_ROWS.map((day) => {
          const daySlots = slots.filter((slot) => slot.dayOfWeek === day);
          const isToday = day === nowDay;
          return (
            <div key={day} className={`flex items-center border-t border-white/[0.06] py-1.5 ${isToday ? "bg-violet-400/[0.05]" : ""}`}>
              <div
                style={{ width: dayLabelWidth }}
                className={`shrink-0 truncate text-[9px] font-bold uppercase tracking-[0.1em] ${isToday ? "text-violet-300" : "text-white/50"}`}
              >
                {t(`schedule.days.${DAY_KEYS[day]}`)}
              </div>
              <div className="relative shrink-0" style={{ width: trackWidth, height: 34 }}>
                {ticks.map((hour, index) => (
                  <div
                    key={hour}
                    className="absolute inset-y-0 border-l border-white/[0.05]"
                    style={{ left: Math.max(Math.min(mirroredLeft(index * HOUR_COLUMN_WIDTH, trackWidth, isRtl), trackWidth - 1), 0) }}
                  />
                ))}
                {isToday && showNowLine && (
                  <div className="absolute inset-y-0 w-px bg-rose-400/70" style={{ left: nowLeft }} aria-hidden="true" />
                )}
                {daySlots.map((slot) => {
                  const startMin = parseTimeToMinutes(slot.startTime) - rangeStartHour * 60;
                  const endMin = parseTimeToMinutes(slot.endTime) - rangeStartHour * 60;
                  const chronologicalLeft = (startMin / 60) * HOUR_COLUMN_WIDTH;
                  const width = Math.max(((endMin - startMin) / 60) * HOUR_COLUMN_WIDTH, 30);
                  const left = isRtl ? trackWidth - chronologicalLeft - width : chronologicalLeft;
                  return (
                    <div
                      key={slot.id}
                      title={`${slot.title} (${slot.startTime}-${slot.endTime})`}
                      className={`absolute top-0.5 bottom-0.5 flex flex-col justify-center overflow-hidden rounded-lg border px-1.5 py-0.5 leading-tight shadow-[0_2px_8px_-4px_rgba(0,0,0,0.5)] ${
                        slot.type === "Soutien"
                          ? "border-amber-400/30 bg-amber-400/15 text-amber-200"
                          : "border-violet-400/25 bg-violet-400/[0.16] text-violet-200"
                      }`}
                      style={{ left, width }}
                    >
                      <span className="block truncate text-[9px] font-semibold">{slot.title}</span>
                      {width > 56 && (
                        <span dir="ltr" className="block truncate text-[8px] tabular-nums opacity-70">
                          {slot.startTime}-{slot.endTime}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function localDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Les examens antérieurs à cette fonctionnalité (ou sans heure saisie) n'ont pas de startTime :
 * on retombe sur 08:00, une heure de cours plausible, plutôt que de planter sur une date invalide. */
function examTargetIso(block: PlanningBlock): string {
  return `${block.date}T${block.startTime || "08:00"}:00`;
}

interface PulseEntry {
  id: string;
  kind: "exam" | "block";
  title: string;
  subject: string;
  startTime: string;
  targetIso: string;
}

/** Une ligne de "pouls d'étude" : une séance du jour ou le prochain examen, chacune avec son
 * propre compte à rebours — jours seuls s'il en reste au moins un, sinon heures + minutes. */
function PulseRow({ entry, onClick }: { entry: PulseEntry; onClick: () => void }) {
  const { t } = useTranslation();
  const countdown = useCountdown(entry.targetIso);
  const remaining =
    countdown.days >= 1
      ? t("home.remainingDays", { count: countdown.days })
      : t("home.remainingTime", { hours: countdown.hours, minutes: countdown.minutes });
  const isExam = entry.kind === "exam";
  const Icon = isExam ? AlarmClock : CalendarDays;

  return (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-white/[0.03] sm:px-4">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
          isExam ? "border-amber-300/25 bg-amber-400/[0.12] text-amber-200" : "border-violet-300/20 bg-violet-300/[0.1] text-violet-200"
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[8px] font-bold uppercase tracking-[0.16em] ${isExam ? "text-amber-200/75" : "text-violet-200/75"}`}>
          {isExam ? t("home.nextExam.eyebrow") : t("home.yourSchedule")}
        </span>
        <span className="mt-0.5 block truncate text-sm font-semibold text-white">{entry.title}</span>
        <span className="mt-0.5 block truncate text-[10px] text-white/50">
          {[entry.startTime, entry.subject || t("home.general")].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span
        dir="ltr"
        className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-semibold tabular-nums ${
          isExam ? "border-amber-300/25 bg-amber-400/[0.1] text-amber-200" : "border-violet-300/20 bg-violet-300/[0.08] text-violet-200"
        }`}
      >
        {remaining}
      </span>
    </button>
  );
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
  const scheduleSlots = useScheduleStore((state) => state.slots);
  const today = localDateIso();
  const todaysBlocks = useMemo(
    () => blocks.filter((block) => block.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [blocks, today],
  );
  // Une seule liste "pouls du jour" : les séances du jour (hors examen) + le prochain examen à
  // venir, chacun avec son propre compte à rebours — plutôt que deux encadrés séparés comme avant.
  const pulseEntries = useMemo<PulseEntry[]>(() => {
    const now = Date.now();
    const todaysEntries: PulseEntry[] = todaysBlocks
      .filter((block) => block.type !== "Exam")
      .map((block) => ({
        id: block.id,
        kind: "block",
        title: block.title,
        subject: block.subject,
        startTime: block.startTime,
        targetIso: `${block.date}T${block.startTime}:00`,
      }));
    // Tous les examens à venir (pas seulement le plus proche) : chacun garde sa propre ligne.
    const examEntries: PulseEntry[] = blocks
      .filter((block) => block.type === "Exam")
      .map((block) => ({ block, targetIso: examTargetIso(block) }))
      .filter(({ targetIso }) => new Date(targetIso).getTime() >= now)
      .map(({ block, targetIso }) => ({
        id: block.id,
        kind: "exam" as const,
        title: block.title,
        subject: block.subject,
        startTime: block.startTime,
        targetIso,
      }));
    return [...todaysEntries, ...examEntries].sort((a, b) => new Date(a.targetIso).getTime() - new Date(b.targetIso).getTime());
  }, [todaysBlocks, blocks]);
  const weeklySchedule = useMemo(
    () => [...scheduleSlots].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [scheduleSlots],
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
          <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-[10px] font-semibold text-white/65 transition hover:bg-white/[0.04] hover:text-white">{t("home.openPlanner")} <ArrowRight className="h-3.5 w-3.5 text-violet-300" /></button>
        </div>

        <div className="home-today-card divide-y divide-white/[0.06] overflow-hidden rounded-[20px]">
          {pulseEntries.length ? (
            pulseEntries.map((entry) => (
              <PulseRow key={`${entry.kind}-${entry.id}`} entry={entry} onClick={() => navigate("/planner")} />
            ))
          ) : (
            <button onClick={() => navigate("/planner")} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition sm:px-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-300/20 bg-violet-300/[0.1] text-violet-200"><CalendarDays className="h-4 w-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[8px] font-bold uppercase tracking-[0.16em] text-violet-200/75">{t("home.yourSchedule")}</span>
                <span className="mt-0.5 block truncate text-sm font-semibold text-white">{t("home.noSessionPlanned")}</span>
                <span className="mt-0.5 block truncate text-[10px] text-white/50">{t("home.addSessionHint")}</span>
              </span>
              <span className="hidden items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.035] px-3 py-2 text-[10px] font-semibold text-white/65 sm:inline-flex">{t("home.openPlanner")}<ArrowRight className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" /></span>
            </button>
          )}
        </div>

        <section className="home-dashboard-panel rounded-[20px] p-4 sm:p-5" aria-labelledby="schedule-heading">
          <div className="flex items-center justify-between gap-3">
            <h3 id="schedule-heading" className="text-base font-semibold text-white">{t("home.weeklySchedule")}</h3>
            <button onClick={() => navigate("/planner")} className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/70">{t("home.seeAll")} <ArrowRight className="h-3 w-3 text-violet-300" /></button>
          </div>
          {weeklySchedule.length ? (
            <div className="mt-3">
              <WeeklyScheduleGrid slots={weeklySchedule} />
            </div>
          ) : (
            <div className="flex min-h-[135px] flex-col items-center justify-center text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-violet-300"><Clock3 className="h-5 w-5" /></span>
              <p className="mt-2.5 text-xs font-medium text-white/85">{t("home.noWeeklySessions")}</p>
              <p className="mt-1 text-[9px] text-white/50">{t("home.scheduleHint")}</p>
              <button onClick={() => navigate("/planner")} className="mt-3 rounded-lg border border-white/[0.14] bg-[#191919] px-3 py-2 text-[10px] font-semibold text-white/85 hover:border-violet-300/30">{t("home.openPlanner")}</button>
            </div>
          )}
        </section>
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
