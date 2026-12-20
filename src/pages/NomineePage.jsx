import { englishId, useLocale } from "../i18n/LocaleProvider";
import { useState } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import { idTypes } from "../data/catalog";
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
  relationships = [],
  relationshipsLoading = false,
  relationshipsError = "",
}) {

  const nomineeIdType = idTypes.find(
    (type) => type.value === String(nominee.idType)
  );
  const nomineeIdLabel = nomineeIdType?.label || "";
  const isMinor =
  nominee.age !== "" &&
  nominee.age !== null &&
  nominee.age !== undefined &&
  Number(nominee.age) < 18;
  const { t, n } = useLocale();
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
      !validateIdNumber(nomineeIdLabel, nominee.idNumber)
      ? nomineeIdLabel === "National ID"
        ? "Enter 10, 13, or 17 digits."
        : nomineeIdLabel === "Birth certificate"
          ? "Enter 13 or 17 digits."
          : "Check the document number format."
      : "";

  return (
    <>
      <PageTitle
        eyebrow={t("Nominee")}
        title={t("Add a nominee")}
        description={t("Choose who should receive the policy benefit if a claim is approved.")}
      />
      <div className="form-grid">
        <label
          className={`form-field full-field ${(attempted || Boolean(nominee.name)) && !nominee.name.trim() ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Nominee full name")}{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={nominee.relationship === "Spouse" ? spouseName : nominee.name}
            readOnly={nominee.relationship === "Spouse"}
            onChange={(event) =>
              onChange("name", event.target.value)
            }
            placeholder={t("Example: Ayesha Rahman")}
            autoComplete="off"
          />
        </label>
        <label
          className={`form-field ${attempted && (
            nominee.age === "" ||
            !Number.isInteger(Number(nominee.age)) ||
            Number(nominee.age) < 0 ||
            Number(nominee.age) > 120
          ) ? "field-invalid" : ""
            }`}
        >
          <span className="field-label">
            {t("Nominee age")} <b className="required-star">*</b>
          </span>
          <input
            type="number"
            min="0"
            max="120"
            step="1"
            value={nominee.age ?? ""}
            onChange={(event) => onChange("age", event.target.value)}
            placeholder={t("Enter age")}
          />
        </label>
        <label
          className={`form-field ${attempted && !nominee.relationship ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Relationship ")}<b className="required-star">*</b>
          </span>
          <span className="select-wrap">
            <select
              value={nominee.relationship}
              onChange={(event) =>
                onChange("relationship", event.target.value)
              }
              disabled={relationshipsLoading || relationships.length === 0}
            >
              <option value="">
                {relationshipsLoading
                  ? "Loading relationships..."
                  : "Choose relationship"}
              </option>

              {relationships.map((relationship) => (
                <option
                  key={relationship.code}
                  value={relationship.code}
                  disabled={
                    relationship.name === "Spouse" &&
                    String(maritalStatus) !== "2"
                  }
                >
                  {t(relationship.name)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>

          {relationshipsError && (
            <p className="text-sm text-red-600">
              {relationshipsError}
            </p>
          )}
        </label>
        {isMinor && (
          <>
            <div className="full-field">
              <h3 className="font-semibold">
                {t("Guardian information")}
              </h3>
              <p className="text-sm text-slate-500">
                {t("A nominee under 18 must have a guardian aged 18 or above.")}
              </p>
            </div>

            <label
              className={`form-field full-field ${attempted && !nominee.guardianName?.trim()
                  ? "field-invalid" : ""
                }`}
            >
              <span className="field-label">
                {t("Guardian full name")} <b className="required-star">*</b>
              </span>
              <input
                value={nominee.guardianName || ""}
                onChange={(event) =>
                  onChange("guardianName", event.target.value)
                }
                placeholder={t("Enter guardian name")}
              />
            </label>

            <label
              className={`form-field ${attempted && (
                  nominee.guardianAge === "" ||
                  !Number.isInteger(Number(nominee.guardianAge)) ||
                  Number(nominee.guardianAge) < 18 ||
                  Number(nominee.guardianAge) > 120
                ) ? "field-invalid" : ""
                }`}
            >
              <span className="field-label">
                {t("Guardian age")} <b className="required-star">*</b>
              </span>
              <input
                type="number"
                min="18"
                max="120"
                step="1"
                value={nominee.guardianAge ?? ""}
                onChange={(event) =>
                  onChange("guardianAge", event.target.value)
                }
                placeholder={t("Enter guardian age")}
              />
            </label>

            <label
              className={`form-field ${attempted && !nominee.guardianRelationship
                  ? "field-invalid" : ""
                }`}
            >
              <span className="field-label">
                {t("Guardian relationship")} <b className="required-star">*</b>
              </span>
              <span className="select-wrap">
                <select
                  value={nominee.guardianRelationship || ""}
                  onChange={(event) =>
                    onChange("guardianRelationship", event.target.value)
                  }
                  disabled={relationshipsLoading || relationships.length === 0}
                >
                  <option value="">
                    {t("Choose guardian relationship")}
                  </option>
                  {relationships.map((relationship) => (
                    <option
                      key={relationship.code}
                      value={relationship.code}
                    >
                      {t(relationship.name)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </span>
            </label>
          </>
        )}
        <label className="form-field">{t("Nominee share")}<input value={n("100%")} readOnly />
        </label>
        <label
          className={`form-field ${attempted && !nominee.idType ? "field-invalid" : ""}`}
        >
          <span className="field-label">{t("Nominee ID type")}{" "}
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
              <option value="">{t("Choose document type")}</option>
              {idTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {t(type.label)}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <label
          className={`form-field ${(attempted || Boolean(nominee.idNumber)) && !validateIdNumber(nominee.idType, nominee.idNumber) ? "field-invalid" : ""}`}
        >
          <span className="field-label">Nominee ID number{" "}
            <b className="required-star">*</b>
          </span>
          <input
            value={englishId(nominee.idNumber)}
            onChange={(event) =>
              onChange(
                "idNumber",
                englishId(event.target.value).slice(0, 25),
              )
            }
            placeholder={
              nomineeIdLabel === "National ID"
                ? "10, 13, or 17 digits"
                : "Document number"
            }
            inputMode={
              nomineeIdLabel === "National ID" ||
                nomineeIdLabel === "Birth certificate"
                ? "numeric"
                : "text"
            }
            aria-invalid={Boolean(nomineeIdError)}
          />
          {nomineeIdError && (
            <small className="field-error">
              {t(nomineeIdError)}
            </small>
          )}
        </label>
        {nominee.idType && (
          <div className="upload-grid full-field upload-section">
            <FileUpload
              label={t("Nominee ID front side")}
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
            {nomineeIdLabel === "National ID" && (
              <FileUpload
                label={t("Nominee ID back side")}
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
              label={t("Nominee photo")}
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
        <span>{t("Nominee share is set to 100% in this preview. This demo keeps nominee details and files in page memory only.")}</span>
      </div>
      <PageActions
        onBack={onBack}
        onContinue={continueToNext}
        continueLabel={t("Review application")}
      />
    </>
  );
}
