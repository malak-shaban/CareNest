import { prisma } from "../config/db.js";
import { currentPeriodMonth } from "../common/utils/dates.js";
import { MEDICAL_REPORT_DUE_DAYS } from "../common/constants/schedule.js";
import { isMedicalCheckupDue } from "../modules/reports/medical.rules.js";

function addDaysUTC(date, days) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)
  );
}

export async function createDueMedicalReports(now = new Date()) {
  const periodMonth = currentPeriodMonth();

  const children = await prisma.child.findMany({
    where: { status: "active" },
    select: { id: true, medicalIntervalMonths: true },
  });

  let created = 0;

  for (const child of children) {
    const open = await prisma.report.findFirst({
      where: {
        childId: child.id,
        type: "medical",
        subtype: "checkup",
        status: { in: ["pending", "late"] },
      },
      select: { id: true },
    });
    if (open) continue;

    const last = await prisma.report.findFirst({
      where: {
        childId: child.id,
        type: "medical",
        subtype: "checkup",
        status: { in: ["submitted", "reviewed"] },
      },
      orderBy: { submittedAt: "desc" },
      select: { submittedAt: true },
    });

    if (!isMedicalCheckupDue(last?.submittedAt ?? null, child.medicalIntervalMonths, now)) {
      continue;
    }

    await prisma.report.create({
      data: {
        childId: child.id,
        type: "medical",
        subtype: "checkup",
        periodMonth,
        dueDate: addDaysUTC(now, MEDICAL_REPORT_DUE_DAYS),
        status: "pending",
      },
    });
    created += 1;
  }

  return { checked: children.length, created };
}