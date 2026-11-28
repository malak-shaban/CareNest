import test from "node:test";
import assert from "node:assert";
import { daysOverdue, nextReminderStep } from "../src/modules/reports/reminders.rules.js";

test("days overdue is counted from the due date", () => {
  assert.strictEqual(daysOverdue("2026-11-10", "2026-11-25"), 15);
  assert.strictEqual(daysOverdue("2026-11-10", "2026-11-10"), 0);
  assert.strictEqual(daysOverdue("2026-11-10", "2026-11-05"), -5);
});

test("no reminder before the report is overdue", () => {
  assert.strictEqual(nextReminderStep(0, 0), null);
  assert.strictEqual(nextReminderStep(0, -3), null);
});

test("first reminder goes to the family on the first overdue day", () => {
  assert.strictEqual(nextReminderStep(0, 1).action, "family_reminder");
});

test("second reminder waits until day 8", () => {
  assert.strictEqual(nextReminderStep(1, 7), null);
  assert.strictEqual(nextReminderStep(1, 8).action, "family_reminder");
});

test("specialist is alerted only after two reminders and 15 days", () => {
  assert.strictEqual(nextReminderStep(2, 14), null);
  assert.strictEqual(nextReminderStep(2, 15).action, "specialist_alert");
});

test("nothing happens after the specialist alert", () => {
  assert.strictEqual(nextReminderStep(3, 40), null);
});