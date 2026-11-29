import { VACCINE_SCHEDULE } from "./vaccines.config.js";
import { addMonthsUTC } from "./medical.rules.js";

export function addDaysUTC(date, days) {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days));
}

export function vaccineDueDate(birthDate, vaccine) {
  if (vaccine.dueAfterMonths !== undefined) {
    return addMonthsUTC(birthDate, vaccine.dueAfterMonths);
  }
  return addDaysUTC(birthDate, vaccine.dueAfterDays ?? 0);
}

export function vaccinesToRemind(
  birthDate,
  now,
  knownCodes,
  leadDays,
  schedule = VACCINE_SCHEDULE
) {
  const horizon = addDaysUTC(now, leadDays);
  return schedule.filter(
    (v) => !knownCodes.has(v.code) && vaccineDueDate(birthDate, v) <= horizon
  );
}
export function vaccinesToCreate(
  birthDate,
  now,
  knownCodes,
  leadDays,
  lookbackDays,
  schedule = VACCINE_SCHEDULE
) {
  const from = addDaysUTC(now, -lookbackDays);
  const to = addDaysUTC(now, leadDays);
  return schedule.filter((v) => {
    if (knownCodes.has(v.code)) return false;
    const due = vaccineDueDate(birthDate, v);
    return due >= from && due <= to;
  });
}