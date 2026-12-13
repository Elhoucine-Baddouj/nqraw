import type { StateStorage } from "zustand/middleware";

/**
 * Les outils locaux (Planner/Focus/Canvas/Notes) sont persistés "par identifiant élève"
 * (cahier des charges §7) — deux élèves sur le même navigateur ne doivent jamais partager
 * leurs données locales. Zustand crée ses stores `persist` au chargement du module, avant que
 * l'identifiant élève (async, via /auth/student/me) ne soit connu : on retarde donc
 * l'hydratation (`skipHydration: true` sur chaque store) et on ne la déclenche qu'une fois
 * `setCurrentStudentId` appelé — voir `useScopeLocalStoresToStudent`.
 */
let currentStudentId: string | null = null;

export function setCurrentStudentId(id: string | null): void {
  currentStudentId = id;
}

export function getCurrentStudentId(): string | null {
  return currentStudentId;
}

function keyFor(name: string): string | null {
  return currentStudentId ? `student:${currentStudentId}:${name}` : null;
}

export const studentScopedStorage: StateStorage = {
  getItem: (name) => {
    const key = keyFor(name);
    return key ? localStorage.getItem(key) : null;
  },
  setItem: (name, value) => {
    const key = keyFor(name);
    if (key) localStorage.setItem(key, value);
  },
  removeItem: (name) => {
    const key = keyFor(name);
    if (key) localStorage.removeItem(key);
  },
};
