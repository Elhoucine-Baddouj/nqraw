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
    <section className={`rounded-[18px] border border-white/[0.16] bg-[#09090f] p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-accent-lavender">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/48">{eyebrow}</p>
            <h2 className="mt-0.5 truncate text-sm font-semibold tracking-tight text-white">{title}</h2>
            {description && <p className="mt-1 max-w-2xl text-[11px] leading-4 text-white/45 sm:text-xs">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
