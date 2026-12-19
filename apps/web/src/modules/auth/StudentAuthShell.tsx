import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

export function StudentAuthShell({
  children,
  wide = false,
  backLabel = "Back to home",
}: { children: ReactNode; wide?: boolean; brandSubtitle?: string; backLabel?: string }) {
  return (
    <main className="relative isolate min-h-[100svh] overflow-hidden bg-black text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(92,67,190,0.16),transparent_45%)]" />
        <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(circle at 7% 22%,rgba(255,255,255,.5) 0 1px,transparent 1.5px),radial-gradient(circle at 19% 76%,rgba(160,145,255,.55) 0 1px,transparent 1.5px),radial-gradient(circle at 37% 16%,rgba(255,255,255,.4) 0 .8px,transparent 1.4px),radial-gradient(circle at 62% 72%,rgba(255,255,255,.35) 0 1px,transparent 1.5px),radial-gradient(circle at 84% 30%,rgba(160,145,255,.55) 0 1px,transparent 1.5px),radial-gradient(circle at 93% 84%,rgba(255,255,255,.35) 0 .8px,transparent 1.4px)" }} />
      </div>

      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to="/" aria-label="NQraw home" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lavender/80">
            <img src="/nqraw-wordmark.png" alt="NQraw" className="h-8 w-auto object-contain sm:h-9" draggable={false} />
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/55 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lavender/70 sm:text-sm">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </header>

      <div className="relative z-10 flex min-h-[100svh] items-center justify-center px-4 pb-8 pt-24 sm:px-6 sm:py-24">
        <section className={`w-full ${wide ? "max-w-[760px]" : "max-w-[430px]"}`}>
          <div className="rounded-[1.4rem] border border-white/[0.13] bg-[#08080d]/95 p-5 shadow-[0_28px_100px_-44px_rgba(0,0,0,0.98),0_0_50px_-35px_rgba(143,123,255,0.38)] sm:p-8">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
