import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  ArrowDownToLine,
  ChevronRight,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { errorText, t } from "@/lib/i18n";

type SpaceFolder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAtMs: number;
};

type SpaceFile = {
  id: string;
  folderId: string | null;
  name: string;
  mimeType: string;
  size: number;
  uploadedAtMs: number;
};

type Breadcrumb = { id: string; name: string };
type Contents = {
  folders: SpaceFolder[];
  files: SpaceFile[];
  breadcrumbs: Breadcrumb[];
};

function previewHeaders(): Record<string, string> {
  try {
    const token = sessionStorage.getItem("bac-preview-student-token");
    return token ? { "X-Preview-Student-Token": token } : {};
  } catch {
    return {};
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    // Use a useful generic message when the server doesn't return JSON.
  }
  return `Request failed (${response.status}).`;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export default function StudentSpace() {
  const [folderId, setFolderId] = useState<string | null>(null);
  const [contents, setContents] = useState<Contents>({ folders: [], files: [], breadcrumbs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [folderFormOpen, setFolderFormOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [imagePreviews, setImagePreviews] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadContents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
      const response = await fetch(`/api/student-space/contents${query}`, {
        credentials: "include",
        cache: "no-store",
        headers: previewHeaders(),
      });
      if (!response.ok) throw new Error(await readError(response));
      setContents((await response.json()) as Contents);
    } catch (reason) {
      setError(errorText(reason instanceof Error ? reason.message : "Could not load My Space."));
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => {
    void loadContents();
  }, [loadContents]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];
    setImagePreviews({});
    const images = contents.files.filter(file => file.mimeType.startsWith("image/"));
    for (const file of images) {
      void fetch(`/api/student-space/files/${file.id}`, {
        credentials: "include",
        cache: "no-store",
        headers: previewHeaders(),
      })
        .then(response => response.ok ? response.blob() : null)
        .then(blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          objectUrls.push(url);
          if (cancelled) {
            URL.revokeObjectURL(url);
            return;
          }
          setImagePreviews(current => ({ ...current, [file.id]: url }));
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
      objectUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [contents.files]);

  const submitFolder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = folderName.trim();
    if (!cleanName) return;
    setCreatingFolder(true);
    setError("");
    try {
      const response = await fetch("/api/student-space/folders", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...previewHeaders() },
        body: JSON.stringify({ name: cleanName, parentId: folderId }),
      });
      if (!response.ok) throw new Error(await readError(response));
      setFolderName("");
      setFolderFormOpen(false);
      await loadContents();
    } catch (reason) {
      setError(errorText(reason instanceof Error ? reason.message : "The folder could not be created."));
    } finally {
      setCreatingFolder(false);
    }
  };

  const uploadFiles = async (selected: FileList | null) => {
    if (!selected?.length) return;
    const files = Array.from(selected);
    setUploading(true);
    setUploadStatus("");
    setError("");
    let uploaded = 0;
    try {
      for (const file of files) {
        const query = new URLSearchParams({ fileName: file.name });
        if (folderId) query.set("folderId", folderId);
        const response = await fetch(`/api/student-space/files?${query.toString()}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": file.type || "application/octet-stream", ...previewHeaders() },
          body: file,
        });
        if (!response.ok) throw new Error(`${file.name}: ${await readError(response)}`);
        uploaded += 1;
      }
      setUploadStatus(`${uploaded} ${t(uploaded === 1 ? "file uploaded." : "files uploaded.")}`);
      await loadContents();
    } catch (reason) {
      setError(errorText(reason instanceof Error ? reason.message : "The file upload failed."));
      if (uploaded > 0) await loadContents();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openPrivateFile = async (file: SpaceFile, download: boolean) => {
    const popup = download ? null : window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    setError("");
    try {
      const suffix = download ? "?download=1" : "";
      const response = await fetch(`/api/student-space/files/${file.id}${suffix}`, {
        credentials: "include",
        cache: "no-store",
        headers: previewHeaders(),
      });
      if (!response.ok) throw new Error(await readError(response));
      const objectUrl = URL.createObjectURL(await response.blob());
      if (download) {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = file.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } else if (popup) {
        popup.location.href = objectUrl;
      } else {
        window.location.assign(objectUrl);
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (reason) {
      popup?.close();
      setError(errorText(reason instanceof Error ? reason.message : "The file could not be opened."));
    }
  };

  const handlePrivateFileClick = (event: MouseEvent<HTMLAnchorElement>, file: SpaceFile, download: boolean) => {
    if (!previewHeaders()["X-Preview-Student-Token"]) return;
    event.preventDefault();
    void openPrivateFile(file, download);
  };

  return (
    <section className="screen student-space-screen" aria-labelledby="student-space-title">
      <header className="student-space-hero">
        <div className="student-space-hero-copy">
          <span className="student-space-eyebrow">{t("YOUR PRIVATE LIBRARY")}</span>
          <h1 id="student-space-title">{t("My Space")}</h1>
          <p>{t("Keep your study files together. Create folders, then upload images and PDFs from your phone or laptop.")}</p>
        </div>
        <div className="student-space-actions">
          <button
            type="button"
            className="student-space-button student-space-button-secondary"
            onClick={() => setFolderFormOpen(open => !open)}
            disabled={uploading || creatingFolder}
          >
            {folderFormOpen ? <X size={17} /> : <FolderPlus size={17} />}
            {folderFormOpen ? t("Cancel") : t("New folder")}
          </button>
          <button
            type="button"
            className="student-space-button student-space-button-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? <LoaderCircle className="student-space-spin" size={17} /> : <Upload size={17} />}
            {uploading ? t("Uploading…") : t("Upload files")}
          </button>
          <input
            ref={fileInputRef}
            className="student-space-file-input"
            type="file"
            accept="image/*,.pdf,application/pdf"
            multiple
            onChange={event => void uploadFiles(event.currentTarget.files)}
            aria-label={t("Choose images or PDF files")}
          />
        </div>
      </header>

      <div className="student-space-notice">
        <Folder size={16} aria-hidden="true" />
        <span>{import.meta.env.DEV
          ? t("Preview storage uses the app instance's local disk and may not survive a reset or redeploy.")
          : t("Files are kept in your My Space library and can be opened again from your account.")}</span>
      </div>

      {folderFormOpen && (
        <form className="student-space-folder-form" onSubmit={event => void submitFolder(event)}>
          <label htmlFor="student-space-folder-name">{t("Folder name")}</label>
          <input
            id="student-space-folder-name"
            autoFocus
            maxLength={80}
            value={folderName}
            onChange={event => setFolderName(event.target.value)}
            placeholder={t("For example: Physics notes")}
            required
          />
          <button type="submit" className="student-space-button student-space-button-primary" disabled={!folderName.trim() || creatingFolder}>
            {creatingFolder ? <LoaderCircle className="student-space-spin" size={17} /> : <Plus size={17} />}
            {t("Create folder")}
          </button>
        </form>
      )}

      <nav className="student-space-breadcrumbs" aria-label={t("Folder path")}>
        <button type="button" onClick={() => setFolderId(null)}>{t("My Space")}</button>
        {contents.breadcrumbs.map(crumb => (
          <span className="student-space-crumb" key={crumb.id}>
            <ChevronRight size={15} aria-hidden="true" />
            <button type="button" onClick={() => setFolderId(crumb.id)}>{crumb.name}</button>
          </span>
        ))}
      </nav>

      {error && <div className="student-space-error" role="alert">{error}</div>}
      {uploadStatus && <div className="student-space-success" role="status">{uploadStatus}</div>}

      {loading ? (
        <div className="student-space-loading"><LoaderCircle className="student-space-spin" size={22} />{t("Loading your files…")}</div>
      ) : contents.folders.length === 0 && contents.files.length === 0 ? (
        <div className="student-space-empty">
          <div className="student-space-empty-icon"><FolderPlus size={25} /></div>
          <h2>{t("This folder is empty")}</h2>
          <p>{t("Create a folder to organize your materials, or upload your first image or PDF.")}</p>
          <div className="student-space-empty-actions">
            <button type="button" className="student-space-button student-space-button-secondary" onClick={() => setFolderFormOpen(true)}>
              <FolderPlus size={17} />{t("New folder")}
            </button>
            <button type="button" className="student-space-button student-space-button-primary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Upload size={17} />{t("Upload files")}
            </button>
          </div>
        </div>
      ) : (
        <div className="student-space-library">
          {contents.folders.length > 0 && (
            <section className="student-space-section" aria-labelledby="student-space-folders-title">
              <div className="student-space-section-heading">
                <h2 id="student-space-folders-title">{t("Folders")}</h2>
                <span>{contents.folders.length}</span>
              </div>
              <div className="student-space-folder-grid">
                {contents.folders.map(folder => (
                  <button key={folder.id} type="button" className="student-space-folder-card" onClick={() => setFolderId(folder.id)}>
                    <span className="student-space-folder-icon"><Folder size={21} /></span>
                    <span className="student-space-folder-name">{folder.name}</span>
                    <ChevronRight className="student-space-folder-arrow" size={17} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {contents.files.length > 0 && (
            <section className="student-space-section" aria-labelledby="student-space-files-title">
              <div className="student-space-section-heading">
                <h2 id="student-space-files-title">{t("Files")}</h2>
                <span>{contents.files.length}</span>
              </div>
              <div className="student-space-file-grid">
                {contents.files.map(file => (
                  <article className="student-space-file-card" key={file.id}>
                    <a className="student-space-file-preview" href={`/api/student-space/files/${file.id}`} target="_blank" rel="noreferrer" aria-label={`${t("Open file")}: ${file.name}`} onClick={event => handlePrivateFileClick(event, file, false)}>
                      {file.mimeType.startsWith("image/") ? (
                        imagePreviews[file.id]
                          ? <img src={imagePreviews[file.id]} alt="" loading="lazy" />
                          : <span className="student-space-image-mark"><ImageIcon size={28} /></span>
                      ) : (
                        <span className="student-space-pdf-mark"><FileText size={30} /><small>PDF</small></span>
                      )}
                    </a>
                    <div className="student-space-file-details">
                      <span className="student-space-file-type">{file.mimeType.startsWith("image/") ? <ImageIcon size={13} /> : <FileText size={13} />}{file.mimeType.startsWith("image/") ? t("Image") : t("PDF")}</span>
                      <a href={`/api/student-space/files/${file.id}?download=1`} className="student-space-download" aria-label={`${t("Download file")}: ${file.name}`} onClick={event => handlePrivateFileClick(event, file, true)}>
                        <ArrowDownToLine size={16} />
                      </a>
                      <h3 title={file.name}>{file.name}</h3>
                      <p>{formatSize(file.size)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <p className="student-space-footnote">{t("Supported formats: PDF, PNG, JPG, WebP, GIF, HEIC, AVIF and BMP. Images up to 10 MB; PDFs up to 200 MB.")}</p>
    </section>
  );
}
