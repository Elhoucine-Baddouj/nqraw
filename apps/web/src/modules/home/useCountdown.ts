import { useEffect, useState } from "react";

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
}

function computeCountdown(targetIso: string): Countdown {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalMinutes = Math.floor(diffMs / 60_000);
  return {
    days: Math.floor(totalMinutes / (60 * 24)),
    hours: Math.floor((totalMinutes % (60 * 24)) / 60),
    minutes: totalMinutes % 60,
  };
}

/** Compte à rebours BAC 2027 — la date cible est fixe (`BAC_2027_DEADLINE_ISO`), seul l'écoulement est dynamique. */
export function useCountdown(targetIso: string): Countdown {
  const [countdown, setCountdown] = useState(() => computeCountdown(targetIso));

  useEffect(() => {
    const interval = setInterval(() => setCountdown(computeCountdown(targetIso)), 60_000);
    return () => clearInterval(interval);
  }, [targetIso]);

  return countdown;
}
