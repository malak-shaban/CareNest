import { AppError } from "../utils/errors.js";

export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { message: err.message, details: err.details },
    });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Invalid JSON body" } });
  }
    if (err.name === "MulterError") {
    const messages = {
      LIMIT_FILE_SIZE: "File too large (max 10 MB)",
      LIMIT_FILE_COUNT: "Too many files (max 5)",
      LIMIT_UNEXPECTED_FILE: "Unexpected field, the field name must be 'files' (max 5 files)",
    };
    return res.status(400).json({ error: { message: messages[err.code] || "Upload failed" } });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Invalid JSON body" } });
  }
  console.error(err);
  res.status(500).json({ error: { message: "Internal server error" } });
}