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
        eyebrow="Customer KYC"
        title="Applicant information"
        description="Enter details as shown on the applicant’s identity document."
      />
      <div className="form-grid">
        <label
          className={`form-field full-field ${(attempted || Boolean(kyc.name)) && !kyc.name.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Full legal name{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={kyc.name}
            onChange={(event) =>
              onChange("name", event.target.value)
            }
            placeholder="Example: Samira Rahman"
            autoComplete="name"
          />
        </label>
        <label
          className={`form-field ${attempted && !kyc.gender ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Gender <b className="required-star">*</b>
          </span>

          {String(productId) === "51" ? (
            <input
              type="text"
              value="Female"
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
                <option value="">Select gender</option>
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
                <option>Prefer not to say</option>
              </select>
              <ChevronDown size={15} />
            </span>
          )}
        </label>
        <label className={`form-field ${attempted && !kyc.occupationCode ? "field-invalid" : ""}`}>
          <span className="field-label">
            Occupation <b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={kyc.occupationCode || ""}
              onChange={(event) => onChange("occupationCode", event.target.value)}
              disabled={occupationLoading}
            >
              <option value="">{occupationLoading ? "Loading occupations..." : "Select occupation"}</option>
              {occupations.map((occupation) => (
                <option key={occupation.code} value={occupation.code}>
                  {occupation.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
          {occupationError && (
            <small className="field-error">{occupationError}</small>
          )}
        </label>
        <label className={`form-field ${attempted && !kyc.maritalStatus ? "field-invalid" : ""}`}>
          <span className="field-label">
            Marital status <b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={String(kyc.maritalStatus ?? "")}
              onChange={(event) => onChange("maritalStatus", event.target.value)}
            >
              <option value="">Select marital status</option>
              <option value="1">Single</option>
              <option value="2">Married</option>
              <option value="3">Widowed</option>
              <option value="4">Divorced</option>
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        {String(kyc.maritalStatus) === "2" && (
          <label className={`form-field ${(attempted || Boolean(kyc.spouseName)) && !kyc.spouseName?.trim() ? "field-invalid" : ""}`}>
            <span className="field-label">
              Spouse name <b className="required-star">*</b>
            </span>
            <input
              value={kyc.spouseName || ""}
              onChange={(event) => onChange("spouseName", event.target.value)}
              placeholder="Spouse’s full name"
              autoComplete="off"
            />
          </label>
        )}
        <label
          className={`form-field ${(attempted || Boolean(kyc.fatherName)) && !kyc.fatherName.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Father’s name <b className="required-star">*</b>
          </span>
          <input
            value={kyc.fatherName}
            onChange={(event) =>
              onChange("fatherName", event.target.value)
            }
            placeholder="Father’s full name"
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.motherName)) && !kyc.motherName.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Mother’s name <b className="required-star">*</b>
          </span>
          <input
            value={kyc.motherName}
            onChange={(event) =>
              onChange("motherName", event.target.value)
            }
            placeholder="Mother’s full name"
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.mobile)) && !mobileIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Mobile number <b className="required-star">*</b>
          </span>
          <input
            value={normalizedMobile}
            readOnly={mobileIsLocked}
            className={mobileIsLocked ? "readonly-field" : ""}
            onChange={(event) =>
              onChange(
                "mobile",
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 11),
              )
            }
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            autoComplete="tel"
            maxLength={11}
            aria-invalid={Boolean(mobileError)}
          />
          {mobileError && (
            <small className="field-error">
              {mobileError}
            </small>
          )}
        </label>
        <label
          className={`form-field ${attempted && !idTypeIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            ID document type{" "}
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
              <option value="">Choose document type</option>
              {idTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.idNumber)) && !idNumberIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            {kyc.idType || "ID"} number{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={kyc.idNumber}
            onChange={(event) =>
              onChange(
                "idNumber",
                event.target.value.slice(0, 25),
              )
            }
            placeholder={
              kyc.idType === "National ID"
                ? "10, 13, or 17 digits"
                : "Document number"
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
            <small className="field-error">{idError}</small>
          )}
        </label>
        <label
          className={`form-field ${(attempted || Boolean(kyc.email)) && !emailIsValid ? "field-invalid" : ""}`}
        >
          <span className="field-label">Email address</span>
          <input
            type="email"
            value={kyc.email}
            onChange={(event) =>
              onChange("email", event.target.value)
            }
            placeholder="name@example.com"
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
          />
          {emailError && (
            <small className="field-error">
              {emailError}
            </small>
          )}
        </label>
        <label
          className={`form-field full-field ${(attempted || Boolean(kyc.address)) && !kyc.address.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Present address{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={kyc.address}
            onChange={(event) =>
              onChange("address", event.target.value)
            }
            placeholder="House, road, area, district"
            autoComplete="street-address"
          />
        </label>
        <div className="form-field full-field upload-section">
          <strong>Upload documents</strong>
          <span className="upload-grid">
            {kyc.idType && (
              <FileUpload
                label="ID front side"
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
                label="ID back side"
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
              label="Applicant photo"
              file={files.photo}
              onChange={(file) => onFile("photo", file)}
              otherFiles={otherFilesFor("photo")}
              invalid={
                attempted &&
                (!files.photo || fileIsDuplicate("photo"))
              }
            />
            <FileUpload
              label="Signature"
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
        <span>
          Demo only: form text, including ID numbers, is
          saved in this browser for up to 30 days. Do not
          enter real customer information in this prototype.
          Uploaded images stay in page memory and must be
          selected again after a reload.
        </span>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={continueToNext}
        continueLabel="Continue to nominee"
      />
    </>
  );
}
