import { appLocale, errorText, setAppLanguage, t, getAppLanguage } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import AccountSwitchGate from "@/components/AccountSwitchGate";
import { Button } from "@/components/ui/button";
import BrandLogo from "@/components/BrandLogo";
import { COOKIE_NAME } from "@shared/const";
import { trpc } from "@/lib/trpc";
import {
  MAX_PROGRAM_ZIP_BYTES,
  PROGRAM_CATEGORIES,
  PROGRAM_SUBJECTS,
  type ProgramCategory,
} from "@shared/program";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  FileArchive,
  Files,
  GraduationCap,
  FolderCheck,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { MAX_MY_SPACE_BOOK_BYTES, MAX_MY_SPACE_IMAGE_BYTES } from "@shared/mySpace";
import AdminStudents from "./AdminStudents";

const categoryNames: Record<ProgramCategory, string> = {
  SM: "Mathematics",
  PC: "Physical Sciences",
  SVT: "Life and Earth Sciences",
};

const adminSections = [
  { id: "program", label: "Program", description: "Manage subject ZIPs", icon: Files },
  { id: "students", label: "Students", description: "Manage student accounts", icon: GraduationCap },
  { id: "announcements", label: "Announcements", description: "Share student updates", icon: Megaphone },
  { id: "library", label: "PDF library", description: "Manage study books", icon: BookOpen },
] as const;

