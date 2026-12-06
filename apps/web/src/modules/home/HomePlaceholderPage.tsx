import { useStudentLogout, useStudentMe } from "../auth/useAuth";

/**
 * Placeholder de Phase 0 : prouve que la session élève fonctionne de bout en bout.
 * Les 9 destinations réelles (Home complet, Planner, Program, News, My Space, Focus timer,
 * Canvas, Notes, Settings) arrivent dans les phases suivantes de IMPLEMENTATION_ROADMAP.md.
 */
export function HomePlaceholderPage() {
  const { data: student } = useStudentMe();
  const logout = useStudentLogout();

  return (
    <div className="min-h-screen bg-background px-6 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl bg-surface p-8">
        <p className="text-xs uppercase tracking-wide text-accent-gold">YOUR NORTH STAR</p>
        <h1 className="text-2xl font-semibold mt-2">Welcome, {student?.fullName ?? "..."}</h1>
        <p className="text-sm text-white/70 mt-1">Filière: {student?.filiere}</p>

        <button
          onClick={() => logout.mutate()}
          className="mt-6 rounded-lg bg-surface-raised px-4 py-2 text-sm hover:bg-surface-raised/80"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
