import { useEffect, useMemo, useState } from "react";
import { Delete, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { type AngleMode, autoCloseParens, evaluateExpression, toggleTrailingSign } from "./calculatorEngine";

interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
}

const MAX_HISTORY = 8;

function formatResult(value: number): string {
  if (Number.isInteger(value) && Math.abs(value) < 1e15) return value.toString();
  return Number(value.toPrecision(10)).toString();
}

type ButtonVariant = "digit" | "op" | "func" | "equals" | "action";

interface CalcButton {
  label: string;
  value: string;
  variant: ButtonVariant;
  ariaLabel?: string;
}

// 3 colonnes pour que cette grille fasse la même hauteur (5 rangées) que le pavé numérique à
// 4 colonnes + la rangée "=" — les deux grilles se posent alors côte à côte, sans scroll de page.
const FUNCTION_BUTTONS: CalcButton[][] = [
  [
    { label: "sin", value: "sin(", variant: "func" },
    { label: "cos", value: "cos(", variant: "func" },
    { label: "tan", value: "tan(", variant: "func" },
  ],
  [
    { label: "ln", value: "ln(", variant: "func" },
    { label: "log", value: "log(", variant: "func" },
    { label: "√", value: "√(", variant: "func" },
  ],
  [
    { label: "x²", value: "^2", variant: "func" },
    { label: "xʸ", value: "^", variant: "func" },
    { label: "1/x", value: "^(-1)", variant: "func" },
  ],
  [
    { label: "n!", value: "!", variant: "func" },
    { label: "π", value: "π", variant: "func" },
    { label: "e", value: "e", variant: "func" },
  ],
  [
    { label: "(", value: "(", variant: "func" },
    { label: ")", value: ")", variant: "func" },
    { label: "%", value: "%", variant: "func" },
  ],
];

const KEYPAD_BUTTONS: CalcButton[][] = [
  [
    { label: "7", value: "7", variant: "digit" },
    { label: "8", value: "8", variant: "digit" },
    { label: "9", value: "9", variant: "digit" },
    { label: "÷", value: "÷", variant: "op" },
  ],
  [
    { label: "4", value: "4", variant: "digit" },
    { label: "5", value: "5", variant: "digit" },
    { label: "6", value: "6", variant: "digit" },
    { label: "×", value: "×", variant: "op" },
  ],
  [
    { label: "1", value: "1", variant: "digit" },
    { label: "2", value: "2", variant: "digit" },
    { label: "3", value: "3", variant: "digit" },
    { label: "−", value: "−", variant: "op" },
  ],
  [
    { label: "±", value: "±", variant: "digit" },
    { label: "0", value: "0", variant: "digit" },
    { label: ".", value: ".", variant: "digit" },
    { label: "+", value: "+", variant: "op" },
  ],
];

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  digit: "border-white/[0.12] bg-[#161616] text-white hover:bg-[#1f1f1f]",
  op: "border-violet-300/25 bg-violet-300/[0.1] text-violet-200 hover:bg-violet-300/[0.18]",
  func: "border-white/[0.1] bg-[#101010] text-white/80 hover:bg-[#1a1a1a]",
  equals: "border-violet-300/30 bg-accent-lavender-strong text-black hover:brightness-110",
  action: "border-white/[0.12] bg-[#161616] text-white/70 hover:bg-[#1f1f1f]",
};

