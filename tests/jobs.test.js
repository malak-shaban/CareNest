import test, { before, beforeEach, after } from "node:test";
import assert from "node:assert";
import { prisma } from "../src/config/db.js";
import { createDueMonthlyReports } from "../src/jobs/createDueReports.js";
import { processOverdueReports } from "../src/jobs/processOverdueReports.js";

const TEST_EMAIL = "jobs-test-family@nestcare.test";
const day = (d) => d.toISOString().slice(0, 10);
let childId;

async function cleanup() {
  const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
  if (!user) return;

  const family = await prisma.family.findUnique({ where: { userId: user.id } });
  if (family) {
    const child = await prisma.child.findUnique({ where: { familyId: family.id } });
    if (child) {
      await prisma.report.deleteMany({ where: { childId: child.id } });
      await prisma.child.delete({ where: { id: child.id } });
    }
    await prisma.family.delete({ where: { id: family.id } });
  }
  await prisma.user.delete({ where: { id: user.id } });
}

before(async () => {
  await cleanup();

  const worker = await prisma.user.findUnique({ where: { email: "worker@nestcare.test" } });
  const user = await prisma.user.create({
    data: { name: "Jobs Test Family", email: TEST_EMAIL, passwordHash: "x", role: "family" },
  });
  const family = await prisma.family.create({
    data: { userId: user.id, socialWorkerId: worker.id },
  });
  const child = await prisma.child.create({
    data: { familyId: family.id, name: "Jobs Test Child", birthDate: new Date("2015-01-01") },
  });
  childId = child.id;
});

beforeEach(async () => {
  await prisma.report.deleteMany({ where: { childId } });
  await prisma.child.update({ where: { id: childId }, data: { status: "active" } });
});

after(async () => {
  await cleanup();
  await prisma.$disconnect();
});

test("the monthly job creates one pending report and never duplicates it", async () => {
  const period = new Date(Date.UTC(2026, 11, 1));
  const now = new Date("2026-12-03T08:00:00Z");

  const first = await createDueMonthlyReports(period, now, { childId });
  const second = await createDueMonthlyReports(period, now, { childId });
  assert.strictEqual(first.created, 1);
  assert.strictEqual(second.created, 0);

  const report = await prisma.report.findFirst({
    where: { childId, type: "family_monthly", periodMonth: period },
  });
  assert.strictEqual(report.status, "pending");
  assert.strictEqual(day(report.dueDate), "2026-12-10");
});

test("a report created after the regular due date still gets time to be filled", async () => {
  const period = new Date(Date.UTC(2027, 0, 1));
  const now = new Date("2027-01-20T08:00:00Z");

  await createDueMonthlyReports(period, now, { childId });

  const report = await prisma.report.findFirst({
    where: { childId, type: "family_monthly", periodMonth: period },
  });
  assert.strictEqual(day(report.dueDate), "2027-01-27");
});

test("a closed case gets no new monthly report", async () => {
  await prisma.child.update({ where: { id: childId }, data: { status: "closed" } });

  const period = new Date(Date.UTC(2027, 1, 1));
  const result = await createDueMonthlyReports(period, new Date("2027-02-03T08:00:00Z"), { childId });

  assert.strictEqual(result.checked, 0);
  assert.strictEqual(result.created, 0);
});

test("an overdue report goes through the reminder steps once per step", async () => {
  const report = await prisma.report.create({
    data: {
      childId,
      type: "family_monthly",
      periodMonth: new Date("2026-12-01"),
      dueDate: new Date("2026-12-01"),
      status: "pending",
    },
  });
  const state = () => prisma.report.findUnique({ where: { id: report.id } });
  const run = (iso) => processOverdueReports(new Date(iso), { childId });

  let result = await run("2026-12-02T08:00:00Z");
  assert.strictEqual(result.familyReminders, 1);
  assert.strictEqual((await state()).status, "late");
  assert.strictEqual((await state()).remindersSent, 1);

  result = await run("2026-12-02T20:00:00Z");
  assert.strictEqual(result.familyReminders, 0);
  assert.strictEqual((await state()).remindersSent, 1);

  result = await run("2026-12-09T08:00:00Z");
  assert.strictEqual(result.familyReminders, 1);
  assert.strictEqual((await state()).remindersSent, 2);

  result = await run("2026-12-16T08:00:00Z");
  assert.strictEqual(result.specialistAlerts, 1);
  assert.strictEqual((await state()).remindersSent, 3);

  result = await run("2026-12-30T08:00:00Z");
  assert.strictEqual(result.checked, 0);
});

test("a submitted report is never chased", async () => {
  const report = await prisma.report.create({
    data: {
      childId,
      type: "family_monthly",
      periodMonth: new Date("2026-12-01"),
      dueDate: new Date("2026-12-01"),
      status: "submitted",
    },
  });

  const result = await processOverdueReports(new Date("2026-12-20T08:00:00Z"), { childId });

  assert.strictEqual(result.checked, 0);
  const current = await prisma.report.findUnique({ where: { id: report.id } });
  assert.strictEqual(current.remindersSent, 0);
});

test("a closed case gets no reminders", async () => {
  const report = await prisma.report.create({
    data: {
      childId,
      type: "family_monthly",
      periodMonth: new Date("2026-12-01"),
      dueDate: new Date("2026-12-01"),
      status: "pending",
    },
  });
  await prisma.child.update({ where: { id: childId }, data: { status: "closed" } });

  const result = await processOverdueReports(new Date("2026-12-20T08:00:00Z"), { childId });

  assert.strictEqual(result.checked, 0);
  const current = await prisma.report.findUnique({ where: { id: report.id } });
  assert.strictEqual(current.remindersSent, 0);
});