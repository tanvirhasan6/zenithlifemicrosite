import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { pageNames } from "../data/catalog";

export function Stepper({ currentPage }) {
  return (
    <div
      className="page-stepper"
      aria-label={`Purchase progress, step ${currentPage} of ${pageNames.length}`}
    >
      {pageNames.map((name, index) => {
        const page = index + 1;
        const complete = page < currentPage;
        const active = page === currentPage;

        return (
          <div
            className={`page-step ${active ? "active" : ""} ${complete ? "complete" : ""}`}
            key={name}
            title={name}
          >
            <span className="page-step-dot">
              {complete ? <Check size={12} /> : page}
            </span>
            <span className="page-step-name">{name}</span>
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
}) {
  return (
    <div className="page-actions">
      <button
        className="button button-back"
        onClick={onBack}
      >
        <ArrowLeft size={15} /> Back
      </button>
      <button
        className="button button-next"
        disabled={disabled}
        onClick={onContinue}
      >
        {continueLabel} <ArrowRight size={15} />
      </button>
    </div>
  );
}
