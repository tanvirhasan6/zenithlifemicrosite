import { useState } from "react";
import { FileUp } from "lucide-react";
import { prepareImage } from "../utils/imageUpload";

function hasSameFile(file, otherFile) {
  return (
    file.name.toLowerCase() ===
      otherFile.name.toLowerCase() &&
    file.size === otherFile.size &&
    file.lastModified === otherFile.lastModified
  );
}

export function FileUpload({
  label,
  file,
  onChange,
  otherFiles = [],
  invalid = false,
}) {
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  async function handleFile(event) {
    const selected = event.target.files?.[0] || null;
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError("Choose an image file.");
      event.target.value = "";
      onChange(null);
      return;
    }
    if (
      otherFiles.some((otherFile) =>
        hasSameFile(selected, otherFile),
      )
    ) {
      setError(
        "This image is already selected in another field.",
      );
      event.target.value = "";
      onChange(null);
      return;
    }

    setError("");
    setProcessing(true);
    try {
      const prepared = await prepareImage(selected);
      if (
        otherFiles.some((otherFile) =>
          hasSameFile(prepared, otherFile),
        )
      ) {
        setError(
          "This image is already selected in another field.",
        );
        onChange(null);
        return;
      }
      onChange(prepared);
    } catch (processingError) {
      setError(
        processingError.message ||
          "Image processing failed.",
      );
      onChange(null);
    } finally {
      setProcessing(false);
      event.target.value = "";
    }
  }

  return (
    <label
      className={`form-field upload-field ${invalid || error ? "field-invalid" : ""}`}
    >
      <span className="field-label">
        {label} <b className="required-star">*</b>
      </span>
      <span
        className={`upload-control ${file ? "file-ready" : ""}`}
      >
        <FileUp size={17} />
        <span>
          {processing
            ? "Resizing image…"
            : file
              ? `${file.name} · ${Math.ceil(file.size / 1024)} KB`
              : "Choose an image · saved at 500 KB max"}
        </span>
        <input
          type="file"
          accept="image/*"
          required
          disabled={processing}
          onChange={handleFile}
        />
      </span>
      {error && (
        <small className="field-error">{error}</small>
      )}
      {invalid && !error && (
        <small className="field-error">
          This image is required.
        </small>
      )}
    </label>
  );
}
