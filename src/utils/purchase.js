import {
  emptyOptions,
  paymentMethods,
  products,
  relationships,
  STORAGE_KEY,
} from "../data/catalog";

const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function readDraft() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "null",
    );
    if (!saved) return null;
    if (saved.expiresAt && Date.now() > saved.expiresAt) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return saved.draft || { options: saved };
  } catch {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore browser storage restrictions.
    }
    return null;
  }
}

export function validateIdNumber(type, value) {
  const clean = value.replace(/\s/g, "");
  if (type === "National ID")
    return (
      [10, 13, 17].includes(clean.length) &&
      /^\d+$/.test(clean)
    );
  if (type === "Birth certificate")
    return /^(\d{13}|\d{17})$/.test(clean);
  if (type === "Passport")
    return /^[A-Za-z0-9]{6,20}$/.test(clean);
  return /^[A-Za-z0-9-]{5,25}$/.test(clean);
}

export function getBirthDateBounds(today = new Date()) {
  const minDate = new Date(
    today.getFullYear() - 55,
    today.getMonth(),
    today.getDate(),
  );
  const maxDate = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate(),
  );
  return { minDate, maxDate };
}

export function isBirthDateAllowed(value) {
  if (!value) return false;
  const date = new Date(`${value}T00:00:00`);
  const { minDate, maxDate } = getBirthDateBounds();
  return date >= minDate && date <= maxDate;
}

export function formatTaka(amount) {
  return `Tk ${new Intl.NumberFormat("en-BD").format(amount)}`;
}

export function findProduct(productId) {
  return products.find(
    (product) => product.id === productId,
  );
}


export function readSavedOptions() {
  const draft = readDraft();

  try {
    const saved = draft?.options || draft || {};

    const getValidSelection = (category, selection) => {
      const product = findProduct(selection?.productId);

      if (
        !product ||
        product.proposed ||
        product.category !== category
      ) {
        return { productId: "", variantId: "" };
      }

      const variantIsValid = product.variants?.some(
        (variant) => variant.id === selection?.variantId,
      );

      return {
        productId: product.id,
        variantId: variantIsValid
          ? selection.variantId
          : product.variants?.[0]?.id || "",
      };
    };

    const categorySelections = {
      life: getValidSelection(
        "life",
        saved.categorySelections?.life ||
        (saved.category === "life" ? saved : {}),
      ),
      health: getValidSelection(
        "health",
        saved.categorySelections?.health ||
        (saved.category === "health" ? saved : {}),
      ),
    };

    const paymentIsValid = paymentMethods.some(
      (method) => method.id === saved.paymentMethod,
    );

    const relationshipIsValid = relationships.includes(
      saved.nomineeRelationship,
    );

    const category = ["life", "health"].includes(saved.category)
      ? saved.category
      : "life";

    return {
      category,
      ...categorySelections[category],
      categorySelections,
      paymentMethod: paymentIsValid
        ? saved.paymentMethod
        : "upay",
      nomineeRelationship: relationshipIsValid
        ? saved.nomineeRelationship
        : "Spouse",
    };
  } catch {
    return emptyOptions;
  }
}


export function readSavedKyc() {
  return readDraft()?.kyc || null;
}

export function readSavedNominee() {
  return readDraft()?.nominee || null;
}

export function saveOptions(options, customerData = {}) {
  try {
    const hasCustomerData =
      Object.values(customerData.kyc || {}).some(Boolean) ||
      Object.values(customerData.nominee || {}).some(
        Boolean,
      );
    if (
      options.category ||
      options.productId ||
      hasCustomerData
    ) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          draft: { options, ...customerData },
          expiresAt: Date.now() + DRAFT_TTL_MS,
        }),
      );
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // The flow still works if browser storage is disabled.
  }
}

export function createPolicyPdf(lines) {
  const safe = (value) =>
    String(value)
      .normalize("NFKD")
      .replace(/[^\x20-\x7E]/g, "?")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  const text = [
    "BT",
    "/F1 18 Tf",
    "48 748 Td",
    "(ZENITH LIFE - SAMPLE E-DOCUMENT) Tj",
    "/F1 11 Tf",
  ];
  lines.forEach((line, index) =>
    text.push(
      `0 -${index === 0 ? 34 : 25} Td`,
      `(${safe(line)}) Tj`,
    ),
  );
  text.push("ET");
  const stream = text.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}
