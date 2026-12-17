import { X } from "lucide-react";
import { NavLink } from "react-router";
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
      <nav className="flex w-72 flex-col gap-1 border-l border-accent-gold/15 bg-[#07101c] p-4 shadow-2xl shadow-black/50">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-gold">{t("nav.navigate")}</span>
          <button onClick={onClose} aria-label={t("nav.closeMenu")} className="rounded-lg p-1 text-white/50 transition hover:bg-white/[0.05] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        {STUDENT_DESTINATIONS.filter(({ to }) => to !== "/assistant").map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                isActive ? "bg-accent-gold text-[#171106]" : "text-white/65 hover:bg-white/[0.045] hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
