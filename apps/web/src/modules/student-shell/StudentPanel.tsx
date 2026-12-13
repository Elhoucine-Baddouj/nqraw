import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface StudentPanelProps {
  eyebrow: string;
  title: string;
  icon: LucideIcon;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function StudentPanel({ eyebrow, title, icon: Icon, description, action, children, className = "" }: StudentPanelProps) {
  return (
    <section className={`rounded-2xl border border-white/[0.09] bg-[#080808] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] sm:rounded-3xl sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-gold/20 bg-accent-gold/[0.08] text-accent-gold">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40">{eyebrow}</p>
            <h2 className="mt-0.5 truncate text-base font-semibold tracking-tight text-white">{title}</h2>
            {description && <p className="mt-1 max-w-2xl text-xs leading-5 text-white/45">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
