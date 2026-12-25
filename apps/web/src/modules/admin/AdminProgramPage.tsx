import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { BookOpen, CheckCircle2, FilePlus2, KeyRound, Loader2, Pencil, Trash2, UploadCloud, XCircle } from "lucide-react";
import { FILIERES, PROGRAM_FOLDER_ORDER, SUBJECTS, SUBJECT_LABELS, type Filiere } from "@bac/shared";
import { useAdminMe, useAdminLogout } from "../auth/useAuth";
import type { DirectFilesUploadResult } from "../program/api";
import {
  useAdminProgramJob,
  useAdminProgramStatus,
  useAdminProgramUpload,
  useDeleteProgramVersion,
  useAdminProgramFilesUpload,
  describeProgramError,
} from "../program/useProgram";
import type { CodeProgramSummary } from "../program/codeProgramApi";
import {
  useAdminCodePrograms,
  useCreateCodeProgram,
  useUpdateCodeProgram,
  useDeleteCodeProgram,
  useAdminCodeProgramStatus,
  useAdminCodeProgramJob,
  useAdminCodeProgramUpload,
  useAdminCodeProgramFilesUpload,
  describeCodeProgramError,
} from "../program/useCodeProgram";
import { AdminPageHeader } from "./AdminPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminProgramPage() {
  const { data: admin } = useAdminMe();
  const logout = useAdminLogout();
  const [filiere, setFiliere] = useState<Filiere>("SM");

  return (
    <div className="admin-app min-h-screen bg-black px-4 py-5 text-white sm:px-6 sm:py-7 lg:pl-[272px]">
      <div className="mx-auto max-w-[1440px] space-y-7 sm:space-y-8">
        <AdminPageHeader title="Program management" description="Publish, validate, and manage learning resources for each science track." />
        <div className="hidden">
          <div>
            <h1 className="text-2xl font-semibold text-white">Admin — Program</h1>
            <p className="mt-1 text-sm text-white/50">Signed in as {admin?.username}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/students" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Students
            </Link>
            <Link to="/admin/news" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              News
            </Link>
            <button onClick={() => logout.mutate()} className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Sign out
            </button>
          </div>
        </div>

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

        <CodeProgramsPanel />
      </div>
    </div>
  );
}

function CodeProgramsPanel() {
  const { data: codePrograms, isLoading } = useAdminCodePrograms();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCode, setNewCode] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTeacherEmail, setNewTeacherEmail] = useState("");
  const createCodeProgram = useCreateCodeProgram();
  const deleteCodeProgram = useDeleteCodeProgram();

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!newCode.trim() || !newLabel.trim() || !newTeacherName.trim() || !newTeacherEmail.trim()) return;
    try {
      const created = await createCodeProgram.mutateAsync({
        code: newCode.trim(),
        label: newLabel.trim(),
        teacherName: newTeacherName.trim(),
        teacherEmail: newTeacherEmail.trim(),
      });
      setSelectedId(created.id);
      setNewCode("");
      setNewLabel("");
      setNewTeacherName("");
      setNewTeacherEmail("");
    } catch {
      // L'erreur est affichée via createCodeProgram.error ci-dessous.
    }
  };

  const removeCodeProgram = async (codeProgramId: string) => {
    if (!window.confirm("Delete this code? Students will no longer be able to unlock its program. This cannot be undone.")) return;
    await deleteCodeProgram.mutateAsync(codeProgramId);
    if (selectedId === codeProgramId) setSelectedId(null);
    if (editingId === codeProgramId) setEditingId(null);
  };

  const selected = codePrograms?.find((entry) => entry.id === selectedId) ?? null;

  return (
    <StudentPanel
      eyebrow="Code-unlocked programs"
      title="Manage code programs"
      icon={KeyRound}
      description="Create a code and publish a dedicated ZIP that students unlock by entering it on the Program page, independent of their track."
    >
      <form onSubmit={submitCreate} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
          placeholder="Code (e.g. BONUS2027)"
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        />
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Label shown to students"
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        />
        <input
          value={newTeacherName}
          onChange={(e) => setNewTeacherName(e.target.value)}
          placeholder="Teacher name"
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        />
        <input
          value={newTeacherEmail}
          onChange={(e) => setNewTeacherEmail(e.target.value)}
          type="email"
          placeholder="Teacher email"
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        />
        <button
          type="submit"
          disabled={!newCode.trim() || !newLabel.trim() || !newTeacherName.trim() || !newTeacherEmail.trim() || createCodeProgram.isPending}
          className="shrink-0 rounded-lg bg-accent-lavender-strong px-3 py-2 text-sm font-medium text-background disabled:opacity-40 sm:col-span-2"
        >
          Create
        </button>
      </form>
      {createCodeProgram.isError && <p className="mt-2 text-sm text-red-400">{describeCodeProgramError(createCodeProgram.error)}</p>}
      {deleteCodeProgram.isError && <p className="mt-2 text-sm text-red-400">{describeCodeProgramError(deleteCodeProgram.error)}</p>}

      <div className="mt-4 space-y-2">
        {isLoading && <p className="text-sm text-white/40">Loading…</p>}
        {codePrograms && codePrograms.length === 0 && <p className="text-sm text-white/40">No code programs yet.</p>}
        {codePrograms?.map((entry) => (
          <CodeProgramListItem
            key={entry.id}
            entry={entry}
            selected={selectedId === entry.id}
            editing={editingId === entry.id}
            onSelect={() => setSelectedId(entry.id)}
            onStartEdit={() => setEditingId(entry.id)}
            onStopEdit={() => setEditingId(null)}
            onDelete={() => void removeCodeProgram(entry.id)}
            deleting={deleteCodeProgram.isPending && deleteCodeProgram.variables === entry.id}
          />
        ))}
      </div>

      {selected && (
        <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
          <CodeProgramStatusCard codeProgramId={selected.id} />
          <CodeProgramUploadCard codeProgramId={selected.id} />
          <div className="border-t border-white/10 pt-4">
            <CodeProgramFilesUploadCard codeProgramId={selected.id} />
          </div>
        </div>
      )}
    </StudentPanel>
  );
}

