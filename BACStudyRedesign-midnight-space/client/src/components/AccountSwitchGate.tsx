import BrandLogo from "@/components/BrandLogo";
import { Loader2, LogOut } from "lucide-react";
import { t } from "@/lib/i18n";

export default function AccountSwitchGate({
  message,
  buttonText,
  pending = false,
  error,
  onContinue,
}: {
  message: string;
  buttonText: string;
  pending?: boolean;
  error?: string;
  onContinue: () => void;
}) {
  return (
    <main className="login-shell">
      <section className="login-card account-switch-card">
        <div className="login-brand"><BrandLogo /></div>
        <span className="eyebrow mint">{t("BAC 2027 · YOUR STUDY SPACE")}</span>
        <h1>{t("Switch account")}</h1>
        <p>{message}</p>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="primary-button" type="button" onClick={onContinue} disabled={pending}>
          {pending ? <Loader2 className="spin" size={17} /> : <LogOut size={17} />}
          {pending ? t("Signing out…") : buttonText}
        </button>
      </section>
    </main>
  );
}
