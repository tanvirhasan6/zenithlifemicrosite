import { useLocale } from "../i18n/LocaleProvider";
import { declarationsBn } from "../i18n/declarationsBn";
import { useState } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { PageTitle } from "../components/FlowChrome";

const declarations = [
  {
    title: "Good health",
    text: "I declare that the health and medical information I have provided is true, complete, and accurate to the best of my knowledge. I have disclosed any illness, injury, symptom, medical advice, consultation, investigation, hospital admission, treatment, or medicine relevant to the questions asked. I have not knowingly hidden a fact that could affect the insurer’s assessment of this application. I understand that the insurer may request medical records, further information, or an examination before making a decision. Any cover offered and any claim remain subject to the final policy wording, exclusions, waiting periods, and applicable law.",
  },
  {
    title: "Mental health and capacity",
    text: "I confirm that I have answered the questions about mental and emotional health truthfully, including any relevant diagnosis, professional consultation, treatment, medication, hospital stay, or advice. I have not intentionally withheld information requested in this application. I understand that these details may be considered as part of the insurer’s underwriting assessment under the applicable policy terms. If I am completing this application for another person, I confirm that I am authorised to provide the information and that the applicant has been informed and has agreed where required by law.",
  },
  {
    title: "Genuine information and documents",
    text: "I declare that the identity, age, contact, nominee, occupation, and other details I have supplied are genuine and relate to the correct people. I have not altered, forged, fabricated, or knowingly submitted a false document, signature, answer, or supporting record. I understand that a material misstatement, omission, forged document, or deliberate attempt to obtain cover improperly may result in the application being declined or the policy or claim being dealt with under its terms and applicable law. I will promptly notify the insurer if an important answer changes before this application is accepted.",
  },
];

export function ConsentPage({ onBack, onContinue }) {
  const { t, lang } = useLocale();
  const [accepted, setAccepted] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function acceptAndContinue() {
    if (!accepted) {
      setAttempted(true);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onContinue();
    } catch (saveError) {
      setError(saveError.message || "We could not verify and save your proposal. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow={t("Declarations")}
        title={t("Your declarations and consent")}
        description={t("Read these declarations carefully before confirming your application.")}
      />
      <div className="declaration-list">
        {declarations.map((declaration, index) => (
          <section className="declaration-item" key={declaration.title}>
            <h2>{lang === "bn" ? declarationsBn[index].title : declaration.title}</h2>
            <p>{lang === "bn" ? declarationsBn[index].text : declaration.text}</p>
          </section>
        ))}
      </div>
      <label className={`consent-check ${attempted && !accepted ? "field-invalid" : ""}`}>
        <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} disabled={saving} />
        <span>{t("I have read and agree to all three declarations above. ")}<b className="required-star">*</b></span>
      </label>
      {attempted && !accepted && <p className="field-error" role="alert">{t("Accept the declarations to continue.")}</p>}
      {error && <p className="field-error" role="alert">{t(error)}</p>}
      {saving && <p className="proposal-saving" role="status"><LoaderCircle size={16} className="proposal-spinner" />{t(" Verifying data and saving your proposal…")}</p>}
      <div className="page-actions">
        <button className="button button-back" onClick={onBack} disabled={saving}><ArrowLeft size={15} />{t(" Back")}</button>
        <button className="button button-next" onClick={acceptAndContinue} disabled={saving}>
          {t(saving ? "Verifying data…" : "Accept and continue")}
          {!saving && <ArrowRight size={15} />}
        </button>
      </div>
    </>
  );
}
