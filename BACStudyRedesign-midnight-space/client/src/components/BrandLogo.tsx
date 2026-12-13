import { t } from "@/lib/i18n";

export default function BrandLogo() {
  return (
    <span className="brand-logo-lockup" role="img" aria-label={t("NQraw")}>
      <img className="brand-logo brand-logo--light" src="/nqraw-brand-logo.png" alt="" aria-hidden="true" />
      <img className="brand-logo brand-logo--dark" src="/nqraw-brand-logo.png" alt="" aria-hidden="true" />
    </span>
  );
}
