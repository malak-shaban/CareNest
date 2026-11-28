import test from "node:test";
import assert from "node:assert";
import { createSignedQuery, verifySignature } from "../src/common/utils/signedUrl.js";

const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

test("a fresh signature is valid", () => {
  const { expires, sig } = createSignedQuery(5, NOW);
  assert.strictEqual(verifySignature(5, expires, sig, NOW), true);
});

test("a signature is bound to the file id", () => {
  const { expires, sig } = createSignedQuery(5, NOW);
  assert.strictEqual(verifySignature(6, expires, sig, NOW), false);
});

test("a tampered expiry is rejected", () => {
  const { expires, sig } = createSignedQuery(5, NOW);
  assert.strictEqual(verifySignature(5, expires + 3600, sig, NOW), false);
});

test("an expired link is rejected", () => {
  const { expires, sig } = createSignedQuery(5, NOW);
  assert.strictEqual(verifySignature(5, expires, sig, NOW + 3600 * 1000), false);
});

test("garbage input is rejected", () => {
  assert.strictEqual(verifySignature(5, "abc", "x", NOW), false);
  assert.strictEqual(verifySignature(5, 9999999999, undefined, NOW), false);
});