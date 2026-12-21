import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { BookOpen, ChevronDown, Heart, Loader2, Megaphone, MessageCircle, Pencil, Trash2, Upload, X } from "lucide-react";
import { useAdminMe, useAdminLogout } from "../auth/useAuth";
import { AdminPageHeader } from "./AdminPageHeader";
import {
  useAdminAnnouncements,
  useAdminAnnouncementComments,
  useAdminPdfLibrary,
  useCreateAnnouncement,
  useCreatePdfLibraryItem,
  useDeleteAdminAnnouncementComment,
  useDeleteAnnouncement,
  useDeletePdfLibraryItem,
  useUpdateAnnouncement,
  useUpdatePdfLibraryItem,
  describeNewsError,
} from "../news/useNews";
import type { Announcement, AnnouncementWithCounts, PdfLibraryItem } from "../news/api";
import { StudentPanel } from "../student-shell/StudentPanel";

function formatSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function AdminNewsPage() {
  const { data: admin } = useAdminMe();
  const logout = useAdminLogout();

  return (
    <div className="admin-app min-h-screen bg-black px-4 py-5 text-white sm:px-6 sm:py-7 lg:pl-[272px]">
      <div className="mx-auto max-w-[1440px] space-y-7 sm:space-y-8">
        <AdminPageHeader title="News management" description="Publish school announcements and share PDF books with students." />
        <div className="hidden">
          <div>
            <h1 className="text-2xl font-semibold text-white">Admin — News</h1>
            <p className="mt-1 text-sm text-white/50">Signed in as {admin?.username}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/program" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Program
            </Link>
            <Link to="/admin/students" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Students
            </Link>
            <button onClick={() => logout.mutate()} className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Sign out
            </button>
          </div>
        </div>

        <div id="announcements" className="scroll-mt-6"><AnnouncementsPanel /></div>
        <div id="pdf-library" className="scroll-mt-6"><PdfLibraryPanel /></div>
      </div>
    </div>
  );
}

