import { prisma } from "../config/db.js";
import { currentPeriodMonth } from "../common/utils/dates.js";
import { MONTHLY_REPORT_DUE_DAY } from "../common/constants/schedule.js";

function dueDateFor(periodMonth) {
  return new Date(
    Date.UTC(
      periodMonth.getUTCFullYear(),
      periodMonth.getUTCMonth(),
      MONTHLY_REPORT_DUE_DAY
    )
  );
}

export async function createDueMonthlyReports(periodMonth = currentPeriodMonth()) {
  const children = await prisma.child.findMany({
    where: { status: "active" },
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
        dueDate: dueDateFor(periodMonth),
        status: "pending",
      },
    });
    created += 1;
  }

  return { checked: children.length, created };
}