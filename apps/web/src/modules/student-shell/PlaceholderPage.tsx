export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-surface p-8">
      <p className="text-xs uppercase tracking-wide text-accent-gold">Coming soon</p>
      <h1 className="mt-1 text-2xl font-semibold text-white">{title}</h1>
      <p className="mt-2 max-w-prose text-sm text-white/50">{description}</p>
    </div>
  );
}
