import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Timer, Zap } from "lucide-react";
import { playFocusAlarm, useFocusStore } from "./focusStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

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
    <div className="space-y-6">
      <StudentPageHeader eyebrow="Deep work" title="Focus timer" description="Set a pace, stay with one task, and keep your session running as you move around the app." />
      <StudentPanel eyebrow={isRunning ? "Session in progress" : "Ready when you are"} title="Focus session" icon={Timer} className="mx-auto w-full max-w-xl">
        <div className="flex flex-col items-center gap-6 text-center">
        <div className="relative h-[200px] w-[200px]">
          <svg width={200} height={200} className="-rotate-90">
            <circle cx={100} cy={100} r={RADIUS} strokeWidth={10} className="fill-none stroke-surface-raised" />
            <circle
              cx={100}
              cy={100}
              r={RADIUS}
              strokeWidth={10}
              strokeLinecap="round"
              className="fill-none stroke-accent-lavender-strong transition-[stroke-dashoffset] duration-200"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - (endsAt ? progress : 0))}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-semibold tabular-nums text-white">
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
            <span className="mt-1 text-xs text-white/40">{isDone ? "time's up" : isRunning ? "stay with it" : "ready when you are"}</span>
          </div>
        </div>

        {isRunning || isDone ? (
          <button
            onClick={cancel}
            className="rounded-lg bg-surface-raised px-4 py-2 text-sm text-white hover:bg-surface-raised/80"
          >
            Stop
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => start(selectedMinutes)}
              className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background transition hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-current" />
              Start focus
            </button>
            <button
              onClick={resetSelection}
              aria-label="Reset selection"
              className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
        </div>
      </StudentPanel>

      {!isRunning && !isDone && (
        <StudentPanel eyebrow="Set your pace" title="Choose a session" icon={Timer} className="mx-auto w-full max-w-xl">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QUICK_DURATIONS.map((preset) => (
              <button
                key={preset}
                onClick={() => {
                  setSelectedMinutes(preset);
                  setCustomMinutes("");
                }}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  selectedMinutes === preset
                    ? "bg-accent-lavender-strong text-background"
                    : "bg-surface-raised text-white hover:bg-white/10"
                }`}
              >
                <span className="block font-semibold">{preset}</span>
                <span className="block text-[10px] uppercase opacity-70">min</span>
              </button>
            ))}
          </div>

          <div className="mt-4 border-t border-white/5 pt-4">
            <label htmlFor="custom-minutes" className="mb-1 block text-xs text-white/50">
              Custom minutes
            </label>
            <div className="flex gap-2">
              <input
                id="custom-minutes"
                type="number"
                min={1}
                max={720}
                placeholder="90"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-accent-lavender"
              />
              <button
                onClick={useCustomTime}
                className="shrink-0 rounded-lg bg-surface-raised px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
              >
                Use custom time
              </button>
            </div>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs text-white/40">
            <Zap className="h-3.5 w-3.5" />
            When the timer ends, NQraw will notify you with the alarm.
          </p>
        </StudentPanel>
      )}
    </div>
  );
}
