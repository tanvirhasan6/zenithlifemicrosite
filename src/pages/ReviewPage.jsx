import { ShieldCheck } from "lucide-react";
import {
  PageActions,
  PageTitle,
} from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

export function ReviewPage({
  product,
  variant,
  kyc,
  nominee,
  onBack,
  onEditProduct,
  onContinue,
}) {
  return (
    <>
      <PageTitle
        eyebrow="Review"
        title="Review your application"
        description="Check the product and customer details before moving to payment."
      />
      <div className="review-card">
        <div className="review-header">
          <span>
            <ShieldCheck size={16} /> Product selected
          </span>
          <button
            className="text-button"
            onClick={onEditProduct}
          >
            Change product
          </button>
        </div>
        <div className="review-line">
          <span>Plan</span>
          <strong>{product.name}</strong>
        </div>
        <div className="review-line">
          <span>Premium</span>
          <strong>
            {formatTaka(variant.premium)} ·{" "}
            {variant.frequency}
          </strong>
        </div>
        {variant.benefits.map((benefit) => (
          <div className="review-line" key={benefit.label}>
            <span>{benefit.label}</span>
            <strong>{benefit.value}</strong>
          </div>
        ))}
        <div className="review-line">
          <span>Applicant</span>
          <strong>{kyc.name}</strong>
        </div>
        <div className="review-line">
          <span>Mobile</span>
          <strong>{kyc.mobile}</strong>
        </div>
        <div className="review-line">
          <span>Nominee</span>
          <strong>
            {nominee.name} ({nominee.share ?? 100}%) · {nominee.relationship}
          </strong>
        </div>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel="Review declarations"
      />
    </>
  );
}
