import type { ReactNode } from "react";

interface StudentPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function StudentPageHeader({ eyebrow, title, description, action }: StudentPageHeaderProps) {
  return (
    <header className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-black shadow-[0_24px_80px_-48px_rgba(0,0,0,0.9)] sm:rounded-[2rem]">
      <div
        className="absolute inset-0 -z-20 bg-cover bg-[center_67%]"
        style={{ backgroundImage: "url('/study-landing-bg-soft.png')" }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(0,0,0,0.94)_0%,rgba(0,0,0,0.84)_48%,rgba(0,0,0,0.60)_100%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 -top-28 -z-10 h-72 w-72 rounded-full border border-accent-gold/10" aria-hidden="true" />

      <div className="flex min-h-[190px] flex-col justify-center gap-5 px-5 py-7 sm:min-h-[210px] sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-8 lg:px-10">
        <div className="min-w-0 max-w-4xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-accent-gold/20 bg-black/30 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-gold">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-gold shadow-[0_0_10px_rgba(243,206,122,0.65)]" aria-hidden="true" />
            {eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65 sm:text-base">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}
