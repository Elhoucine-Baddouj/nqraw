import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Clock3, TrendingUp } from "lucide-react";
import { SUBJECTS, type Subject } from "@bac/shared";
import { lastSevenDays, useStudyTimeStore } from "./studyTimeStore";

/** Stable, distinct subject colors; each mark is also identified by its visible subject label. */
const SUBJECT_COLORS: Record<Subject, string> = {
  math: "#338ced",
  physics: "#e76624",
  svt: "#00a888",
  english: "#d28e05",
  philosophy: "#e24d8b",
};

function formatDuration(totalSeconds: number): string {
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 1) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function StudyStatsSection() {
  const { t, i18n } = useTranslation();
  const dailySeconds = useStudyTimeStore((state) => state.dailySeconds);
  const subjectSeconds = useStudyTimeStore((state) => state.subjectSeconds);

  const days = useMemo(() => lastSevenDays(dailySeconds), [dailySeconds]);
  const todayKey = days[days.length - 1]?.date;
  const maxDailySeconds = Math.max(1, ...days.map((day) => day.seconds));
  const weekTotalSeconds = days.reduce((sum, day) => sum + day.seconds, 0);

  const subjectTotals = SUBJECTS.map((subject) => ({ subject, seconds: subjectSeconds[subject] ?? 0 }));
  const totalSubjectSeconds = subjectTotals.reduce((sum, entry) => sum + entry.seconds, 0);

  return (
    <section aria-labelledby="stats-heading" className="space-y-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300/80">{t("stats.eyebrow")}</p>
        <h2 id="stats-heading" className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
          {t("stats.title")}
        </h2>
      </div>

      <div className="grid items-stretch gap-3.5 lg:grid-cols-2">
        <article className="study-stat-card rounded-[24px] p-4 sm:p-5">
          <header className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <Clock3 className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{t("stats.last7Days")}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-white sm:text-base">{t("stats.timeOnPlatform")}</h3>
            </div>
            <p className="shrink-0 text-right text-lg font-semibold tabular-nums tracking-tight text-white sm:text-xl">
              {formatDuration(weekTotalSeconds)}
            </p>
          </header>

          <div className="mt-6 flex items-end justify-between gap-2 sm:gap-3" role="group" aria-label={t("stats.dailyChartLabel")}>
            {days.map((day) => {
              const isToday = day.date === todayKey;
              const heightPct = day.seconds > 0 ? Math.max(7, (day.seconds / maxDailySeconds) * 100) : 0;
              const weekdayLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: "short" })
                .format(new Date(`${day.date}T00:00:00`))
                .replace(/\.$/, "");
              const accessibleLabel = `${weekdayLabel}: ${formatDuration(day.seconds)}`;
              return (
                <div key={day.date} className="group relative flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div role="img" aria-label={accessibleLabel} className="relative flex h-[104px] w-full items-end justify-center rounded-xl px-1">
                    <div className="flex h-full w-full max-w-[44px] items-end justify-center overflow-hidden rounded-lg bg-white/[0.035]">
                      {day.seconds > 0 && (
                        <div
                          className={`w-full rounded-t-md transition-[height,opacity] duration-500 ${isToday ? "bg-gradient-to-t from-violet-700 via-violet-500 to-violet-300 shadow-[0_0_20px_-8px_rgba(167,139,250,0.9)]" : "bg-gradient-to-t from-violet-900/70 to-violet-400/65"}`}
                          style={{ height: `${heightPct}%` }}
                        />
                      )}
                    </div>
                    <span className="pointer-events-none absolute -top-6 whitespace-nowrap rounded-md border border-white/10 bg-[#15131c] px-2 py-1 text-[10px] font-medium tabular-nums text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
                      {formatDuration(day.seconds)}
                    </span>
                  </div>
                  <span className={`w-full max-w-full truncate text-center text-[11px] font-medium ${isToday ? "text-violet-100" : "text-white/45"}`}>{weekdayLabel}</span>
                  {isToday && <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-violet-300" aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        </article>

        <article className="study-stat-card rounded-[24px] p-4 sm:p-5">
          <header className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <TrendingUp className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{t("stats.allTime")}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-white sm:text-base">{t("stats.timePerSubject")}</h3>
            </div>
            <p className="shrink-0 text-right text-lg font-semibold tabular-nums tracking-tight text-white sm:text-xl">
              {formatDuration(totalSubjectSeconds)}
            </p>
          </header>

          {totalSubjectSeconds === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-white/[0.12] bg-black/20 px-4 py-6 text-center text-xs leading-5 text-white/45">
              {t("stats.noSubjectTime")}
            </p>
          ) : (
            <div className="mt-5 space-y-3.5" role="list" aria-label={t("stats.timePerSubject")}>
              {subjectTotals.map(({ subject, seconds }) => {
                // Part du temps total (toutes matières confondues), pas relatif à la matière la plus
                // étudiée — sinon la première matière ouverte reste "pleine" indéfiniment (cf. bug signalé).
                const sharePct = totalSubjectSeconds > 0 ? (seconds / totalSubjectSeconds) * 100 : 0;
                const widthPct = seconds > 0 ? Math.max(2, sharePct) : 0;
                return (
                  <div key={subject} role="listitem">
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-white/80">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: SUBJECT_COLORS[subject] }} aria-hidden="true" />
                        <span className="truncate">{t(`subjects.${subject}`)}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-white/55">
                        {formatDuration(seconds)} <span className="text-white/30">· {Math.round(sharePct)}%</span>
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-white/[0.055]"
                      role="progressbar"
                      aria-label={t(`subjects.${subject}`)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(sharePct)}
                    >
                      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${widthPct}%`, backgroundColor: SUBJECT_COLORS[subject] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
