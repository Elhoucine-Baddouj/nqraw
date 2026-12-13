import { useState } from "react";
import { HardDrive, Languages, LogOut, Trash2, User } from "lucide-react";
import { useStudentLogout, useStudentMe } from "../auth/useAuth";
import { clearPlannerLocalData } from "../planner/plannerStore";
import { clearNotesLocalData } from "../notes/notesStore";
import { clearCanvasLocalData } from "../canvas/canvasStore";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
] as const;

/**
 * Clear local workspace — périmètre exact du cahier des charges §4.9 : tâches, planning,
 * échéances, note courante + archives, instantanés Canvas. Le Focus timer n'est PAS dans cette
 * liste et doit survivre à l'opération.
 */
function clearLocalWorkspace(): void {
  clearPlannerLocalData();
  clearNotesLocalData();
  clearCanvasLocalData();
}

export function SettingsPage() {
  const { data: student } = useStudentMe();
  const logout = useStudentLogout();
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]["code"]>("en");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <StudentPageHeader eyebrow="Workspace preferences" title="Settings" />
        <p className="mt-2 max-w-prose text-sm text-white/50">
          Language selection is saved locally; full interface translation (EN/FR/AR + RTL) is not wired up yet —
          the app stays in English for now.
        </p>
      </div>

      <StudentPanel eyebrow="Account" title={student?.fullName ?? "Your account"} icon={User} description="Your student workspace is connected to this account.">
        <button
          onClick={() => logout.mutate()}
          className="flex items-center gap-2 rounded-xl border border-white/[0.09] bg-black px-4 py-2.5 text-sm text-white/75 transition hover:border-red-300/25 hover:bg-red-400/[0.06] hover:text-red-100"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </StudentPanel>

      <StudentPanel eyebrow="Preferences" title="Language" icon={Languages} description="Choose the language you prefer for this workspace.">
        <div className="flex gap-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`rounded-lg px-3 py-2 text-sm ${
                language === lang.code ? "bg-accent-lavender-strong text-background" : "bg-surface-raised text-white/70"
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </StudentPanel>

      <StudentPanel eyebrow="This device" title="Local storage" icon={HardDrive} description="Your planner, notes, and canvas snapshots are stored in this browser.">
        <p className="mb-4 text-sm text-white/50">
          Planner, Notes and Canvas data lives only in this browser, for this account. Clearing it cannot be undone.
          Your Focus timer state is not affected.
        </p>

        {cleared ? (
          <p className="text-sm text-accent-lavender">Local workspace cleared.</p>
        ) : confirmingClear ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/80">Clear tasks, planning, deadlines, notes and canvas snapshots?</span>
            <button
              onClick={() => {
                clearLocalWorkspace();
                setConfirmingClear(false);
                setCleared(true);
              }}
              className="rounded-lg bg-red-500/20 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/30"
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirmingClear(false)}
              className="rounded-lg bg-surface-raised px-3 py-1.5 text-sm text-white/70"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmingClear(true)}
            className="flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm text-white hover:bg-surface-raised/80"
          >
            <Trash2 className="h-4 w-4" />
            Clear local workspace
          </button>
        )}
      </StudentPanel>
    </div>
  );
}
