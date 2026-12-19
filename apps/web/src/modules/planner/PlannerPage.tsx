import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, CalendarDays, ClipboardList, ListChecks, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SUBJECTS, SUBJECT_LABELS } from "@bac/shared";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { type DeadlineType, type PlanningBlockType, usePlannerStore } from "./plannerStore";

const BLOCK_TYPES: PlanningBlockType[] = ["Deep work", "Lesson", "Practice", "Review", "Break"];
const DEADLINE_TYPES: DeadlineType[] = ["Exam", "Assignment", "Project", "Other"];
const fieldClass =
  "w-full rounded-xl border border-white/[0.08] bg-[#101010] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400/40 focus:ring-2 focus:ring-violet-400/15";
const primaryButtonClass =
  "flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_26px_-12px_rgba(139,92,246,0.7)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70";

function localDateIso(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-white/55">
        {label}
      </label>
      {children}
    </div>
  );
}

export function PlannerPage() {
  const { i18n } = useTranslation();
  const { blocks, deadlines, tasks, addBlock, removeBlock, addDeadline, toggleDeadline, removeDeadline, toggleTask, removeTask } =
    usePlannerStore();
  const now = new Date();
  const dayLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: "short" }).format(now).replace(".", "").toUpperCase();
  const monthLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "short" }).format(now).replace(".", "").toUpperCase();

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <StudentPageHeader eyebrow="Your day" title="Planner" action={
        <button onClick={() => document.getElementById("planning-date")?.focus()} className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/85 hover:text-white">
          Today <ArrowRight className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
        </button>
      } />
      <div className="flex min-h-[76px] items-center justify-between rounded-[18px] border border-white/[0.08] bg-[#09090f] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/80">{dayLabel}</span>
          <span className="text-3xl font-bold leading-none tracking-[-0.05em] text-white">{now.getDate()}</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/80">{monthLabel}</span>
        </div>
        <span className="text-[10px] text-white/50">{now.getFullYear()}</span>
      </div>

      <AddStudyBlockCard onAdd={addBlock} />
      <YourBlocksSection blocks={blocks} onRemove={removeBlock} />

      <div className="grid gap-4 xl:grid-cols-2">
        <DeadlinesSection deadlines={deadlines} onAdd={addDeadline} onToggle={toggleDeadline} onRemove={removeDeadline} />
        <TasksSection tasks={tasks} onToggle={toggleTask} onRemove={removeTask} />
      </div>
    </div>
  );
}