type AdminSection = (typeof adminSections)[number]["id"];

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${t(units[index])}`;
}

function previewAuthHeaders(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem("manus-cookie");
    const prefix = `${COOKIE_NAME}=`;
    const pair = raw?.split(";").find(value => value.trim().startsWith(prefix));
    const token = pair?.trim().slice(prefix.length);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export default function AdminProgram() {
  useEffect(() => { setAppLanguage(getAppLanguage()); }, []);
  const [location, navigate] = useLocation();
  const routeSection = location.split("/").filter(Boolean)[2] || "program";
  const activeSection: AdminSection = adminSections.some(section => section.id === routeSection)
    ? routeSection as AdminSection
    : "program";
  const { user, loading, isAuthenticated, logout } = useAuth();
  const studentSession = trpc.students.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const [switchError, setSwitchError] = useState("");
  const studentLogout = trpc.auth.studentLogout.useMutation({
    onSuccess: () => window.location.reload(),
    onError: error => setSwitchError(errorText(error.message)),
  });
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoginError, setAdminLoginError] = useState("");
  const adminLogin = trpc.auth.adminLogin.useMutation({
    onSuccess: () => window.location.reload(),
    onError: error => setAdminLoginError(errorText(error.message)),
  });
  const [selectedCategory, setSelectedCategory] = useState<ProgramCategory>("SM");
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stage, setStage] = useState<"idle" | "reading" | "processing">("idle");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementBody, setAnnouncementBody] = useState("");
  const [announcementImage, setAnnouncementImage] = useState("");
  const [announcementImageFile, setAnnouncementImageFile] = useState<File | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [bookDescription, setBookDescription] = useState("");
  const [bookFile, setBookFile] = useState<File | null>(null);
  const [bookStage, setBookStage] = useState<"idle" | "uploading" | "publishing">("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();
  const canManage = isAuthenticated && user?.role === "admin";
  const adminDisplayName = user?.name?.trim() || user?.email?.split("@")[0] || t("Administrator");
  const status = trpc.program.status.useQuery(undefined, {
    enabled: canManage,
    refetchOnWindowFocus: true,
  });
  const publishAnnouncement = trpc.mySpace.publishAnnouncement.useMutation();
  const publishBook = trpc.mySpace.publishBook.useMutation();
  const selectedStatus = useMemo(
    () => status.data?.find(item => item.category === selectedCategory),
    [selectedCategory, status.data],
  );

  const submitAdminLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAdminLoginError("");
    adminLogin.mutate({ username: adminUsername.trim(), password: adminPassword });
  };

  const selectFile = (file?: File) => {
    setDragging(false);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      toast.error(t("Choose a ZIP archive"), { description: t("Only .zip files are accepted.") });
      return;
    }
    if (file.size > MAX_PROGRAM_ZIP_BYTES) {
      toast.error(t("ZIP is too large"), { description: t(`Maximum compressed size is ${MAX_PROGRAM_ZIP_BYTES / 1024 / 1024} MB.`) });
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  };

  const synchronize = async () => {
    if (!selectedFile || stage !== "idle") return;
    try {
      setStage("reading");
      const archive = await selectedFile.arrayBuffer();
      setStage("processing");
      const storageResponse = await fetch(`/api/program/upload-archive?category=${selectedCategory}&fileName=${encodeURIComponent(selectedFile.name)}`, {
        method: "POST",
        headers: { ...previewAuthHeaders(), "Content-Type": "application/zip" },
        credentials: "include",
        body: archive,
      });
      if (!storageResponse.ok) {
        const errorPayload = await storageResponse.json().catch(() => null) as { error?: string } | null;
        throw new Error(t(errorPayload?.error || `ZIP storage upload failed (${storageResponse.status}).`));
      }
      const result = await storageResponse.json() as { category?: ProgramCategory; fileCount?: number };
      if (!result.category) throw new Error(t("ZIP processing returned no category."));
      await Promise.all([
        utils.program.status.invalidate(),
        utils.program.catalog.invalidate({ category: result.category }),
      ]);
      setSelectedFile(null);
      setStage("idle");
      toast.success(t(`${result.category} synchronized`), {
        description: t(`${result.fileCount ?? 0} files published to the mobile Program section.`),
      });
    } catch (error) {
      setStage("idle");
      toast.error(t("Upload failed"), {
        description: error instanceof Error ? errorText(error.message) : t("Please try again."),
      });
    }
  };

  const publishAnnouncementNow = async () => {
    if (!announcementTitle.trim() || !announcementBody.trim()) {
      toast.error(t("Add a title and message first."));
      return;
    }
    try {
      let imageUrl = announcementImage;
      if (announcementImageFile) {
        const response = await fetch(`/api/my-space/upload-image?fileName=${encodeURIComponent(announcementImageFile.name)}&mimeType=${encodeURIComponent(announcementImageFile.type)}`, {
          method: "POST", headers: { ...previewAuthHeaders(), "Content-Type": announcementImageFile.type }, credentials: "include", body: await announcementImageFile.arrayBuffer(),
        });
        const uploaded = await response.json().catch(() => null) as { error?: string; url?: string } | null;
        if (!response.ok || !uploaded?.url) throw new Error(t(uploaded?.error || `Image upload failed (${response.status}).`));
        imageUrl = uploaded.url;
      }
      await publishAnnouncement.mutateAsync({ title: announcementTitle, body: announcementBody, imageUrl });
      setAnnouncementTitle(""); setAnnouncementBody(""); setAnnouncementImage(""); setAnnouncementImageFile(null);
      toast.success(t("Announcement sent to News"));
    } catch (error) {
      toast.error(t("Announcement could not be sent"), { description: error instanceof Error ? errorText(error.message) : t("Please try again.") });
    }
  };

  const publishBookNow = async () => {
    if (!bookFile || !bookTitle.trim()) {
      toast.error(t("Choose a PDF and add a title first."));
      return;
    }
    try {
      setBookStage("uploading");
      const response = await fetch(`/api/my-space/upload-book?fileName=${encodeURIComponent(bookFile.name)}`, {
        method: "POST", headers: { ...previewAuthHeaders(), "Content-Type": "application/pdf" }, credentials: "include", body: await bookFile.arrayBuffer(),
      });
      const uploaded = await response.json().catch(() => null) as { error?: string; key?: string; url?: string; size?: number } | null;
      if (!response.ok || !uploaded?.key || !uploaded.url) throw new Error(t(uploaded?.error || `PDF upload failed (${response.status}).`));
      setBookStage("publishing");
      await publishBook.mutateAsync({ title: bookTitle, description: bookDescription, storageKey: uploaded.key, url: uploaded.url, mimeType: "application/pdf", size: uploaded.size || bookFile.size });
      setBookFile(null); setBookTitle(""); setBookDescription(""); setBookStage("idle");
      toast.success(t("PDF book added to News"));
    } catch (error) {
      setBookStage("idle");
      toast.error(t("Book could not be published"), { description: error instanceof Error ? errorText(error.message) : t("Please try again.") });
    }
  };

  if (loading || studentSession.isLoading) {
    return <main className="admin-gate"><Loader2 className="spin" size={28} /><strong>{t("Preparing secure administration…")}</strong></main>;
  }

  if (studentSession.data) {
    return <AccountSwitchGate
      message={t("A student session is active in this browser. Sign out of it before proceeding to administration.")}
      buttonText={t("Sign out of student session")}
      pending={studentLogout.isPending}
      error={switchError}
      onContinue={() => { setSwitchError(""); studentLogout.mutate(); }}
    />;
  }

  if (!isAuthenticated) {
    return <main className="admin-gate"><div className="admin-gate-card"><span className="admin-gate-icon"><ShieldCheck size={28} /></span><p className="admin-kicker">{t("NQRAW ADMINISTRATION")}</p><h1>{t("Secure Program publishing.")}</h1><p>{t("Sign in as the platform owner to manage the SM, PC, and SVT catalogs shared with the mobile application.")}</p><form className="admin-gate-login" onSubmit={submitAdminLogin}><label>{t("Username")}<input autoComplete="username" value={adminUsername} onChange={event => setAdminUsername(event.target.value)} /></label><label>{t("Password")}<input type="password" autoComplete="current-password" value={adminPassword} onChange={event => setAdminPassword(event.target.value)} /></label>{adminLoginError && <p className="admin-gate-login-error" role="alert">{adminLoginError}</p>}<Button type="submit" disabled={adminLogin.isPending}><LogIn size={17} /> {adminLogin.isPending ? t("Checking credentials…") : t("Sign in securely")}</Button></form><a href="/"><ArrowLeft size={15} /> {t("Return to application")}</a></div></main>;
  }

  if (user?.role !== "admin") {
    return <main className="admin-gate"><div className="admin-gate-card"><span className="admin-gate-icon danger"><AlertCircle size={28} /></span><p className="admin-kicker">{t("ACCESS RESTRICTED")}</p><h1>{t("Administrator permission required.")}</h1><p>{t("This account cannot replace Program content. Ask the platform owner for access.")}</p><Button variant="outline" onClick={() => logout()}><LogOut size={17} /> {t("Sign out")}</Button><a href="/"><ArrowLeft size={15} /> {t("Return to application")}</a></div></main>;
  }

  const busy = stage !== "idle";
  const goToSection = (section: AdminSection) => {
    navigate(section === "program" ? "/admin/program" : `/admin/program/${section}`);
  };

  return <div className={`admin-shell admin-section-${activeSection}`}>
    <aside className="admin-sidebar">
      <a href="/" className="admin-brand"><BrandLogo /><span>{t("Content command")}</span></a>
      <div className="admin-nav-label">{t("ADMIN MENU")}</div>
      <nav aria-label={t("Administration pages")}>
        {adminSections.map(({ id, label, description, icon: Icon }) => <button key={id} className={activeSection === id ? "active" : ""} aria-current={activeSection === id ? "page" : undefined} onClick={() => goToSection(id)}>
          <span><Icon size={19} /></span><div><strong>{t(label)}</strong><small>{t(description)}</small></div><ChevronRight size={16} />
        </button>)}
      </nav>
      <div className="admin-sidebar-foot"><span><ShieldCheck size={16} /> {t("Administrator")}</span><strong>{user.name || user.email || t("Platform owner")}</strong><button onClick={() => logout()}><LogOut size={15} /> {t("Sign out")}</button></div>
    </aside>

    <main className="admin-main">
      <header className="admin-topbar"><a href="/"><ArrowLeft size={16} /> {t("Mobile application")}</a><span className="admin-session-greeting">{t("Hello,")} {adminDisplayName}!</span><span><span className="sync-live-dot" /> {t("Shared backend online")}</span></header>

      {activeSection === "program" && <>
        <section className="admin-page-header">
          <div><p className="admin-kicker">{t("PROGRAM DISTRIBUTION")}</p><h1>{t("Manage study materials")}</h1><p>{t("Choose a subject, then replace its ZIP release. Students see the complete update when it is ready.")}</p></div>
          <div className="admin-release-card"><span>{t("ACTIVE RELEASE")}</span>{selectedStatus?.version ? <><strong>{selectedStatus.zipName}</strong><p>{selectedStatus.fileCount} {t("files · ")}{formatBytes(selectedStatus.totalBytes)}</p><small>{t("Updated ")}{selectedStatus.updatedAtMs ? new Date(selectedStatus.updatedAtMs).toLocaleString(appLocale()) : t("recently")}</small></> : <><strong>{t("Not published yet")}</strong><p>{t("The mobile app will show empty subject folders.")}</p></>}</div>
        </section>
        <section className="admin-category-section" aria-label={t("Program categories")}>
          <div className="admin-category-label"><strong>{t("Choose a subject")}</strong><span>{t("Each subject has its own separate catalog.")}</span></div>
          <div className="admin-category-options">{PROGRAM_CATEGORIES.map(category => {
            const release = status.data?.find(item => item.category === category);
            return <button key={category} className={selectedCategory === category ? "active" : ""} onClick={() => { setSelectedCategory(category); setSelectedFile(null); }}>
              <span className="admin-category-code">{category}</span><span className="admin-category-copy"><strong>{t(categoryNames[category])}</strong><small>{release?.version ? t(`${release.fileCount} synchronized files`) : t("Awaiting first upload")}</small></span>
            </button>;
          })}</div>
        </section>
        <section className="admin-content-grid admin-program-grid">
          <div className="admin-upload-panel">
            <div className="admin-panel-heading"><div><span>1</span><div><p>{t("UPLOAD ARCHIVE")}</p><h2>{selectedCategory} {t("Program package")}</h2></div></div><span className="category-chip">{selectedCategory}</span></div>
            <input ref={inputRef} type="file" accept=".zip,application/zip" hidden onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} />
            <div className={dragging ? "admin-drop-zone dragging" : "admin-drop-zone"} onClick={() => inputRef.current?.click()} onDragEnter={event => { event.preventDefault(); setDragging(true); }} onDragOver={event => event.preventDefault()} onDragLeave={() => setDragging(false)} onDrop={handleDrop} role="button" tabIndex={0} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") inputRef.current?.click(); }}>
              <span className="admin-upload-icon"><UploadCloud size={30} /></span>
              {selectedFile ? <><strong>{selectedFile.name}</strong><p>{formatBytes(selectedFile.size)} {t("· Ready to validate and synchronize")}</p><span className="file-ready"><Check size={14} /> {t("ZIP selected")}</span></> : <><strong>{t("Drop the ")}{selectedCategory} {t("ZIP here")}</strong><p>{t("or choose it from your device · maximum ")}{MAX_PROGRAM_ZIP_BYTES / 1024 / 1024} {t("MB")}</p><button type="button">{t("Choose ZIP")}</button></>}
            </div>
            <div className="required-folders"><p>{t("REQUIRED SUBJECT FOLDERS")}</p><div>{PROGRAM_SUBJECTS.map(subject => <span key={subject}><FolderCheck size={16} /> {subject}</span>)}</div><small className="admin-folder-note">{t("Create any folders and subfolders you want inside each subject. Their names and hierarchy are preserved automatically.")}</small></div>
            <button className="admin-sync-button" disabled={!selectedFile || busy} onClick={synchronize}>{busy ? <><Loader2 className="spin" size={18} />{stage === "reading" ? t("Reading archive…") : t("Validating, extracting & publishing…")}</> : <><RefreshCw size={18} />{selectedStatus?.version ? t(`Replace ${selectedCategory} content`) : t(`Publish ${selectedCategory} content`)}</>}</button>
            <p className="atomic-note"><ShieldCheck size={15} /> {t("The current release remains live until every new file is stored and the replacement is complete.")}</p>
          </div>
          <aside className="admin-checklist-panel">
            <div className="admin-panel-heading compact"><div><span>2</span><div><p>{t("AUTOMATIC PIPELINE")}</p><h2>{t("What happens next")}</h2></div></div></div>
            <ol className="pipeline-list">
              <li><span><FileArchive size={18} /></span><div><strong>{t("Validate the ZIP")}</strong><p>{t("Reject unsafe paths, invalid formats, missing folders, and oversized files.")}</p></div></li>
              <li><span><FolderCheck size={18} /></span><div><strong>{t("Preserve structure")}</strong><p>{t("Keep every nested folder and relative path under its subject.")}</p></div></li>
              <li><span><Files size={18} /></span><div><strong>{t("Store a new version")}</strong><p>{t("Upload files to category-isolated object storage without touching the live release.")}</p></div></li>
              <li><span><CheckCircle2 size={18} /></span><div><strong>{t("Switch atomically")}</strong><p>{t("Activate the complete release so students never see a half-finished update.")}</p></div></li>
            </ol>
            <div className="mapping-card"><p>{t("LIVE MAPPING")}</p>{PROGRAM_SUBJECTS.map(subject => <div key={subject}><span>{selectedCategory} {t("/ ")}{subject}</span><ChevronRight size={14} /><strong>{t("Mobile Program / ")}{subject}</strong></div>)}</div>
          </aside>
        </section>
      </>}

      {activeSection === "students" && <>
        <section className="admin-page-header admin-page-header-simple">
          <div><p className="admin-kicker">{t("STUDENT MANAGEMENT")}</p><h1>{t("Students")}</h1><p>{t("Create student accounts, organize learners by filière, and keep their access details up to date.")}</p></div>
        </section>
        <AdminStudents />
      </>}

      {activeSection === "announcements" && <>
        <section className="admin-page-header admin-page-header-simple"><div><p className="admin-kicker">{t("NEWS")}</p><h1>{t("Announcements")}</h1><p>{t("Publish contests, reminders, and messages for students. You can edit or remove anything already shared.")}</p></div></section>
        <section className="admin-subpage-content">
          <div className="admin-upload-panel my-space-admin-panel">
            <div className="admin-panel-heading"><div><span>1</span><div><p>{t("STUDENT UPDATES")}</p><h2>{t("Send an announcement")}</h2></div></div><Megaphone size={20} /></div>
            <p className="admin-panel-description">{t("Publish a contest, reminder, or message. It appears immediately in every student’s News feed.")}</p>
            <div className="admin-form-stack"><input value={announcementTitle} onChange={event => setAnnouncementTitle(event.target.value)} placeholder={t("Announcement title")} /><textarea value={announcementBody} onChange={event => setAnnouncementBody(event.target.value)} placeholder={t("Write the message or concours details…")} rows={5} /><input value={announcementImage} onChange={event => setAnnouncementImage(event.target.value)} placeholder={t("Optional image URL")} /><label className="admin-book-picker"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => setAnnouncementImageFile(event.target.files?.[0] || null)} />{announcementImageFile ? <><strong>{announcementImageFile.name}</strong><small>{formatBytes(announcementImageFile.size)} {t("· Image ready")}</small></> : <><strong>{t("Or attach an image")}</strong><small>{t("PNG, JPEG, WebP, or GIF · maximum ")}{MAX_MY_SPACE_IMAGE_BYTES / 1024 / 1024} {t("MB")}</small></>}</label></div>
            <button className="admin-sync-button" disabled={publishAnnouncement.isPending} onClick={publishAnnouncementNow}>{publishAnnouncement.isPending ? <><Loader2 className="spin" size={18} /> {t("Sending…")}</> : <><Megaphone size={18} /> {t("Send to News")}</>}</button>
          </div>
          <MySpaceContentManager kind="announcement" />
        </section>
      </>}

      {activeSection === "library" && <>
        <section className="admin-page-header admin-page-header-simple"><div><p className="admin-kicker">{t("NEWS")}</p><h1>{t("PDF library")}</h1><p>{t("Add books for students and keep the published library organized in one place.")}</p></div></section>
        <section className="admin-subpage-content">
          <div className="admin-upload-panel my-space-admin-panel">
            <div className="admin-panel-heading"><div><span>1</span><div><p>{t("STUDENT LIBRARY")}</p><h2>{t("Add a PDF book")}</h2></div></div><BookOpen size={20} /></div>
            <p className="admin-panel-description">{t("Add a PDF book to the student library. It is published as an update and stays accessible in News.")}</p>
            <div className="admin-form-stack"><input value={bookTitle} onChange={event => setBookTitle(event.target.value)} placeholder={t("Book title")} /><textarea value={bookDescription} onChange={event => setBookDescription(event.target.value)} placeholder={t("Short description (optional)")} rows={3} /><label className="admin-book-picker"><input type="file" accept="application/pdf,.pdf" onChange={event => setBookFile(event.target.files?.[0] || null)} />{bookFile ? <><strong>{bookFile.name}</strong><small>{formatBytes(bookFile.size)} {t("· Ready to publish")}</small></> : <><strong>{t("Choose a PDF book")}</strong><small>{t("Maximum ")}{MAX_MY_SPACE_BOOK_BYTES / 1024 / 1024} {t("MB")}</small></>}</label></div>
            <button className="admin-sync-button" disabled={bookStage !== "idle"} onClick={publishBookNow}>{bookStage !== "idle" ? <><Loader2 className="spin" size={18} /> {bookStage === "uploading" ? t("Uploading book…") : t("Publishing book…")}</> : <><BookOpen size={18} /> {t("Add book to News")}</>}</button>
          </div>
          <MySpaceContentManager kind="book" />
        </section>
      </>}
    </main>
  </div>;
}

function MySpaceContentManager({ kind }: { kind: "announcement" | "book" }) {
  const utils = trpc.useUtils();
  const content = trpc.mySpace.adminContent.useQuery();
  const updateAnnouncement = trpc.mySpace.updateAnnouncement.useMutation();
  const deleteAnnouncement = trpc.mySpace.deleteAnnouncement.useMutation();
  const updateBook = trpc.mySpace.updateBook.useMutation();
  const deleteBook = trpc.mySpace.deleteBook.useMutation();
  const [editing, setEditing] = useState<{ kind: "announcement" | "book"; id: number } | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const refresh = async () => {
    await Promise.all([utils.mySpace.adminContent.invalidate(), utils.mySpace.feed.invalidate()]);
  };
  const beginAnnouncementEdit = (item: NonNullable<typeof content.data>["announcements"][number]) => {
    setEditing({ kind: "announcement", id: item.id }); setTitle(item.title); setBody(item.body); setImageUrl(item.imageUrl || ""); setDescription("");
  };
  const beginBookEdit = (item: NonNullable<typeof content.data>["books"][number]) => {
    setEditing({ kind: "book", id: item.id }); setTitle(item.title); setDescription(item.description || ""); setBody(""); setImageUrl("");
  };
  const cancelEdit = () => { setEditing(null); setTitle(""); setBody(""); setDescription(""); setImageUrl(""); };
  const saveEdit = async () => {
    if (!editing) return;
    try {
      if (editing.kind === "announcement") await updateAnnouncement.mutateAsync({ id: editing.id, title, body, imageUrl });
      else await updateBook.mutateAsync({ id: editing.id, title, description });
      cancelEdit(); await refresh(); toast.success(t("News item updated"));
    } catch (error) { toast.error(t("Update failed"), { description: error instanceof Error ? errorText(error.message) : t("Please try again.") }); }
  };
  const remove = async (itemKind: "announcement" | "book", id: number) => {
    if (!window.confirm(t("Remove this item from News? This cannot be undone."))) return;
    try {
      if (itemKind === "announcement") await deleteAnnouncement.mutateAsync({ id }); else await deleteBook.mutateAsync({ id });
      if (editing?.kind === itemKind && editing.id === id) cancelEdit();
      await refresh(); toast.success(t("News item removed"));
    } catch (error) { toast.error(t("Remove failed"), { description: error instanceof Error ? errorText(error.message) : t("Please try again.") }); }
  };
  const busy = updateAnnouncement.isPending || updateBook.isPending || deleteAnnouncement.isPending || deleteBook.isPending;
  const isAnnouncement = kind === "announcement";
  return <section className="admin-content-manager">
    <div className="admin-section-heading"><div><p>{isAnnouncement ? t("PUBLISHED ANNOUNCEMENTS") : t("PUBLISHED BOOKS")}</p><h2>{isAnnouncement ? t("Manage announcements") : t("Manage PDF books")}</h2><span>{isAnnouncement ? t("Edit or remove messages shared with students.") : t("Edit or remove books available in the student library.")}</span></div><button className="secondary-button" onClick={() => content.refetch()} disabled={content.isFetching}><RefreshCw size={15} className={content.isFetching ? "spin" : ""} /> {t("Refresh")}</button></div>
    {content.isLoading ? <div className="manager-empty"><Loader2 className="spin" size={20} /> {t("Loading published content…")}</div> : <div className="manager-columns">
      {isAnnouncement ? <div className="manager-column"><div className="manager-column-title"><Megaphone size={17} /><strong>{t("Announcements")}</strong><span>{content.data?.announcements.length || 0}</span></div>{content.data?.announcements.length ? content.data.announcements.map(item => editing?.kind === "announcement" && editing.id === item.id ? <div className="manager-edit-card" key={item.id}><input value={title} onChange={event => setTitle(event.target.value)} placeholder={t("Title")} /><textarea value={body} onChange={event => setBody(event.target.value)} rows={5} placeholder={t("Message")} /><input value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder={t("Image URL or /manus-storage path")} /><div className="manager-actions"><button className="primary-button" onClick={saveEdit} disabled={busy}><Save size={15} /> {t("Save")}</button><button className="secondary-button" onClick={cancelEdit}><X size={15} /> {t("Cancel")}</button></div></div> : <article className="manager-item" key={item.id}>{item.imageUrl && <img src={item.imageUrl} alt="" />}<div className="manager-item-main"><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.publishedAtMs).toLocaleString(appLocale())}</small></div><div className="manager-actions"><button className="icon-button" onClick={() => beginAnnouncementEdit(item)} aria-label={t("Edit announcement")} title={t("Edit announcement")}><Pencil size={15} /></button><button className="icon-button danger" onClick={() => remove("announcement", item.id)} aria-label={t("Remove announcement")} title={t("Remove announcement")}><Trash2 size={15} /></button></div></article>) : <div className="manager-empty">{t("No announcements published.")}</div>}</div> : <div className="manager-column"><div className="manager-column-title"><BookOpen size={17} /><strong>{t("PDF books")}</strong><span>{content.data?.books.length || 0}</span></div>{content.data?.books.length ? content.data.books.map(item => editing?.kind === "book" && editing.id === item.id ? <div className="manager-edit-card" key={item.id}><input value={title} onChange={event => setTitle(event.target.value)} placeholder={t("Book title")} /><textarea value={description} onChange={event => setDescription(event.target.value)} rows={4} placeholder={t("Description")} /><div className="manager-actions"><button className="primary-button" onClick={saveEdit} disabled={busy}><Save size={15} /> {t("Save")}</button><button className="secondary-button" onClick={cancelEdit}><X size={15} /> {t("Cancel")}</button></div></div> : <article className="manager-item" key={item.id}><span className="manager-file-icon"><BookOpen size={19} /></span><div className="manager-item-main"><strong>{item.title}</strong><p>{item.description || t("PDF book")}</p><small>{formatBytes(item.size)} {t("· ")}{new Date(item.publishedAtMs).toLocaleString(appLocale())}</small></div><div className="manager-actions"><button className="icon-button" onClick={() => beginBookEdit(item)} aria-label={t("Edit PDF book")} title={t("Edit PDF book")}><Pencil size={15} /></button><button className="icon-button danger" onClick={() => remove("book", item.id)} aria-label={t("Remove PDF book")} title={t("Remove PDF book")}><Trash2 size={15} /></button></div></article>) : <div className="manager-empty">{t("No PDF books published.")}</div>}</div>}
    </div>}
  </section>;
}
