
import { Check } from "lucide-react";
import { PageTitle, PageActions } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

const frequencyColors = {
  "1": { background: "#2563eb", light: "#eff6ff" },
  "2": { background: "#7c3aed", light: "#f5f3ff" },
  "3": { background: "#0891b2", light: "#ecfeff" },
  "4": { background: "#059669", light: "#ecfdf5" },
  "6": { background: "#d97706", light: "#fffbeb" },
  "7": { background: "#e11d48", light: "#fff1f2" },
};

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

  const annualPremium =
    Math.round(instalmentPremium * instalmentsPerYear * 100) / 100;

  if (!product || !selectedTerm || !selectedFaceValue || !selectedMode) {
    return (
      <p role="alert">
        Please select a valid product and sum assured first.
      </p>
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
      selectedBenefitIds: nextMode.benefits
        .filter((benefit) => benefit.isMandatory)
        .map((benefit) => benefit.benefitId),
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
        eyebrow="Plan configuration"
        title={product.name}
        description="Review your policy details, choose a payment frequency and select your benefits."
      />

      <section className="product-card plan-summary">
        <div className="product-premium">
          <span>Policy term</span>
          <strong>
            {selectedTerm.term} year{Number(selectedTerm.term) === 1 ? "" : "s"}
          </strong>
        </div>

        <div className="product-premium">
          <span>Sum assured</span>
          <strong>{formatTaka(selectedFaceValue.faceValue)}</strong>
        </div>
      </section>

      <section className="frequency-section">
        <h2>Premium payment frequency</h2>
        <div className="frequency-options">
          {paymentModes.map((mode) => {
            const colors = frequencyColors[String(mode.modeCode)] || {
              background: "#475569",
              light: "#f1f5f9",
            };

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
                  backgroundColor: active ? colors.background : colors.light,
                  color: active ? "#ffffff" : colors.background,
                  borderColor: colors.background,
                }}
              >
                {mode.modeName}
              </button>
            );
          })}
        </div>
      </section>

      <section className="benefits-section">
        <div className="page-title">
          <span>Coverage benefits</span>
          <h2>Select your benefits</h2>
          <p>
            Mandatory benefits are included automatically.
            Optional benefits can be added or removed.
          </p>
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
                  <strong>{benefit.name}</strong>
                  {benefit.nameBn && <small>{benefit.nameBn}</small>}
                  {/* <small>
                    {benefit.isMandatory ? "Mandatory benefit" : "Optional benefit"}
                  </small> */}
                </span>

                <span className="benefit-row-premium">
                  <strong>{formatTaka(premium)}</strong>
                  <small>Per instalment</small>
                </span>

                {benefit.isMandatory && <Check size={17} />}
              </label>
            );
          })}
        </div>
      </section>

      <section className="product-card premium-summary">
        <h2>Premium summary</h2>

        <div className="product-premium">
          <span>{selectedMode.modeName} premium</span>
          <strong>{formatTaka(instalmentPremium)}</strong>
        </div>

        <div className="product-premium">
          <span>Annual premium</span>
          <strong>{formatTaka(annualPremium)}</strong>
        </div>

        <p className="product-description">
          {instalmentsPerYear} instalments per year
        </p>
      </section>

      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel="Continue to KYC"
        disabled={!canContinue}
      />
    </>
  );
}