function CodeProgramListItem({
  entry,
  selected,
  editing,
  onSelect,
  onStartEdit,
  onStopEdit,
  onDelete,
  deleting,
}: {
  entry: CodeProgramSummary;
  selected: boolean;
  editing: boolean;
  onSelect: () => void;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const updateCodeProgram = useUpdateCodeProgram();
  const [code, setCode] = useState(entry.code);
  const [label, setLabel] = useState(entry.label);
  const [teacherName, setTeacherName] = useState(entry.teacherName ?? "");
  const [teacherEmail, setTeacherEmail] = useState(entry.teacherEmail ?? "");

  useEffect(() => {
    if (editing) {
      setCode(entry.code);
      setLabel(entry.label);
      setTeacherName(entry.teacherName ?? "");
      setTeacherEmail(entry.teacherEmail ?? "");
    }
  }, [editing, entry]);

  const submitEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim() || !label.trim() || !teacherName.trim() || !teacherEmail.trim()) return;
    try {
      await updateCodeProgram.mutateAsync({
        codeProgramId: entry.id,
        patch: { code: code.trim(), label: label.trim(), teacherName: teacherName.trim(), teacherEmail: teacherEmail.trim() },
      });
      onStopEdit();
    } catch {
      // L'erreur est affichée via updateCodeProgram.error ci-dessous.
    }
  };

  if (editing) {
    return (
      <form onSubmit={submitEdit} className="space-y-2 rounded-lg bg-surface px-3 py-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code"
            className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
          />
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label"
            className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
          />
          <input
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder="Teacher name"
            className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
          />
          <input
            value={teacherEmail}
            onChange={(e) => setTeacherEmail(e.target.value)}
            type="email"
            placeholder="Teacher email"
            className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
          />
        </div>
        {updateCodeProgram.isError && <p className="text-sm text-red-400">{describeCodeProgramError(updateCodeProgram.error)}</p>}
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={updateCodeProgram.isPending}
            className="rounded-lg bg-accent-lavender-strong px-3 py-1.5 text-sm font-medium text-background disabled:opacity-40"
          >
            Save
          </button>
          <button type="button" onClick={onStopEdit} className="rounded-lg bg-surface-raised px-3 py-1.5 text-sm text-white/70 hover:text-white">
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition ${
        selected ? "bg-accent-lavender/15 text-white" : "bg-surface text-white/70"
      }`}
    >
      <button onClick={onSelect} className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium">{entry.label}</span>
          <span className="shrink-0 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-semibold text-violet-300">{entry.code}</span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-white/40">
          {entry.teacherName ?? "No teacher set"}
          {entry.teacherEmail ? ` · ${entry.teacherEmail}` : ""}
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <button onClick={onStartEdit} title="Edit" className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white">
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onDelete}
          disabled={deleting}
          title="Delete"
          className="rounded-lg p-1.5 text-white/50 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function CodeProgramStatusCard({ codeProgramId }: { codeProgramId: string }) {
  const { data: status, isLoading } = useAdminCodeProgramStatus(codeProgramId);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/40">Published version</p>
      {isLoading && <p className="mt-2 text-sm text-white/40">Loading…</p>}
      {!isLoading && !status && <p className="mt-2 text-sm text-white/40">No version published yet for this code.</p>}
      {status && (
        <dl className="mt-2 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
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
      )}
    </div>
  );
}

function CodeProgramUploadCard({ codeProgramId }: { codeProgramId: string }) {
  const queryClient = useQueryClient();
  const upload = useAdminCodeProgramUpload(codeProgramId);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: job } = useAdminCodeProgramJob(jobId);

  useEffect(() => {
    if (job?.status === "published") {
      queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-status", codeProgramId] });
    }
  }, [job?.status, codeProgramId, queryClient]);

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
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/40">Publish a new version</p>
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
        className={`mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragOver ? "border-accent-lavender bg-white/5" : "border-white/10"
        }`}
      >
        <UploadCloud className="h-8 w-8 text-white/40" />
        <p className="text-sm text-white/70">{file ? file.name : "Drop a ZIP here or click to choose"}</p>
        <p className="text-xs text-white/40">Max 200 MB compressed · structure: 5 subject folders at the root</p>
        <input ref={inputRef} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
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

      {upload.isError && <p className="mt-3 text-sm text-red-400">{describeCodeProgramError(upload.error)}</p>}

      {job && <JobStatusBanner job={job} />}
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

function CodeProgramFilesUploadCard({ codeProgramId }: { codeProgramId: string }) {
  const upload = useAdminCodeProgramFilesUpload(codeProgramId);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/40">Add files directly (no ZIP)</p>
      <div className="mt-2">
        <DirectFilesUploadCard upload={upload} describeError={describeCodeProgramError} />
      </div>
    </div>
  );
}

interface DirectFilesUpload {
  mutateAsync: (args: { subject: string; folderCategory: string | undefined; files: File[] }) => Promise<DirectFilesUploadResult>;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  progress: number;
}

function DirectFilesUploadCard({ upload, describeError }: { upload: DirectFilesUpload; describeError: (error: unknown) => string }) {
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
        <select
          value={folderCategory}
          onChange={(e) => setFolderCategory(e.target.value)}
          className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-accent-lavender/40"
        >
          <option value="">No folder (loose file)</option>
          {PROGRAM_FOLDER_ORDER.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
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
