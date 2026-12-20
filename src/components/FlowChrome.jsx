import { useLocale } from "../i18n/LocaleProvider";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { pageNames } from "../data/catalog";

export function Stepper({ currentPage }) {
  const { t, n } = useLocale();
  return (
    <div
      className="page-stepper"
      aria-label={`${t("Purchase progress, step")} ${n(currentPage)} ${t("of")} ${n(pageNames.length)}`}
    >
      {pageNames.map((name, index) => {
        const page = index + 1;
        const complete = page < currentPage;
        const active = page === currentPage;

        return (
          <div
            className={`page-step ${active ? "active" : ""} ${complete ? "complete" : ""}`}
            key={name}
            title={t(name)}
          >
            <span className="page-step-dot">
              {complete ? <Check size={12} /> : n(page)}
            </span>
            <span className="page-step-name">{t(name)}</span>
            {page < pageNames.length && <i />}
          </div>
        );
      })}
    </div>
  );
}

export function PageTitle({ eyebrow, title, description }) {
  return (
    <div className="page-title">
      <span>{eyebrow}</span>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

export function PageActions({
  onBack,
  onContinue,
  continueLabel = "Continue",
  disabled = false,
  hideContinue = false,
}) {
  const { t } = useLocale();
  return (
    <div className="page-actions">
      <button
        type="button"
        className="button button-back"
        onClick={onBack}
      >
        <ArrowLeft size={15} />{t(" Back")}</button>
      {!hideContinue && <button
        type="button"
        className="button button-next"
        disabled={disabled}
        onClick={onContinue}
      >
        {t(continueLabel)} <ArrowRight size={15} />
      </button>}
    </div>
  );
}
