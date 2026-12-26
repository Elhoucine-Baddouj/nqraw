import { useState, type FormEvent } from "react";
import { Check, HardDrive, Languages, LogOut, Mail, Send, Shield, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useStudentLogout } from "../auth/useAuth";
import { clearPlannerLocalData } from "../planner/plannerStore";
import { clearScheduleLocalData } from "../planner/scheduleStore";
import { clearNotesLocalData } from "../notes/notesStore";
import { clearCanvasLocalData } from "../canvas/canvasStore";
import { SUPPORTED_LANGUAGES } from "../../lib/i18n";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { describeContactError, useSendContactMessage } from "../contact/useContact";

function clearLocalWorkspace(): void {
  clearPlannerLocalData();
  clearScheduleLocalData();
  clearNotesLocalData();
  clearCanvasLocalData();
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const logout = useStudentLogout();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="space-y-6">
      <StudentPageHeader eyebrow={t("settings.eyebrow")} title={t("settings.title")} description={t("settings.account.description")} />

      <section className="overflow-hidden rounded-2xl border border-white/[0.12] bg-[#09090f]">
        <div className="flex items-center gap-4 border-b border-white/[0.08] p-5 sm:p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent-lavender/25 bg-accent-lavender/[0.1] text-accent-lavender">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">NQraw</p>
            <p className="mt-1 text-xs text-white/45">BAC Study Workspace</p>
          </div>
          <span className="ml-auto rounded-full border border-accent-lavender/20 bg-accent-lavender/[0.07] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.13em] text-accent-lavender">Student</span>
        </div>

        <div className="divide-y divide-white/[0.07]">
          <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
            <div className="flex gap-3">
              <Languages className="mt-0.5 h-4 w-4 shrink-0 text-accent-lavender/80" />
              <div>
                <h2 className="text-sm font-medium text-white">{t("settings.language.title")}</h2>
                <p className="mt-1 text-xs text-white/45">{t("settings.language.description")}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              {SUPPORTED_LANGUAGES.map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={i18n.resolvedLanguage === code}
                  onClick={() => void i18n.changeLanguage(code)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lavender/70 ${
                    i18n.resolvedLanguage === code
                      ? "border-accent-lavender/50 bg-accent-lavender text-black"
                      : "border-white/[0.1] bg-white/[0.03] text-white/65 hover:border-accent-lavender/30 hover:text-white"
                  }`}
                >
                  {t(`settings.language.${code}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
            <div className="flex gap-3">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-accent-lavender/80" />
              <div>
                <h2 className="text-sm font-medium text-white">{t("settings.storage.title")}</h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-white/45">{t("settings.storage.warning")}</p>
              </div>
            </div>
            {cleared ? (
              <p role="status" className="inline-flex items-center gap-2 text-xs text-accent-lavender"><Check className="h-4 w-4" />{t("settings.storage.cleared")}</p>
            ) : confirmingClear ? (
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <span className="mr-1 text-xs text-white/65">{t("settings.storage.confirmPrompt")}</span>
                <button type="button" onClick={() => { clearLocalWorkspace(); setConfirmingClear(false); setCleared(true); }} className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-400/15">{t("settings.storage.confirm")}</button>
                <button type="button" onClick={() => setConfirmingClear(false)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/60 hover:text-white">{t("settings.storage.cancel")}</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmingClear(true)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.035] px-3.5 py-2.5 text-xs font-medium text-white/75 transition hover:border-accent-lavender/35 hover:text-white sm:justify-self-end">
                <Trash2 className="h-3.5 w-3.5 text-accent-lavender" />{t("settings.storage.clearButton")}
              </button>
            )}
          </div>

          <ContactAdminSection />

          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-sm font-medium text-white">{t("settings.account.eyebrow")}</h2>
              <p className="mt-1 text-xs text-white/45">{t("settings.account.defaultTitle")}</p>
            </div>
            <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-3.5 py-2.5 text-xs font-medium text-white/70 transition hover:border-rose-300/30 hover:text-rose-200 disabled:opacity-50">
              <LogOut className="h-3.5 w-3.5" />{t("settings.account.signOut")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactAdminSection() {
  const { t } = useTranslation();
  const sendMessage = useSendContactMessage();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!subject.trim() || !message.trim() || sendMessage.isPending) return;
    sendMessage.mutate(
      { subject: subject.trim(), message: message.trim() },
      { onSuccess: () => { setSubject(""); setMessage(""); } },
    );
  };

  return (
    <div className="p-5 sm:p-6">
      <div className="flex gap-3">
        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent-lavender/80" />
        <div>
          <h2 className="text-sm font-medium text-white">{t("settings.contact.title")}</h2>
          <p className="mt-1 text-xs text-white/45">{t("settings.contact.description")}</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder={t("settings.contact.subjectPlaceholder")}
          maxLength={150}
          className="w-full rounded-lg bg-surface-raised px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t("settings.contact.messagePlaceholder")}
          rows={4}
          maxLength={4000}
          className="w-full resize-y rounded-lg bg-surface-raised px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none"
        />

        {sendMessage.isError && <p role="alert" className="text-xs text-rose-300">{describeContactError(sendMessage.error)}</p>}
        {sendMessage.isSuccess && (
          <p role="status" className="inline-flex items-center gap-2 text-xs text-accent-lavender"><Check className="h-4 w-4" />{t("settings.contact.sent")}</p>
        )}

        <button
          type="submit"
          disabled={sendMessage.isPending || !subject.trim() || !message.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-accent-lavender/30 bg-accent-lavender px-4 py-2.5 text-xs font-semibold text-background transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          {sendMessage.isPending ? t("settings.contact.sending") : t("settings.contact.send")}
        </button>
      </form>
    </div>
  );
}
