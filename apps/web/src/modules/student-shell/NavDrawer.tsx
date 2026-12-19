import { Bot, X } from "lucide-react";
import { Link, NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { STUDENT_DESTINATIONS } from "./navigation";

export function NavDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        aria-label={t("nav.closeMenu")}
        onClick={onClose}
        className="flex-1 bg-black/60 backdrop-blur-sm"
      />
      <nav className="flex w-[min(320px,86vw)] flex-col gap-1 border-l border-white/[0.12] bg-[#09090f] p-4 shadow-2xl shadow-black/70 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <Link to="/home" onClick={onClose} aria-label={t("nav.studentHome")} className="block w-28">
            <img src="/nqraw-wordmark.png" alt="NQraw" className="h-auto w-full" />
          </Link>
          <button onClick={onClose} aria-label={t("nav.closeMenu")} className="rounded-lg p-1 text-white/50 transition hover:bg-white/[0.05] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <span className="mb-2 mt-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">{t("nav.navigate")}</span>
        {STUDENT_DESTINATIONS.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                isActive ? "border-white/[0.1] bg-[#191923] text-white" : "border-transparent text-white/65 hover:bg-white/[0.045] hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {t(labelKey)}
          </NavLink>
        ))}
        <div className="mt-auto rounded-xl border border-white/[0.08] bg-[#111111] p-3">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/75"><Bot className="h-3.5 w-3.5 text-violet-300" />{t("nav.studentWorkspace")}</p>
          <p className="mt-1 text-[10px] text-white/40">BAC 2027</p>
        </div>
      </nav>
    </div>
  );
}
