import { useLocale } from "../i18n/LocaleProvider";
import { useEffect } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { formatTaka } from "../utils/purchase";

export function PlanDetailsModal({
  plan,
  onClose,
  onSelect,
}) {
  const { t, n, name } = useLocale();
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const { product, variant } = plan;
  const price = variant
    ? `${n(formatTaka(variant.premium))} · ${t(variant.frequency)}`
    : product.id === "micro-term"
      ? "Tk 200–400 / month · proposed"
      : "Premium to be confirmed";

  return (
    <div
      className="plan-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="plan-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-modal-title"
      >
        <header className="plan-modal-header">
          <div>
            <span className="plan-modal-kicker">{t("Plan details · Demo")}</span>
            <h2 id="plan-modal-title">{name(product.name, product.nameBn)}</h2>
            <p>{t(product.kind)}</p>
          </div>
          <button
            className="plan-modal-close"
            type="button"
            aria-label={t("Close plan details")}
            onClick={onClose}
            autoFocus
          >
            <X size={20} />
          </button>
        </header>

        <div className="plan-modal-content">
          <div className="plan-modal-premium">
            <span>{t("Indicative contribution")}</span>
            <strong>{price}</strong>
          </div>
          <section className="plan-modal-section">
            <h3>{t("About this plan")}</h3>
            <p>{t(product.description)}</p>
          </section>
          <section className="plan-modal-section">
            <h3>{t("Benefits and facilities")}</h3>
            {variant ? (
              <div className="plan-modal-benefits">
                {variant.benefits.map((benefit) => (
                  <div
                    className="plan-modal-benefit"
                    key={benefit.label}
                  >
                    <span>
                      <ShieldCheck size={16} />{" "}
                      {benefit.labelBn && name(benefit.label, benefit.labelBn) !== benefit.label
                        ? benefit.labelBn
                        : t(benefit.label)}
                    </span>
                    <strong>{n(benefit.value)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="plan-modal-pending">
                <span>{t("Final covered benefits, eligibility, and terms are pending approval.")}</span>
              </div>
            )}
          </section>
          <section className="plan-modal-section">
            <h3>{t("Who it is designed for")}</h3>
            <p>{t(product.position)}</p>
          </section>
          <p className="plan-modal-note">{t("Demo details only. Final benefits and conditions depend on approved policy terms.")}</p>
        </div>

        <footer className="plan-modal-footer">
          <button
            className="button button-back"
            type="button"
            onClick={onClose}
          >{t("Close")}</button>
          {variant && (
            <button
              className="button button-next"
              type="button"
              onClick={() => {
                onSelect(product.id, variant.id);
                onClose();
              }}
            >
              <Check size={16} />{t(" Select this plan")}</button>
          )}
        </footer>
      </section>
    </div>
  );
}
