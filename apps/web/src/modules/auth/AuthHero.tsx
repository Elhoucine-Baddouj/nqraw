import type { ReactNode } from "react";
import { ArrowUpRight, BookOpen, CalendarDays, Timer } from "lucide-react";
import logo from "../../assets/logo.png";

const studyTools = [
  { label: "Program", icon: BookOpen },
  { label: "Planner", icon: CalendarDays },
  { label: "Focus", icon: Timer },
];

/** Shared dark shell for the student and administrator authentication screens. */
export function AuthHero({ tagline, children }: { tagline?: string; children: ReactNode }) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#070910] text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 18%, rgba(143,124,255,0.16), transparent 30%), radial-gradient(circle at 82% 76%, rgba(76,112,205,0.12), transparent 32%), linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "auto, auto, 48px 48px, 48px 48px",
          maskImage: "linear-gradient(to bottom, black, transparent 90%)",
        }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -left-36 top-1/4 h-96 w-96 rounded-full bg-[#8270ef]/10 blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-36 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#4374ba]/10 blur-[130px]" aria-hidden="true" />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(390px,0.92fr)] lg:gap-16 lg:px-12">
        <section className="mx-auto w-full max-w-xl lg:mx-0">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-lg shadow-violet-950/20">
              <img src={logo} alt="" className="h-12 w-12 object-contain mix-blend-screen" draggable={false} />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-[0.16em] text-white">NQRAW</p>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">BAC Study Workspace</p>
            </div>
          </div>

          <div className="mt-9 max-w-lg sm:mt-12 lg:mt-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200/90">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(196,181,253,0.8)]" />
              Your BAC 2027 workspace
            </div>
            <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-5xl">
              Make room for
              <span className="block bg-gradient-to-r from-violet-200 via-indigo-200 to-sky-200 bg-clip-text text-transparent">
                focused progress.
              </span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-6 text-slate-300/65 sm:text-base sm:leading-7">
              Courses, planning and study tools come together in one calm space, built around your preparation for the Moroccan Baccalaureate.
            </p>
            {tagline && <p className="mt-3 text-sm font-medium text-slate-200/80">{tagline}</p>}
          </div>

          <div className="mt-8 grid max-w-md grid-cols-3 gap-2.5 sm:mt-10 sm:gap-3">
            {studyTools.map(({ label, icon: Icon }) => (
              <div key={label} className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-3 text-xs font-medium text-white/75 sm:gap-2.5 sm:px-3.5">
                <Icon className="h-4 w-4 shrink-0 text-violet-200/80" aria-hidden="true" />
                {label}
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-white/40">
            <span className="mr-1 uppercase tracking-[0.14em]">Science tracks</span>
            {(["SM", "PC", "SVT"] as const).map((track) => (
              <span key={track} className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-1 font-medium text-white/65">
                {track}
              </span>
            ))}
          </div>

          <div className="mt-10 hidden max-w-md items-center justify-between border-t border-white/[0.08] pt-5 text-xs sm:flex">
            <div>
              <p className="font-medium text-white/70">One session at a time.</p>
              <p className="mt-1 text-white/35">Your next step starts here.</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-white/55">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/80" />
              BAC · 04 JUN 2027
              <ArrowUpRight className="h-3.5 w-3.5 text-white/30" aria-hidden="true" />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[460px] lg:justify-self-end">
          <div className="rounded-[1.75rem] border border-white/[0.09] bg-[#0d1019]/90 p-5 shadow-[0_30px_100px_-36px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:p-8">
            {children}
          </div>
          <p className="mt-5 text-center text-[11px] text-white/30">
            NQraw <span className="px-1.5 text-white/15">·</span> A focused start to your study session
          </p>
        </section>
      </div>
    </main>
  );
}
