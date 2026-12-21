import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Subject } from "@bac/shared";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

export interface RecentPdf {
  fileId: string;
  filiere: string;
  name: string;
  /** Absente pour les entrées enregistrées avant son ajout — le temps de cette réouverture ne compte alors que dans le total plateforme, pas dans le détail par matière. */
  subject?: Subject;
  openedAt: string;
}

export interface FavoritePdf {
  fileId: string;
  filiere: string;
  name: string;
  subject?: Subject;
  favoritedAt: string;
}

const MAX_RECENTS = 12;

export interface PdfViewState {
  page: number;
  scrollTop: number;
  zoom: number;
}

interface PdfProgressState {
  /** Position de lecture par fichier (page, défilement, zoom) — jamais synchronisé serveur, local par élève. */
  viewStateByFile: Record<string, PdfViewState>;
  favorites: FavoritePdf[];
  recents: RecentPdf[];
  setViewState: (fileId: string, state: PdfViewState) => void;
  toggleFavorite: (entry: Omit<FavoritePdf, "favoritedAt">) => void;
  recordOpened: (entry: Omit<RecentPdf, "openedAt">) => void;
}

export const usePdfProgressStore = create<PdfProgressState>()(
  persist(
    (set, get) => ({
      viewStateByFile: {},
      favorites: [],
      recents: [],
      setViewState: (fileId, state) => set((s) => ({ viewStateByFile: { ...s.viewStateByFile, [fileId]: state } })),
      toggleFavorite: (entry) => {
        const exists = get().favorites.some((favorite) => favorite.fileId === entry.fileId);
        set({
          favorites: exists
            ? get().favorites.filter((favorite) => favorite.fileId !== entry.fileId)
            : [{ ...entry, favoritedAt: new Date().toISOString() }, ...get().favorites],
        });
      },
      recordOpened: (entry) => {
        const existing = get().recents.filter((r) => r.fileId !== entry.fileId);
        const recents = [{ ...entry, openedAt: new Date().toISOString() }, ...existing].slice(0, MAX_RECENTS);
        set({ recents });
      },
    }),
    {
      name: "program-pdf-progress",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);
