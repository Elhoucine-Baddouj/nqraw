import { useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from "react";
import { ChevronRight, FileText, Folder, FolderPlus, Image as ImageIcon, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import {
  useCreateFolder,
  useDeleteFile,
  useDeleteFolder,
  useStudentSpaceContents,
  useUploadFiles,
  describeStudentSpaceError,
} from "./useStudentSpace";
import { studentSpaceFileUrl, type StudentSpaceFile, type StudentSpaceFolder } from "./api";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function MySpacePage() {
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folderFormOpen, setFolderFormOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const contentsQuery = useStudentSpaceContents(folderId);
  const createFolder = useCreateFolder();
  const uploadFiles = useUploadFiles();

  const contents = contentsQuery.data;

  const submitFolder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = folderName.trim();
    if (!name) return;
    createFolder.mutate(
      { name, parentFolderId: folderId },
      {
        onSuccess: () => {
          setFolderName("");
          setFolderFormOpen(false);
        },
      },
    );
  };

  const pickFiles = (files: FileList | null) => {
    if (!files?.length) return;
    uploadFiles.mutate({ folderId, files: Array.from(files) });
  };

  return (
    <div className="space-y-3.5">
      <section className="relative isolate flex min-h-[220px] flex-col justify-between gap-6 overflow-hidden rounded-[26px] border border-white/[0.24] bg-[linear-gradient(135deg,#151515_0%,#242424_55%,#171717_100%)] px-5 py-6 sm:flex-row sm:items-end sm:px-8 sm:py-8">
        <span className="pointer-events-none absolute -right-4 -top-24 -z-10 h-[300px] w-[300px] rounded-full border border-white/[0.12]" aria-hidden="true" />
        <span className="pointer-events-none absolute -right-12 -top-16 -z-10 h-[220px] w-[220px] rounded-full border border-white/[0.08]" aria-hidden="true" />
        <div className="max-w-[580px]">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/90">Your private library</p>
          <h1 className="mt-3 text-4xl font-semibold leading-none tracking-[-0.05em] text-white sm:text-[44px]">My Space</h1>
          <p className="mt-3 max-w-xl text-xs leading-5 text-white/60 sm:text-sm sm:leading-6">Keep your study files together. Create folders, then upload images and PDFs from your phone or laptop.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:pb-1">
          <button
            onClick={() => setFolderFormOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl border border-white/[0.14] bg-[#101010] px-3.5 py-2.5 text-xs font-semibold text-white/85 transition hover:border-violet-300/35 hover:text-white"
          >
            {folderFormOpen ? <X className="h-4 w-4" /> : <FolderPlus className="h-4 w-4" />}
            {folderFormOpen ? "Cancel" : "New folder"}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadFiles.isPending}
            className="flex items-center gap-2 rounded-xl bg-accent-lavender-strong px-3.5 py-2.5 text-xs font-semibold text-black shadow-[0_8px_24px_-13px_rgba(143,123,255,.75)] transition hover:brightness-110 disabled:opacity-40"
          >
            {uploadFiles.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploadFiles.isPending ? "Uploading…" : "Upload files"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              pickFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </section>

      <p className="flex items-center gap-2 px-1 text-[10px] leading-4 text-white/45"><Folder className="h-3.5 w-3.5 shrink-0 text-white/65" aria-hidden="true" />Preview storage uses the app instance's local disk and may not survive a reset or redeploy.</p>

      {folderFormOpen && (
        <form onSubmit={submitFolder} className="flex items-center gap-2 rounded-2xl border border-white/5 bg-surface p-4">
          <input
            autoFocus
            maxLength={255}
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name, e.g. Physics notes"
            className="flex-1 rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!folderName.trim() || createFolder.isPending}
            className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-3 py-2 text-sm font-medium text-background disabled:opacity-40"
          >
            {createFolder.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create
          </button>
        </form>
      )}
      {createFolder.isError && <p className="text-sm text-red-400">{describeStudentSpaceError(createFolder.error)}</p>}
      {uploadFiles.isError && <p className="text-sm text-red-400">{describeStudentSpaceError(uploadFiles.error)}</p>}

      <nav className="flex flex-wrap items-center gap-1 text-sm">
        <button onClick={() => setFolderId(null)} className={`text-white/60 hover:text-white ${!folderId ? "text-white" : ""}`}>
          My Space
        </button>
        {contents?.breadcrumbs.map((crumb) => (
          <span key={crumb.id} className="flex items-center gap-1 text-white/40">
            <ChevronRight className="h-3.5 w-3.5" />
            <button onClick={() => setFolderId(crumb.id)} className="text-white/60 hover:text-white">
              {crumb.name}
            </button>
          </span>
        ))}
      </nav>

      {contentsQuery.isLoading && <p className="text-sm text-white/40">Loading your files…</p>}

      {contents && contents.folders.length === 0 && contents.files.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#080808] p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-accent-gold/15 bg-accent-gold/[0.07] text-accent-gold"><FolderPlus className="h-6 w-6" /></span>
          <h2 className="mt-3 text-sm font-semibold text-white/90">This folder is empty</h2>
          <p className="mt-1 text-xs leading-5 text-white/45">Create a folder to organize your materials, or upload your first image or PDF.</p>
        </div>
      )}

      {contents && contents.folders.length > 0 && (
        <section className="rounded-2xl border border-white/[0.09] bg-[#080808] p-5 sm:rounded-3xl sm:p-6">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-white/40">Folders · {contents.folders.length}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {contents.folders.map((folder) => (
              <FolderCard key={folder.id} folder={folder} onOpen={() => setFolderId(folder.id)} />
            ))}
          </div>
        </section>
      )}

      {contents && contents.files.length > 0 && (
        <section className="rounded-2xl border border-white/[0.09] bg-[#080808] p-5 sm:rounded-3xl sm:p-6">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-white/40">Files · {contents.files.length}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {contents.files.map((file) => (
              <FileCard key={file.id} file={file} />
            ))}
          </div>
        </section>
      )}

      <p className="text-xs text-white/30">Supported formats: PDF, PNG, JPG, WebP, GIF, HEIC, AVIF, BMP. Images up to 10 MB; PDFs up to 200 MB.</p>
    </div>
  );
}

