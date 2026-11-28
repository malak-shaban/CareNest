import { prisma } from "../config/db.js";
import { calculateAgeInYears } from "../common/utils/age.js";
import { currentPeriodMonth } from "../common/utils/dates.js";
import { SCHOOL_REPORT_DUE_DAY } from "../common/constants/schedule.js";
import { schoolStageForAge, schoolSubtypesDue } from "../modules/reports/school.rules.js";

export async function createDueSchoolReports(periodMonth = currentPeriodMonth()) {
  const month = periodMonth.getUTCMonth() + 1;
  const dueDate = new Date(
    Date.UTC(periodMonth.getUTCFullYear(), periodMonth.getUTCMonth(), SCHOOL_REPORT_DUE_DAY)
  );

  const children = await prisma.child.findMany({
    where: { status: "active" },
    select: { id: true, birthDate: true },
  });

  let created = 0;

  for (const child of children) {
    const age = calculateAgeInYears(child.birthDate, periodMonth);
    const subtypes = schoolSubtypesDue(schoolStageForAge(age), month);

    for (const subtype of subtypes) {
      const existing = await prisma.report.findFirst({
        where: { childId: child.id, type: "school", subtype, periodMonth },
        select: { id: true },
      });
      if (existing) continue;

      await prisma.report.create({
        data: { childId: child.id, type: "school", subtype, periodMonth, dueDate, status: "pending" },
      });
      created += 1;
    }
  }

  return { checked: children.length, created };
}