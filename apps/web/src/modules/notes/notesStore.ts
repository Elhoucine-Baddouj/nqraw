import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export interface ArchivedNote {
  id: string;
  text: string;
  savedAt: string;
}

interface NotesState {
  currentNote: string;
  archive: ArchivedNote[];
  setCurrentNote: (text: string) => void;
  /** Refuse une note vide et refuse un doublon exact d'une copie déjà archivée (cahier §4.8). */
  saveCurrentNote: () => { ok: true } | { ok: false; reason: "empty" | "duplicate" };
  removeArchivedNote: (id: string) => void;
}

export const useNotesStore = create<NotesState>()(
  persist(
    (set, get) => ({
      currentNote: "",
      archive: [],
      setCurrentNote: (text) => set({ currentNote: text }),
      saveCurrentNote: () => {
        const text = get().currentNote.trim();
        if (!text) return { ok: false, reason: "empty" };
        if (get().archive.some((note) => note.text === text)) {
          return { ok: false, reason: "duplicate" };
        }
        set((s) => ({
          archive: [{ id: crypto.randomUUID(), text, savedAt: new Date().toISOString() }, ...s.archive],
          currentNote: "",
        }));
        return { ok: true };
      },
      removeArchivedNote: (id) => set((s) => ({ archive: s.archive.filter((n) => n.id !== id) })),
    }),
    {
      name: "notes",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearNotesLocalData(): void {
  useNotesStore.setState({ currentNote: "", archive: [] });
}
