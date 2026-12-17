import { useState } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import { idTypes, relationships } from "../data/catalog";
import { FileUpload } from "../components/FileUpload";
import {
  PageActions,
  PageTitle,
} from "../components/FlowChrome";
import { validateIdNumber } from "../utils/purchase";

export function NomineePage({
  nominee,
  onChange,
  files,
  onFile,
  onBack,
  onContinue,
  valid,
  spouseName = "",
  maritalStatus = "",
}) {
  const [attempted, setAttempted] = useState(false);
  const otherFilesFor = (key) =>
    Object.entries(files)
      .filter(
        ([otherKey, file]) => otherKey !== key && file,
      )
      .map(([, file]) => file);
  const hasDuplicate = (key) => {
    const file = files[key];
    return Boolean(
      file &&
        Object.entries(files).some(
          ([otherKey, otherFile]) =>
            otherKey !== key &&
            otherFile &&
            otherFile.name.toLowerCase() ===
              file.name.toLowerCase() &&
            otherFile.size === file.size &&
            otherFile.lastModified === file.lastModified,
        ),
    );
  };
  function continueToNext() {
    if (!valid) {
      setAttempted(true);
      return;
    }
    onContinue();
  }
  const nomineeIdError =
    (attempted || Boolean(nominee.idNumber)) &&
    !validateIdNumber(nominee.idType, nominee.idNumber)
      ? nominee.idType === "National ID" ||
        nominee.idType === "Birth certificate"
        ? nominee.idType === "National ID"
          ? "Enter 10, 13, or 17 digits."
          : "Enter 13 or 17 digits."
        : "Check the document number format."
      : "";

  return (
    <>
      <PageTitle
        eyebrow="Nominee"
        title="Add a nominee"
        description="Choose who should receive the policy benefit if a claim is approved."
      />
      <div className="form-grid">
        <label
          className={`form-field full-field ${(attempted || Boolean(nominee.name)) && !nominee.name.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Nominee full name{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={nominee.relationship === "Spouse" ? spouseName : nominee.name}
            readOnly={nominee.relationship === "Spouse"}
            onChange={(event) =>
              onChange("name", event.target.value)
            }
            placeholder="Example: Ayesha Rahman"
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${attempted && !nominee.relationship ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Relationship <b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={nominee.relationship}
              onChange={(event) =>
                onChange("relationship", event.target.value)
              }
            >
              {relationships.map((relationship) => (
                <option
                  key={relationship}
                  value={relationship}
                  disabled={relationship === "Spouse" && String(maritalStatus) !== "2"}
                >
                  {relationship}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <label className="form-field">
          Nominee share
          <input value="100%" readOnly />
        </label>
        <label
          className={`form-field ${attempted && !nominee.idType ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Nominee ID type{" "}
            <b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={nominee.idType}
              onChange={(event) => {
                onChange("idType", event.target.value);
                onChange("idNumber", "");
                onFile("nomineeIdFront", null);
                onFile("nomineeIdBack", null);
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
          className={`form-field ${(attempted || Boolean(nominee.idNumber)) && !validateIdNumber(nominee.idType, nominee.idNumber) ? "field-invalid" : ""}`}
        >
          <span className="field-label">
            Nominee ID number{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={nominee.idNumber}
            onChange={(event) =>
              onChange(
                "idNumber",
                event.target.value.slice(0, 25),
              )
            }
            placeholder={
              nominee.idType === "National ID"
                ? "10, 13, or 17 digits"
                : "Document number"
            }
            inputMode={
              nominee.idType === "National ID" ||
              nominee.idType === "Birth certificate"
                ? "numeric"
                : "text"
            }
            aria-invalid={Boolean(nomineeIdError)}
          />
          {nomineeIdError && (
            <small className="field-error">
              {nomineeIdError}
            </small>
          )}
        </label>
        {nominee.idType && (
          <div className="upload-grid full-field upload-section">
            <FileUpload
              label="Nominee ID front side"
              file={files.nomineeIdFront}
              onChange={(file) =>
                onFile("nomineeIdFront", file)
              }
              otherFiles={otherFilesFor("nomineeIdFront")}
              invalid={
                attempted &&
                (!files.nomineeIdFront ||
                  hasDuplicate("nomineeIdFront"))
              }
            />
            {nominee.idType === "National ID" && (
              <FileUpload
                label="Nominee ID back side"
                file={files.nomineeIdBack}
                onChange={(file) =>
                  onFile("nomineeIdBack", file)
                }
                otherFiles={otherFilesFor("nomineeIdBack")}
                invalid={
                  attempted &&
                  (!files.nomineeIdBack ||
                    hasDuplicate("nomineeIdBack"))
                }
              />
            )}
            <FileUpload
              label="Nominee photo"
              file={files.nomineePhoto}
              onChange={(file) =>
                onFile("nomineePhoto", file)
              }
              otherFiles={otherFilesFor("nomineePhoto")}
              invalid={
                attempted &&
                (!files.nomineePhoto ||
                  hasDuplicate("nomineePhoto"))
              }
            />
          </div>
        )}
      </div>
      <div className="info-note">
        <UserRound size={15} />
        <span>
          Nominee share is set to 100% in this preview. This
          demo keeps nominee details and files in page
          memory only.
        </span>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={continueToNext}
        continueLabel="Review application"
      />
    </>
  );
}
