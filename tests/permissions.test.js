import test, { before, after } from "node:test";
import assert from "node:assert";
import { app } from "../src/app.js";
import { prisma } from "../src/config/db.js";

let server;
let baseUrl;
let ids;

async function call(method, path, userId, body) {
  const headers = {};
  if (userId !== undefined) headers["x-user-id"] = String(userId);
  if (body) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

before(async () => {
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const get = (email) => prisma.user.findUnique({ where: { email } });
  const [admin, worker, familyA, familyB] = await Promise.all([
    get("admin@nestcare.test"),
    get("worker@nestcare.test"),
    get("family1@nestcare.test"),
    get("family2@nestcare.test"),
  ]);
  const childA = await prisma.child.findFirst({ where: { family: { userId: familyA.id } } });
  const childB = await prisma.child.findFirst({ where: { family: { userId: familyB.id } } });

  ids = {
    admin: admin.id,
    worker: worker.id,
    familyA: familyA.id,
    familyB: familyB.id,
    childA: childA.id,
    childB: childB.id,
  };
});

after(async () => {
  await prisma.report.deleteMany({
    where: {
      type: "incident",
      formData: { path: "$.description", string_contains: "permissions-test" },
    },
  });
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

test("requests without an identity are rejected", async () => {
  const res = await call("GET", `/children/${ids.childA}/reports`);
  assert.strictEqual(res.status, 401);
});

test("a family sees its own child's reports", async () => {
  const res = await call("GET", `/children/${ids.childA}/reports`, ids.familyA);
  assert.strictEqual(res.status, 200);
  assert.ok(Array.isArray(res.json.data));
});

test("a family cannot see another family's child", async () => {
  const res = await call("GET", `/children/${ids.childA}/reports`, ids.familyB);
  assert.strictEqual(res.status, 404);
});

test("the assigned specialist and the admin can see the child's reports", async () => {
  assert.strictEqual((await call("GET", `/children/${ids.childA}/reports`, ids.worker)).status, 200);
  assert.strictEqual((await call("GET", `/children/${ids.childA}/reports`, ids.admin)).status, 200);
});

test("a family cannot read the form of another family's child", async () => {
  const res = await call("GET", `/children/${ids.childA}/monthly-form`, ids.familyB);
  assert.strictEqual(res.status, 404);
});

test("only the family can submit a report", async () => {
  const body = { type: "incident", kind: "danger", description: "permissions-test: should be refused" };
  const res = await call("POST", `/children/${ids.childA}/reports`, ids.worker, body);
  assert.strictEqual(res.status, 403);
});

test("a family cannot submit a report for another family's child", async () => {
  const body = { type: "incident", kind: "danger", description: "permissions-test: should be refused" };
  const res = await call("POST", `/children/${ids.childA}/reports`, ids.familyB, body);
  assert.strictEqual(res.status, 404);
});

test("an incident needs a real description", async () => {
  const res = await call("POST", `/children/${ids.childA}/reports`, ids.familyA, {
    type: "incident",
    kind: "danger",
    description: "short",
  });
  assert.strictEqual(res.status, 400);
});

test("an incident report is flagged and submitted at once", async () => {
  const res = await call("POST", `/children/${ids.childA}/reports`, ids.familyA, {
    type: "incident",
    kind: "danger",
    description: "permissions-test: something dangerous happened",
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.json.needs_attention, true);
  assert.strictEqual(res.json.status, "submitted");
});

test("a family cannot review a report", async () => {
  const list = await call("GET", `/children/${ids.childA}/reports?limit=1`, ids.familyA);
  const reportId = list.json.data[0].id;
  const res = await call("PATCH", `/reports/${reportId}/review`, ids.familyA);
  assert.strictEqual(res.status, 403);
});

test("a file link cannot be created for another family's file", async () => {
  const file = await prisma.reportFile.findFirst({
    where: { report: { child: { family: { userId: ids.familyA } } } },
  });
  if (!file) return;

  const res = await call("POST", `/files/${file.id}/link`, ids.familyB);
  assert.strictEqual(res.status, 404);
});