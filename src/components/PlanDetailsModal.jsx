import { useEffect } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { formatTaka } from "../utils/purchase";

export function PlanDetailsModal({
  plan,
  onClose,
  onSelect,
}) {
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
    ? `${formatTaka(variant.premium)} · ${variant.frequency}`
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
            <span className="plan-modal-kicker">
              Plan details · Demo
            </span>
            <h2 id="plan-modal-title">{product.name}</h2>
            <p>{product.kind}</p>
          </div>
          <button
            className="plan-modal-close"
            type="button"
            aria-label="Close plan details"
            onClick={onClose}
            autoFocus
          >
            <X size={20} />
          </button>
        </header>

        <div className="plan-modal-content">
          <div className="plan-modal-premium">
            <span>Indicative contribution</span>
            <strong>{price}</strong>
          </div>
          <section className="plan-modal-section">
            <h3>About this plan</h3>
            <p>{product.description}</p>
          </section>
          <section className="plan-modal-section">
            <h3>Benefits and facilities</h3>
            {variant ? (
              <div className="plan-modal-benefits">
                {variant.benefits.map((benefit) => (
                  <div
                    className="plan-modal-benefit"
                    key={benefit.label}
                  >
                    <span>
                      <ShieldCheck size={16} />{" "}
                      {benefit.label}
                    </span>
                    <strong>{benefit.value}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="plan-modal-pending">
                <span>
                  Final covered benefits, eligibility, and
                  terms are pending approval.
                </span>
              </div>
            )}
          </section>
          <section className="plan-modal-section">
            <h3>Who it is designed for</h3>
            <p>{product.position}</p>
          </section>
          <p className="plan-modal-note">
            Demo details only. Final benefits and conditions
            depend on approved policy terms.
          </p>
        </div>

        <footer className="plan-modal-footer">
          <button
            className="button button-back"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
          {variant && (
            <button
              className="button button-next"
              type="button"
              onClick={() => {
                onSelect(product.id, variant.id);
                onClose();
              }}
            >
              <Check size={16} /> Select this plan
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
