import path from "node:path";
import fs from "node:fs";
import { AppError } from "../../common/utils/errors.js";
import { UPLOAD_DIR } from "../../config/upload.js";
import { createSignedQuery, verifySignature } from "../../common/utils/signedUrl.js";
import { assertCanAccessChild } from "../reports/reports.service.js";
import { findFileWithOwner } from "./files.repository.js";

function resolveStoredFile(file) {
  const absolutePath = path.resolve(UPLOAD_DIR, path.basename(file.fileUrl));
  if (!fs.existsSync(absolutePath)) {
    throw new AppError(404, "File not found");
  }
  return { absolutePath, fileType: file.fileType };
}

export async function getFileForUser(user, fileId) {
  const file = await findFileWithOwner(fileId);
  if (!file) {
    throw new AppError(404, "File not found");
  }

  assertCanAccessChild(user, file.report.child);

  if (user.role === "family" && file.report.type === "specialist") {
    throw new AppError(404, "File not found");
  }

  return resolveStoredFile(file);
}

export async function createFileLink(user, fileId) {
  await getFileForUser(user, fileId);

  const { expires, sig } = createSignedQuery(fileId);
  return {
    url: `/files/${fileId}/content?expires=${expires}&sig=${sig}`,
    expires_at: new Date(expires * 1000).toISOString(),
  };
}

export async function getFileBySignature(fileId, expires, sig) {
  if (!verifySignature(fileId, expires, sig)) {
    throw new AppError(403, "Invalid or expired link");
  }

  const file = await findFileWithOwner(fileId);
  if (!file) {
    throw new AppError(404, "File not found");
  }

  return resolveStoredFile(file);
}