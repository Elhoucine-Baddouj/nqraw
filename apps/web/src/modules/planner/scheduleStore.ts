import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export type ScheduleSessionType = "Course" | "Soutien" | "Study" | "Other";

/** Créneau récurrent hebdomadaire — dayOfWeek suit Date#getDay() (0 = dimanche .. 6 = samedi). */
export interface ScheduleSlot {
  id: string;
  title: string;
  subject: string;
  type: ScheduleSessionType;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface ScheduleState {
  slots: ScheduleSlot[];
  addSlot: (slot: Omit<ScheduleSlot, "id">) => void;
  removeSlot: (id: string) => void;
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set) => ({
      slots: [],
      addSlot: (slot) => set((s) => ({ slots: [...s.slots, { ...slot, id: crypto.randomUUID() }] })),
      removeSlot: (id) => set((s) => ({ slots: s.slots.filter((slot) => slot.id !== id) })),
    }),
    {
      name: "weekly-schedule",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearScheduleLocalData(): void {
  useScheduleStore.setState({ slots: [] });
}
