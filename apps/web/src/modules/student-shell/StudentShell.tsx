import { useEffect, useState } from "react";
import { Bot, LogOut, Menu, Search } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { useStudentLogout, useStudentMe } from "../auth/useAuth";
import { STUDENT_DESTINATIONS } from "./navigation";
import { NavDrawer } from "./NavDrawer";
import { SearchBar } from "./SearchBar";
import { useScopeLocalStoresToStudent } from "./useScopeLocalStores";
import { usePlatformTimeTracker } from "../stats/useStudyTimeTracking";
import { FocusAlarmOverlay } from "../focus/FocusAlarmOverlay";

const NAV_ICON_COLORS: Record<string, string> = {
  "/home": "text-cyan-400",
  "/planner": "text-amber-400",
  "/program": "text-violet-300",
  "/news": "text-rose-400",
  "/my-space": "text-emerald-400",
};

export function StudentShell() {
  const { t } = useTranslation();
  const { data: student } = useStudentMe();
  const { pathname } = useLocation();
  const logout = useStudentLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useScopeLocalStoresToStudent(student?.id);
  usePlatformTimeTracker();

  useEffect(() => setSearchOpen(false), [pathname]);

  const primaryDestinations = STUDENT_DESTINATIONS.filter((destination) => destination.primary);

  return (
    <div className="student-app flex min-h-screen flex-col bg-black text-white">
      <FocusAlarmOverlay />
      <header className="sticky top-0 z-40 shrink-0 border-b border-white/[0.1] bg-black/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label={t("nav.openMenu")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-violet-300 transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70"
          >
            <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <Link to="/home" aria-label={t("nav.studentHome")} className="flex h-12 w-[94px] shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 sm:w-[104px]">
            <img src="/nqraw-wordmark.png" alt="NQraw" className="h-auto max-h-11 w-full object-contain" draggable={false} />
          </Link>

          <nav aria-label={t("nav.mainNavigation")} className="shell-desktop-nav hidden min-w-0 flex-1 items-center gap-1 xl:flex">
            {primaryDestinations.map(({ to, labelKey, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `relative flex shrink-0 items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-[12px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 ${
                    isActive
                      ? "border-white/[0.08] bg-[#191919] text-white after:absolute after:inset-x-2 after:-bottom-[9px] after:h-[2px] after:rounded-full after:bg-white"
                      : "text-white/60 hover:bg-white/[0.045] hover:text-white"
                  }`
                }
              >
                <Icon className={`h-4 w-4 ${NAV_ICON_COLORS[to] ?? "text-violet-300"}`} aria-hidden="true" />
                {t(labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-0">
            <NavLink
              to="/assistant"
              aria-label={t("nav.openAiAssistant")}
              title={t("nav.aiAssistant")}
              className={({ isActive }) =>
                `flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 ${
                  isActive ? "bg-violet-400/20 text-violet-100" : "text-violet-300/80 hover:bg-violet-300/[0.08] hover:text-violet-200"
                }`
              }
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("nav.ai")}</span>
            </NavLink>
            <button
              onClick={() => setSearchOpen((open) => !open)}
              aria-label={searchOpen ? t("search.close") : t("search.open")}
              aria-expanded={searchOpen}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 ${searchOpen ? "bg-white/[0.08] text-violet-200" : "text-violet-300 hover:bg-white/[0.05]"}`}
            >
              <Search className="h-[17px] w-[17px]" aria-hidden="true" />
            </button>
            <button
              onClick={() => logout.mutate()}
              aria-label={t("nav.signOut")}
              title={student ? t("nav.signOutWithName", { name: student.fullName }) : t("nav.signOut")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-violet-300 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70"
            >
              <LogOut className="h-[17px] w-[17px]" aria-hidden="true" />
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="border-t border-white/[0.06] bg-black/95 px-4 py-3 sm:px-6 xl:absolute xl:right-12 xl:top-[calc(100%+8px)] xl:w-[390px] xl:rounded-2xl xl:border xl:border-white/10 xl:p-3 xl:shadow-2xl">
            <SearchBar autoFocus className="w-full" />
          </div>
        )}
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col px-4 pb-28 pt-8 sm:px-6 sm:pt-10 xl:px-0 xl:pb-16">
        <Outlet />
      </main>

      <nav aria-label={t("nav.mobileNavigation")} className="shell-mobile-nav fixed inset-x-0 bottom-0 z-30 flex border-t border-white/[0.12] bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl xl:hidden">
        {primaryDestinations.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[9px] font-medium leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300/70 ${
                isActive ? "text-white" : "text-white/45 hover:text-white/80"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-white" aria-hidden="true" />}
                <Icon className={`h-[18px] w-[18px] ${NAV_ICON_COLORS[to] ?? "text-violet-300"}`} aria-hidden="true" />
                {t(labelKey)}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