function FolderCard({ folder, onOpen }: { folder: StudentSpaceFolder; onOpen: () => void }) {
  const deleteFolder = useDeleteFolder();

  const remove = (event: ReactMouseEvent) => {
    event.stopPropagation();
    if (window.confirm(`Delete folder "${folder.name}" and everything inside it? This cannot be undone.`)) {
      deleteFolder.mutate(folder.id);
    }
  };

  return (
    <button
      onClick={onOpen}
      className="group flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black px-3 py-3 text-left transition hover:border-accent-gold/25 hover:bg-white/[0.025]"
    >
      <Folder className="h-5 w-5 shrink-0 text-accent-gold" />
      <span className="flex-1 truncate text-sm text-white">{folder.name}</span>
      <span onClick={remove} className="shrink-0 rounded p-1 text-white/0 hover:text-red-400 group-hover:text-white/40">
        <Trash2 className="h-4 w-4" />
      </span>
    </button>
  );
}

function FileCard({ file }: { file: StudentSpaceFile }) {
  const deleteFile = useDeleteFile();
  const isImage = file.mimeType.startsWith("image/");

  const remove = (event: ReactMouseEvent) => {
    event.stopPropagation();
    if (window.confirm(`Delete "${file.filename}"? This cannot be undone.`)) {
      deleteFile.mutate(file.id);
    }
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-black transition hover:border-accent-gold/20">
      <a href={studentSpaceFileUrl(file.id)} target="_blank" rel="noreferrer" className="block">
        <div className="flex aspect-[4/3] items-center justify-center bg-[#0c0c0c]">
          {isImage ? (
            <img src={studentSpaceFileUrl(file.id)} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <FileText className="h-8 w-8 text-white/30" />
          )}
        </div>
        <div className="p-3">
          <p className="flex items-center gap-1 text-xs text-white/40">
            {isImage ? <ImageIcon className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
            {isImage ? "Image" : "PDF"}
          </p>
          <p className="truncate text-sm text-white" title={file.filename}>
            {file.filename}
          </p>
          <p className="text-xs text-white/40">{formatSize(file.sizeBytes)}</p>
        </div>
      </a>
      <button onClick={remove} className="absolute right-1 top-1 rounded-full bg-black/50 p-1.5 text-white/0 hover:text-red-400 group-hover:text-white/70">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
