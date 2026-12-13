import { useState } from "react";
import { ArrowRight, FileText, Trash2 } from "lucide-react";
import { useNotesStore } from "./notesStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

export function NotesPage() {
  const { currentNote, archive, setCurrentNote, saveCurrentNote, removeArchivedNote } = useNotesStore();
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    const result = saveCurrentNote();
    if (!result.ok) {
      setError(result.reason === "empty" ? "Write something before saving." : "This note is already saved.");
      return;
    }
    setError(null);
  };

  return (
    <div className="space-y-8">
      <StudentPageHeader
        eyebrow="Capture the idea"
        title="Study notes"
        description="Keep a thought, formula, or question somewhere you can come back to."
        action={<button onClick={handleSave} className="flex items-center gap-2 rounded-xl border border-accent-gold/25 px-4 py-2.5 text-sm font-semibold text-accent-gold transition hover:bg-accent-gold hover:text-[#171106]">
          Save note <ArrowRight className="h-3.5 w-3.5" />
        </button>}
      />

      <StudentPanel eyebrow="Draft" title="Quick note" icon={FileText} description="Jot down a formula, reminder, question, or idea." action={<span className="text-xs tabular-nums text-white/40">{currentNote.length} characters</span>}>
        <textarea
          value={currentNote}
          onChange={(e) => {
            setCurrentNote(e.target.value);
            setError(null);
          }}
          rows={8}
          placeholder="Write a formula, reminder, question, or idea..."
          className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-accent-lavender"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-white/40">Saved on this device</span>
          <button
            onClick={() => {
              setCurrentNote("");
              setError(null);
            }}
            className="flex items-center gap-1 text-sm text-white/50 hover:text-red-400"
          >
            Clear note
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {error}
          </p>
        )}
      </StudentPanel>

      <StudentPanel eyebrow="Saved locally" title="Your notes" icon={FileText}>
        {archive.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/5 bg-surface px-6 py-10 text-center">
            <FileText className="h-6 w-6 text-white/30" />
            <p className="text-sm font-medium text-white">No saved notes yet</p>
            <p className="text-xs text-white/40">Save a note and it will appear here with the date and time.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {archive.map((note) => (
              <li key={note.id} className="rounded-lg bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="whitespace-pre-wrap text-sm text-white/80">{note.text}</p>
                  <button
                    onClick={() => removeArchivedNote(note.id)}
                    className="shrink-0 text-white/40 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 text-xs text-white/30">{new Date(note.savedAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </StudentPanel>
    </div>
  );
}
