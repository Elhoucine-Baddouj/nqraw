import { useState } from "react";
import { ArrowRight, FileText, Trash2 } from "lucide-react";
import { useNotesStore } from "./notesStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";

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
    <div className="space-y-3.5">
      <StudentPageHeader
        eyebrow="Capture the idea"
        title="Study notes"
        action={<button onClick={handleSave} className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/85 transition hover:text-white">Save note <ArrowRight className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" /></button>}
      />

      <section className="rounded-[18px] border border-white/[0.16] bg-[#090909] p-3.5 sm:p-4" aria-label="Quick note editor">
        <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
          <h2 className="flex items-center gap-2 text-[10px] font-semibold text-white/90"><FileText className="h-4 w-4" aria-hidden="true" />Quick note</h2>
          <span className="text-[9px] tabular-nums text-white/50">{currentNote.length} characters</span>
        </div>
        <textarea
          value={currentNote}
          onChange={(event) => { setCurrentNote(event.target.value); setError(null); }}
          rows={10}
          placeholder="Write a formula, reminder, question, or idea..."
          className="min-h-[270px] w-full resize-y rounded-[14px] border border-white/[0.1] bg-[#101010] px-3.5 py-3 text-xs leading-5 text-white outline-none placeholder:text-slate-300/70 focus:border-violet-300/35 focus:ring-2 focus:ring-violet-300/[0.08] sm:min-h-[320px] sm:px-4 sm:py-3.5"
        />
        <div className="mt-3 flex items-center justify-between gap-3 px-1">
          <span className="text-[9px] text-white/45">Saved on this device</span>
          <button onClick={() => { setCurrentNote(""); setError(null); }} className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/75 transition hover:text-violet-300">
            Clear note <Trash2 className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
          </button>
        </div>
        {error && <p role="alert" className="mt-2 px-1 text-xs text-rose-300">{error}</p>}
      </section>

      <section aria-labelledby="saved-notes-heading">
        <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/75">Saved notes</p>
        <h2 id="saved-notes-heading" className="mt-1 text-lg font-semibold text-white">Study notes list</h2>
        <div className="mt-2.5 rounded-[18px] border border-white/[0.16] bg-[#090909] p-4">
          {archive.length === 0 ? (
            <div className="flex min-h-[96px] flex-col items-center justify-center text-center">
              <FileText className="h-5 w-5 text-white/80" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-white/90">No saved notes yet</p>
              <p className="mt-1 text-[10px] text-white/50">Save a note and it will appear here with the date and time.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {archive.map((note) => (
                <li key={note.id} className="rounded-xl border border-white/[0.09] bg-black p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="whitespace-pre-wrap text-xs leading-5 text-white/80">{note.text}</p>
                    <button onClick={() => removeArchivedNote(note.id)} aria-label="Delete saved note" className="shrink-0 text-white/40 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <p className="mt-2 text-[9px] text-white/35">{new Date(note.savedAt).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
