import test, { before, after } from "node:test";
import assert from "node:assert";
import { app } from "../src/app.js";
import { prisma } from "../src/config/db.js";
import { createDueMonthlyReports } from "../src/jobs/createDueReports.js";

const TEST_EMAIL = "incident-test-family@nestcare.test";

let server;
let baseUrl;
let familyId;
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

  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const worker = await prisma.user.findUnique({ where: { email: "worker@nestcare.test" } });
  const user = await prisma.user.create({
    data: { name: "Incident Test Family", email: TEST_EMAIL, passwordHash: "x", role: "family" },
  });
  const family = await prisma.family.create({
    data: { userId: user.id, socialWorkerId: worker.id },
  });
  const child = await prisma.child.create({
    data: { familyId: family.id, name: "Incident Test Child", birthDate: new Date("2015-01-01") },
  });
  familyId = user.id;
  childId = child.id;
});

after(async () => {
  await cleanup();
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

test("a death report closes the case and stops new reports", async () => {
  const res = await fetch(`${baseUrl}/children/${childId}/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-user-id": String(familyId) },
    body: JSON.stringify({
      type: "incident",
      kind: "death",
      description: "incident-test: death report",
    }),
  });
  assert.strictEqual(res.status, 201);

  const child = await prisma.child.findUnique({ where: { id: childId } });
  assert.strictEqual(child.status, "closed");

  const result = await createDueMonthlyReports(undefined, undefined, { childId });
  assert.strictEqual(result.created, 0);
});