export function CalculatorPage() {
  const { t } = useTranslation();
  const [expression, setExpression] = useState("");
  const [angleMode, setAngleMode] = useState<AngleMode>("deg");
  const [error, setError] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const livePreview = useMemo(() => {
    if (!expression.trim()) return null;
    try {
      return formatResult(evaluateExpression(autoCloseParens(expression), angleMode));
    } catch {
      return null;
    }
  }, [expression, angleMode]);

  const append = (value: string) => {
    setError(false);
    setExpression((current) => (value === "±" ? toggleTrailingSign(current) : current + value));
  };

  const clearAll = () => {
    setExpression("");
    setError(false);
  };

  const backspace = () => {
    setError(false);
    setExpression((current) => current.slice(0, -1));
  };

  const solve = () => {
    if (!expression.trim()) return;
    try {
      const result = formatResult(evaluateExpression(expression, angleMode));
      setHistory((current) => [{ id: crypto.randomUUID(), expression, result }, ...current].slice(0, MAX_HISTORY));
      setExpression(result);
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (/^[0-9.+\-*/^%()]$/.test(event.key)) {
        append(event.key);
      } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        solve();
      } else if (event.key === "Backspace") {
        backspace();
      } else if (event.key === "Escape") {
        clearAll();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expression, angleMode]);

  const renderButton = (button: CalcButton) => (
    <button
      key={button.label}
      onClick={() => append(button.value)}
      aria-label={button.ariaLabel}
      className={`flex h-11 items-center justify-center rounded-xl border text-sm font-semibold transition ${VARIANT_CLASSES[button.variant]}`}
    >
      {button.label}
    </button>
  );

  return (
    <div className="space-y-3.5">
      <StudentPageHeader eyebrow={t("calculator.eyebrow")} title={t("calculator.title")} description={t("calculator.description")} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section className="mx-auto w-full max-w-[700px] rounded-[22px] border border-white/[0.16] bg-[#090909] p-3.5 sm:p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#101010] p-0.5">
              {(["deg", "rad"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setAngleMode(mode)}
                  aria-pressed={angleMode === mode}
                  className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${angleMode === mode ? "bg-violet-300/20 text-violet-200" : "text-white/50 hover:text-white/80"}`}
                >
                  {t(mode === "deg" ? "calculator.degrees" : "calculator.radians")}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={clearAll} aria-label={t("calculator.clearAria")} className={`flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${VARIANT_CLASSES.action}`}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />AC
              </button>
              <button onClick={backspace} aria-label={t("calculator.backspaceAria")} className={`flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${VARIANT_CLASSES.action}`}>
                <Delete className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div dir="ltr" className="min-h-[76px] rounded-[14px] border border-white/[0.1] bg-black px-4 py-2.5 text-right">
            <p className="min-h-[18px] truncate text-xs text-white/45">{expression || "0"}</p>
            <p className={`mt-1 truncate text-[28px] font-bold tabular-nums ${error ? "text-rose-300" : "text-white"}`}>
              {error ? t("calculator.invalidExpression") : (livePreview ?? expression ?? "0") || "0"}
            </p>
          </div>

          <div className="mt-2.5 grid grid-cols-[minmax(0,3fr)_minmax(0,4fr)] gap-2">
            <div className="grid grid-cols-3 gap-1.5">{FUNCTION_BUTTONS.flat().map(renderButton)}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {KEYPAD_BUTTONS.flat().map(renderButton)}
              <button onClick={solve} className={`col-span-4 flex h-11 items-center justify-center rounded-xl border text-base font-bold transition ${VARIANT_CLASSES.equals}`}>
                =
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[700px] lg:max-w-none" aria-labelledby="calc-history-heading">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 id="calc-history-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">{t("calculator.history")}</h2>
            {history.length > 0 && (
              <button onClick={() => setHistory([])} className="text-[10px] font-semibold text-white/50 transition hover:text-violet-300">
                {t("calculator.clearHistory")}
              </button>
            )}
          </div>
          <div className="mt-2 rounded-[18px] border border-white/[0.12] bg-[#090909] p-3">
            {history.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-white/40">{t("calculator.noHistory")}</p>
            ) : (
              <ul className="max-h-[220px] space-y-1.5 overflow-y-auto">
                {history.map((entry) => (
                  <li key={entry.id}>
                    <button
                      dir="ltr"
                      onClick={() => { setExpression(entry.expression); setError(false); }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/[0.04]"
                    >
                      <span className="truncate text-[11px] text-white/45">{entry.expression}</span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-white/85">= {entry.result}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
