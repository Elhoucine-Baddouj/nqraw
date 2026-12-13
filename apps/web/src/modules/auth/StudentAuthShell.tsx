import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import logo from "../../assets/logo.png";

export function StudentAuthShell({
  children,
  wide = false,
  brandSubtitle = "BAC Study Workspace",
  backLabel = "Back to home",
}: { children: ReactNode; wide?: boolean; brandSubtitle?: string; backLabel?: string }) {
  return (
    <main className="relative isolate min-h-[100svh] bg-[#030916] text-white">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030916]" aria-hidden="true">
        <img src="/study-landing-bg-soft.png" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#030916]/35" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#030916]/55 via-[#030916]/20 to-[#030916]/55" />
      </div>

      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-7 lg:px-12">
          <Link to="/" aria-label="NQraw home" className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80">
            <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/30 sm:h-12 sm:w-12">
              <img src={logo} alt="" className="h-full w-full object-contain mix-blend-screen" draggable={false} />
            </span>
            <span className="hidden sm:block">
              <span className="block text-sm font-semibold tracking-[0.17em] text-white">NQRAW</span>
              <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-white/45">{brandSubtitle}</span>
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-accent-gold/25 bg-[#07101e]/50 px-3.5 py-2.5 text-xs font-medium text-white/80 transition hover:border-accent-gold/45 hover:bg-accent-gold/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80 sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </header>

      <div className="relative z-10 flex min-h-[100svh] items-center justify-center px-5 pb-8 pt-24 sm:px-8 sm:py-20">
        <section className={`w-full ${wide ? "max-w-[640px]" : "max-w-[430px]"}`}>
          <div className="rounded-[1.75rem] border border-accent-gold/25 bg-[#06101c]/90 p-5 shadow-[0_30px_100px_-38px_rgba(0,0,0,0.95)] backdrop-blur-[2px] sm:p-8">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
