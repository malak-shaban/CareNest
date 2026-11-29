import { prisma } from "../config/db.js";
import { currentPeriodMonth, dueDateWithMinimum } from "../common/utils/dates.js";
import {
  MONTHLY_REPORT_DUE_DAY,
  NEW_REPORT_MIN_DAYS,
} from "../common/constants/schedule.js";

function regularDueDate(periodMonth) {
  return new Date(
    Date.UTC(periodMonth.getUTCFullYear(), periodMonth.getUTCMonth(), MONTHLY_REPORT_DUE_DAY)
  );
}

export async function createDueMonthlyReports(
  periodMonth = currentPeriodMonth(),
  now = new Date(),
  { childId } = {}
) {
  const dueDate = dueDateWithMinimum(regularDueDate(periodMonth), now, NEW_REPORT_MIN_DAYS);

  const children = await prisma.child.findMany({
    where: { status: "active", ...(childId !== undefined && { id: childId }) },
    select: { id: true },
  });

  let created = 0;

  for (const child of children) {
    const existing = await prisma.report.findFirst({
      where: { childId: child.id, type: "family_monthly", periodMonth },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.report.create({
      data: {
        childId: child.id,
        type: "family_monthly",
        periodMonth,
        dueDate,
        status: "pending",
      },
    });
    created += 1;
  }

  return { checked: children.length, created };
}