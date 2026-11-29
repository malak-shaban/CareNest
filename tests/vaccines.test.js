import test from "node:test";
import assert from "node:assert";
import { vaccineDueDate, vaccinesToRemind, vaccinesToCreate } from "../src/modules/reports/vaccines.rules.js";

const schedule = [
  { code: "a", name: "A", dueAfterDays: 0 },
  { code: "b", name: "B", dueAfterDays: 60 },
  { code: "c", name: "C", dueAfterDays: 120 },
];

const codes = (list) => list.map((v) => v.code);
const day = (d) => d.toISOString().slice(0, 10);

test("due date is counted in days from the birth date", () => {
  assert.strictEqual(day(vaccineDueDate("2026-11-01", { dueAfterDays: 0 })), "2026-11-01");
  assert.strictEqual(day(vaccineDueDate("2026-11-01", { dueAfterDays: 60 })), "2026-12-31");
});

test("a newborn only needs the birth doses at first", () => {
  const result = vaccinesToRemind("2026-11-01", "2026-11-01", new Set(), 7, schedule);
  assert.deepStrictEqual(codes(result), ["a"]);
});

test("a dose is reminded exactly lead days before its date", () => {
  assert.deepStrictEqual(codes(vaccinesToRemind("2026-11-01", "2026-12-23", new Set(["a"]), 7, schedule)), []);
  assert.deepStrictEqual(codes(vaccinesToRemind("2026-11-01", "2026-12-24", new Set(["a"]), 7, schedule)), ["b"]);
});

test("recorded doses are not reminded again", () => {
  const result = vaccinesToRemind("2026-11-01", "2026-12-25", new Set(["a"]), 7, schedule);
  assert.deepStrictEqual(codes(result), ["b"]);
});
test("due date can also be counted in months", () => {
  assert.strictEqual(day(vaccineDueDate("2026-11-30", { dueAfterMonths: 3 })), "2027-02-28");
  assert.strictEqual(day(vaccineDueDate("2026-11-15", { dueAfterMonths: 0 })), "2026-11-15");
});
test("old doses are not created for an older child", () => {
  const result = vaccinesToCreate("2026-11-01", "2027-03-01", new Set(), 7, 30, schedule);
  assert.deepStrictEqual(codes(result), ["c"]);
});

test("a dose inside the lookback window is still created", () => {
  const result = vaccinesToCreate("2026-11-01", "2027-01-10", new Set(), 7, 30, schedule);
  assert.deepStrictEqual(codes(result), ["b"]);
});

test("known doses are never created again", () => {
  const result = vaccinesToCreate("2026-11-01", "2027-01-10", new Set(["b"]), 7, 30, schedule);
  assert.deepStrictEqual(codes(result), []);
});