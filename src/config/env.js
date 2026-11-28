import "dotenv/config";
import crypto from "node:crypto";

if (process.env.NODE_ENV === "production" && !process.env.FILE_URL_SECRET) {
  throw new Error("FILE_URL_SECRET is required in production");
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  schedulerEnabled: process.env.SCHEDULER_ENABLED !== "false",
  schedulerCron: process.env.SCHEDULER_CRON || "0 8 * * *",
  schedulerTimezone: process.env.SCHEDULER_TIMEZONE || "Africa/Cairo",
  fileUrlSecret: process.env.FILE_URL_SECRET || crypto.randomBytes(32).toString("hex"),
  fileUrlTtlSeconds: Number(process.env.FILE_URL_TTL_SECONDS) || 300,
};