import { useState } from "react";
import { Bot, LogOut, Menu } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import logo from "../../assets/logo.png";
import { useStudentLogout, useStudentMe } from "../auth/useAuth";
import { STUDENT_DESTINATIONS } from "./navigation";
import { NavDrawer } from "./NavDrawer";
import { SearchBar } from "./SearchBar";
import { useScopeLocalStoresToStudent } from "./useScopeLocalStores";

export function StudentShell() {
  const { t } = useTranslation();
  const { data: student } = useStudentMe();
  const { pathname } = useLocation();
  const logout = useStudentLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);
  useScopeLocalStoresToStudent(student?.id);

  const primaryDestinations = STUDENT_DESTINATIONS.filter((destination) => destination.primary);
  const isHome = pathname === "/home";

  return (
    <div className="student-app min-h-screen bg-black text-white">
      <div className="relative">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-black/90 shadow-[0_10px_35px_-28px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:gap-5 lg:px-8">
            <Link to="/home" aria-label={t("nav.studentHome")} className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/80">
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-accent-gold p-1.5 shadow-[0_6px_20px_-10px_rgba(243,206,122,0.85)]">
                <img src={logo} alt="" className="h-full w-full object-contain" draggable={false} />
              </span>
              <span className="hidden sm:block">
                <span className="block text-[13px] font-bold tracking-[0.18em] text-white">NQRAW</span>
                <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.15em] text-white/40">{t("nav.studentWorkspace")}</span>
              </span>
            </Link>

            <nav aria-label="Main navigation" className="hidden flex-1 items-center gap-1 xl:flex">
              {primaryDestinations.map(({ to, labelKey, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70 ${
                      isActive
                        ? "bg-accent-gold text-[#171106] shadow-[0_7px_20px_-12px_rgba(243,206,122,0.7)]"
                        : "text-white/55 hover:bg-white/[0.045] hover:text-white/90"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {t(labelKey)}
                </NavLink>
              ))}
            </nav>

            <NavLink
              to="/assistant"
              aria-label={t("nav.openAiAssistant")}
              title={t("nav.aiAssistant")}
              className={({ isActive }) =>
                `ml-auto flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 xl:ml-0 ${
                  isActive
                    ? "border-violet-300/35 bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-[0_7px_24px_-12px_rgba(139,92,246,0.85)]"
                    : "border-violet-300/20 bg-violet-300/[0.08] text-violet-200 hover:border-violet-300/40 hover:bg-violet-300/[0.14]"
                }`
              }
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>{t("nav.ai")}</span>
            </NavLink>

            {!isHome && <SearchBar className="hidden max-w-[290px] flex-1 xl:block" />}

            <button
              onClick={() => setDrawerOpen(true)}
              className="hidden rounded-xl border border-white/[0.08] px-3 py-2 text-xs font-medium text-white/60 transition hover:border-accent-gold/20 hover:bg-white/[0.04] hover:text-white xl:block"
            >
              {t("nav.more")}
            </button>

            <button
              onClick={() => logout.mutate()}
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/50 transition hover:bg-red-400/[0.07] hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70 xl:flex"
              title={student ? t("nav.signOutWithName", { name: student.fullName }) : t("nav.signOut")}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("nav.signOut")}
            </button>

            <button
              onClick={() => setDrawerOpen(true)}
              aria-label={t("nav.openMenu")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.035] text-white/75 transition hover:border-accent-gold/30 hover:text-accent-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70 xl:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {!isHome && (
            <div className="mx-auto max-w-[1440px] px-4 pb-3 sm:px-6 lg:px-8 xl:hidden">
              <SearchBar />
            </div>
          )}
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 xl:pb-12">
          <Outlet />
        </main>

        <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/[0.08] bg-black/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_36px_-24px_rgba(0,0,0,0.9)] backdrop-blur-2xl xl:hidden">
          {primaryDestinations.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-gold/70 ${
                  isActive ? "text-accent-gold" : "text-white/45 hover:text-white/80"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-accent-gold" aria-hidden="true" />}
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {t(labelKey)}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      </div>
    </div>
  );
}
