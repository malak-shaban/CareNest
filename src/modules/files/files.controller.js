import { AppError } from "../../common/utils/errors.js";
import { getFileForUser, createFileLink, getFileBySignature } from "./files.service.js";

function parseFileId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(400, "Invalid file id");
  }
  return id;
}

function sendStoredFile(res, absolutePath) {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Cache-Control", "private, no-store");
  res.sendFile(absolutePath);
}

export async function downloadFile(req, res, next) {
  try {
    const { absolutePath } = await getFileForUser(req.user, parseFileId(req.params.id));
    sendStoredFile(res, absolutePath);
  } catch (err) {
    next(err);
  }
}

export async function createLink(req, res, next) {
  try {
    res.json(await createFileLink(req.user, parseFileId(req.params.id)));
  } catch (err) {
    next(err);
  }
}

export async function downloadSigned(req, res, next) {
  try {
    const { absolutePath } = await getFileBySignature(
      parseFileId(req.params.id),
      req.query.expires,
      req.query.sig
    );
    sendStoredFile(res, absolutePath);
  } catch (err) {
    next(err);
  }
}