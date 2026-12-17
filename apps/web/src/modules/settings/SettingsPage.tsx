import { useState } from "react";
import { HardDrive, Languages, LogOut, Trash2, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useStudentLogout, useStudentMe } from "../auth/useAuth";
import { clearPlannerLocalData } from "../planner/plannerStore";
import { clearNotesLocalData } from "../notes/notesStore";
import { clearCanvasLocalData } from "../canvas/canvasStore";
import { SUPPORTED_LANGUAGES } from "../../lib/i18n";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { StudentPanel } from "../student-shell/StudentPanel";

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
  const { t, i18n } = useTranslation();
  const { data: student } = useStudentMe();
  const logout = useStudentLogout();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="space-y-6">
      <StudentPageHeader eyebrow={t("settings.eyebrow")} title={t("settings.title")} />

      <StudentPanel
        eyebrow={t("settings.account.eyebrow")}
        title={student?.fullName ?? t("settings.account.defaultTitle")}
        icon={User}
        description={t("settings.account.description")}
      >
        <button
          onClick={() => logout.mutate()}
          className="flex items-center gap-2 rounded-xl border border-white/[0.09] bg-black px-4 py-2.5 text-sm text-white/75 transition hover:border-red-300/25 hover:bg-red-400/[0.06] hover:text-red-100"
        >
          <LogOut className="h-4 w-4" />
          {t("settings.account.signOut")}
        </button>
      </StudentPanel>

      <StudentPanel eyebrow={t("settings.language.eyebrow")} title={t("settings.language.title")} icon={Languages} description={t("settings.language.description")}>
        <div className="flex gap-2">
          {SUPPORTED_LANGUAGES.map((code) => (
            <button
              key={code}
              onClick={() => void i18n.changeLanguage(code)}
              className={`rounded-lg px-3 py-2 text-sm ${
                i18n.resolvedLanguage === code ? "bg-accent-lavender-strong text-background" : "bg-surface-raised text-white/70"
              }`}
            >
              {t(`settings.language.${code}`)}
            </button>
          ))}
        </div>
      </StudentPanel>

      <StudentPanel eyebrow={t("settings.storage.eyebrow")} title={t("settings.storage.title")} icon={HardDrive} description={t("settings.storage.description")}>
        <p className="mb-4 text-sm text-white/50">{t("settings.storage.warning")}</p>

        {cleared ? (
          <p className="text-sm text-accent-lavender">{t("settings.storage.cleared")}</p>
        ) : confirmingClear ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/80">{t("settings.storage.confirmPrompt")}</span>
            <button
              onClick={() => {
                clearLocalWorkspace();
                setConfirmingClear(false);
                setCleared(true);
              }}
              className="rounded-lg bg-red-500/20 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/30"
            >
              {t("settings.storage.confirm")}
            </button>
            <button
              onClick={() => setConfirmingClear(false)}
              className="rounded-lg bg-surface-raised px-3 py-1.5 text-sm text-white/70"
            >
              {t("settings.storage.cancel")}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmingClear(true)}
            className="flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm text-white hover:bg-surface-raised/80"
          >
            <Trash2 className="h-4 w-4" />
            {t("settings.storage.clearButton")}
          </button>
        )}
      </StudentPanel>
    </div>
  );
}
