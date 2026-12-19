import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Subject } from "@bac/shared";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

/** Conserve large (au-delà des 7 derniers jours affichés) pour une future vue élargie, sans croître sans fin. */
const MAX_DAILY_HISTORY = 60;

interface StudyTimeState {
  /** Secondes actives sur la plateforme, par jour (clé AAAA-MM-JJ). */
  dailySeconds: Record<string, number>;
  /** Secondes actives passées sur le contenu d'une matière, cumulées depuis toujours. */
  subjectSeconds: Partial<Record<Subject, number>>;
  addPlatformSeconds: (seconds: number) => void;
  addSubjectSeconds: (subject: Subject, seconds: number) => void;
}

export function localDateIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function pruneOldDays(dailySeconds: Record<string, number>): Record<string, number> {
  const keys = Object.keys(dailySeconds).sort();
  if (keys.length <= MAX_DAILY_HISTORY) return dailySeconds;
  const next = { ...dailySeconds };
  for (const key of keys.slice(0, keys.length - MAX_DAILY_HISTORY)) delete next[key];
  return next;
}

export const useStudyTimeStore = create<StudyTimeState>()(
  persist(
    (set) => ({
      dailySeconds: {},
      subjectSeconds: {},
      addPlatformSeconds: (seconds) =>
        set((state) => {
          const today = localDateIso();
          const next = { ...state.dailySeconds, [today]: (state.dailySeconds[today] ?? 0) + seconds };
          return { dailySeconds: pruneOldDays(next) };
        }),
      addSubjectSeconds: (subject, seconds) =>
        set((state) => ({
          subjectSeconds: { ...state.subjectSeconds, [subject]: (state.subjectSeconds[subject] ?? 0) + seconds },
        })),
    }),
    {
      name: "study-time",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearStudyTimeLocalData(): void {
  useStudyTimeStore.setState({ dailySeconds: {}, subjectSeconds: {} });
}

export interface DailySecondsEntry {
  date: string;
  seconds: number;
}

/** Les 7 derniers jours (aujourd'hui inclus, en dernier), même ceux sans activité (0s). */
export function lastSevenDays(dailySeconds: Record<string, number>): DailySecondsEntry[] {
  const days: DailySecondsEntry[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    const key = localDateIso(date);
    days.push({ date: key, seconds: dailySeconds[key] ?? 0 });
  }
  return days;
}
