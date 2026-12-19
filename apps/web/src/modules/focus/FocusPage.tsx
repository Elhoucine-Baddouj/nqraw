import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Zap } from "lucide-react";
import { playFocusAlarm, useFocusStore } from "./focusStore";

const QUICK_DURATIONS = [5, 10, 15, 25, 45, 60];
const DEFAULT_MINUTES = 25;
const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function FocusPage() {
  const { endsAt, durationMs, start, cancel } = useFocusStore();
  const [now, setNow] = useState(() => Date.now());
  const [selectedMinutes, setSelectedMinutes] = useState(DEFAULT_MINUTES);
  const [customMinutes, setCustomMinutes] = useState("");
  const alarmFiredFor = useRef<number | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, []);

  const remainingMs = endsAt ? Math.max(0, endsAt - now) : 0;
  const isRunning = Boolean(endsAt) && remainingMs > 0;
  const isDone = Boolean(endsAt) && remainingMs === 0;

  useEffect(() => {
    if (isDone && endsAt && alarmFiredFor.current !== endsAt) {
      alarmFiredFor.current = endsAt;
      playFocusAlarm();
    }
  }, [isDone, endsAt]);

  const progress = durationMs && durationMs > 0 ? 1 - remainingMs / durationMs : 0;
  const displayMs = isRunning || isDone ? remainingMs : selectedMinutes * 60_000;
  const minutes = Math.floor(displayMs / 60_000);
  const seconds = Math.floor((displayMs % 60_000) / 1000);

  const resetSelection = () => {
    setSelectedMinutes(DEFAULT_MINUTES);
    setCustomMinutes("");
  };

  const useCustomTime = () => {
    const value = Math.min(720, Math.max(1, Number(customMinutes) || 0));
    if (value > 0) setSelectedMinutes(value);
  };

  return (
    <div className="space-y-2.5">
      <section className="mx-auto flex min-h-[500px] w-full max-w-[620px] flex-col items-center rounded-[26px] border border-white/[0.17] bg-[radial-gradient(ellipse_at_75%_8%,#171717_0%,#0b0b0b_55%,#090909_100%)] px-5 py-8 text-center sm:min-h-[500px] sm:px-8">
        <p className="text-[8px] font-bold uppercase tracking-[0.22em] text-white/80">One thing at a time</p>
        <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.045em] text-white">Focus timer</h1>
        <p className="mt-3 max-w-sm text-[11px] leading-5 text-white/75">Keep the session running while you move around the app.<br />Your timer is saved locally.</p>

        <div className="relative mt-7 h-[216px] w-[216px]">
          <svg width={216} height={216} className="-rotate-90">
            <circle cx={108} cy={108} r={RADIUS} strokeWidth={9} className="fill-none stroke-white/[0.12]" />
            <circle
              cx={108}
              cy={108}
              r={RADIUS}
              strokeWidth={9}
              strokeLinecap="round"
              className="fill-none stroke-white transition-[stroke-dashoffset] duration-200"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - (endsAt ? progress : 0))}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[42px] font-bold tabular-nums tracking-[-0.04em] text-white">{minutes}:{seconds.toString().padStart(2, "0")}</span>
            <span className="mt-1 text-[9px] text-white/55">{isDone ? "Time's up" : isRunning ? "Stay with it" : "Ready when you are"}</span>
          </div>
        </div>

        {isRunning || isDone ? (
          <button onClick={cancel} className="mt-5 rounded-xl bg-accent-lavender-strong px-5 py-3 text-xs font-semibold text-black transition hover:brightness-110">Stop focus</button>
        ) : (
          <div className="mt-5 flex items-center gap-2">
            <button onClick={() => start(selectedMinutes)} className="flex min-h-12 items-center gap-2 rounded-xl bg-accent-lavender-strong px-5 py-3 text-xs font-semibold text-black shadow-[0_9px_25px_-12px_rgba(143,123,255,.8)] transition hover:brightness-110">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />Start focus
            </button>
            <button onClick={resetSelection} aria-label="Reset selection" className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101010] text-violet-300 transition hover:bg-[#191919]">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {!isRunning && !isDone && (
        <section className="mx-auto w-full max-w-[620px] rounded-[18px] border border-white/[0.16] bg-[#090909] p-4 sm:p-5">
          <h2 className="text-base font-semibold text-white">Choose a session</h2>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {QUICK_DURATIONS.map((preset) => (
              <button
                key={preset}
                onClick={() => { setSelectedMinutes(preset); setCustomMinutes(""); }}
                aria-pressed={selectedMinutes === preset}
                className={`rounded-xl border px-2 py-2.5 transition ${selectedMinutes === preset ? "border-white/[0.18] bg-[#101010] text-white" : "border-white/[0.12] bg-[#202020] text-white hover:bg-[#292929]"}`}
              >
                <span className="block text-sm font-bold">{preset}</span>
                <span className="mt-0.5 block text-[8px] text-white/50">min</span>
              </button>
            ))}
          </div>
          <div className="mt-3 border-t border-white/[0.12] pt-3">
            <label htmlFor="custom-minutes" className="mb-1.5 block text-[9px] font-semibold text-white/65">Custom minutes</label>
            <div className="flex gap-2">
              <input id="custom-minutes" type="number" min={1} max={720} placeholder="90" value={customMinutes} onChange={(event) => setCustomMinutes(event.target.value)} className="w-full rounded-xl bg-[#101010] px-3 py-2.5 text-xs text-white outline-none focus:ring-2 focus:ring-violet-300/25" />
              <button onClick={useCustomTime} className="shrink-0 rounded-xl border border-white/[0.14] bg-[#202020] px-3.5 py-2.5 text-[10px] font-semibold text-white/85 transition hover:bg-[#292929]">Use custom time</button>
            </div>
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[9px] text-white/45"><Zap className="h-3.5 w-3.5" aria-hidden="true" />When the timer ends, NQraw will notify you with the alarm.</p>
        </section>
      )}
    </div>
  );
}
