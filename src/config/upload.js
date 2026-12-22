import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import { AppError } from "../common/utils/errors.js";

export const UPLOAD_DIR = "uploads";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

const ALLOWED_TYPES = {
  "image/jpeg": { fileType: "image", ext: ".jpg" },
  "image/png": { fileType: "image", ext: ".png" },
  "application/pdf": { fileType: "pdf", ext: ".pdf" },
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) =>
    cb(null, `${crypto.randomUUID()}${ALLOWED_TYPES[file.mimetype].ext}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return cb(new AppError(400, "Only JPG, PNG or PDF files are allowed"));
    }
    cb(null, true);
  },
});

export function fileTypeOf(mimetype) {
  return ALLOWED_TYPES[mimetype].fileType;
}

export async function removeFiles(files = []) {
  await Promise.all(files.map((f) => fs.promises.unlink(f.path).catch(() => {})));
}
const SIGNATURES = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d],
};

export async function assertRealFileTypes(files = []) {
  for (const file of files) {
    const signature = Buffer.from(SIGNATURES[file.mimetype]);
    const header = Buffer.alloc(signature.length);
    const handle = await fs.promises.open(file.path, "r");
    try {
      await handle.read(header, 0, header.length, 0);
    } finally {
      await handle.close();
    }
    if (!header.equals(signature)) {
      throw new AppError(400, "File content does not match its type");
    }
  }
}