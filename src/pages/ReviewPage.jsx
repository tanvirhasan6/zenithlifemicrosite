import { useLocale } from "../i18n/LocaleProvider";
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
  const { t, n, name } = useLocale();
  return (
    <>
      <PageTitle
        eyebrow={t("Review")}
        title={t("Review your application")}
        description={t("Check the product and customer details before moving to payment.")}
      />
      <div className="review-card">
        <div className="review-header">
          <span>
            <ShieldCheck size={16} />{t(" Product selected")}</span>
          <button
            className="text-button"
            onClick={onEditProduct}
          >{t("Change product")}</button>
        </div>
        <div className="review-line">
          <span>{t("Plan")}</span>
          <strong>{name(product.name, product.nameBn)}</strong>
        </div>
        <div className="review-line">
          <span>{t("Premium")}</span>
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
        <div className="review-line">
          <span>{t("Applicant")}</span>
          <strong>{kyc.name}</strong>
        </div>
        <div className="review-line">
          <span>{t("Mobile")}</span>
          <strong>{n(kyc.mobile)}</strong>
        </div>
        <div className="review-line">
          <span>{t("Nominee")}</span>
          <strong>
            {nominee.name} ({n(nominee.share ?? 100)}%) · {t(nominee.relationship)}
          </strong>
        </div>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel={t("Review declarations")}
      />
    </>
  );
}
