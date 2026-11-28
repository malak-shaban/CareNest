import test from "node:test";
import assert from "node:assert";
import { calculateAgeInYears } from "../src/common/utils/age.js";
import { getFormTypeForChild, getFormByType } from "../src/modules/reports/forms.util.js";

test("age is calculated at the period month, not today", () => {
  assert.strictEqual(calculateAgeInYears("2020-12-01", "2026-11-01"), 5);
  assert.strictEqual(calculateAgeInYears("2020-12-01", "2026-12-01"), 6);
});

test("birthday not reached yet in the same month", () => {
  assert.strictEqual(calculateAgeInYears("2020-11-15", "2026-11-01"), 5);
});

test("child under 6 gets the under_6 form", () => {
  assert.strictEqual(getFormTypeForChild("2022-03-15", "2026-11-01"), "under_6");
});

test("child 6 or older gets the 6_plus form", () => {
  assert.strictEqual(getFormTypeForChild("2014-09-10", "2026-11-01"), "6_plus");
  assert.strictEqual(getFormTypeForChild("2020-11-01", "2026-11-01"), "6_plus");
});

test("each form has a safety_concern question", () => {
  for (const type of ["under_6", "6_plus"]) {
    const form = getFormByType(type);
    assert.ok(form.some((q) => q.id === "safety_concern"));
  }
});