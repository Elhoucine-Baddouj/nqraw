import type { ReactNode } from "react";

interface StudentPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function StudentPageHeader({ eyebrow, title, description, action }: StudentPageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/75">{eyebrow}</p>
        <h1 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.035em] text-white sm:text-2xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-xs leading-5 text-white/55 sm:text-sm">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
