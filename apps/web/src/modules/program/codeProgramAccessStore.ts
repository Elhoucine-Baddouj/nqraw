import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

interface CodeProgramAccessState {
  /** Dernier code "programme" déverrouillé — mémorisé pour ne pas le redemander à chaque
   * rafraîchissement de page ou retour sur /program. */
  code: string | null;
  setCode: (code: string | null) => void;
}

export const useCodeProgramAccessStore = create<CodeProgramAccessState>()(
  persist(
    (set) => ({
      code: null,
      setCode: (code) => set({ code }),
    }),
    {
      name: "code-program-access",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function clearCodeProgramAccessLocalData(): void {
  useCodeProgramAccessStore.setState({ code: null });
}
