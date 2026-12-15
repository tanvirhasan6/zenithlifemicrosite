
import { Check, Shield } from "lucide-react";
import { PageTitle, PageActions } from "../components/FlowChrome";
import { formatTaka } from "../utils/purchase";

export function TypePage({
  products = [],
  loading,
  error,
  selectedProductId,
  selectedFaceValue,
  onSelect,
  onBack,
  onContinue,
}) {
  return (
    <>
      <PageTitle
        eyebrow="Available products"
        title="Choose your insurance plan"
        description="Select your preferred sum assured to configure your plan."
      />

      {loading && <p>Loading available insurance products...</p>}

      {error && (
        <p className="field-error" role="alert">{error}</p>
      )}

      {!loading && !error && products.length === 0 && (
        <p>No insurance products are currently available for your age.</p>
      )}

      <div className="product-list catalogue-product-list">
        {products.map((product) => {
          const firstTerm = product.terms?.[0];
          const faceValues = firstTerm?.faceValues || [];
          const selected = selectedProductId === product.productId;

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
                  <span className="product-kind">Insurance product</span>
                  <h2>{product.name}</h2>
                  {product.nameBn && <p>{product.nameBn}</p>}
                </div>
              </div>

              <p className="product-description">
                Eligible age: {product.eligibility.minAge}–{product.eligibility.maxAge} years
              </p>

              <p className="field-label">Choose sum assured</p>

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
                      {formatTaka(item.faceValue)}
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
        continueLabel="Configure plan"
        disabled={
          !selectedProductId ||
          selectedFaceValue === null ||
          selectedFaceValue === undefined ||
          loading
        }
      />
    </>
  );
}
