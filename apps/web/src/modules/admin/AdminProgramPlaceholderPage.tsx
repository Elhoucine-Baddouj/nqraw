import { useAdminMe } from "../auth/useAuth";

/** Placeholder de Phase 0 — le panneau Program (upload ZIP, pipeline de publication) arrive en Phase 1. */
export function AdminProgramPlaceholderPage() {
  const { data: admin } = useAdminMe();

  return (
    <div className="min-h-screen bg-background px-6 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl bg-surface p-8">
        <h1 className="text-2xl font-semibold">Admin — Program</h1>
        <p className="text-sm text-white/70 mt-1">Signed in as {admin?.username}</p>
        <p className="text-sm text-white/50 mt-4">ZIP upload and publication pipeline arrive in Phase 1.</p>
      </div>
    </div>
  );
}
