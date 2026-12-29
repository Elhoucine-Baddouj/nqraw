import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, FilePlus2, Loader2, Trash2, UploadCloud, XCircle } from "lucide-react";
import { FILIERES, type Filiere } from "@bac/shared";
import {
  useAdminProgramJob,
  useAdminProgramStatus,
  useAdminProgramUpload,
  useDeleteProgramVersion,
  useAdminProgramFilesUpload,
  describeProgramError,
} from "../program/useProgram";
import { AdminPageHeader } from "./AdminPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";
import { DirectFilesUploadCard, formatSize } from "./DirectFilesUploadCard";

export function AdminProgramPage() {
  const [filiere, setFiliere] = useState<Filiere>("SM");

  return (
    <div className="admin-app min-h-screen bg-black px-4 py-5 text-white sm:px-6 sm:py-7 lg:pl-[272px]">
      <div className="mx-auto max-w-[1440px] space-y-7 sm:space-y-8">
        <AdminPageHeader title="Program management" description="Publish, validate, and manage learning resources for each science track." />

        <div className="flex gap-2">
          {FILIERES.map((f) => (
            <button
              key={f}
              onClick={() => setFiliere(f)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filiere === f ? "bg-accent-lavender-strong text-background" : "bg-surface text-white/60 hover:text-white"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <StatusCard filiere={filiere} />
        <UploadCard filiere={filiere} />
        <ProgramFilesUploadCard filiere={filiere} />
      </div>
    </div>
  );
}

function StatusCard({ filiere }: { filiere: Filiere }) {
  const { data: status, isLoading } = useAdminProgramStatus(filiere);
  const deleteVersion = useDeleteProgramVersion(filiere);

  const remove = async () => {
    if (!window.confirm(`Delete the published program for ${filiere}? Students will no longer see any content for this track. This cannot be undone.`)) return;
    await deleteVersion.mutateAsync();
  };

  return (
    <StudentPanel eyebrow={`Track ${filiere}`} title="Published version" icon={BookOpen} description="Current resource package available to students.">
      {isLoading && <p className="text-sm text-white/40">Loading…</p>}
      {!isLoading && !status && <p className="text-sm text-white/40">No version published yet for {filiere}.</p>}
      {status && (
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-white/40">ZIP</dt>
              <dd className="truncate text-white">{status.zipOriginalFilename}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/40">Files</dt>
              <dd className="text-white">{status.fileCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/40">Size</dt>
              <dd className="text-white">{formatSize(status.totalSizeBytes)}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/40">Published</dt>
              <dd className="text-white">{status.publishedAt ? new Date(status.publishedAt).toLocaleString() : "—"}</dd>
            </div>
          </dl>
          {deleteVersion.isError && <p className="mt-3 text-sm text-red-400">{describeProgramError(deleteVersion.error)}</p>}
          <button
            onClick={() => void remove()}
            disabled={deleteVersion.isPending}
            className="mt-4 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/50 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete published program
          </button>
        </>
      )}
    </StudentPanel>
  );
}

function UploadCard({ filiere }: { filiere: Filiere }) {
  const queryClient = useQueryClient();
  const upload = useAdminProgramUpload(filiere);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: job } = useAdminProgramJob(jobId);

  useEffect(() => {
    if (job?.status === "published") {
      queryClient.invalidateQueries({ queryKey: ["program", "admin-status", filiere] });
      queryClient.invalidateQueries({ queryKey: ["program", "catalogue", filiere] });
    }
  }, [job?.status, filiere, queryClient]);

  const pickFile = (candidate: File | undefined) => {
    if (!candidate) return;
    if (!candidate.name.toLowerCase().endsWith(".zip")) return;
    setFile(candidate);
  };

  const publish = async () => {
    if (!file) return;
    setJobId(undefined);
    try {
      const result = await upload.mutateAsync(file);
      setJobId(result.jobId);
      setFile(null);
    } catch {
      // L'erreur est affichée via upload.error ci-dessous.
    }
  };

  return (
    <StudentPanel eyebrow={`Track ${filiere}`} title="Publish a new version" icon={UploadCloud} description="Upload a validated ZIP archive for this student track.">

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pickFile(e.dataTransfer.files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragOver ? "border-accent-lavender bg-white/5" : "border-white/10"
        }`}
      >
        <UploadCloud className="h-8 w-8 text-white/40" />
        <p className="text-sm text-white/70">{file ? file.name : "Drop a ZIP here or click to choose"}</p>
        <p className="text-xs text-white/40">Max 200 MB compressed · structure: 5 subject folders at the root</p>
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
      </div>

      <button
        onClick={publish}
        disabled={!file || upload.isPending}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-accent-lavender-strong px-3 py-2 text-sm font-medium text-background disabled:opacity-40"
      >
        {upload.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Publish
      </button>

      {upload.isPending && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-raised">
          <div className="h-full bg-accent-lavender transition-all" style={{ width: `${upload.progress}%` }} />
        </div>
      )}

      {upload.isError && <p className="mt-3 text-sm text-red-400">{describeProgramError(upload.error)}</p>}

      {job && <JobStatusBanner job={job} />}
    </StudentPanel>
  );
}

function JobStatusBanner({ job }: { job: ReturnType<typeof useAdminProgramJob>["data"] }) {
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

function ProgramFilesUploadCard({ filiere }: { filiere: Filiere }) {
  const upload = useAdminProgramFilesUpload(filiere);
  return (
    <StudentPanel
      eyebrow={`Track ${filiere}`}
      title="Add files directly"
      icon={FilePlus2}
      description="Add one or more PDFs to the published version without building a ZIP."
    >
      <DirectFilesUploadCard upload={upload} describeError={describeProgramError} />
    </StudentPanel>
  );
}
