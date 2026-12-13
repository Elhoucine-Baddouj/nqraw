import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { studentScopedStorage } from "../../lib/studentScopedStorage";

interface FocusState {
  /** Horodatage absolu de fin — permet de recalculer le restant après un changement de vue sans minuteur en arrière-plan. */
  endsAt: number | null;
  durationMs: number | null;
  start: (minutes: number) => void;
  cancel: () => void;
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set) => ({
      endsAt: null,
      durationMs: null,
      start: (minutes) => {
        const durationMs = minutes * 60_000;
        set({ endsAt: Date.now() + durationMs, durationMs });
      },
      cancel: () => set({ endsAt: null, durationMs: null }),
    }),
    {
      name: "focus",
      storage: createJSONStorage(() => studentScopedStorage),
      skipHydration: true,
    },
  ),
);

export function playFocusAlarm(): void {
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.6);
  oscillator.onended = () => ctx.close();
}
