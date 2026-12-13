import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export interface CanvasSnapshot {
  id: string;
  dataUrl: string;
  savedAt: string;
}

interface CanvasState {
  snapshots: CanvasSnapshot[];
  addSnapshot: (dataUrl: string) => void;
  removeSnapshot: (id: string) => void;
}

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set) => ({
      snapshots: [],
      addSnapshot: (dataUrl) =>
        set((s) => ({
          snapshots: [{ id: crypto.randomUUID(), dataUrl, savedAt: new Date().toISOString() }, ...s.snapshots],
        })),
      removeSnapshot: (id) => set((s) => ({ snapshots: s.snapshots.filter((snap) => snap.id !== id) })),
    }),
    {
      name: "canvas",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearCanvasLocalData(): void {
  useCanvasStore.setState({ snapshots: [] });
}
