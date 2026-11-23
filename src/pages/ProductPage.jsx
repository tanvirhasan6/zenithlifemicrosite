import { useState } from "react";
import {
  Check,
  HeartPulse,
  Shield,
  Sparkles,
} from "lucide-react";
import { products } from "../data/catalog";
import { PlanDetailsModal } from "../components/PlanDetailsModal";
import { formatTaka } from "../utils/purchase";
import {
  PageActions,
  PageTitle,
} from "../components/FlowChrome";

export function ProductPage({
  category,
  selectedProductId,
  selectedVariantId,
  onSelect,
  onBack,
  onContinue,
}) {
  const [detailsPlan, setDetailsPlan] = useState(null);
  const categoryProducts = products.filter(
    (product) => product.category === category,
  );
  const selectablePlans = categoryProducts.flatMap(
    (product) =>
      product.variants?.length > 1
        ? product.variants.map((variant) => ({
            product,
            variant,
          }))
        : [{ product, variant: product.variants?.[0] }],
  );

  return (
    <>
      <PageTitle
        eyebrow="Products"
        title={
          category === "life"
            ? "Choose a life plan"
            : "Choose a health plan"
        }
        description="Compare the premium and benefits. Each option is a separate plan."
      />
      <div className="product-list">
        {selectablePlans.map(({ product, variant }) => {
          const selected =
            selectedProductId === product.id &&
            selectedVariantId === variant?.id;
          const price = product.proposed
            ? product.id === "micro-term"
              ? "Tk 200–400 / month"
              : "Details to be confirmed"
            : `${formatTaka(variant.premium)} · ${variant.frequency}`;

          return (
            <article
              className={`product-card ${selected ? "selected" : ""} ${product.proposed ? "proposal" : ""}`}
              key={`${product.id}-${variant?.id || "proposed"}`}
            >
              <div className="product-card-heading">
                <span className="product-card-icon">
                  {product.category === "life" ? (
                    <Shield size={21} />
                  ) : (
                    <HeartPulse size={21} />
                  )}
                </span>
                <div>
                  <span className="product-kind">
                    {product.kind}
                  </span>
                  <h2>{product.name}</h2>
                </div>
              </div>
              <p className="product-description">
                {product.description}
              </p>
              <div className="product-premium">
                <span>
                  {variant?.frequency ||
                    "Indicative premium"}
                </span>
                <strong
                  className={
                    product.proposed ? "pending" : ""
                  }
                >
                  {price}
                </strong>
              </div>
              {variant ? (
                <div className="product-benefit-list">
                  {variant.benefits.map((benefit) => (
                    <div
                      className="product-benefit-chip"
                      key={benefit.label}
                    >
                      <span>{benefit.label}</span>
                      <strong>{benefit.value}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="product-proposal-note">
                  <Sparkles size={15} />
                  <span>{product.position}</span>
                </div>
              )}
              {variant && (
                <p className="product-position">
                  {product.position}
                </p>
              )}
              <div className="product-card-action">
                {product.proposed ? (
                  <span className="pending-label">
                    Proposed · details pending approval
                  </span>
                ) : (
                  <button
                    className={
                      selected
                        ? "select-plan selected"
                        : "select-plan"
                    }
                    onClick={() =>
                      onSelect(product.id, variant.id)
                    }
                  >
                    {selected ? (
                      <>
                        <Check size={15} /> Selected plan
                      </>
                    ) : (
                      "Select plan"
                    )}
                  </button>
                )}
                <button
                  className="view-details-button"
                  type="button"
                  onClick={() =>
                    setDetailsPlan({ product, variant })
                  }
                >
                  View details
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel="Continue to KYC"
        disabled={!selectedProductId}
      />
      {detailsPlan && (
        <PlanDetailsModal
          plan={detailsPlan}
          onClose={() => setDetailsPlan(null)}
          onSelect={onSelect}
        />
      )}
    </>
  );
}
