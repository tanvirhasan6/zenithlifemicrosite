
import { useLocale } from "../i18n/LocaleProvider";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { PageTitle } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

export function PaymentPage({
  product,
  variant,
  kyc,
  invoice,
  proposalNumber = "",
  issuingPolicy,
  policyIssueError,
  onBack,
  onPay,
}) {
  const { t, n, name, lang } = useLocale();

  return (
    <>
      <PageTitle
        eyebrow={t("Payment")}
        title={t("Payment")}
        description={t("Review your payment invoice before issuing your policy.")}
      />

      <div className="invoice-card">
        <div className="invoice-header">
          <span>
            <strong>{t("Payment invoice")}</strong>
            <small>{invoice?.number && n(invoice.number)}</small>
          </span>
          <b>{t(invoice?.status || "Pending payment")}</b>
        </div>

        <div className="review-line">
          <span>{t("Issued")}</span>
          <strong>
            {invoice?.createdAt
              ? new Date(invoice.createdAt).toLocaleString(
                lang === "bn" ? "bn-BD" : "en-BD"
              )
              : t("Just now")}
          </strong>
        </div>

        <div className="review-line">
          <span>{t("Plan")}</span>
          <strong>{name(product.name, product.nameBn)}</strong>
        </div>

        {proposalNumber && (
          <div className="review-line">
            <span>{t("Proposal number")}</span>
            <strong>{n(proposalNumber)}</strong>
          </div>
        )}

        <div className="review-line">
          <span>{t("Applicant")}</span>
          <strong>{kyc.name}</strong>
        </div>

        <div className="review-line">
          <span>{t("Contribution")}</span>
          <strong>
            {n(formatTaka(variant.premium))} ·{" "}
            {t(variant.frequency)}
          </strong>
        </div>

        {variant.benefits.map((benefit) => (
          <div className="review-line" key={benefit.label}>
            <span>{name(benefit.label, benefit.labelBn)}</span>
            <strong>{n(benefit.value)}</strong>
          </div>
        ))}

        <div className="invoice-total">
          <span>{t("Amount due")}</span>
          <strong>
            {n(formatTaka(variant.premium))} ·{" "}
            {t(variant.frequency)}
          </strong>
        </div>
      </div>

      <div className="info-note">
        <ShieldCheck size={15} />
        <span>
          {t("Issuing a policy does not verify a payment. Confirm payment through your approved process first.")}
        </span>
      </div>

      {policyIssueError && (
        <p className="field-error" role="alert">
          {t(policyIssueError)}
        </p>
      )}

      <div className="page-actions">
        <button
          className="button button-back"
          disabled={issuingPolicy}
          onClick={onBack}
        >
          <ArrowLeft size={15} />
          {t(" Back to review")}
        </button>

        <button
          className="button button-next"
          disabled={issuingPolicy}
          onClick={onPay}
        >
          {t(issuingPolicy ? "Issuing policy..." : "Issue policy")}{" "}
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}
