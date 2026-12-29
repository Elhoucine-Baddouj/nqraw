import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { playFocusAlarm, useFocusStore } from "./focusStore";

/** L'alarme sonne en boucle tant que le student n'a pas appuyé sur "Stop" — un seul bip au
 * passage à zéro serait trop facile à manquer. */
const ALARM_REPEAT_MS = 1500;

/** Rendu une seule fois dans StudentShell (donc monté sur toutes les pages élève) : la session
 * Focus continue en arrière-plan même si le student a quitté /focus, donc l'alerte de fin et le
 * bouton pour l'arrêter doivent rester visibles où qu'il se trouve dans l'appli. */
export function FocusAlarmOverlay() {
  const { endsAt, cancel } = useFocusStore();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  const isDone = endsAt != null && endsAt - now <= 0;

  useEffect(() => {
    if (!isDone) return;
    playFocusAlarm();
    const interval = setInterval(playFocusAlarm, ALARM_REPEAT_MS);
    return () => clearInterval(interval);
  }, [isDone]);

  if (!isDone) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-[24px] border border-rose-400/30 bg-[#0d0d0d] p-6 text-center shadow-[0_30px_80px_-30px_rgba(244,63,94,0.5)]">
        <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-rose-400/15 text-rose-300">
          <Bell className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-bold text-white">Time's up!</h2>
        <p className="mt-1.5 text-xs leading-5 text-white/60">Your focus session has ended. Stop the alarm whenever you're ready.</p>
        <button onClick={cancel} className="mt-5 w-full rounded-xl bg-rose-400 px-5 py-3 text-sm font-semibold text-black transition hover:brightness-110">
          Stop alarm
        </button>
      </div>
    </div>
  );
}
