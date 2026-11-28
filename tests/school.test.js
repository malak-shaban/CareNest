import test from "node:test";
import assert from "node:assert";
import { schoolStageForAge, schoolSubtypesDue } from "../src/modules/reports/school.rules.js";

test("stage is decided by age", () => {
  assert.strictEqual(schoolStageForAge(2), "none");
  assert.strictEqual(schoolStageForAge(3), "nursery");
  assert.strictEqual(schoolStageForAge(5), "nursery");
  assert.strictEqual(schoolStageForAge(6), "school");
});

test("school child gets grades during the school year and enrollment in October", () => {
  assert.deepStrictEqual(schoolSubtypesDue("school", 11), ["exam_grades"]);
  assert.deepStrictEqual(schoolSubtypesDue("school", 10), ["enrollment_proof", "exam_grades"]);
  assert.deepStrictEqual(schoolSubtypesDue("school", 7), []);
});

test("nursery child only needs the enrollment proof", () => {
  assert.deepStrictEqual(schoolSubtypesDue("nursery", 10), ["enrollment_proof"]);
  assert.deepStrictEqual(schoolSubtypesDue("nursery", 11), []);
});

test("child under 3 has no school reports", () => {
  assert.deepStrictEqual(schoolSubtypesDue("none", 10), []);
});