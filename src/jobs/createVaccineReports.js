import { prisma } from "../config/db.js";
import { notify } from "../modules/notifications/notifier.js";
import {
  VACCINE_REMINDER_LEAD_DAYS,
  VACCINE_LOOKBACK_DAYS,
  VACCINE_PROOF_GRACE_DAYS,
} from "../common/constants/schedule.js";
import {
  addDaysUTC,
  vaccineDueDate,
  vaccinesToCreate,
} from "../modules/reports/vaccines.rules.js";

export async function createDueVaccineReports(now = new Date()) {
  const children = await prisma.child.findMany({
    where: { status: "active" },
    select: {
      id: true,
      name: true,
      birthDate: true,
      family: { select: { userId: true } },
    },
  });

  let created = 0;

  for (const child of children) {
    const existing = await prisma.report.findMany({
      where: { childId: child.id, type: "medical", subtype: "vaccine" },
      select: { formData: true },
    });
    const knownCodes = new Set(
      existing.map((r) => r.formData?.vaccine_code).filter(Boolean)
    );

    const due = vaccinesToCreate(
      child.birthDate,
      now,
      knownCodes,
      VACCINE_REMINDER_LEAD_DAYS,
      VACCINE_LOOKBACK_DAYS
    );

    for (const vaccine of due) {
      const dueOn = vaccineDueDate(child.birthDate, vaccine);

      const report = await prisma.report.create({
        data: {
          childId: child.id,
          type: "medical",
          subtype: "vaccine",
          periodMonth: new Date(Date.UTC(dueOn.getUTCFullYear(), dueOn.getUTCMonth(), 1)),
          dueDate: addDaysUTC(dueOn, VACCINE_PROOF_GRACE_DAYS),
          status: "pending",
          formData: {
            vaccine_code: vaccine.code,
            vaccine_name: vaccine.name,
            vaccine_date: dueOn.toISOString().slice(0, 10),
          },
        },
      });
      created += 1;

      try {
        await notify(child.family.userId, {
          type: "vaccine_due",
          title: "موعد تطعيم",
          body: `موعد تطعيم الطفل ${child.name}: ${vaccine.name}`,
          relatedType: "report",
          relatedId: report.id,
        });
      } catch (err) {
        console.error("Notification failed", err);
      }
    }
  }

  return { checked: children.length, created };
}