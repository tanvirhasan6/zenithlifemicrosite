import { useLocale } from "../i18n/LocaleProvider";
import { ShieldCheck } from "lucide-react";

export function ImportantDisclaimer() {
  const { t } = useLocale();
  return (
    <aside
      className="disclaimer-notice"
      aria-label={t("Important insurance information")}
    >
      <ShieldCheck size={21} />
      <div>
        <strong>{t("Important insurance information")}</strong>
        <p>{t("Product information and premiums shown are indicative. Coverage is subject to the insurer’s approved policy wording, eligibility, exclusions, underwriting, and the final policy schedule. Please read the complete terms before purchase. This demo does not collect payment or issue insurance cover.")}</p>
      </div>
    </aside>
  );
}
