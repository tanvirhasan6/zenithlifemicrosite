import { useLocale } from "../i18n/LocaleProvider";

import { Check, Shield } from "lucide-react";
import { PageTitle, PageActions } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";
import { findSelectableTerm, isSelectableCoverage } from "../utils/planSelection";

export function TypePage({
  products = [],
  loading,
  error,
  selectedProductId,
  selectedFaceValue,
  onSelect,
  onBack,
  onContinue,
  canContinue,
  onRetry,
}) {
  const { t, n, name } = useLocale();
  const availableProducts = products.filter(findSelectableTerm);
  const unavailable = !loading && (Boolean(error) || availableProducts.length === 0);
  return (
    <>
      <PageTitle
        eyebrow={t("Available products")}
        title={t("Choose your insurance plan")}
        description={t("Select your preferred Coverage to configure your plan.")}
      />

      {loading && <p>{t("Loading available insurance products...")}</p>}

      {error && (
        <p className="field-error" role="alert">{t(error)}</p>
      )}

      {unavailable && !error && (
        <p role="alert">{t("No insurance products with valid coverage are available.")}</p>
      )}
      {unavailable && onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          {t("Try again")}
        </button>
      )}

      <div className="product-list catalogue-product-list">
        {!unavailable && availableProducts.map((product) => {
          const firstTerm = findSelectableTerm(product);
          const faceValues = firstTerm.faceValues.filter(isSelectableCoverage);
          const selected = String(selectedProductId) === String(product.productId);

          return (
            <article
              key={product.productId}
              className={`product-card ${selected ? "selected" : ""}`}
            >
              <div className="product-card-heading">
                <span className="product-card-icon">
                  <Shield size={21} />
                </span>
                <div>
                  <span className="product-kind">{t("Insurance product")}</span>
                  <h2>{name(product.name, product.nameBn)}</h2>
                </div>
              </div>

              <p className="product-description">{t("Eligible age: ")}{n(product.eligibility.minAge)}–{n(product.eligibility.maxAge)}{t(" years")}</p>

              <p className="field-label">{t("Choose Coverage")}</p>

              <div className="sum-assured-options">
                {faceValues.map((item) => {
                  const active =
                    selected &&
                    Number(selectedFaceValue) === Number(item.faceValue);

                  return (
                    <button
                      key={item.faceValue}
                      type="button"
                      className={`sum-assured-button ${active ? "selected" : ""}`}
                      aria-pressed={active}
                      onClick={() =>
                        onSelect(
                          product.productId,
                          firstTerm.term,
                          item.faceValue,
                        )
                      }
                    >
                      {active && <Check size={15} />}
                      {n(formatTaka(item.faceValue))}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      <PageActions
        onBack={onBack}
        onContinue={onContinue}
        continueLabel={t("Configure plan")}
        hideContinue={unavailable}
        disabled={loading || !canContinue}
      />
    </>
  );
}
