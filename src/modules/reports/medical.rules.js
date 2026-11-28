import { MEDICAL_INTERVAL_MONTHS } from "../../common/constants/medical.js";

export function intervalForHealthStatus(healthStatus) {
  const months = MEDICAL_INTERVAL_MONTHS[healthStatus];
  if (!months) {
    throw new Error(`Unknown health status: ${healthStatus}`);
  }
  return months;
}

export function addMonthsUTC(date, months) {
  const d = new Date(date);
  const day = d.getUTCDate();
  const result = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export function nextMedicalDueDate(lastCheckupDate, intervalMonths) {
  return addMonthsUTC(lastCheckupDate, intervalMonths);
}

export function isDiagnosisRequired(healthStatus) {
  return healthStatus !== "normal";
}
export function isMedicalCheckupDue(lastCheckupDate, intervalMonths, now) {
  if (!lastCheckupDate) return true;
  return nextMedicalDueDate(lastCheckupDate, intervalMonths) <= now;
}