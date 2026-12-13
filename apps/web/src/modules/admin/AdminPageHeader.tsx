import { LogOut } from "lucide-react";
import { NavLink } from "react-router";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { useAdminLogout, useAdminMe } from "../auth/useAuth";

const DESTINATIONS = [
  { to: "/admin/program", label: "Program" },
  { to: "/admin/students", label: "Students" },
  { to: "/admin/news", label: "News" },
];

export function AdminPageHeader({ title, description }: { title: string; description: string }) {
  const logout = useAdminLogout();
  const { data: admin } = useAdminMe();

  return (
    <StudentPageHeader
      eyebrow="Administrator workspace"
      title={title}
      description={description}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {admin?.username && <span className="hidden px-1 text-[10px] font-medium text-white/40 2xl:block">{admin.username}</span>}
          {DESTINATIONS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70 ${
                  isActive
                    ? "border-accent-gold/35 bg-accent-gold text-[#171106]"
                    : "border-white/[0.1] bg-black/40 text-white/70 hover:border-accent-gold/25 hover:text-white"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
          <button
            onClick={() => logout.mutate()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-black/40 px-3 py-2 text-xs font-medium text-white/60 transition hover:border-red-300/25 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      }
    />
  );
}
