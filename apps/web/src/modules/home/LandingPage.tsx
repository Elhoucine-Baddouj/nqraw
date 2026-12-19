import { ArrowDown, ArrowRight, BookOpen, CalendarDays, LogOut, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { Link } from "react-router";
import { useAdminLogout, useAdminMe, useStudentLogout, useStudentMe } from "../auth/useAuth";

const headline = "Your future begins with the focus you build today.";
const features = [
  { number: "01", label: "PROGRAM LIBRARY", title: "Study from a clear path", description: "Browse course PDFs by subject and continue reading in the built-in viewer.", icon: BookOpen },
  { number: "02", label: "PLANNER", title: "Make time for what matters", description: "Organize study blocks and deadlines around the rhythm of your week.", icon: CalendarDays },
  { number: "03", label: "FOCUS TOOLS", title: "Keep your attention close", description: "Use the focus timer, notes and canvas to make each session count.", icon: Timer },
];
const tracks = [
  { short: "SM", name: "Sciences Mathématiques" },
  { short: "PC", name: "Physique-Chimie" },
  { short: "SVT", name: "Sciences de la Vie et de la Terre" },
];

export function LandingPage() {
  const student = useStudentMe();
  const admin = useAdminMe();
  const studentLogout = useStudentLogout();
  const adminLogout = useAdminLogout();
  const sessionLoading = student.isLoading || admin.isLoading;

  return (
    <main className="relative isolate overflow-hidden bg-black text-white">
      <div className="space-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black" aria-hidden="true">
        <div className="space-starfield absolute inset-0" />
        <div className="space-nebula space-nebula--violet absolute inset-0" />
        <div className="space-planet-stage">
          <div className="space-orbit space-orbit--dotted" />
          <div className="space-orbit space-orbit--outer" />
          <div className="space-planet space-planet--main"><span className="space-planet__surface" /></div>
          <div className="space-orbit space-orbit--inner" />
          <div className="space-orbit space-orbit--cross" />
          <div className="space-satellite-track"><span className="space-satellite"><i /><i /></span></div>
        </div>
        <div className="space-planet-system--secondary">
          <div className="space-orbit space-orbit--secondary" />
          <div className="space-planet space-planet--distant" />
        </div>
        <div className="space-moon" />
      </div>

      <section className="relative z-10 isolate flex min-h-[min(900px,100svh)] flex-col overflow-hidden bg-transparent">

        <header className="relative z-10">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">
            <Link to="/" aria-label="NQraw home" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lavender/80">
              <img src="/nqraw-wordmark.png" alt="NQraw" className="h-9 w-auto object-contain sm:h-10" draggable={false} />
            </Link>
            <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
              {sessionLoading ? (
                <div className="h-10 w-32 animate-pulse rounded-xl border border-white/10 bg-white/[0.06]" aria-label="Loading account" />
              ) : student.data ? (
                <>
                  <Link to="/home" className="inline-flex items-center gap-2 rounded-xl border border-accent-lavender/30 bg-accent-lavender px-4 py-2.5 text-xs font-semibold text-black transition hover:brightness-110 sm:text-sm">My study space<ArrowRight className="h-4 w-4" /></Link>
                  <button type="button" onClick={() => studentLogout.mutate()} disabled={studentLogout.isPending} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-black/40 px-3.5 py-2.5 text-xs font-medium text-white/75 transition hover:border-accent-lavender/40 hover:text-white disabled:opacity-50 sm:text-sm"><LogOut className="h-4 w-4" />Sign out</button>
                </>
              ) : admin.data ? (
                <>
                  <Link to="/admin/program" className="inline-flex items-center gap-2 rounded-xl border border-accent-lavender/30 bg-accent-lavender px-4 py-2.5 text-xs font-semibold text-black transition hover:brightness-110 sm:text-sm"><ShieldCheck className="h-4 w-4" />Admin workspace</Link>
                  <button type="button" onClick={() => adminLogout.mutate()} disabled={adminLogout.isPending} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-black/40 px-3.5 py-2.5 text-xs font-medium text-white/75 transition hover:border-accent-lavender/40 hover:text-white disabled:opacity-50 sm:text-sm"><LogOut className="h-4 w-4" />Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="rounded-xl border border-white/[0.14] bg-black/35 px-4 py-2.5 text-xs font-semibold text-white/85 transition hover:border-accent-lavender/45 hover:bg-accent-lavender/[0.08] sm:px-5 sm:text-sm">Sign in</Link>
                  <Link to="/signup" className="rounded-xl border border-accent-lavender/40 bg-accent-lavender px-4 py-2.5 text-xs font-semibold text-black transition hover:-translate-y-0.5 hover:brightness-110 sm:px-5 sm:text-sm">Create account</Link>
                </>
              )}
            </nav>
          </div>
        </header>

        <div className="relative z-[1] mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 pb-24 pt-10 text-center sm:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-accent-lavender/20 bg-accent-lavender/[0.06] px-3.5 py-2 text-[9px] font-semibold uppercase tracking-[0.22em] text-accent-lavender sm:text-[10px]">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-lavender shadow-[0_0_10px_rgba(160,145,255,0.8)]" />
            BAC 2027 <span className="text-white/35">·</span> Your next chapter
          </p>
          <h1 aria-label={headline} className="mx-auto mt-6 max-w-4xl text-[clamp(2.2rem,5.4vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.05em] text-white [text-shadow:0_3px_32px_rgba(0,0,0,0.82)]">
            {headline.split(" ").map((word, index, words) => <span key={`${word}-${index}`}><span aria-hidden="true" className={`landing-headline-word inline-block ${word.toLowerCase() === "focus" ? "text-accent-lavender" : ""}`} style={{ animationDelay: `${index * 110}ms` }}>{word}</span>{index < words.length - 1 ? " " : ""}</span>)}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/70 [text-shadow:0_2px_16px_rgba(0,0,0,0.85)] sm:text-base sm:leading-8">Prepare for the Moroccan Baccalaureate with clarity, consistency and purpose.</p>
          <a href="#workspace" className="mt-9 inline-flex items-center gap-2.5 rounded-full border border-accent-lavender/35 bg-accent-lavender/[0.09] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-accent-lavender/60 hover:bg-accent-lavender/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lavender/80">Explore the workspace<ArrowDown className="h-3.5 w-3.5" /></a>
        </div>
        <div className="relative z-[1] mx-auto flex w-full max-w-[1440px] items-center justify-center px-5 pb-5 text-center sm:px-8 sm:pb-7">
          <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/55 sm:text-[10px] sm:tracking-[0.2em]">Sciences Mathématiques <span className="px-1 text-white/25">·</span> Physique-Chimie <span className="px-1 text-white/25">·</span> SVT</p>
        </div>
      </section>

      <section id="workspace" className="relative z-10 bg-transparent px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-[9px] font-bold uppercase tracking-[0.23em] text-accent-lavender sm:text-[10px]">A workspace for your study routine</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.045em] text-white sm:text-4xl lg:text-5xl">Everything you need to prepare, <span className="text-white/55">in one place.</span></h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-base sm:leading-8">Keep your materials, plans and personal study tools together, so it is easier to return to what matters.</p>
          </div>
          <div className="mt-8 grid gap-3 sm:mt-10 md:grid-cols-3 md:gap-4">
            {features.map(({ number, label, title, description, icon: Icon }) => (
              <article key={number} className="landing-feature-card group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7">
                <div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-lavender/25 bg-accent-lavender/[0.1] text-accent-lavender shadow-[0_0_28px_rgba(143,123,255,0.08)]"><Icon className="h-5 w-5" /></span><span className="text-[10px] font-semibold tracking-[0.18em] text-white/35">{number}</span></div>
                <p className="mt-6 text-[9px] font-bold uppercase tracking-[0.2em] text-accent-lavender/90">{label}</p>
                <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-white">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-white/55">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 bg-transparent px-5 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-10">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.23em] text-accent-lavender sm:text-[10px]">Your path starts here</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.045em] text-white sm:text-4xl">Built around your <span className="text-accent-lavender">BAC track.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/55 sm:text-base sm:leading-8">Find your place, focus on your subjects and build a study rhythm that works for you.</p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {tracks.map((track) => <div key={track.short} className="landing-track-card rounded-2xl p-5 transition duration-300 hover:-translate-y-0.5 sm:p-6"><span className="text-2xl font-bold tracking-[-0.04em] text-accent-lavender">{track.short}</span><p className="mt-3 text-xs leading-6 text-white/60">{track.name}</p></div>)}
          </div>
        </div>
      </section>

      <section className="relative z-10 bg-transparent px-5 py-10 sm:px-8 sm:py-14">
        <div className="landing-cta-card mx-auto max-w-6xl rounded-2xl px-6 py-8 sm:px-10 sm:py-10 lg:px-14">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent-lavender sm:text-xs"><Sparkles className="h-4 w-4" />Start with one step</p>
              <h2 className="mt-4 text-3xl font-bold leading-[1.08] tracking-[-0.045em] text-white sm:text-4xl">Your next study session starts here.</h2>
              <p className="mt-3 text-sm leading-6 text-white/50 sm:text-base">Bring your focus. We’ll keep your study space ready.</p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:min-w-44">
              {student.data || admin.data ? (
                <Link to={student.data ? "/home" : "/admin/program"} className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-lavender/35 bg-accent-lavender px-5 py-3 text-sm font-semibold text-black transition hover:brightness-110">{student.data ? "Open my study space" : "Open admin workspace"}<ArrowRight className="h-4 w-4" /></Link>
              ) : (
                <><Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-lavender/35 bg-accent-lavender px-5 py-3 text-sm font-semibold text-black transition hover:brightness-110">Create account<ArrowRight className="h-4 w-4" /></Link><Link to="/login" className="rounded-xl border border-white/[0.12] px-5 py-3 text-center text-sm font-medium text-white/75 transition hover:border-accent-lavender/35 hover:text-white">Sign in</Link></>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 bg-transparent px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-center text-[10px] text-white/35 sm:flex-row sm:text-left"><span className="font-semibold tracking-[0.16em] text-white/55">NQRAW · BAC STUDY WORKSPACE</span><span>Built for focused students · BAC 2027</span></div>
      </footer>
    </main>
  );
}
