import {
  ArrowRight,
  Check,
  ShieldCheck,
} from "lucide-react";
import { paymentMethods } from "../data/catalog";
import { formatTaka } from "../utils/purchase";

export function ConfirmationPage({
  product,
  variant,
  kyc,
  paymentMethod,
  invoice,
  policyNumber,
  documentUrl,
  onRestart,
}) {
  const methodName =
    paymentMethods.find(
      (method) => method.id === paymentMethod,
    )?.name || "Upay";

  return (
    <div className="confirmation-page">
      <span className="success-icon">
        <Check size={26} />
      </span>
      <span className="confirmation-kicker">
        Journey complete
      </span>
      <h1>Application journey completed</h1>
      <p>
        Demo payment completed. This sample policy number
        and e-document are for preview only; no real policy
        was issued.
      </p>
      <div className="policy-card">
        <div className="policy-card-heading">
          <ShieldCheck size={18} />
          <span>ZENITH LIFE · SAMPLE POLICY</span>
        </div>
        <div className="review-line">
          <span>Demo invoice no.</span>
          <strong>{invoice?.number}</strong>
        </div>
        <div className="review-line">
          <span>Demo policy no.</span>
          <strong>{policyNumber}</strong>
        </div>
        <div className="review-line">
          <span>Product</span>
          <strong>{product.name}</strong>
        </div>
        <div className="review-line">
          <span>Premium</span>
          <strong>
            {formatTaka(variant.premium)} ·{" "}
            {variant.frequency}
          </strong>
        </div>
        <div className="review-line">
          <span>Payment channel</span>
          <strong>{methodName}</strong>
        </div>
        <div className="review-line">
          <span>Applicant</span>
          <strong>{kyc.name}</strong>
        </div>
      </div>
      <a
        className="button button-next document-download"
        href={documentUrl}
        download={`${policyNumber}.pdf`}
      >
        Download e-document <ArrowRight size={15} />
      </a>
      <div className="info-note">
        <Check size={15} />
        <span>
          On launch, payment status and policy documents
          should be sent by SMS and email.
        </span>
      </div>
      <button
        className="button button-next"
        onClick={onRestart}
      >
        Return to cover types <ArrowRight size={15} />
      </button>
    </div>
  );
}
