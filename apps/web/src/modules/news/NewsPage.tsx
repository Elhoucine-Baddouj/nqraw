import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, BookOpen, ExternalLink, FileText, Megaphone } from "lucide-react";
import i18n from "../../lib/i18n";
import { useNewsFeed } from "./useNews";
import { announcementImageUrl, pdfBookFileUrl, type Announcement } from "./api";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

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
  return date.toLocaleDateString(i18n.resolvedLanguage, { day: "numeric", month: "short", year: diffDay > 300 ? "numeric" : undefined });
}

function isFresh(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() < 24 * 60 * 60 * 1000;
}

export function NewsPage() {
  const { t } = useTranslation();
  const feed = useNewsFeed();

  return (
    <div className="space-y-8">
      <StudentPageHeader eyebrow={t("news.eyebrow")} title={t("news.title")} description={t("news.description")} />

      {feed.isLoading && <p className="text-sm text-white/40">{t("news.checking")}</p>}

      {feed.isError && (
        <div className="rounded-2xl border border-white/5 bg-surface p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
          <p className="mt-2 text-sm text-white/60">{t("news.loadError")}</p>
          <button onClick={() => feed.refetch()} className="mt-3 rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
            {t("news.retry")}
          </button>
        </div>
      )}

      {feed.data && (
        <>
          <StudentPanel eyebrow={t("news.bulletin.eyebrow")} title={t("news.bulletin.title")} icon={Megaphone} description={t("news.bulletin.description")}>
            {feed.data.announcements.length === 0 ? (
              <EmptyState icon={<Megaphone className="h-6 w-6 text-white/30" />} title={t("news.bulletin.empty.title")} description={t("news.bulletin.empty.description")} />
            ) : (
              <AnnouncementFeed items={feed.data.announcements} />
            )}
          </StudentPanel>

          <StudentPanel eyebrow={t("news.books.eyebrow")} title={t("news.books.title")} icon={BookOpen} description={t("news.books.description")}>
            {feed.data.pdfBooks.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-6 w-6 text-white/30" />} title={t("news.books.empty.title")} description={t("news.books.empty.description")} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {feed.data.pdfBooks.map((book) => (
                  <a
                    key={book.id}
                    href={pdfBookFileUrl(book.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-black p-4 transition hover:border-accent-gold/25 hover:bg-white/[0.02]"
                  >
                    <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-gold/0 via-accent-gold/60 to-accent-gold/0 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent-gold/15 bg-accent-gold/[0.08] text-accent-gold">
                        <FileText className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-white">{book.title}</h3>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-white/45">
                          {book.description || t("news.books.defaultDescription")}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-white/35">
                      <span>{formatSize(book.sizeBytes)} · {formatRelativeDate(book.createdAt)}</span>
                      <span className="flex items-center gap-1 font-medium text-accent-gold/90 opacity-0 transition group-hover:opacity-100">
                        {t("news.books.open")} <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </StudentPanel>
        </>
      )}
    </div>
  );
}

function AnnouncementFeed({ items }: { items: Announcement[] }) {
  if (items.length === 0) return null;
  const [featured, ...rest] = items as [Announcement, ...Announcement[]];

  return (
    <div className="space-y-4">
      <FeaturedAnnouncement item={featured} />
      {rest.length > 0 && (
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
          {rest.map((item) => (
            <AnnouncementRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

function FeaturedAnnouncement({ item }: { item: Announcement }) {
  const hasImage = Boolean(item.imageStorageKey);

  return (
    <article className="group relative isolate overflow-hidden rounded-2xl border border-accent-gold/15 bg-black shadow-[0_20px_60px_-40px_rgba(243,206,122,0.35)]">
      {hasImage ? (
        <div className="relative">
          <img src={announcementImageUrl(item.id)} alt="" className="max-h-96 w-full object-cover" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <ArticleMeta createdAt={item.createdAt} />
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">{item.title}</h3>
            <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-white/80">{item.message}</p>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent-gold/[0.06] blur-2xl" aria-hidden="true" />
          <ArticleMeta createdAt={item.createdAt} />
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">{item.title}</h3>
          <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-white/70">{item.message}</p>
        </div>
      )}
    </article>
  );
}

function AnnouncementRow({ item }: { item: Announcement }) {
  return (
    <details className="group/row open:bg-white/[0.015]">
      <summary className="flex cursor-pointer list-none items-start gap-3.5 px-5 py-4 transition hover:bg-white/[0.02] sm:px-6">
        {item.imageStorageKey ? (
          <img src={announcementImageUrl(item.id)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-accent-gold/15 bg-accent-gold/[0.06] text-accent-gold">
            <Megaphone className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center gap-2">
            <ArticleMeta createdAt={item.createdAt} compact />
          </div>
          <h4 className="mt-0.5 truncate text-sm font-medium text-white group-open/row:whitespace-normal">{item.title}</h4>
          <p className="mt-0.5 line-clamp-1 text-xs leading-5 text-white/45 group-open/row:hidden">{item.message}</p>
        </div>
        <span className="mt-1 shrink-0 text-[10px] font-medium uppercase tracking-wider text-white/25 transition group-open/row:rotate-180">
          ▾
        </span>
      </summary>
      <div className="px-5 pb-4 pl-[4.6rem] sm:px-6 sm:pl-[4.9rem]">
        <p className="whitespace-pre-wrap text-sm leading-6 text-white/65">{item.message}</p>
      </div>
    </details>
  );
}

function ArticleMeta({ createdAt, compact }: { createdAt: string; compact?: boolean }) {
  const { t } = useTranslation();
  const fresh = isFresh(createdAt);
  return (
    <div className="flex items-center gap-2">
      <span className={`flex items-center gap-1.5 text-xs font-medium ${compact ? "text-accent-gold/90" : "text-accent-gold"}`}>
        {!compact && <Megaphone className="h-3.5 w-3.5" />} {t("news.announcement")}
      </span>
      <span className="text-white/20">·</span>
      <time className="text-xs text-white/45">{formatRelativeDate(createdAt)}</time>
      {fresh && (
        <span className="rounded-full bg-accent-gold px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#171106]">{t("news.new")}</span>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 bg-black px-5 py-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04]">{icon}</div>
      <h3 className="mt-3 text-sm font-semibold text-white/90">{title}</h3>
      <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-white/45">{description}</p>
    </div>
  );
}
