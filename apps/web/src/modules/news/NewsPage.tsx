import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  FileText,
  Heart,
  Megaphone,
  MessageCircle,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import i18n from "../../lib/i18n";
import { useStudentMe } from "../auth/useAuth";
import {
  describeNewsError,
  useAnnouncementComments,
  useCreateAnnouncementComment,
  useDeleteAnnouncementComment,
  useNewsFeed,
  useToggleAnnouncementLike,
} from "./useNews";
import { announcementImageUrl, pdfBookFileUrl, type AnnouncementWithEngagement, type PdfLibraryItem } from "./api";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return i18n.t("news.justNow");
  if (diffMin < 60) return i18n.t("news.minutesAgo", { count: diffMin });
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return i18n.t("news.hoursAgo", { count: diffHour });
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return i18n.t("news.daysAgo", { count: diffDay });
  return date.toLocaleDateString(i18n.resolvedLanguage, {
    day: "numeric",
    month: "short",
    year: diffDay > 300 ? "numeric" : undefined,
  });
}

function isFresh(iso: string): boolean {
  const age = Date.now() - new Date(iso).getTime();
  return age >= 0 && age < 24 * 60 * 60 * 1000;
}

function normalizeSearch(value: string): string {
  return value.trim().toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function NewsPage() {
  const { t } = useTranslation();
  const feed = useNewsFeed();
  const [search, setSearch] = useState("");

  const announcements = useMemo(() => {
    const items = feed.data?.announcements ?? [];
    return [...items].sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
  }, [feed.data]);

  const visibleAnnouncements = useMemo(() => {
    const query = normalizeSearch(search);
    if (!query) return announcements;
    return announcements.filter((item) => normalizeSearch(`${item.title} ${item.message}`).includes(query));
  }, [announcements, search]);

  const resources = useMemo(() => {
    const items = feed.data?.pdfBooks ?? [];
    return [...items].sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
  }, [feed.data]);

  return (
    <div className="mx-auto max-w-[1180px] space-y-5 pb-4">
      <StudentPageHeader eyebrow={t("news.eyebrow")} title={t("news.title")} description={t("news.description")} />

      <div className="h-px bg-gradient-to-r from-violet-400/40 via-violet-400/10 to-transparent" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-white/40">
          {feed.data ? t("news.storyCount", { count: announcements.length }) : " "}
        </p>
        <label className="relative flex h-9 w-full min-w-[150px] flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 text-white/45 transition focus-within:border-violet-300/35 focus-within:bg-white/[0.055] sm:max-w-[260px]">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("news.feedSearch")}
            aria-label={t("news.feedSearch")}
            className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-white/30"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label={t("news.clearSearch")} className="rounded-md p-0.5 text-white/40 transition hover:text-white">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      {feed.isLoading && <FeedSkeleton />}

      {feed.isError && (
        <div className="rounded-2xl border border-rose-300/15 bg-[#0c0b10] p-7 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-rose-300" aria-hidden="true" />
          <p className="mt-3 text-sm text-white/65">{t("news.loadError")}</p>
          <button onClick={() => feed.refetch()} className="mt-4 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10">
            {t("news.retry")}
          </button>
        </div>
      )}

      {feed.data && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <div className="min-w-0 space-y-6">
            {visibleAnnouncements.length === 0 ? (
              <EmptyState
                icon={search ? <Search className="h-5 w-5 text-violet-200/70" /> : <Megaphone className="h-5 w-5 text-violet-200/70" />}
                title={search ? t("news.searchEmpty") : t("news.bulletin.empty.title")}
                description={search ? t("news.searchEmptyDescription") : t("news.bulletin.empty.description")}
              />
            ) : (
              <AnnouncementFeed items={visibleAnnouncements} />
            )}
          </div>

          <aside className="space-y-3 lg:sticky lg:top-20">
            <SectionLabel>{t("news.resourceLibrary")}</SectionLabel>
            {resources.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-5 w-5 text-violet-200/70" />} title={t("news.books.empty.title")} description={t("news.books.empty.description")} compact />
            ) : (
              <div className="max-h-[70vh] space-y-2 overflow-y-auto rounded-2xl border border-white/[0.09] bg-[#0a0a0d] p-2">
                {resources.map((book) => (
                  <ResourceRow key={book.id} book={book} />
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function AnnouncementFeed({ items }: { items: AnnouncementWithEngagement[] }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="updates-heading" className="space-y-4">
      <SectionLabel id="updates-heading">{t("news.bulletin.title")}</SectionLabel>
      {items.map((item) => (
        <AnnouncementCard key={item.id} announcement={item} />
      ))}
    </section>
  );
}

function SectionLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-300/70">
      <span className="h-1.5 w-1.5 rounded-full bg-violet-400" aria-hidden="true" />
      {children}
    </h2>
  );
}

function ResourceRow({ book }: { book: PdfLibraryItem }) {
  const { t } = useTranslation();
  return (
    <a
      href={pdfBookFileUrl(book.id)}
      target="_blank"
      rel="noreferrer"
      className="group flex items-start gap-2.5 rounded-xl p-2.5 transition hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-300/15 bg-violet-300/[0.09] text-violet-200">
        <FileText className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-white/90">{book.title}</span>
        <span className="mt-0.5 block text-[10px] text-white/40">
          {formatSize(book.sizeBytes)} <span className="text-white/20">·</span> {formatRelativeDate(book.createdAt)}
        </span>
      </span>
      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/25 transition group-hover:text-violet-200" aria-hidden="true" />
      <span className="sr-only">{t("news.books.open")}</span>
    </a>
  );
}

function AnnouncementCard({ announcement }: { announcement: AnnouncementWithEngagement }) {
  const { t } = useTranslation();

  return (
    <article className="overflow-hidden rounded-2xl border border-violet-300/15 bg-[#0a0a0d] shadow-[0_24px_70px_-45px_rgba(167,139,250,0.4)]">
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/40">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/20 bg-violet-300/[0.1] px-2 py-1 font-semibold uppercase tracking-wide text-violet-200">
            <Megaphone className="h-3 w-3" aria-hidden="true" /> {t("news.announcement")}
          </span>
          {isFresh(announcement.createdAt) && (
            <span className="rounded-full border border-violet-300/15 bg-violet-300/[0.08] px-2 py-1 font-semibold uppercase tracking-wide text-violet-200">{t("news.new")}</span>
          )}
          <span className="text-white/20">·</span>
          <span>{t("news.publisher")}</span>
          <span className="text-white/20">·</span>
          <time>{formatRelativeDate(announcement.createdAt)}</time>
        </div>
        <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">{announcement.title}</h2>
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-white/70 sm:text-base">{announcement.message}</p>
      </div>
      {announcement.imageStorageKey && (
        <div className="border-t border-white/[0.06] bg-black/40">
          <img
            src={announcementImageUrl(announcement.id)}
            alt={announcement.title}
            loading="lazy"
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      )}
      <PostEngagement announcement={announcement} />
    </article>
  );
}

function PostEngagement({ announcement }: { announcement: AnnouncementWithEngagement }) {
  const { t } = useTranslation();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const toggleLike = useToggleAnnouncementLike();

  return (
    <div className="px-4 pb-2 sm:px-5">
      <div className="mt-1 flex items-center gap-2 border-t border-white/[0.06] py-2">
        <button
          type="button"
          onClick={() => toggleLike.mutate(announcement.id)}
          aria-pressed={announcement.likedByMe}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60 ${
            announcement.likedByMe ? "border-rose-300/25 bg-rose-300/[0.1] text-rose-300" : "border-white/[0.08] text-white/55 hover:bg-white/[0.05]"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${announcement.likedByMe ? "fill-current" : ""}`} aria-hidden="true" />
          {announcement.likeCount > 0 ? announcement.likeCount : t("news.like")}
        </button>
        <button
          type="button"
          onClick={() => setCommentsOpen((open) => !open)}
          aria-pressed={commentsOpen}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60 ${
            commentsOpen ? "border-violet-300/25 bg-violet-300/[0.1] text-violet-200" : "border-white/[0.08] text-white/55 hover:bg-white/[0.05]"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {announcement.commentCount > 0 ? announcement.commentCount : t("news.comment")}
        </button>
      </div>
      {commentsOpen && <CommentsPanel announcementId={announcement.id} />}
    </div>
  );
}

function CommentsPanel({ announcementId }: { announcementId: string }) {
  const { t } = useTranslation();
  const { data: student } = useStudentMe();
  const comments = useAnnouncementComments(announcementId, true);
  const createComment = useCreateAnnouncementComment(announcementId);
  const deleteComment = useDeleteAnnouncementComment(announcementId);
  const [text, setText] = useState("");

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    createComment.mutate(content, { onSuccess: () => setText("") });
  };

  return (
    <div className="space-y-3 border-t border-white/[0.06] pt-3">
      {comments.isLoading && <p className="text-xs text-white/40">{t("news.commentsLoading")}</p>}
      {comments.data && comments.data.length === 0 && <p className="text-xs text-white/40">{t("news.noComments")}</p>}
      {comments.data && comments.data.length > 0 && (
        <ul className="space-y-2.5">
          {comments.data.map((comment) => (
            <li key={comment.id} className="flex items-start gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[11px] font-semibold text-white/70">
                {comment.authorName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 rounded-xl bg-white/[0.03] px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-white/85">{comment.authorName}</span>
                  <time className="shrink-0 text-[10px] text-white/30">{formatRelativeDate(comment.createdAt)}</time>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-5 text-white/70">{comment.content}</p>
              </div>
              {student?.id === comment.studentId && (
                <button
                  type="button"
                  onClick={() => deleteComment.mutate(comment.id)}
                  aria-label={t("news.deleteComment")}
                  className="mt-1 shrink-0 rounded p-1 text-white/25 transition hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("news.commentPlaceholder")}
          maxLength={1000}
          className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 py-2 text-xs text-white outline-none transition placeholder:text-white/30 focus:border-violet-300/35 focus:ring-2 focus:ring-violet-300/20"
        />
        <button
          type="submit"
          disabled={createComment.isPending || !text.trim()}
          aria-label={t("news.postComment")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.1] text-violet-100 transition hover:bg-violet-300/[0.17] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {createComment.isError && <p className="text-xs text-rose-300">{describeNewsError(createComment.error)}</p>}
      {deleteComment.isError && <p className="text-xs text-rose-300">{describeNewsError(deleteComment.error)}</p>}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div aria-label="Loading news" className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="animate-pulse space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0a0a0d] p-7">
          <div className="h-3 w-40 rounded bg-white/[0.07]" />
          <div className="mt-4 h-6 w-3/4 rounded bg-white/[0.08]" />
          <div className="mt-4 h-3 w-full rounded bg-white/[0.045]" />
          <div className="mt-2 h-3 w-4/5 rounded bg-white/[0.045]" />
        </div>
        <div className="space-y-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0a0d]">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-3 border-b border-white/[0.05] p-4 last:border-0">
              <span className="h-14 w-14 shrink-0 rounded-xl bg-white/[0.06]" />
              <div className="flex-1 space-y-2">
                <span className="block h-3 w-2/3 rounded bg-white/[0.06]" />
                <span className="block h-2.5 w-1/2 rounded bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden animate-pulse rounded-2xl border border-white/[0.08] bg-[#0a0a0d] p-3 lg:block">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex items-center gap-2.5 p-2">
            <span className="h-9 w-9 shrink-0 rounded-lg bg-white/[0.06]" />
            <span className="block h-3 w-full rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, description, compact }: { icon: ReactNode; title: string; description: string; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.015] text-center ${compact ? "min-h-[120px] px-4 py-6" : "min-h-[190px] px-6 py-8"}`}>
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-300/15 bg-violet-300/[0.07]">{icon}</div>
      <h2 className="mt-3 text-sm font-semibold text-white/85">{title}</h2>
      <p className="mt-1 max-w-md text-xs leading-5 text-white/40">{description}</p>
    </div>
  );
}
