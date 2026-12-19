import { asciiDigits, useLocale } from "../i18n/LocaleProvider";
import { useState } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { idTypes } from "../data/catalog";
import { FileUpload } from "../components/FileUpload";
import {
  PageActions,
  PageTitle,
} from "../components/FlowChrome";
import { validateIdNumber } from "../utils/purchase";

export function KycPage({
  kyc,
  onChange,
  files,
  onFile,
  onBack,
  onContinue,
  valid,
  productId,
  occupations = [],
  occupationLoading = false,
  occupationError = "",
}) {
  const { t, n } = useLocale();
  const [attempted, setAttempted] = useState(false);
  const normalizedMobile = String(kyc.mobile ?? "").replace(/\D/g, "");
  const mobileIsValid = /^01[3-9]\d{8}$/.test(normalizedMobile);
  const mobileIsLocked = mobileIsValid;
  const emailIsValid =
    !kyc.email ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kyc.email);
  const idTypeIsValid = Boolean(kyc.idType);
  const idNumberIsValid = validateIdNumber(
    kyc.idType,
    kyc.idNumber,
  );
  const fileIsDuplicate = (key) => {
    const file = files[key];
    if (!file) return false;
    return Object.entries(files).some(
      ([otherKey, otherFile]) =>
        otherKey !== key &&
        otherFile &&
        otherFile.name.toLowerCase() ===
        file.name.toLowerCase() &&
        otherFile.size === file.size &&
        otherFile.lastModified === file.lastModified,
    );
  };
  const otherFilesFor = (key) =>
    Object.entries(files)
      .filter(
        ([otherKey, file]) => otherKey !== key && file,
      )
      .map(([, file]) => file);
  function continueToNext() {
    if (!valid) {
      setAttempted(true);
      return;
    }
    onContinue();
  }
  const mobileError =
    (attempted || Boolean(kyc.mobile)) && !mobileIsValid
      ? "Enter a valid 11-digit Bangladesh mobile number."
      : "";
  const emailError =
    (attempted || Boolean(kyc.email)) && !emailIsValid
      ? "Enter a valid email address."
      : "";
  const idError =
    (attempted || Boolean(kyc.idNumber)) && !idNumberIsValid
      ? kyc.idType === "National ID"
        ? "Enter 10, 13, or 17 digits."
        : kyc.idType === "Birth certificate"
          ? "Enter 13 or 17 digits."
          : "Check the document number format."
      : "";

  return (
    <>
      <PageTitle
        eyebrow={t("Customer KYC")}
        title={t("Applicant information")}
        description={t("Enter details as shown on the applicant’s identity document.")}
      />
      <div className="form-grid">
        <label
          className={`form-field full-field ${(attempted || Boolean(kyc.name)) && !kyc.name.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Full legal name")}{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={kyc.name}
            onChange={(event) =>
              onChange("name", event.target.value)
            }
            placeholder={t("Example: Samira Rahman")}
            autoComplete="name"
          />
        </label>
        <label
          className={`form-field ${attempted && !kyc.gender ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Gender ")}<b className="required-star">*</b>
          </span>

          {String(productId) === "51" ? (
            <input
              type="text"
              value={t("Female")}
              readOnly
              className="readonly-field"
            />
          ) : (
            <span className="select-wrap">
              <select
                value={kyc.gender}
                onChange={(event) =>
                  onChange("gender", event.target.value)
                }
              >
                <option value="">{t("Select gender")}</option>
                <option value={"Female"}>{t("Female")}</option>
                <option value={"Male"}>{t("Male")}</option>
                <option value={"Other"}>{t("Other")}</option>
                <option value={"Prefer not to say"}>{t("Prefer not to say")}</option>
              </select>
              <ChevronDown size={15} />
            </span>
          )}
        </label>
        <label className={`form-field ${attempted && !kyc.occupationCode ? "field-invalid" : ""}`}>
          <span className="field-label">{t("Occupation ")}<b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={kyc.occupationCode || ""}
              onChange={(event) => onChange("occupationCode", event.target.value)}
              disabled={occupationLoading}
            >
              <option value="">{t(occupationLoading ? "Loading occupations..." : "Select occupation")}</option>
              {occupations.map((occupation) => (
                <option key={occupation.code} value={occupation.code}>
                  {occupation.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
          {occupationError && (
            <small className="field-error">{t(occupationError)}</small>
          )}
        </label>
        <label className={`form-field ${attempted && !kyc.maritalStatus ? "field-invalid" : ""}`}>
          <span className="field-label">{t("Marital status ")}<b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={String(kyc.maritalStatus ?? "")}
              onChange={(event) => onChange("maritalStatus", event.target.value)}
            >
              <option value="">{t("Select marital status")}</option>
              <option value="1">{t("Single")}</option>
              <option value="2">{t("Married")}</option>
              <option value="3">{t("Widowed")}</option>
              <option value="4">{t("Divorced")}</option>
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        {String(kyc.maritalStatus) === "2" && (
          <label className={`form-field ${(attempted || Boolean(kyc.spouseName)) && !kyc.spouseName?.trim() ? "field-invalid" : ""}`}>
            <span className="field-label">{t("Spouse name ")}<b className="required-star">*</b>
            </span>
            <input
              value={kyc.spouseName || ""}
              onChange={(event) => onChange("spouseName", event.target.value)}
              placeholder={t("Spouse’s full name")}
              autoComplete="off"
            />
          </label>
        )}
        <label
          className={`form-field ${(attempted || Boolean(kyc.fatherName)) && !kyc.fatherName.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Father’s name ")}<b className="required-star">*</b>
          </span>
          <input
            value={kyc.fatherName}
            onChange={(event) =>
              onChange("fatherName", event.target.value)
            }
            placeholder={t("Father’s full name")}
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.motherName)) && !kyc.motherName.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Mother’s name ")}<b className="required-star">*</b>
          </span>
          <input
            value={kyc.motherName}
            onChange={(event) =>
              onChange("motherName", event.target.value)
            }
            placeholder={t("Mother’s full name")}
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.mobile)) && !mobileIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Mobile number ")}<b className="required-star">*</b>
          </span>
          <input
            value={n(normalizedMobile)}
            readOnly={mobileIsLocked}
            className={mobileIsLocked ? "readonly-field" : ""}
            onChange={(event) =>
              onChange(
                "mobile",
                asciiDigits(event.target.value)
                  .replace(/\D/g, "")
                  .slice(0, 11),
              )
            }
            placeholder={t("01XXXXXXXXX")}
            inputMode="tel"
            autoComplete="tel"
            maxLength={11}
            aria-invalid={Boolean(mobileError)}
          />
          {mobileError && (
            <small className="field-error">
              {t(mobileError)}
            </small>
          )}
        </label>
        <label
          className={`form-field ${attempted && !idTypeIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("ID document type")}{" "}
            <b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={kyc.idType}
              onChange={(event) => {
                onChange("idType", event.target.value);
                onChange("idNumber", "");
                onFile("idFront", null);
                onFile("idBack", null);
              }}
            >
              <option value="">{t("Choose document type")}</option>
              {idTypes.map((type) => (
                <option key={type} value={type}>{t(type)}</option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.idNumber)) && !idNumberIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            {t(kyc.idType || "ID")}{t(" number")}{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={n(kyc.idNumber)}
            onChange={(event) =>
              onChange(
                "idNumber",
                asciiDigits(event.target.value).slice(0, 25),
              )
            }
            placeholder={
              t(kyc.idType === "National ID"
                ? "10, 13, or 17 digits"
                : "Document number")
            }
            inputMode={
              kyc.idType === "National ID" ||
                kyc.idType === "Birth certificate"
                ? "numeric"
                : "text"
            }
            autoComplete="off"
            aria-invalid={Boolean(idError)}
          />
          {idError && (
            <small className="field-error">{t(idError)}</small>
          )}
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.email)) && !emailIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Email address")}</span>
          <input
            type="email"
            value={kyc.email}
            onChange={(event) =>
              onChange("email", event.target.value)
            }
            placeholder={t("name@example.com")}
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
          />
          {emailError && (
            <small className="field-error">
              {t(emailError)}
            </small>
          )}
        </label>
        <label
          className={`form-field full-field ${(attempted || Boolean(kyc.address)) && !kyc.address.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Present address")}{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={kyc.address}
            onChange={(event) =>
              onChange("address", event.target.value)
            }
            placeholder={t("House, road, area, district")}
            autoComplete="street-address"
          />
        </label>
        <div className="form-field full-field upload-section">
          <strong>{t("Upload documents")}</strong>
          <span className="upload-grid">
            {kyc.idType && (
              <FileUpload
                label={t("ID front side")}
                file={files.idFront}
                onChange={(file) => onFile("idFront", file)}
                otherFiles={otherFilesFor("idFront")}
                invalid={
                  attempted &&
                  (!files.idFront ||
                    fileIsDuplicate("idFront"))
                }
              />
            )}
            {kyc.idType === "National ID" && (
              <FileUpload
                label={t("ID back side")}
                file={files.idBack}
                onChange={(file) => onFile("idBack", file)}
                otherFiles={otherFilesFor("idBack")}
                invalid={
                  attempted &&
                  (!files.idBack ||
                    fileIsDuplicate("idBack"))
                }
              />
            )}
            <FileUpload
              label={t("Applicant photo")}
              file={files.photo}
              onChange={(file) => onFile("photo", file)}
              otherFiles={otherFilesFor("photo")}
              invalid={
                attempted &&
                (!files.photo || fileIsDuplicate("photo"))
              }
            />
            <FileUpload
              label={t("Signature")}
              file={files.signature}
              onChange={(file) => onFile("signature", file)}
              otherFiles={otherFilesFor("signature")}
              invalid={
                attempted &&
                (!files.signature ||
                  fileIsDuplicate("signature"))
              }
            />
          </span>
        </div>
      </div>
      <div className="info-note">
        <ShieldCheck size={15} />
        <span>{t("Demo only: form text, including ID numbers, is saved in this browser for up to 30 days. Do not enter real customer information in this prototype. Uploaded images stay in page memory and must be selected again after a reload.")}</span>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={continueToNext}
        continueLabel={t("Continue to nominee")}
      />
    </>
  );
}
