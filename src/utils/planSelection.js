export function findSelectableTerm(product) {
  return product?.terms?.find((term) =>
    Number(term?.term) > 0 && term.faceValues?.some(isSelectableCoverage),
  );
}

export function isSelectableCoverage(coverage) {
  return Number(coverage?.faceValue) > 0 &&
    coverage.paymentModes?.some(isSelectableMode);
}

export function isSelectableMode(mode) {
  return mode?.modeCode != null && String(mode.modeCode).trim() !== "";
}

export function getPlanSelection(products, options) {
  if (!options?.productId || options.term == null ||
      options.faceValue == null || options.modeCode == null ||
      options.modeCode === "") return null;

  const product = products.find(
    (item) => String(item.productId) === String(options.productId),
  );
  const term = product?.terms?.find(
    (item) => Number(item.term) === Number(options.term),
  );
  const coverage = term?.faceValues?.find(
    (item) => Number(item.faceValue) === Number(options.faceValue),
  );
  const mode = coverage?.paymentModes?.find(
    (item) => isSelectableMode(item) && String(item.modeCode) === String(options.modeCode),
  );
  return product && Number(term?.term) > 0 && isSelectableCoverage(coverage) && mode
    ? { product, term, coverage, mode }
    : null;
}
