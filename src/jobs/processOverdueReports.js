import { prisma } from "../config/db.js";
import { notify } from "../modules/notifications/notifier.js";
import { REMINDER_STEPS } from "../common/constants/schedule.js";
import {
  startOfUTCDay,
  daysOverdue,
  nextReminderStep,
} from "../modules/reports/reminders.rules.js";
import { describeReport } from "../modules/reports/reminders.messages.js";

export async function processOverdueReports(now = new Date(), { childId } = {}) {
  const today = startOfUTCDay(now);

  const reports = await prisma.report.findMany({
    where: {
      dueDate: { lt: today },
      status: { in: ["pending", "late"] },
      remindersSent: { lt: REMINDER_STEPS.length },
      child: { status: "active" },
      ...(childId !== undefined && { childId }),
    },
    select: {
      id: true,
      type: true,
      subtype: true,
      formData: true,
      dueDate: true,
      remindersSent: true,
      child: {
        select: {
          name: true,
          family: { select: { userId: true, socialWorkerId: true } },
        },
      },
    },
  });

  const result = { checked: reports.length, familyReminders: 0, specialistAlerts: 0 };

  for (const report of reports) {
    const step = nextReminderStep(report.remindersSent, daysOverdue(report.dueDate, now));
    if (!step) continue;

    const claimed = await prisma.report.updateMany({
      where: {
        id: report.id,
        remindersSent: report.remindersSent,
        status: { in: ["pending", "late"] },
      },
      data: { status: "late", remindersSent: report.remindersSent + 1 },
    });
    if (claimed.count === 0) continue;

    const { name, family } = report.child;
    const label = describeReport(report);

    try {
      if (step.action === "family_reminder") {
        await notify(family.userId, {
          type: "report_overdue",
          title: "تقرير متأخر",
          body: `${label} المطلوب للطفل ${name} لم يتم رفعه بعد، برجاء رفعه في أقرب وقت`,
          relatedType: "report",
          relatedId: report.id,
        });
        result.familyReminders += 1;
      } else {
        await notify(family.socialWorkerId, {
          type: "report_overdue_escalation",
          title: "أسرة لم ترفع التقرير",
          body: `الأسرة لم ترفع ${label} المطلوب للطفل ${name} رغم التذكيرين`,
          relatedType: "report",
          relatedId: report.id,
        });
        result.specialistAlerts += 1;
      }
    } catch (err) {
      console.error("Notification failed", err);
    }
  }

  return result;
}