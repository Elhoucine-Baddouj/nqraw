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
  /** Vide pour un bloc "Exam" — pas de créneau horaire, juste une date à retenir. */
  startTime: string;
  endTime: string;
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
}

interface PlannerState {
  blocks: PlanningBlock[];
  /** Jamais alimentées par un formulaire de création ici — cahier des charges §4.2. */
  tasks: Task[];
  addBlock: (block: Omit<PlanningBlock, "id">) => void;
  removeBlock: (id: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
}

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set) => ({
      blocks: [],
      tasks: [],
      addBlock: (block) => set((s) => ({ blocks: [...s.blocks, { ...block, id: crypto.randomUUID() }] })),
      removeBlock: (id) => set((s) => ({ blocks: s.blocks.filter((b) => b.id !== id) })),
      toggleTask: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
    }),
    {
      name: "planner",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearPlannerLocalData(): void {
  usePlannerStore.setState({ blocks: [], tasks: [] });
}
