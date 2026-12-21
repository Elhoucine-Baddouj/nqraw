import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Clock3, FileText, Star } from "lucide-react";
import { usePdfProgressStore } from "../program/pdfProgressStore";
import { lastSevenDays, useStudyTimeStore } from "./studyTimeStore";

const FAVORITES_PAGE_SIZE = 4;

function formatDuration(totalSeconds: number): string {
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 1) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

function openViewerPath(fileId: string, filiere: string, name: string, subject?: string): string {
  const params = new URLSearchParams({ filiere, name });
  if (subject) params.set("subject", subject);
  return `/program/viewer/${fileId}?${params.toString()}`;
}

export function StudyStatsSection() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dailySeconds = useStudyTimeStore((state) => state.dailySeconds);
  const favorites = usePdfProgressStore((state) => state.favorites);
  const [expanded, setExpanded] = useState(false);

  const days = useMemo(() => lastSevenDays(dailySeconds), [dailySeconds]);
  const todayKey = days[days.length - 1]?.date;
  const maxDailySeconds = Math.max(1, ...days.map((day) => day.seconds));
  const weekTotalSeconds = days.reduce((sum, day) => sum + day.seconds, 0);

  const visibleFavorites = expanded ? favorites : favorites.slice(0, FAVORITES_PAGE_SIZE);
  const hiddenCount = favorites.length - visibleFavorites.length;

  return (
    <section aria-labelledby="stats-heading" className="space-y-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300/80">{t("stats.eyebrow")}</p>
        <h2 id="stats-heading" className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
          {t("stats.title")}
        </h2>
      </div>

      <div className="grid items-start gap-3.5 lg:grid-cols-2">
        <article className="study-stat-card flex min-h-[200px] flex-col rounded-[24px] p-3 sm:p-3.5">
          <header className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{t("stats.last7Days")}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-white sm:text-base">{t("stats.timeOnPlatform")}</h3>
            </div>
            <p className="shrink-0 text-right text-base font-semibold tabular-nums tracking-tight text-white sm:text-lg">
              {formatDuration(weekTotalSeconds)}
            </p>
          </header>

          <div className="mt-3 flex items-end justify-between gap-2 sm:gap-3" role="group" aria-label={t("stats.dailyChartLabel")}>
            {days.map((day) => {
              const isToday = day.date === todayKey;
              const heightPct = day.seconds > 0 ? Math.max(7, (day.seconds / maxDailySeconds) * 100) : 0;
              const weekdayLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: "short" })
                .format(new Date(`${day.date}T00:00:00`))
                .replace(/\.$/, "");
              const accessibleLabel = `${weekdayLabel}: ${formatDuration(day.seconds)}`;
              return (
                <div key={day.date} className="group relative flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div role="img" aria-label={accessibleLabel} className="relative flex h-[52px] w-full items-end justify-center rounded-xl px-1">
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

        <article className="study-stat-card flex min-h-[200px] flex-col rounded-[24px] p-3 sm:p-3.5">
          <header className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">{t("stats.pinned")}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-white sm:text-base">{t("stats.favorites")}</h3>
            </div>
            {favorites.length > 0 && (
              <p className="shrink-0 text-right text-base font-semibold tabular-nums tracking-tight text-white sm:text-lg">{favorites.length}</p>
            )}
          </header>

          {favorites.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-white/[0.12] bg-black/20 px-4 py-4 text-center text-xs leading-5 text-white/45">
              {t("stats.noFavorites")}
            </p>
          ) : (
            <div className="mt-3 space-y-1" role="list" aria-label={t("stats.favorites")}>
              {visibleFavorites.map((favorite) => (
                <button
                  key={favorite.fileId}
                  role="listitem"
                  onClick={() => navigate(openViewerPath(favorite.fileId, favorite.filiere, favorite.name, favorite.subject))}
                  className="group flex w-full items-center gap-2 rounded-xl border border-transparent bg-white/[0.025] px-2 py-1.5 text-left transition hover:border-violet-300/20 hover:bg-white/[0.045]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-300/[0.08] text-violet-300">
                    <FileText className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-white/85">{favorite.name}</span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.1em] text-white/35">{favorite.filiere}</span>
                  </span>
                  <Star className="h-3 w-3 shrink-0 fill-violet-300 text-violet-300" aria-hidden="true" />
                </button>
              ))}

              {favorites.length > FAVORITES_PAGE_SIZE && (
                <button
                  onClick={() => setExpanded((value) => !value)}
                  className="w-full rounded-xl py-1 text-center text-xs font-medium text-violet-300 transition hover:text-violet-200"
                >
                  {expanded ? t("stats.showLess") : t("stats.showMore", { count: hiddenCount })}
                </button>
              )}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
