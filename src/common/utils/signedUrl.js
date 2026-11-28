import crypto from "node:crypto";
import { env } from "../../config/env.js";

function sign(fileId, expires) {
  return crypto
    .createHmac("sha256", env.fileUrlSecret)
    .update(`${fileId}.${expires}`)
    .digest("hex");
}

export function createSignedQuery(fileId, now = Date.now()) {
  const expires = Math.floor(now / 1000) + env.fileUrlTtlSeconds;
  return { expires, sig: sign(fileId, expires) };
}

export function verifySignature(fileId, expires, sig, now = Date.now()) {
  const exp = Number(expires);
  if (!Number.isInteger(exp) || typeof sig !== "string") return false;
  if (exp < Math.floor(now / 1000)) return false;

  const expected = Buffer.from(sign(fileId, exp));
  const given = Buffer.from(sig);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}