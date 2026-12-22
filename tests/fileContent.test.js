import test, { after } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertRealFileTypes } from "../src/config/upload.js";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "upload-test-"));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

function fakeUpload(name, mimetype, content) {
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, content);
  return { path: filePath, mimetype };
}

test("a real PDF is accepted", async () => {
  const file = fakeUpload("real.pdf", "application/pdf", "%PDF-1.7 test");
  await assertRealFileTypes([file]);
});

test("a renamed program sent as PDF is rejected", async () => {
  const file = fakeUpload("virus.pdf", "application/pdf", "MZ this is a program");
  await assert.rejects(assertRealFileTypes([file]), { status: 400 });
});

test("an empty file is rejected", async () => {
  const file = fakeUpload("empty.png", "image/png", "");
  await assert.rejects(assertRealFileTypes([file]), { status: 400 });
});