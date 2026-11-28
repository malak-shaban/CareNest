import { prisma } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError } from "../utils/errors.js";

export async function devAuth(req, res, next) {
  try {
    if (env.nodeEnv === "production") {
      throw new AppError(401, "Authentication required");
    }

    const id = Number(req.header("x-user-id"));
    if (!Number.isInteger(id) || id < 1) {
      throw new AppError(401, "Authentication required");
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) {
      throw new AppError(401, "Authentication required");
    }

    req.user = { id: user.id, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}