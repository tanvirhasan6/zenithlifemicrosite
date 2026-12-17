import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
} from "lucide-react";
import { paymentMethods } from "../data/catalog";
import { PageTitle } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

export function PaymentPage({
  product,
  variant,
  partner,
  kyc,
  invoice,
  proposalNumber = "",
  paymentMethod,
  onPaymentMethod,
  onBack,
  onPay,
}) {
  const currentParty = paymentMethods.find(
    (method) => method.id === partner,
  );
  const partyName =
    currentParty?.name || "payment provider";
  const availableMethods =
    partner === "direct"
      ? paymentMethods
      : paymentMethods.filter(
          (method) => method.id === partner,
        );

  return (
    <>
      {partner === "direct" && (
        <PageTitle
          eyebrow="Payment"
          title="Choose how to pay"
          description="Select a payment option to continue to secure checkout."
        />
      )}
      {partner !== "direct" && (
        <div className="partner-payment-method">
          <span className="partner-payment-mark">
            {partyName.slice(0, 1)}
          </span>
          <span>
            <strong>{partyName}</strong>
            <small>Selected payment channel</small>
          </span>
          <Check size={20} />
        </div>
      )}
      {partner === "direct" && (
        <div className="payment-list">
          {availableMethods.map((method) => (
            <button
              className={`payment-card ${paymentMethod === method.id ? "selected" : ""}`}
              key={method.id}
              onClick={() => onPaymentMethod(method.id)}
            >
              <span className="radio-mark">
                {paymentMethod === method.id && <i />}
              </span>
              <span>
                <strong>{method.name}</strong>
                <small>{method.note}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="invoice-card">
        <div className="invoice-header">
          <span>
            <strong>Payment invoice</strong>
            <small>{invoice?.number}</small>
          </span>
          <b>{invoice?.status || "Pending payment"}</b>
        </div>
        <div className="review-line">
          <span>Issued</span>
          <strong>
            {invoice?.createdAt
              ? new Date(invoice.createdAt).toLocaleString()
              : "Just now"}
          </strong>
        </div>
        <div className="review-line">
          <span>Plan</span>
          <strong>{product.name}</strong>
        </div>
        {proposalNumber && (
          <div className="review-line">
            <span>Proposal number</span>
            <strong>{proposalNumber}</strong>
          </div>
        )}
        <div className="review-line">
          <span>Applicant</span>
          <strong>{kyc.name}</strong>
        </div>
        <div className="review-line">
          <span>Payment channel</span>
          <strong>
            {partner === "direct"
              ? paymentMethods.find(
                  (method) => method.id === paymentMethod,
                )?.name || "Upay"
              : partyName}
          </strong>
        </div>
        <div className="review-line">
          <span>Contribution</span>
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
        <div className="invoice-total">
          <span>Amount due</span>
          <strong>
            {formatTaka(variant.premium)} ·{" "}
            {variant.frequency}
          </strong>
        </div>
      </div>
      <div className="info-note">
        <ShieldCheck size={15} />
        <span>
          Demo only. No PIN, OTP, payment credential, or
          real money is used.
        </span>
      </div>
      <div className="page-actions">
        <button
          className="button button-back"
          onClick={onBack}
        >
          <ArrowLeft size={15} /> Back to review
        </button>
        <button
          className="button button-next"
          onClick={onPay}
        >
          {partner === "direct"
            ? `Pay ${formatTaka(variant.premium)} · demo`
            : `Pay with ${partyName} · demo`}{" "}
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}