function AddStudyBlockCard({ onAdd }: { onAdd: ReturnType<typeof usePlannerStore.getState>["addBlock"] }) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [type, setType] = useState<PlanningBlockType>("Deep work");
  const [date, setDate] = useState(localDateIso);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date || !startTime || !endTime) return;
    onAdd({ title: title.trim(), subject: subject.trim(), type, date, startTime, endTime });
    setTitle("");
    setSubject("");
    setStartTime("");
    setEndTime("");
  };

  return (
    <section className="rounded-2xl border border-white/[0.09] bg-[#080808] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] sm:rounded-3xl sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/[0.12] text-violet-300">
          <Plus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight text-white">Add a study block</h2>
          <p className="mt-0.5 text-xs leading-5 text-white/45">Turn your intention into a date, time, and place.</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-3">
        <Field label="What are you studying?" htmlFor="block-title">
          <input id="block-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Algebra exercises" className={fieldClass} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject" htmlFor="block-subject">
            <select id="block-subject" value={subject} onChange={(event) => setSubject(event.target.value)} className={fieldClass}>
              <option value="">General</option>
              {SUBJECTS.map((item) => (
                <option key={item} value={SUBJECT_LABELS[item]}>
                  {SUBJECT_LABELS[item]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type" htmlFor="block-type">
            <select id="block-type" value={type} onChange={(event) => setType(event.target.value as PlanningBlockType)} className={fieldClass}>
              {BLOCK_TYPES.map((blockType) => (
                <option key={blockType} value={blockType}>
                  {blockType}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Day, month, and year" htmlFor="planning-date">
          <input id="planning-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={fieldClass} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" htmlFor="block-start">
            <input id="block-start" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} className={fieldClass} />
          </Field>
          <Field label="Ends" htmlFor="block-end">
            <input id="block-end" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} className={fieldClass} />
          </Field>
        </div>

        <button type="submit" className={`${primaryButtonClass} w-full`}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add to planner
        </button>
      </form>
    </section>
  );
}

function YourBlocksSection({
  blocks,
  onRemove,
}: {
  blocks: ReturnType<typeof usePlannerStore.getState>["blocks"];
  onRemove: (id: string) => void;
}) {
  return (
    <section>
      <SectionLabel>Up next</SectionLabel>
      <h2 className="mb-3 text-base font-semibold tracking-tight text-white">Your blocks</h2>

      {blocks.length === 0 ? (
        <EmptyCard icon={CalendarDays} title="Nothing planned yet" description="A small plan makes starting much easier." />
      ) : (
        <ul className="space-y-2">
          {blocks.map((block) => (
            <li key={block.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black px-3.5 py-3 transition hover:border-violet-400/20 sm:px-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/[0.1] text-violet-300">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-white/90">{block.title}</span>
                  <span className="mt-0.5 block truncate text-[10px] uppercase tracking-[0.12em] text-white/40">{block.subject || "General"} / {block.type} / {block.date}</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 py-1.5 text-[11px] tabular-nums text-white/60">{block.startTime} - {block.endTime}</span>
                <button onClick={() => onRemove(block.id)} aria-label={`Delete ${block.title}`} className="rounded-lg p-1.5 text-white/35 transition hover:bg-red-400/10 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DeadlinesSection({
  deadlines,
  onAdd,
  onToggle,
  onRemove,
}: {
  deadlines: ReturnType<typeof usePlannerStore.getState>["deadlines"];
  onAdd: ReturnType<typeof usePlannerStore.getState>["addDeadline"];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState<DeadlineType>("Exam");
  const remaining = deadlines.filter((deadline) => !deadline.done).length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    onAdd({ title: title.trim(), date, type });
    setTitle("");
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight text-white">Exams &amp; deadlines</h2>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/50">
          {remaining} remaining <ArrowRight className="h-3 w-3 text-violet-300" aria-hidden="true" />
        </span>
      </div>

      <form onSubmit={submit} className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Exam or deadline" aria-label="Deadline title" className={`${fieldClass} sm:flex-1`} />
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Deadline date" className={`${fieldClass} sm:w-40`} />
        <select value={type} onChange={(event) => setType(event.target.value as DeadlineType)} aria-label="Deadline type" className={`${fieldClass} sm:w-32`}>
          {DEADLINE_TYPES.map((deadlineType) => <option key={deadlineType} value={deadlineType}>{deadlineType}</option>)}
        </select>
        <button type="submit" className={`${primaryButtonClass} sm:w-auto sm:shrink-0`}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add date
        </button>
      </form>

      {deadlines.length === 0 ? (
        <EmptyCard icon={ClipboardList} title="Your list is clear" description="Add a task, exam, or deadline to build your list." />
      ) : (
        <ul className="space-y-2">
          {deadlines.map((deadline) => (
            <li key={deadline.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black px-3.5 py-3 transition hover:border-violet-400/20">
              <label className="flex min-w-0 items-center gap-3">
                <input type="checkbox" checked={deadline.done} onChange={() => onToggle(deadline.id)} />
                <span className={`truncate text-sm font-medium ${deadline.done ? "text-white/40 line-through" : "text-white/90"}`}>{deadline.title}</span>
                <span className="hidden text-[10px] uppercase tracking-[0.12em] text-white/40 sm:inline">{deadline.type}</span>
              </label>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 py-1.5 text-[11px] tabular-nums text-white/60">{deadline.date}</span>
                <button onClick={() => onRemove(deadline.id)} aria-label={`Delete ${deadline.title}`} className="rounded-lg p-1.5 text-white/35 transition hover:bg-red-400/10 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TasksSection({
  tasks,
  onToggle,
  onRemove,
}: {
  tasks: ReturnType<typeof usePlannerStore.getState>["tasks"];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <section>
      <SectionLabel>Small wins add up</SectionLabel>
      <h2 className="mb-3 text-base font-semibold tracking-tight text-white">Tasks</h2>

      {tasks.length === 0 ? (
        <EmptyCard icon={ListChecks} title="No tasks yet" description="Your task list will appear here when you add items." />
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black px-3.5 py-3 text-sm">
              <label className="flex min-w-0 items-center gap-3">
                <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
                <span className={`truncate ${task.done ? "text-white/40 line-through" : "text-white/90"}`}>{task.title}</span>
              </label>
              <button onClick={() => onRemove(task.id)} aria-label={`Delete ${task.title}`} className="rounded-lg p-1.5 text-white/35 transition hover:bg-red-400/10 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300/70">
      <span className="h-1.5 w-1.5 rounded-full bg-violet-400" aria-hidden="true" />
      {children}
    </p>
  );
}

function EmptyCard({ icon: Icon, title, description }: { icon: typeof CalendarDays; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black px-6 py-9 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/[0.08] text-violet-300">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-white/90">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-5 text-white/45">{description}</p>
    </div>
  );
}
