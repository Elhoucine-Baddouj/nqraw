import { ArrowDown, ArrowRight, BookOpen, CalendarDays, LogOut, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { Link } from "react-router";
import logo from "../../assets/logo.png";
import { useAdminLogout, useAdminMe, useStudentLogout, useStudentMe } from "../auth/useAuth";

const LANDING_HEADLINE = "Your future begins with the focus you build today.";
const LANDING_HEADLINE_WORDS = LANDING_HEADLINE.split(" ");

export function LandingPage() {
  const student = useStudentMe();
  const admin = useAdminMe();
  const studentLogout = useStudentLogout();
  const adminLogout = useAdminLogout();
  const sessionLoading = student.isLoading || admin.isLoading;
  const studyFeatures = [
    {
      number: "01",
      label: "PROGRAM LIBRARY",
      title: "Study from a clear path",
      description: "Browse course PDFs by subject and continue reading in the built-in viewer.",
      icon: BookOpen,
    },
    {
      number: "02",
      label: "PLANNER",
      title: "Make time for what matters",
      description: "Organize study blocks and deadlines around the rhythm of your week.",
      icon: CalendarDays,
    },
    {
      number: "03",
      label: "FOCUS TOOLS",
      title: "Keep your attention close",
      description: "Use the focus timer, notes and canvas to make each session count.",
      icon: Timer,
    },
  ];
  const studyTracks = [
    { short: "SM", name: "Sciences Mathématiques" },
    { short: "PC", name: "Physique-Chimie" },
    { short: "SVT", name: "Sciences de la Vie et de la Terre" },
  ];

  return (
    <main className="relative isolate text-white">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030916]" aria-hidden="true">
        <img src="/study-landing-bg-soft.png" alt="" className="h-full w-full scale-105 object-cover opacity-80" />
        <div className="absolute inset-0 bg-[#030916]/45" />
      </div>

      <section className="relative isolate z-10 min-h-[100svh] overflow-hidden bg-[#030916]">
        <img
          src="/study-landing-bg.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-[35%_center] sm:object-center"
        />
        <div className="absolute inset-0 bg-[#020715]/25" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#020611]/70 via-[#020611]/10 to-[#020611]/50"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 50% 18%, rgba(5,13,31,0.12), transparent 48%)" }}
          aria-hidden="true"
        />

        <header className="absolute inset-x-0 top-0 z-10">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-7 lg:px-12">
            <Link to="/" aria-label="NQraw home" className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/30 shadow-lg shadow-black/20 sm:h-12 sm:w-12">
                <img src={logo} alt="" className="h-full w-full object-contain mix-blend-screen" draggable={false} />
              </span>
              <span className="hidden sm:block">
                <span className="block text-sm font-semibold tracking-[0.17em] text-white">NQRAW</span>
                <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-white/45">BAC Study Workspace</span>
              </span>
            </Link>

            <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
              {sessionLoading ? (
                <div className="h-10 w-36 animate-pulse rounded-xl border border-white/10 bg-white/[0.06]" aria-label="Loading account" />
              ) : student.data ? (
                <>
                  <Link
                    to="/home"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.12] sm:px-4 sm:text-sm"
                  >
                    My study space
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => studentLogout.mutate()}
                    disabled={studentLogout.isPending}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-xs font-medium text-white/70 backdrop-blur-md transition hover:border-white/25 hover:bg-black/35 hover:text-white disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {studentLogout.isPending ? "Signing out…" : "Sign out"}
                  </button>
                </>
              ) : admin.data ? (
                <>
                  <Link
                    to="/admin/program"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.12] sm:px-4 sm:text-sm"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Admin workspace
                  </Link>
                  <button
                    type="button"
                    onClick={() => adminLogout.mutate()}
                    disabled={adminLogout.isPending}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-xs font-medium text-white/70 backdrop-blur-md transition hover:border-white/25 hover:bg-black/35 hover:text-white disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {adminLogout.isPending ? "Signing out…" : "Sign out"}
                  </button>
                </>
              ) : (
                <>
              <Link
                    to="/login"
                className="rounded-xl border border-accent-gold/25 bg-[#07101e]/45 px-4 py-2.5 text-xs font-semibold text-white/90 backdrop-blur-md transition hover:border-accent-gold/50 hover:bg-accent-gold/[0.06] sm:px-5 sm:text-sm"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-2.5 text-xs font-semibold text-[#171106] shadow-[0_8px_28px_-12px_rgba(243,206,122,0.7)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#07101e] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-5 sm:text-sm"
                  >
                    Create account
                  </Link>
                </>
              )}
            </nav>
          </div>
        </header>

        <section className="absolute inset-x-0 top-[16%] z-[1] px-5 text-center sm:top-[17%] sm:px-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-accent-gold/85 sm:text-xs">
            BAC 2027 · Your next chapter
          </p>
          <h1
            aria-label={LANDING_HEADLINE}
            className="mx-auto mt-4 max-w-4xl text-3xl font-semibold leading-tight tracking-[-0.04em] text-white [text-shadow:0_3px_30px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-6xl"
          >
            {LANDING_HEADLINE_WORDS.map((word, index) => (
              <span key={`${word}-${index}`}>
                <span
                  aria-hidden="true"
                  className="landing-headline-word inline-block"
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  {word}
                </span>
                {index < LANDING_HEADLINE_WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-100/75 [text-shadow:0_2px_16px_rgba(0,0,0,0.8)] sm:text-base sm:leading-7">
            Prepare for the Moroccan Baccalaureate with clarity, consistency and purpose.
          </p>
        </section>

        <div className="absolute inset-x-0 bottom-0 z-[1] px-5 pb-5 sm:px-8 sm:pb-7 lg:px-12">
          <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-center text-[9px] font-medium uppercase tracking-[0.16em] text-white/55 sm:text-left sm:text-[10px] sm:tracking-[0.2em]">
              Sciences Mathématiques <span className="px-1 text-white/25">·</span> Physique-Chimie <span className="px-1 text-white/25">·</span> SVT
            </p>
            <a
              href="#workspace"
              className="inline-flex items-center gap-2 rounded-full border border-accent-gold/25 bg-[#030815]/35 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/80 backdrop-blur-sm transition hover:border-accent-gold/50 hover:bg-accent-gold/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80 motion-reduce:transition-none"
            >
              Explore the workspace
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section id="workspace" className="relative z-10 overflow-hidden bg-[#07101c]/45 px-5 py-12 sm:px-8 sm:py-16">
        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-100/70 sm:text-xs">A workspace for your study routine</p>
            <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-white sm:text-4xl lg:text-5xl">
              Everything you need to prepare, in one place.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300/60 sm:text-base sm:leading-7">
              Keep your materials, plans and personal study tools together, so it is easier to return to what matters.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:mt-10 md:grid-cols-3 md:gap-4">
            {studyFeatures.map(({ number, label, title, description, icon: Icon }) => (
              <article
                key={number}
                className="group relative overflow-hidden rounded-2xl border border-accent-gold/[0.14] bg-[#07101c]/55 p-5 shadow-[0_24px_80px_-56px_rgba(0,0,0,0.95)] transition duration-200 hover:-translate-y-1 hover:border-accent-gold/40 hover:bg-[#0b1624]/75 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7"
              >
                <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-accent-gold/45 to-transparent opacity-60 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-gold/20 bg-accent-gold/[0.07] text-accent-gold/90">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium tracking-[0.16em] text-white/25">{number}</span>
                </div>
                <p className="mt-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-accent-gold/80">{label}</p>
                <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-white/95">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-200/65">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 border-t border-accent-gold/[0.08] bg-[#07101c]/45 px-5 py-12 sm:px-8 sm:py-14">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-10">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-100/70 sm:text-xs">Your path starts here</p>
            <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-white sm:text-4xl">
              Built around your BAC track.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-200/65 sm:text-base sm:leading-7">
              Find your place, focus on your subjects and build a study rhythm that works for you.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {studyTracks.map((track) => (
              <div key={track.short} className="relative overflow-hidden rounded-2xl border border-accent-gold/[0.14] bg-[#07101c]/55 p-5 shadow-[0_20px_60px_-48px_rgba(0,0,0,0.95)] sm:p-6">
                <span className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-accent-gold/40 to-transparent" aria-hidden="true" />
                <span className="font-serif text-2xl font-medium tracking-[-0.04em] text-amber-50">{track.short}</span>
                <p className="mt-3 text-xs leading-5 text-slate-200/60">{track.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 bg-[#07101c]/45 px-5 py-10 sm:px-8 sm:py-14">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] border border-accent-gold/[0.2] bg-gradient-to-br from-[#111827]/80 via-[#0a1320]/80 to-[#101820]/75 px-6 py-8 shadow-[0_30px_90px_-58px_rgba(0,0,0,0.95)] sm:px-10 sm:py-10 lg:px-14">
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-100/70 sm:text-xs">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Start with one step
              </p>
              <h2 className="mt-4 font-serif text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-white sm:text-4xl">
                Your next study session starts here.
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-200/65 sm:text-base">
                Bring your focus. We’ll keep your study space ready.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:min-w-44">
              {student.data || admin.data ? (
                <Link
                  to={student.data ? "/home" : "/admin/program"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-5 py-3 text-sm font-semibold text-[#171106] shadow-[0_8px_28px_-12px_rgba(243,206,122,0.65)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#111321]"
                >
                  {student.data ? "Open my study space" : "Open admin workspace"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-5 py-3 text-sm font-semibold text-[#171106] shadow-[0_8px_28px_-12px_rgba(243,206,122,0.65)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#111321]">
                    Create account
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/login" className="rounded-xl border border-accent-gold/25 px-5 py-3 text-center text-sm font-medium text-white/80 transition hover:border-accent-gold/45 hover:bg-accent-gold/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80">
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-accent-gold/[0.08] bg-[#07101c]/50 px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-center text-[10px] text-white/35 sm:flex-row sm:text-left">
          <span className="font-semibold tracking-[0.16em] text-white/55">NQRAW · BAC STUDY WORKSPACE</span>
          <span>Built for focused students · BAC 2027</span>
        </div>
      </footer>
    </main>
  );
}
