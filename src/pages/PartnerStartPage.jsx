import { useLocale } from "../i18n/LocaleProvider";
import { ArrowRight } from "lucide-react";
import { landingParties } from "../data/catalog";

export function PartnerStartPage({
  onChoose,
  loadingParty,
  error,
}) {
  const { t } = useLocale();
  return (
    <section className="partner-start">
      <span className="partner-start-kicker">{t("Temporary demo launcher")}</span>

      <h1>{t("Where did you come from?")}</h1>

      <p>{t("Choose a sample entry point to preview the matching payment options.")}</p>

      <div className="partner-grid">
        {landingParties.map((party) => (
          <button
            className="partner-card"
            key={party.id}
            type="button"
            disabled={Boolean(loadingParty)}
            onClick={() => onChoose(party.id)}
          >
            <span className="partner-mark">
              {party.name.slice(0, 1)}
            </span>

            <span>
              {loadingParty === party.id
                ? t("Verifying...")
                : party.name}
            </span>

            <ArrowRight size={17} />
          </button>
        ))}
      </div>

      {error && (
        <p className="partner-start-error" role="alert">
          {error}
        </p>
      )}

      <p className="partner-start-note">{t("This test page can be switched off with SHOW_PARTNER_LAUNCHER in App.jsx when partner links are ready.")}</p>
    </section>
  );
}
