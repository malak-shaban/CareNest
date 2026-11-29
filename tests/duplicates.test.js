import test, { before, beforeEach, after } from "node:test";
import assert from "node:assert";
import { prisma } from "../src/config/db.js";
import { createReportForChild } from "../src/modules/reports/reports.service.js";

const TEST_EMAIL = "duplicates-test-family@nestcare.test";
let familyUser;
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
    data: { name: "Duplicates Test Family", email: TEST_EMAIL, passwordHash: "x", role: "family" },
  });
  const family = await prisma.family.create({
    data: { userId: user.id, socialWorkerId: worker.id },
  });
  const child = await prisma.child.create({
    data: { familyId: family.id, name: "Duplicates Test Child", birthDate: new Date("2015-01-01") },
  });

  familyUser = { id: user.id, role: "family" };
  childId = child.id;
});

beforeEach(async () => {
  await prisma.report.deleteMany({ where: { childId } });
});

after(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const school = (month = "2026-12") => ({
  type: "school",
  subtype: "exam_grades",
  period_month: month,
});

const markSubmitted = (id) =>
  prisma.report.update({ where: { id }, data: { status: "submitted" } });

test("asking twice for the same pending report returns the same report", async () => {
  const first = await createReportForChild(familyUser, childId, school());
  const second = await createReportForChild(familyUser, childId, school());

  assert.strictEqual(second.id, first.id);
  const count = await prisma.report.count({ where: { childId, type: "school" } });
  assert.strictEqual(count, 1);
});

test("a school report already submitted cannot be created again for the same month", async () => {
  const first = await createReportForChild(familyUser, childId, school());
  await markSubmitted(first.id);

  await assert.rejects(
    () => createReportForChild(familyUser, childId, school()),
    (err) => err.status === 409
  );
});

test("another month is a different report", async () => {
  const december = await createReportForChild(familyUser, childId, school("2026-12"));
  const january = await createReportForChild(familyUser, childId, school("2027-01"));

  assert.notStrictEqual(january.id, december.id);
});

test("a submitted medical checkup cannot be created again for the same month", async () => {
  const body = { type: "medical", subtype: "checkup", period_month: "2026-12" };
  const first = await createReportForChild(familyUser, childId, body);
  await markSubmitted(first.id);

  await assert.rejects(
    () => createReportForChild(familyUser, childId, body),
    (err) => err.status === 409
  );
});

test("vaccine reports are not limited to one per month", async () => {
  const body = { type: "medical", subtype: "vaccine", period_month: "2026-12" };
  const first = await createReportForChild(familyUser, childId, body);
  await markSubmitted(first.id);

  const second = await createReportForChild(familyUser, childId, body);
  assert.notStrictEqual(second.id, first.id);
});