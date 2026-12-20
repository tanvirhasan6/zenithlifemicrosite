import { useLocale } from "../i18n/LocaleProvider";
import { ShieldCheck } from "lucide-react";

export function CustomerDashboard({ mobile, birthDate, policies, busy, error, onContinue, onEdit }) {
  const { t, n, name } = useLocale();
  return (
    <>
      <div className="page-title">
        <span>{t("Customer information")}</span>
        <h1>{t("Your purchased products")}</h1>
        <p>{t("Review your ZenithLife policies and facilities below.")}</p>
      </div>
      <div className="dashboard-identity">
        <span>{t("Mobile number")} <strong>{n(mobile)}</strong></span>
        <span>{t("Date of birth")} <strong>{n(birthDate)}</strong></span>
      </div>
      {policies.length ? (
        <div className="dashboard-policies">
          {policies.map(policy => (
            <article className="dashboard-policy" key={policy.policyNumber}>
              <div className="dashboard-policy-heading">
                <ShieldCheck size={22} aria-hidden="true" />
                <div>
                  <h2>{name(policy.name, policy.nameBn)}</h2>
                  <p>{t("Policy number")} <strong>{policy.policyNumber}</strong></p>
                </div>
              </div>
              <p className="dashboard-facilities-label">{t("Benefits and facilities")}</p>
              <ul>
                {policy.facilities.map(facility => (
                  <li key={facility.id}>{name(facility.name, facility.nameBn)}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <p className="info-note">{t("No purchased policies matched these details.")}</p>
      )}
      {error && <p className="field-error" role="alert">{t(error)}</p>}
      <div className="page-actions">
        <button type="button" className="button button-back" disabled={busy} onClick={onEdit}>
          {t("Edit customer details")}
        </button>
        <button type="button" className="button button-next" disabled={busy} onClick={onContinue}>
          {t(busy ? "Saving..." : "Continue to purchase")}
        </button>
      </div>
    </>
  );
}
