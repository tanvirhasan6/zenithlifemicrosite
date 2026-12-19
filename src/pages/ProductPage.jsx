import { useLocale } from "../i18n/LocaleProvider";

import { Check } from "lucide-react";
import { PageTitle, PageActions } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

function calculateBenefitPremium(benefit, faceValue) {
  const rate = Number(benefit.premiumRate);
  const amount = Number(faceValue);

  if (!Number.isFinite(rate) || !Number.isFinite(amount)) return 0;

  return Math.round(rate * (amount / 1000) * 100) / 100;
}

export function ProductPage({
  product,
  options,
  onChange,
  onBack,
  onContinue,
}) {
  const { t, n, name } = useLocale();
  const terms = product?.terms || [];

  const selectedTerm = terms.find(
    (item) => Number(item.term) === Number(options.term),
  ) || terms[0];

  const faceValues = selectedTerm?.faceValues || [];

  const selectedFaceValue = faceValues.find(
    (item) => Number(item.faceValue) === Number(options.faceValue),
  ) || faceValues[0];

  const paymentModes = selectedFaceValue?.paymentModes || [];

  const selectedMode = paymentModes.find(
    (item) => String(item.modeCode) === String(options.modeCode),
  ) || paymentModes[0];

  const benefits = selectedMode?.benefits || [];
  const selectedBenefitIds = options.selectedBenefitIds || [];

  const mandatoryBenefits = benefits.filter(
    (benefit) => benefit.isMandatory,
  );

  const allMandatorySelected = mandatoryBenefits.every(
    (benefit) =>
      selectedBenefitIds.some(
        (id) => String(id) === String(benefit.benefitId),
      ),
  );

  const selectedBenefits = benefits.filter((benefit) =>
    selectedBenefitIds.some(
      (id) => String(id) === String(benefit.benefitId),
    ),
  );

  const instalmentPremium = selectedBenefits.reduce(
    (total, benefit) =>
      total + calculateBenefitPremium(benefit, selectedFaceValue?.faceValue),
    0,
  );

  const instalmentsPerYear = Number(
    selectedMode?.instalmentsPerYear || 1,
  );


  if (!product || !selectedTerm || !selectedFaceValue || !selectedMode) {
    return (
      <p role="alert">{t("Please select a valid product and Coverage first.")}</p>
    );
  }

  function changePaymentMode(modeCode) {
    const nextMode = paymentModes.find(
      (item) => String(item.modeCode) === String(modeCode),
    );

    if (!nextMode) return;

    onChange({
      ...options,
      modeCode: String(modeCode),
      selectedBenefitIds: nextMode.benefits.filter((benefit) => benefit.isMandatory || selectedBenefits.some((selected) => String(selected.benefitId) === String(benefit.benefitId) || selected.name?.trim().toLowerCase() === benefit.name?.trim().toLowerCase())).map((benefit) => benefit.benefitId),
    });
  }

  function toggleBenefit(benefit) {
    if (benefit.isMandatory) return;

    const alreadySelected = selectedBenefitIds.some(
      (id) => String(id) === String(benefit.benefitId),
    );

    const nextIds = alreadySelected
      ? selectedBenefitIds.filter(
        (id) => String(id) !== String(benefit.benefitId),
      )
      : [...selectedBenefitIds, benefit.benefitId];

    onChange({
      ...options,
      selectedBenefitIds: nextIds,
    });
  }

  const canContinue = allMandatorySelected;

  return (
    <>
      <PageTitle
        eyebrow={t("Planning")}
        title={name(product.name, product.nameBn)}
        description={t("Review your policy details, choose a payment frequency and select your benefits.")}
      />

      <section className="plan-facts" aria-label={t("Selected policy details")}>
        <p>{t("Policy term: ")}<strong>{n(selectedTerm.term)}{t(Number(selectedTerm.term) === 1 ? " year" : " years")}</strong></p>
        <p>{t("Coverage: ")}<strong>{n(formatTaka(selectedFaceValue.faceValue))}</strong></p>
      </section>

      <section className="frequency-section">
        <h2>{t("Premium payment frequency")}</h2>
        <div className="frequency-options">
          {paymentModes.map((mode) => {
            const active =
              String(selectedMode.modeCode) === String(mode.modeCode);

            return (
              <button
                key={mode.modeCode}
                type="button"
                className={`frequency-button ${active ? "selected" : ""}`}
                aria-pressed={active}
                onClick={() => changePaymentMode(mode.modeCode)}
                style={{
                  backgroundColor: active ? "#0A702D" : "#eff6f0",
                  color: active ? "#ffffff" : "#075522",
                  borderColor: "#0A702D",
                }}
              >
                {t(mode.modeName)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="benefits-section">
        <div className="page-title">
          <span>{t("Coverage benefits")}</span>
          <h2>{t("Select your benefits")}</h2>
          <p>{t("Mandatory benefits are included automatically. Optional benefits can be added or removed.")}</p>
        </div>

        <div className="benefit-rows">
          {benefits.map((benefit) => {
            const checked = selectedBenefitIds.some(
              (id) => String(id) === String(benefit.benefitId),
            );

            const premium = calculateBenefitPremium(
              benefit,
              selectedFaceValue.faceValue,
            );

            return (
              <label
                className={`benefit-row ${checked ? "selected" : ""}`}
                key={benefit.benefitId}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={benefit.isMandatory}
                  onChange={() => toggleBenefit(benefit)}
                />

                <span className="benefit-row-name">
                  <strong>{name(benefit.name, benefit.nameBn)}</strong>
                  {/* <small>
                    {benefit.isMandatory ? "Mandatory benefit" : "Optional benefit"}
                  </small> */}
                </span>

                <span className="benefit-row-premium">
                  <strong>{n(formatTaka(premium))}</strong>
                  <small>{t("Per instalment")}</small>
                </span>

                {benefit.isMandatory && <Check size={17} />}
              </label>
            );
          })}
        </div>
      </section>

      <section className="product-card premium-summary">
        <h2>{t("Premium summary")}</h2>

        <div className="product-premium">
          <span>{t(selectedMode.modeName)}{t(" premium")}</span>
          <strong>{n(formatTaka(instalmentPremium))}</strong>
        </div>

        <p className="product-description">
          {n(instalmentsPerYear)}{t(" instalments per year")}</p>
      </section>

      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel={t("Continue to KYC")}
        disabled={!canContinue}
      />
    </>
  );
}
