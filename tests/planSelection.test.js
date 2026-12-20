import test from "node:test";
import assert from "node:assert/strict";
import { findSelectableTerm, getPlanSelection } from "../src/utils/planSelection.js";

const products = [{
  productId: "50",
  terms: [
    { term: 5, faceValues: [{ faceValue: 100, paymentModes: [] }] },
    { term: 10, faceValues: [{ faceValue: 200, paymentModes: [{ modeCode: "1" }] }] },
  ],
}];

test("finds a term with a usable coverage and payment mode", () => {
  assert.equal(findSelectableTerm(products[0]).term, 10);
  assert.equal(findSelectableTerm({ terms: [] }), undefined);
});

test("rejects stale or incomplete selections", () => {
  assert.equal(getPlanSelection([], { productId: "50", term: 10, faceValue: 200, modeCode: "1" }), null);
  assert.equal(getPlanSelection(products, { productId: "50", term: 5, faceValue: 100, modeCode: "1" }), null);
  assert.equal(getPlanSelection(products, { productId: "50", term: 10, faceValue: 200, modeCode: "" }), null);
});

test("accepts a matching selection across numeric and string IDs", () => {
  const selection = getPlanSelection(products, { productId: 50, term: 10, faceValue: 200, modeCode: 1 });
  assert.equal(selection.mode.modeCode, "1");
});
