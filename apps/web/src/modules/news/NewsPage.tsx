import type { ReactNode } from "react";
import { AlertCircle, BookOpen, ExternalLink, FileText, Megaphone } from "lucide-react";
import { useNewsFeed } from "./useNews";
import { announcementImageUrl, pdfBookFileUrl } from "./api";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function NewsPage() {
  const feed = useNewsFeed();

  return (
    <div className="space-y-8">
      <StudentPageHeader eyebrow="From your school" title="News" description="Announcements and PDF books shared with you by the administration." />

      {feed.isLoading && <p className="text-sm text-white/40">Checking your updates…</p>}

      {feed.isError && (
        <div className="rounded-2xl border border-white/5 bg-surface p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
          <p className="mt-2 text-sm text-white/60">News could not load.</p>
          <button onClick={() => feed.refetch()} className="mt-3 rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
            Try again
          </button>
        </div>
      )}

      {feed.data && (
        <>
          <StudentPanel eyebrow="School bulletin" title="Latest updates" icon={Megaphone} description="Important announcements and messages from your school.">
            {feed.data.announcements.length === 0 ? (
              <EmptyState icon={<Megaphone className="h-6 w-6 text-white/30" />} title="No announcements yet" description="When the administration shares a contest or important message, it will appear here." />
            ) : (
              <div className="space-y-3">
                {feed.data.announcements.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-white/[0.08] bg-black p-5 transition hover:border-accent-gold/15 sm:p-6">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-accent-gold">
                        <Megaphone className="h-3.5 w-3.5" /> Announcement
                      </span>
                      <time className="text-xs text-white/40">{new Date(item.createdAt).toLocaleDateString()}</time>
                    </div>
                    <h3 className="text-base font-medium text-white">{item.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-white/60">{item.message}</p>
                    {item.imageStorageKey && (
                      <img src={announcementImageUrl(item.id)} alt="" className="mt-3 max-h-80 w-full rounded-xl object-cover" />
                    )}
                  </article>
                ))}
              </div>
            )}
          </StudentPanel>

          <StudentPanel eyebrow="Your reference shelf" title="PDF books" icon={BookOpen} description="Books shared by the administration stay available here.">
            {feed.data.pdfBooks.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-6 w-6 text-white/30" />} title="Your book library is empty" description="PDF books pushed by the administration will remain available here." />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {feed.data.pdfBooks.map((book) => (
                  <a
                    key={book.id}
                    href={pdfBookFileUrl(book.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-black px-4 py-3 transition hover:border-accent-gold/20 hover:bg-white/[0.025]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent-gold/15 bg-accent-gold/[0.08] text-accent-gold">
                      <FileText className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">{book.title}</span>
                      <span className="block truncate text-xs text-white/40">
                        {book.description || "PDF book shared by the administration"}
                      </span>
                      <span className="block text-xs text-white/30">
                        {formatSize(book.sizeBytes)} · {new Date(book.createdAt).toLocaleDateString()}
                      </span>
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-white/30" />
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

function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 bg-black px-5 py-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04]">{icon}</div>
      <h3 className="mt-3 text-sm font-semibold text-white/90">{title}</h3>
      <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-white/45">{description}</p>
    </div>
  );
}
