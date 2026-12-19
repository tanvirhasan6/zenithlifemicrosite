import { useLocale } from "../i18n/LocaleProvider";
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
  const { t, n, name, lang } = useLocale();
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
          eyebrow={t("Payment")}
          title={t("Choose how to pay")}
          description={t("Select a payment option to continue to secure checkout.")}
        />
      )}
      {partner !== "direct" && (
        <div className="partner-payment-method">
          <span className="partner-payment-mark">
            {partyName.slice(0, 1)}
          </span>
          <span>
            <strong>{partyName}</strong>
            <small>{t("Selected payment channel")}</small>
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
                <strong>{t(method.name)}</strong>
                <small>{t(method.note)}</small>
              </span>
            </button>
          ))}
        </div>
      )}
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
              ? new Date(invoice.createdAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-BD")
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
          <span>{t("Payment channel")}</span>
          <strong>
            {partner === "direct"
              ? paymentMethods.find(
                  (method) => method.id === paymentMethod,
                )?.name || "Upay"
              : partyName}
          </strong>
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
        <span>{t("Demo only. No PIN, OTP, payment credential, or real money is used.")}</span>
      </div>
      <div className="page-actions">
        <button
          className="button button-back"
          onClick={onBack}
        >
          <ArrowLeft size={15} />{t(" Back to review")}</button>
        <button
          className="button button-next"
          onClick={onPay}
        >
          {partner === "direct"
            ? `${t("Pay")} ${n(formatTaka(variant.premium))} · ${t("demo")}`
            : `${t("Pay with")} ${partyName} · ${t("demo")}`}{" "}
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}
