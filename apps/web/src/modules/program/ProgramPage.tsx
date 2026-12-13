import { useState } from "react";
import { useNavigate } from "react-router";
import { BookOpen, ChevronDown, Clock, FileText, Folder, Star } from "lucide-react";
import { ApiError } from "../../lib/api-client";
import { useStudentMe } from "../auth/useAuth";
import { useProgramCatalogue } from "./useProgram";
import { usePdfProgressStore } from "./pdfProgressStore";
import type { ProgramFileEntry, ProgramSubjectCatalogue } from "./api";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function openViewerPath(filiere: string, file: ProgramFileEntry): string {
  return `/program/viewer/${file.id}?filiere=${encodeURIComponent(filiere)}&name=${encodeURIComponent(file.name)}`;
}

export function ProgramPage() {
  const { data: student } = useStudentMe();
  const filiere = student?.filiere;
  const { data: catalogue, isLoading, isError, error } = useProgramCatalogue(filiere);

  return (
    <div className="space-y-8">
      <StudentPageHeader eyebrow={filiere ? `BAC ${filiere} resources` : "Your curriculum"} title="Program" description="Browse courses, practice material, and corrections for your track." />

      <RecentAndFavorites filiere={filiere} />

      {isLoading && <p className="text-sm text-white/40">Loading…</p>}

      {isError && (
        <div className="rounded-2xl border border-white/[0.09] bg-[#080808] p-6">
          <p className="text-sm text-white/60">
            {error instanceof ApiError && error.body.error.code === "PROGRAM_NOT_PUBLISHED"
              ? "No program has been published for your filière yet. Check back soon."
              : "Could not load the program catalogue."}
          </p>
        </div>
      )}

      {catalogue && catalogue.subjects.length === 0 && (
        <div className="rounded-2xl border border-white/[0.09] bg-[#080808] p-6">
          <p className="text-sm text-white/60">No files have been published yet.</p>
        </div>
      )}

      {catalogue?.subjects.map((subject) => (
        <SubjectSection key={subject.subject} filiere={catalogue.filiere} subject={subject} />
      ))}
    </div>
  );
}

function RecentAndFavorites({ filiere }: { filiere: string | undefined }) {
  const navigate = useNavigate();
  const recents = usePdfProgressStore((s) => s.recents);

  if (!filiere || recents.length === 0) return null;

  return (
    <StudentPanel eyebrow="Continue learning" title="Recently opened" icon={Clock} description="Jump back into the material you were studying.">
      <ul className="flex flex-wrap gap-2">
        {recents.slice(0, 6).map((recent) => (
          <li key={recent.fileId}>
            <button
              onClick={() =>
                navigate(`/program/viewer/${recent.fileId}?filiere=${encodeURIComponent(recent.filiere)}&name=${encodeURIComponent(recent.name)}`)
              }
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black px-3 py-2.5 text-xs text-white/75 transition hover:border-accent-gold/25 hover:text-white"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-accent-gold" />
              <span className="max-w-[160px] truncate">{recent.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </StudentPanel>
  );
}

function SubjectSection({ filiere, subject }: { filiere: string; subject: ProgramSubjectCatalogue }) {
  const [open, setOpen] = useState(true);

  return (
    <StudentPanel
      eyebrow="Study resources"
      title={subject.label}
      icon={BookOpen}
      action={<button onClick={() => setOpen((value) => !value)} aria-label={`${open ? "Collapse" : "Expand"} ${subject.label}`} className="rounded-lg border border-white/[0.08] p-2 text-white/50 transition hover:border-accent-gold/25 hover:text-accent-gold"><ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} /></button>}
    >
      {open && (
        <div className="space-y-4">
          {subject.folders.map((folder) => (
            <FolderBlock key={folder.name} filiere={filiere} folderName={folder.name} files={folder.files} />
          ))}
          {subject.looseFiles.length > 0 && <FileList filiere={filiere} files={subject.looseFiles} />}
        </div>
      )}
    </StudentPanel>
  );
}

function FolderBlock({ filiere, folderName, files }: { filiere: string; folderName: string; files: ProgramFileEntry[] }) {
  return (
    <div>
    <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">
        <Folder className="h-3.5 w-3.5 text-accent-gold" /> {folderName}
      </p>
      <FileList filiere={filiere} files={files} />
    </div>
  );
}

function FileList({ filiere, files }: { filiere: string; files: ProgramFileEntry[] }) {
  const navigate = useNavigate();
  const favoriteFileIds = usePdfProgressStore((s) => s.favoriteFileIds);
  const toggleFavorite = usePdfProgressStore((s) => s.toggleFavorite);

  return (
    <ul className="space-y-1.5">
      {files.map((file) => (
        <li
          key={file.id}
          className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black px-3 py-2.5 text-sm transition hover:border-accent-gold/20 hover:bg-white/[0.025]"
        >
          <button onClick={() => navigate(openViewerPath(filiere, file))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <FileText className="h-4 w-4 shrink-0 text-accent-gold" />
            <span className="truncate text-white">{file.name}</span>
            <span className="shrink-0 text-xs text-white/40">{formatSize(file.sizeBytes)}</span>
          </button>
          <button onClick={() => toggleFavorite(file.id)} className="ml-2 shrink-0 text-white/30 hover:text-accent-gold">
            <Star className={`h-4 w-4 ${favoriteFileIds.includes(file.id) ? "fill-accent-gold text-accent-gold" : ""}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}
