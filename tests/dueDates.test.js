import test from "node:test";
import assert from "node:assert";
import { dueDateWithMinimum } from "../src/common/utils/dates.js";

const day = (d) => d.toISOString().slice(0, 10);

test("the regular due date is kept when it is far enough", () => {
  const result = dueDateWithMinimum(new Date("2026-12-10"), new Date("2026-12-01"), 7);
  assert.strictEqual(day(result), "2026-12-10");
});

test("a report created after the regular due date gets the minimum time", () => {
  const result = dueDateWithMinimum(new Date("2026-11-10"), new Date("2026-11-28"), 7);
  assert.strictEqual(day(result), "2026-12-05");
});