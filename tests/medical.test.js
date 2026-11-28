import test from "node:test";
import assert from "node:assert";
import {
  intervalForHealthStatus,
  addMonthsUTC,
  nextMedicalDueDate,
  isDiagnosisRequired,
  isMedicalCheckupDue
} from "../src/modules/reports/medical.rules.js";

const day = (d) => d.toISOString().slice(0, 10);

test("interval is 6 months for normal and 3 for chronic or critical", () => {
  assert.strictEqual(intervalForHealthStatus("normal"), 6);
  assert.strictEqual(intervalForHealthStatus("chronic"), 3);
  assert.strictEqual(intervalForHealthStatus("critical"), 3);
});

test("unknown health status throws", () => {
  assert.throws(() => intervalForHealthStatus("abc"));
});

test("adding months keeps the same day when possible", () => {
  assert.strictEqual(day(addMonthsUTC("2026-11-15", 6)), "2027-05-15");
  assert.strictEqual(day(addMonthsUTC("2026-01-31", 6)), "2026-07-31");
});

test("adding months clamps to the last day of a short month", () => {
  assert.strictEqual(day(addMonthsUTC("2026-11-30", 3)), "2027-02-28");
});

test("next medical due date uses the interval", () => {
  assert.strictEqual(day(nextMedicalDueDate("2026-11-15", 3)), "2027-02-15");
  assert.strictEqual(day(nextMedicalDueDate("2026-11-15", 6)), "2027-05-15");
});

test("diagnosis is required only for chronic or critical", () => {
  assert.strictEqual(isDiagnosisRequired("normal"), false);
  assert.strictEqual(isDiagnosisRequired("chronic"), true);
  assert.strictEqual(isDiagnosisRequired("critical"), true);
});
test("checkup is due when there was never one", () => {
  assert.strictEqual(isMedicalCheckupDue(null, 6, new Date("2026-11-25")), true);
});

test("checkup is due only after the interval passes", () => {
  const last = new Date("2026-06-01");
  assert.strictEqual(isMedicalCheckupDue(last, 6, new Date("2026-11-30")), false);
  assert.strictEqual(isMedicalCheckupDue(last, 6, new Date("2026-12-01")), true);
  assert.strictEqual(isMedicalCheckupDue(last, 3, new Date("2026-09-01")), true);
});