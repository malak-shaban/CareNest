import test from "node:test";
import assert from "node:assert";
import { validateFormAnswers } from "../src/modules/reports/forms.validator.js";

const normalUnder6 = {
  general_health: "normal",
  medical_followup: "on_time",
  nutrition: "good",
  sleep_activity: "normal",
  emotional_state: "calm",
  safety_concern: "no",
};

const normalSixPlus = {
  school_attendance: "regular",
  general_health: "good",
  emotional_state: "stable",
  relationships: "good",
  safety_concern: "no",
};

test("normal under_6 answers are valid and not flagged", () => {
  const result = validateFormAnswers("under_6", normalUnder6);
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.needsAttention, false);
  assert.strictEqual(result.cleaned.notes, undefined);
});

test("a flagged choice sets needsAttention", () => {
  const result = validateFormAnswers("under_6", { ...normalUnder6, nutrition: "very_poor" });
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.needsAttention, true);
});

test("safety_concern yes without details is rejected", () => {
  const result = validateFormAnswers("under_6", { ...normalUnder6, safety_concern: "yes" });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.field === "safety_details"));
});

test("safety_concern yes with only spaces is rejected", () => {
  const result = validateFormAnswers("under_6", {
    ...normalUnder6,
    safety_concern: "yes",
    safety_details: "     ",
  });
  assert.strictEqual(result.valid, false);
});

test("safety_concern yes with details is valid and flagged", () => {
  const result = validateFormAnswers("under_6", {
    ...normalUnder6,
    safety_concern: "yes",
    safety_details: "  something happened at home  ",
  });
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.needsAttention, true);
  assert.strictEqual(result.cleaned.safety_details, "something happened at home");
});

test("safety_details is dropped when safety_concern is no", () => {
  const result = validateFormAnswers("under_6", { ...normalUnder6, safety_details: "ignored text" });
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.cleaned.safety_details, undefined);
});

test("an invalid option value is rejected", () => {
  const result = validateFormAnswers("under_6", { ...normalUnder6, nutrition: "not_an_option" });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.field === "nutrition"));
});

test("a missing required question is rejected", () => {
  const { nutrition, ...withoutNutrition } = normalUnder6;
  const result = validateFormAnswers("under_6", withoutNutrition);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.field === "nutrition"));
});

test("6_plus form works and flags serious relationship problems", () => {
  assert.strictEqual(validateFormAnswers("6_plus", normalSixPlus).valid, true);

  const flagged = validateFormAnswers("6_plus", { ...normalSixPlus, relationships: "serious_problems" });
  assert.strictEqual(flagged.valid, true);
  assert.strictEqual(flagged.needsAttention, true);
});