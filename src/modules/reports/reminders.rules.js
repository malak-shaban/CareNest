import { REMINDER_STEPS } from "../../common/constants/schedule.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfUTCDay(date) {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function daysOverdue(dueDate, now) {
  return Math.floor((startOfUTCDay(now) - startOfUTCDay(dueDate)) / DAY_MS);
}

export function nextReminderStep(remindersSent, overdueDays) {
  return (
    REMINDER_STEPS.find(
      (s) => s.sentBefore === remindersSent && overdueDays >= s.minOverdueDays
    ) ?? null
  );
}