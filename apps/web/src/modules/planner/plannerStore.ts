import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export type PlanningBlockType = "Deep work" | "Lesson" | "Practice" | "Review" | "Break" | "Exam";

export interface PlanningBlock {
  id: string;
  title: string;
  subject: string;
  type: PlanningBlockType;
  date: string;
  /** Pour un bloc "Exam" : heure exacte de l'examen (pas de plage) — endTime reste vide. */
  startTime: string;
  endTime: string;
}

interface PlannerState {
  blocks: PlanningBlock[];
  addBlock: (block: Omit<PlanningBlock, "id">) => void;
  removeBlock: (id: string) => void;
}

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set) => ({
      blocks: [],
      addBlock: (block) => set((s) => ({ blocks: [...s.blocks, { ...block, id: crypto.randomUUID() }] })),
      removeBlock: (id) => set((s) => ({ blocks: s.blocks.filter((b) => b.id !== id) })),
    }),
    {
      name: "planner",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearPlannerLocalData(): void {
  usePlannerStore.setState({ blocks: [] });
}
