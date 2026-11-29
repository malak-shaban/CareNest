import test from "node:test";
import assert from "node:assert";
import { describeReport } from "../src/modules/reports/reminders.messages.js";

test("monthly and school reports have their own names", () => {
  assert.strictEqual(describeReport({ type: "family_monthly" }), "التقرير الشهري");
  assert.strictEqual(
    describeReport({ type: "school", subtype: "exam_grades" }),
    "درجات الامتحانات"
  );
  assert.strictEqual(
    describeReport({ type: "school", subtype: "enrollment_proof" }),
    "إثبات القيد"
  );
});

test("a vaccine report mentions the vaccine name when known", () => {
  const named = describeReport({
    type: "medical",
    subtype: "vaccine",
    formData: { vaccine_name: "الجرعة الأولى" },
  });
  assert.strictEqual(named, "إثبات التطعيم (الجرعة الأولى)");
  assert.strictEqual(describeReport({ type: "medical", subtype: "vaccine" }), "إثبات التطعيم");
});

test("medical checkup and unknown types fall back to a generic name", () => {
  assert.strictEqual(
    describeReport({ type: "medical", subtype: "checkup" }),
    "الكشف الطبي الدوري"
  );
  assert.strictEqual(describeReport({ type: "incident" }), "التقرير");
});