function AnnouncementsPanel() {
  const create = useCreateAnnouncement();
  const list = useAdminAnnouncements(1);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate(
      { title, message, image: image ?? undefined },
      {
        onSuccess: () => {
          setTitle("");
          setMessage("");
          setImage(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        },
      },
    );
  };

  return (
    <StudentPanel eyebrow="Administrator tools" title="Announcements" icon={Megaphone} description="Write, publish, and update messages shown in the student News page.">
      <form onSubmit={submit} className="space-y-3">
        <input
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Announcement title"
          className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />
        <textarea
          required
          maxLength={20000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write the message or contest details…"
          className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />
        <label className="flex items-center gap-2 text-xs text-white/50">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            className="text-xs"
          />
          {image && <span>{formatSize(image.size)}</span>}
        </label>
        {create.isError && <p className="text-sm text-red-400">{describeNewsError(create.error)}</p>}
        <button
          type="submit"
          disabled={create.isPending || !title.trim() || !message.trim()}
          className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
        >
          {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Megaphone className="h-4 w-4" />}
          Send to News
        </button>
      </form>

      <div className="mt-5 space-y-2">
        {list.data?.items.map((item) => (
          <AnnouncementAdminRow key={item.id} item={item} onEdit={() => setEditing(item)} />
        ))}
        {list.data?.items.length === 0 && <p className="text-sm text-white/40">No announcements published.</p>}
      </div>

      {editing && <EditAnnouncementModal announcement={editing} onClose={() => setEditing(null)} />}
    </StudentPanel>
  );
}

function AnnouncementAdminRow({ item, onEdit }: { item: AnnouncementWithCounts; onEdit: () => void }) {
  const [commentsOpen, setCommentsOpen] = useState(false);

  return (
    <article className="rounded-xl bg-surface-raised">
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-white">{item.title}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-white/50">{item.message}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-white/30">
            <span>{new Date(item.createdAt).toLocaleString()}</span>
            <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {item.likeCount}</span>
            <button
              onClick={() => setCommentsOpen((open) => !open)}
              className="inline-flex items-center gap-1 text-white/50 transition hover:text-white"
              aria-pressed={commentsOpen}
            >
              <MessageCircle className="h-3.5 w-3.5" /> {item.commentCount}
              <ChevronDown className={`h-3 w-3 transition ${commentsOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button onClick={onEdit} className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white">
            <Pencil className="h-4 w-4" />
          </button>
          <DeleteAnnouncementButton id={item.id} />
        </div>
      </div>
      {commentsOpen && <AdminCommentsList announcementId={item.id} />}
    </article>
  );
}

function AdminCommentsList({ announcementId }: { announcementId: string }) {
  const comments = useAdminAnnouncementComments(announcementId, true);
  const deleteComment = useDeleteAdminAnnouncementComment(announcementId);

  return (
    <div className="space-y-2 border-t border-white/10 px-4 py-3">
      {comments.isLoading && <p className="text-xs text-white/40">Loading comments…</p>}
      {comments.data && comments.data.length === 0 && <p className="text-xs text-white/40">No comments on this announcement.</p>}
      {deleteComment.isError && <p className="text-xs text-red-400">{describeNewsError(deleteComment.error)}</p>}
      {comments.data?.map((comment) => (
        <div key={comment.id} className="flex items-start justify-between gap-2 rounded-lg bg-black/20 px-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/80">{comment.authorName}</span>
              <span className="text-[10px] text-white/30">{new Date(comment.createdAt).toLocaleString()}</span>
            </div>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-white/60">{comment.content}</p>
          </div>
          <button
            onClick={() => window.confirm("Delete this comment?") && deleteComment.mutate(comment.id)}
            disabled={deleteComment.isPending}
            aria-label={`Delete comment by ${comment.authorName}`}
            className="shrink-0 rounded-lg p-1.5 text-white/35 hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function DeleteAnnouncementButton({ id }: { id: string }) {
  const deleteAnnouncement = useDeleteAnnouncement();
  return (
    <button
      onClick={() => window.confirm("Remove this announcement?") && deleteAnnouncement.mutate(id)}
      disabled={deleteAnnouncement.isPending}
      className="rounded-lg p-2 text-white/50 hover:bg-red-500/10 hover:text-red-400"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

function EditAnnouncementModal({ announcement, onClose }: { announcement: Announcement; onClose: () => void }) {
  const update = useUpdateAnnouncement();
  const [title, setTitle] = useState(announcement.title);
  const [message, setMessage] = useState(announcement.message);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    update.mutate({ id: announcement.id, input: { title, message } }, { onSuccess: onClose });
  };

  return (
    <Modal title="Edit announcement" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required className={inputClass} />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={20000} required className={inputClass} />
        {update.isError && <p className="text-sm text-red-400">{describeNewsError(update.error)}</p>}
        <ModalActions onCancel={onClose} pending={update.isPending} />
      </form>
    </Modal>
  );
}

function PdfLibraryPanel() {
  const create = useCreatePdfLibraryItem();
  const list = useAdminPdfLibrary(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<PdfLibraryItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;
    create.mutate(
      { title, description: description || undefined, file },
      {
        onSuccess: () => {
          setTitle("");
          setDescription("");
          setFile(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        },
      },
    );
  };

  return (
    <StudentPanel eyebrow="Reference resources" title="PDF library" icon={BookOpen} description="Share PDF books with students and keep the library up to date.">
      <form onSubmit={submit} className="space-y-3">
        <input
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Book title"
          className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />
        <textarea
          maxLength={2000}
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          className="w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />
        <input
          ref={fileInputRef}
          required
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-xs text-white/60"
        />
        {create.isError && <p className="text-sm text-red-400">{describeNewsError(create.error)}</p>}
        <button
          type="submit"
          disabled={create.isPending || !title.trim() || !file}
          className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
        >
          {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Add book to News
        </button>
      </form>

      <div className="mt-5 space-y-2">
        {list.data?.items.map((item) => (
          <article key={item.id} className="flex items-start justify-between gap-3 rounded-xl bg-surface-raised px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{item.title}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-white/50">{item.description || "PDF book"}</p>
              <p className="mt-1 text-xs text-white/30">
                {formatSize(item.sizeBytes)} · {new Date(item.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button onClick={() => setEditing(item)} className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white">
                <Pencil className="h-4 w-4" />
              </button>
              <DeleteBookButton id={item.id} />
            </div>
          </article>
        ))}
        {list.data?.items.length === 0 && <p className="text-sm text-white/40">No PDF books published.</p>}
      </div>

      {editing && <EditPdfLibraryModal item={editing} onClose={() => setEditing(null)} />}
    </StudentPanel>
  );
}

function DeleteBookButton({ id }: { id: string }) {
  const deleteItem = useDeletePdfLibraryItem();
  return (
    <button
      onClick={() => window.confirm("Remove this PDF book?") && deleteItem.mutate(id)}
      disabled={deleteItem.isPending}
      className="rounded-lg p-2 text-white/50 hover:bg-red-500/10 hover:text-red-400"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

function EditPdfLibraryModal({ item, onClose }: { item: PdfLibraryItem; onClose: () => void }) {
  const update = useUpdatePdfLibraryItem();
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description ?? "");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    update.mutate({ id: item.id, input: { title, description } }, { onSuccess: onClose });
  };

  return (
    <Modal title="Edit PDF book" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required className={inputClass} />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={2000} className={inputClass} />
        {update.isError && <p className="text-sm text-red-400">{describeNewsError(update.error)}</p>}
        <ModalActions onCancel={onClose} pending={update.isPending} />
      </form>
    </Modal>
  );
}

const inputClass = "w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">{title}</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ onCancel, pending }: { onCancel: () => void; pending: boolean }) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" onClick={onCancel} disabled={pending} className="rounded-lg bg-surface-raised px-4 py-2 text-sm text-white/70 hover:text-white">
        Cancel
      </button>
      <button type="submit" disabled={pending} className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background disabled:opacity-40">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Save changes
      </button>
    </div>
  );
}
