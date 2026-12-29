import { BookOpen, Files, KeyRound, LogOut, Megaphone, Users } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { useAdminLogout, useAdminMe } from "../auth/useAuth";

const DESTINATIONS = [
  { to: "/admin/program", label: "Program", icon: BookOpen },
  { to: "/admin/code-programs", label: "Code programs", icon: KeyRound },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/news#announcements", label: "Announcements", icon: Megaphone },
  { to: "/admin/news#pdf-library", label: "PDF library", icon: Files },
];

function DestinationLinks({ mobile = false }: { mobile?: boolean }) {
  const { pathname, hash } = useLocation();
  return (
    <nav aria-label="Administrator navigation" className={mobile ? "flex min-w-max gap-1.5" : "space-y-1.5"}>
      {DESTINATIONS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={() => {
            const [targetPath, targetHash] = to.split("#");
            const isSelected = pathname === targetPath && (!targetHash ? !hash : hash === `#${targetHash}`);
            return `group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
            isSelected
              ? "border-accent-lavender/25 bg-accent-lavender/[0.12] text-white"
              : "border-transparent text-white/48 hover:border-white/[0.07] hover:bg-white/[0.035] hover:text-white/85"
            }`;
          }}
        >
          <Icon className="h-4 w-4 shrink-0 text-accent-lavender/80" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AdminPageHeader({ title, description }: { title: string; description: string }) {
  const logout = useAdminLogout();
  const { data: admin } = useAdminMe();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[244px] flex-col border-r border-white/[0.09] bg-[#07070b] px-4 py-5 lg:flex">
        <NavLink to="/admin/program" aria-label="NQraw admin home" className="mb-9 flex items-center px-2">
          <img src="/nqraw-wordmark.png" alt="NQraw" className="h-9 w-auto object-contain" />
        </NavLink>
        <p className="mb-3 px-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/30">Workspace</p>
        <DestinationLinks />
        <div className="mt-auto rounded-xl border border-white/[0.09] bg-white/[0.025] p-3.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-accent-lavender/80">Administrator</p>
          <p className="mt-2 truncate text-xs font-medium text-white/80">{admin?.username ?? "Admin account"}</p>
          <button onClick={() => logout.mutate()} disabled={logout.isPending} className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-white/48 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-50">
            <LogOut className="h-3.5 w-3.5" />Sign out
          </button>
        </div>
      </aside>

      <div className="mb-7 border-b border-white/[0.09] pb-5 lg:mb-8">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4 lg:justify-end">
          <img src="/nqraw-wordmark.png" alt="NQraw" className="h-7 w-auto object-contain lg:hidden" />
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-white/45 sm:inline">{admin?.username ?? "Admin account"}</span>
            <button onClick={() => logout.mutate()} disabled={logout.isPending} className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] px-3 py-2 text-xs text-white/60 transition hover:border-accent-lavender/30 hover:text-white disabled:opacity-50 lg:hidden">
              <LogOut className="h-3.5 w-3.5" />Sign out
            </button>
          </div>
        </div>
        <nav className="mt-3 overflow-x-auto lg:hidden"><DestinationLinks mobile /></nav>
        <header className="pt-5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-accent-lavender/85">Administrator workspace</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[28px]">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">{description}</p>
        </header>
      </div>
    </>
  );
}
