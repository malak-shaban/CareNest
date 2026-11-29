import cron from "node-cron";
import { env } from "../config/env.js";
import { createDueMonthlyReports } from "./createDueReports.js";
import { processOverdueReports } from "./processOverdueReports.js";
import { createDueMedicalReports } from "./createMedicalReports.js";
import { createDueSchoolReports } from "./createSchoolReports.js";
import { createDueVaccineReports } from "./createVaccineReports.js";

let running = false;

async function runStep(name, fn) {
  try {
    console.log(`[JOBS] ${name}:`, await fn());
  } catch (err) {
    console.error(`[JOBS] ${name} failed`, err);
  }
}

export async function runDailyJobs() {
  if (running) return;
  running = true;
  try {
    await runStep("createDueMonthlyReports", () => createDueMonthlyReports());
    await runStep("createDueMedicalReports", () => createDueMedicalReports());
    await runStep("createDueSchoolReports", () => createDueSchoolReports());
    await runStep("createDueVaccineReports", () => createDueVaccineReports());
    await runStep("processOverdueReports", () => processOverdueReports());
  } finally {
    running = false;
  }
}

export function startScheduler() {
  if (!env.schedulerEnabled) {
    console.log("[JOBS] scheduler disabled");
    return;
  }
  if (!cron.validate(env.schedulerCron)) {
    console.error(`[JOBS] invalid SCHEDULER_CRON: ${env.schedulerCron}`);
    return;
  }
  cron.schedule(env.schedulerCron, runDailyJobs, { timezone: env.schedulerTimezone });
  console.log(`[JOBS] scheduler started (${env.schedulerCron}, ${env.schedulerTimezone})`);
}
export const MEDICAL_REPORT_DUE_DAYS = 14;