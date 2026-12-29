import { useRef, useState } from "react";
import { FilePlus2, Loader2, XCircle, CheckCircle2 } from "lucide-react";
import { PROGRAM_FOLDER_ORDER, SUBJECTS, SUBJECT_LABELS } from "@bac/shared";
import type { DirectFilesUploadResult, ProgramJobState } from "../program/api";

export function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface DirectFilesUpload {
  mutateAsync: (args: { subject: string; folderCategory: string | undefined; files: File[] }) => Promise<DirectFilesUploadResult>;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  progress: number;
}

export interface JobStatusLike {
  status: ProgramJobState;
  failureReason: string | null;
  fileCount: number;
  totalSizeBytes: number;
}

export function JobStatusBanner({ job }: { job: JobStatusLike | null | undefined }) {
  if (!job) return null;

  if (job.status === "published") {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-green-400">
        <CheckCircle2 className="h-4 w-4" /> Published — {job.fileCount} files ({formatSize(job.totalSizeBytes)}).
      </p>
    );
  }
  if (job.status === "failed") {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-red-400">
        <XCircle className="h-4 w-4" /> Failed: {job.failureReason ?? "unknown error"}
      </p>
    );
  }
  return (
    <p className="mt-4 flex items-center gap-2 text-sm text-white/60">
      <Loader2 className="h-4 w-4 animate-spin" /> {job.status === "staging" ? "Uploading…" : "Validating archive…"}
    </p>
  );
}

export function DirectFilesUploadCard({ upload, describeError }: { upload: DirectFilesUpload; describeError: (error: unknown) => string }) {
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [folderCategory, setFolderCategory] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<DirectFilesUploadResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pickFiles = (list: FileList | null) => {
    if (!list) return;
    const pdfs = Array.from(list).filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    setFiles(pdfs);
    setResult(null);
  };

  const submit = async () => {
    if (files.length === 0) return;
    try {
      const res = await upload.mutateAsync({ subject, folderCategory: folderCategory || undefined, files });
      setResult(res);
      setFiles([]);
    } catch {
      // L'erreur est affichée via upload.error ci-dessous.
    }
  };

  return (
    <div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        >
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {SUBJECT_LABELS[s]}
            </option>
          ))}
        </select>
        <input
          value={folderCategory}
          onChange={(e) => setFolderCategory(e.target.value)}
          list="program-folder-category-options"
          placeholder="No folder (loose file) — or type any folder name"
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        />
        <datalist id="program-folder-category-options">
          {PROGRAM_FOLDER_ORDER.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pickFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragOver ? "border-accent-lavender bg-white/5" : "border-white/10"
        }`}
      >
        <FilePlus2 className="h-7 w-7 text-white/40" />
        <p className="text-sm text-white/70">{files.length > 0 ? `${files.length} file(s) selected` : "Drop one or more PDFs here or click to choose"}</p>
        <p className="text-xs text-white/40">Added to the currently published version — same name replaces the existing file</p>
        <input ref={inputRef} type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={(e) => pickFiles(e.target.files)} />
      </div>

      <button
        onClick={() => void submit()}
        disabled={files.length === 0 || upload.isPending}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-surface-raised px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
      >
        {upload.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Add {files.length > 0 ? `${files.length} file(s)` : "files"}
      </button>

      {upload.isPending && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-raised">
          <div className="h-full bg-accent-lavender transition-all" style={{ width: `${upload.progress}%` }} />
        </div>
      )}

      {upload.isError && <p className="mt-3 text-sm text-red-400">{describeError(upload.error)}</p>}
      {result && (
        <p className="mt-3 text-sm text-green-400">
          Added. Version now has {result.fileCount} files ({formatSize(result.totalSizeBytes)}).
        </p>
      )}
    </div>
  );
}
