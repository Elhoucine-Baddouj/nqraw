import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export type PlanningBlockType = "Deep work" | "Lesson" | "Practice" | "Review" | "Break";
export type DeadlineType = "Exam" | "Assignment" | "Project" | "Other";

export interface PlanningBlock {
  id: string;
  title: string;
  subject: string;
  type: PlanningBlockType;
  date: string;
  startTime: string;
  endTime: string;
}

export interface Deadline {
  id: string;
  title: string;
  date: string;
  type: DeadlineType;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
}

interface PlannerState {
  blocks: PlanningBlock[];
  deadlines: Deadline[];
  /** Jamais alimentées par un formulaire de création ici — cahier des charges §4.2. */
  tasks: Task[];
  addBlock: (block: Omit<PlanningBlock, "id">) => void;
  removeBlock: (id: string) => void;
  addDeadline: (deadline: Omit<Deadline, "id" | "done">) => void;
  toggleDeadline: (id: string) => void;
  removeDeadline: (id: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
}

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set) => ({
      blocks: [],
      deadlines: [],
      tasks: [],
      addBlock: (block) => set((s) => ({ blocks: [...s.blocks, { ...block, id: crypto.randomUUID() }] })),
      removeBlock: (id) => set((s) => ({ blocks: s.blocks.filter((b) => b.id !== id) })),
      addDeadline: (deadline) =>
        set((s) => ({ deadlines: [...s.deadlines, { ...deadline, id: crypto.randomUUID(), done: false }] })),
      toggleDeadline: (id) =>
        set((s) => ({ deadlines: s.deadlines.map((d) => (d.id === id ? { ...d, done: !d.done } : d)) })),
      removeDeadline: (id) => set((s) => ({ deadlines: s.deadlines.filter((d) => d.id !== id) })),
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
  usePlannerStore.setState({ blocks: [], deadlines: [], tasks: [] });
}
