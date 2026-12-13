import { useState, type FormEvent } from "react";
import { CalendarDays, Flag, ListChecks, Plus, Trash2 } from "lucide-react";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";
import { type DeadlineType, type PlanningBlockType, usePlannerStore } from "./plannerStore";

const BLOCK_TYPES: PlanningBlockType[] = ["Deep work", "Lesson", "Practice", "Review", "Break"];
const DEADLINE_TYPES: DeadlineType[] = ["Exam", "Assignment", "Project", "Other"];
const fieldClass = "w-full rounded-xl border border-white/[0.08] bg-[#101010] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-accent-gold/40 focus:ring-2 focus:ring-accent-gold/15";
const primaryButtonClass = "flex items-center justify-center gap-2 rounded-xl border border-accent-gold/30 bg-accent-gold px-4 py-2.5 text-sm font-semibold text-[#171106] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70";

export function PlannerPage() {
  const { blocks, deadlines, tasks, addBlock, removeBlock, addDeadline, toggleDeadline, removeDeadline, toggleTask, removeTask } =
    usePlannerStore();

  return (
    <div className="space-y-7 sm:space-y-8">
      <StudentPageHeader eyebrow="Plan with purpose" title="Planner" description="Shape your study sessions, deadlines, and daily tasks in one place." />
      <PlanningBlocksSection blocks={blocks} onAdd={addBlock} onRemove={removeBlock} />
      <div className="grid gap-4 xl:grid-cols-2">
        <DeadlinesSection deadlines={deadlines} onAdd={addDeadline} onToggle={toggleDeadline} onRemove={removeDeadline} />
        <TasksSection tasks={tasks} onToggle={toggleTask} onRemove={removeTask} />
      </div>
    </div>
  );
}

function PlanningBlocksSection({
  blocks,
  onAdd,
  onRemove,
}: {
  blocks: ReturnType<typeof usePlannerStore.getState>["blocks"];
  onAdd: ReturnType<typeof usePlannerStore.getState>["addBlock"];
  onRemove: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [type, setType] = useState<PlanningBlockType>("Deep work");
  const [date, setDate] = useState("");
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
    <StudentPanel eyebrow="Build your rhythm" title="Planning blocks" icon={CalendarDays} description="Give each study session a time, subject, and purpose.">
      <form onSubmit={submit} className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-6">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Session title" aria-label="Session title" className={`${fieldClass} col-span-2 sm:col-span-2`} />
        <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" aria-label="Subject" className={`${fieldClass} sm:col-span-1`} />
        <select value={type} onChange={(event) => setType(event.target.value as PlanningBlockType)} aria-label="Session type" className={`${fieldClass} sm:col-span-1`}>
          {BLOCK_TYPES.map((blockType) => <option key={blockType} value={blockType}>{blockType}</option>)}
        </select>
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Session date" className={`${fieldClass} sm:col-span-2`} />
        <div className="col-span-2 flex gap-2 sm:col-span-2">
          <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} aria-label="Start time" className={fieldClass} />
          <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} aria-label="End time" className={fieldClass} />
        </div>
        <button type="submit" className={`${primaryButtonClass} col-span-2 sm:col-span-6`}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add block
        </button>
      </form>

      {blocks.length === 0 ? (
        <EmptyRow text="No planning blocks yet. Add a session above to shape your day." />
      ) : (
        <ul className="space-y-2">
          {blocks.map((block) => (
            <li key={block.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black px-3.5 py-3 transition hover:border-accent-gold/15 sm:px-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-gold/[0.08] text-accent-gold"><CalendarDays className="h-4 w-4" aria-hidden="true" /></span>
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
    </StudentPanel>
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

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    onAdd({ title: title.trim(), date, type });
    setTitle("");
  };

  return (
    <StudentPanel eyebrow="Keep an eye on what’s next" title="Deadlines" icon={Flag} description="Track the important dates on your way to the BAC.">
      <form onSubmit={submit} className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Deadline title" aria-label="Deadline title" className={`${fieldClass} col-span-2`} />
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Deadline date" className={fieldClass} />
        <select value={type} onChange={(event) => setType(event.target.value as DeadlineType)} aria-label="Deadline type" className={fieldClass}>
          {DEADLINE_TYPES.map((deadlineType) => <option key={deadlineType} value={deadlineType}>{deadlineType}</option>)}
        </select>
        <button type="submit" className={`${primaryButtonClass} col-span-2 sm:col-span-4`}><Plus className="h-4 w-4" aria-hidden="true" /> Add deadline</button>
      </form>

      {deadlines.length === 0 ? (
        <EmptyRow text="No deadlines added yet. Add an exam or assignment above." />
      ) : (
        <ul className="space-y-2">
          {deadlines.map((deadline) => (
            <li key={deadline.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black px-3.5 py-3 transition hover:border-accent-gold/15">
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
    </StudentPanel>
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
    <StudentPanel eyebrow="Small wins add up" title="Tasks" icon={ListChecks} description="Keep the next steps visible while you work toward the bigger goal.">
      {tasks.length === 0 ? (
        <EmptyRow text="No tasks yet. Your task list will appear here when you add items." />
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
    </StudentPanel>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-white/10 bg-black px-4 py-5 text-sm leading-5 text-white/45">{text}</p>;
}
