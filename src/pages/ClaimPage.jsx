import { useState } from "react";
import { FileUp, ShieldCheck } from "lucide-react";
import { asciiDigits, useLocale } from "../i18n/LocaleProvider";

function isSupportedDocument(file) {
  return (file.type.startsWith("image/") || file.type === "application/pdf") &&
    file.size > 0 && file.size <= 5 * 1024 * 1024;
}

export function ClaimPage({ policies, onCancel }) {
  const { t, n, name } = useLocale();
  const [policyNumber, setPolicyNumber] = useState("");
  const [facilityId, setFacilityId] = useState("");
  const [amount, setAmount] = useState("");
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const policy = policies.find(item => item.policyNumber === policyNumber);
  const facility = policy?.facilities.find(item => item.id === facilityId);

  function addDocuments(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (selected.some(file => !isSupportedDocument(file)) || documents.length + selected.length > 5) {
      setError("Choose up to five images or PDFs, each no larger than 5 MB.");
      return;
    }
    setDocuments(current => [...current, ...selected]);
    setError("");
  }

  function prepareClaim(event) {
    event.preventDefault();
    if (!policy || !facility || !/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 || !documents.length) {
      setError("Select a policy and facility, enter a valid amount, and add at least one document.");
      return;
    }
    setError("");
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <>
        <div className="page-title">
          <span>{t("Claim")}</span>
          <h1>{t("Claim prepared")}</h1>
          <p>{t("Your claim details are ready on this page. Claim submission is not connected yet.")}</p>
        </div>
        <div className="dashboard-policy">
          <h2>{name(policy.name, policy.nameBn)}</h2>
          <p>{t("Policy number")} {policyNumber}</p>
          <p>{name(facility.name, facility.nameBn)} · {n(amount)}</p>
          <p>{t("Documents")} {n(documents.length)}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="button button-back" onClick={onCancel}>{t("Back to dashboard")}</button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-title">
        <span>{t("Claim")}</span>
        <h1>{t("Submit a claim")}</h1>
        <p>{t("Choose the policy and facility you want to claim against.")}</p>
      </div>
      {!policies.length ? (
        <p className="info-note">{t("No purchased policies matched these details.")}</p>
      ) : (
        <form onSubmit={prepareClaim}>
          <fieldset className="claim-policy-options">
            <legend>{t("Choose a policy")}</legend>
            {policies.map(item => (
              <label className={`claim-policy-card ${policyNumber === item.policyNumber ? "selected" : ""}`} key={item.policyNumber}>
                <input
                  type="radio"
                  name="claim-policy"
                  value={item.policyNumber}
                  checked={policyNumber === item.policyNumber}
                  onChange={() => { setPolicyNumber(item.policyNumber); setFacilityId(""); setError(""); }}
                />
                <ShieldCheck size={20} aria-hidden="true" />
                <span>
                  <strong>{name(item.name, item.nameBn)}</strong>
                  <small>{t("Policy number")} {item.policyNumber}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="form-grid">
            <label className="form-field full-field">
              <span className="field-label">{t("Claim or facility")}</span>
              <span className="select-wrap">
                <select value={facilityId} disabled={!policy} onChange={event => setFacilityId(event.target.value)}>
                  <option value="">{t("Choose a facility")}</option>
                  {policy?.facilities.map(item => (
                    <option key={item.id} value={item.id}>{name(item.name, item.nameBn)}</option>
                  ))}
                </select>
              </span>
            </label>
            <label className="form-field full-field">
              <span className="field-label">{t("Claim amount")}</span>
              <input
                type="text"
                inputMode="decimal"
                value={n(amount)}
                onChange={event => {
                  const value = asciiDigits(event.target.value);
                  if (/^\d*(\.\d{0,2})?$/.test(value) && value.length <= 15) setAmount(value);
                }}
              />
            </label>
            <label className="form-field full-field">
              <span className="field-label">{t("Supporting documents")}</span>
              <span className="upload-control">
                <FileUp size={17} aria-hidden="true" />
                <span>{t("Choose images or PDFs · 5 MB each")}</span>
                <input type="file" accept="image/*,application/pdf" multiple onChange={addDocuments} />
              </span>
            </label>
          </div>
          {documents.length > 0 && (
            <ul className="claim-documents">
              {documents.map((file, index) => (
                <li key={`${file.name}-${file.lastModified}-${index}`}>
                  <span>{file.name}</span>
                  <button type="button" className="text-button" onClick={() => setDocuments(current => current.filter((_, i) => i !== index))}>
                    {t("Remove")}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error && <p className="field-error" role="alert">{t(error)}</p>}
          <div className="page-actions">
            <button type="button" className="button button-back" onClick={onCancel}>{t("Cancel")}</button>
            <button type="submit" className="button button-next">{t("Submit claim")}</button>
          </div>
        </form>
      )}
      {!policies.length && (
        <div className="page-actions">
          <button type="button" className="button button-back" onClick={onCancel}>{t("Back to dashboard")}</button>
        </div>
      )}
    </>
  );
}
