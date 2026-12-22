import { notify } from "../notifications/notifier.js";
import path from "node:path";
import { AppError } from "../../common/utils/errors.js";
import { parsePeriodMonth, currentPeriodMonth } from "../../common/utils/dates.js";
import { calculateAgeInYears } from "../../common/utils/age.js";
import { FORM_TYPES } from "../../common/constants/forms.js";
import { UPLOAD_DIR, fileTypeOf } from "../../config/upload.js";
import {
  findChildById,
  findReport,
  createReport,
  updateReport,
  findReportWithChild,
  createReportFiles,
  findReportsPage,
  findReportDetails,
  findOpenFileReport,
  closeChildCase,
  findCompletedFileReport
} from "./reports.repository.js";
import { getFormTypeForChild, getFormByType, toPublicForm } from "./forms.util.js";
import { validateFormAnswers } from "./forms.validator.js";

export function assertCanAccessChild(user, child) {
  const family = child.family;
  const allowed =
    user.role === "admin" ||
    (user.role === "family" && family.userId === user.id) ||
    (user.role === "social_worker" && family.socialWorkerId === user.id);

  if (!allowed) {
    throw new AppError(404, "Child not found");
  }
}

async function loadChildForUser(user, childId) {
  const child = await findChildById(childId);
  if (!child) {
    throw new AppError(404, "Child not found");
  }
  assertCanAccessChild(user, child);
  return child;
}

export async function getMonthlyForm(user, childId, monthParam) {
  const periodMonth = monthParam ? parsePeriodMonth(monthParam) : currentPeriodMonth();
  if (!periodMonth) {
    throw new AppError(400, "month must be in YYYY-MM format");
  }

  const child = await loadChildForUser(user, childId);
  const formType = getFormTypeForChild(child.birthDate, periodMonth);

  return {
    child: { id: child.id, name: child.name },
    period_month: periodMonth.toISOString().slice(0, 10),
    age_at_period: calculateAgeInYears(child.birthDate, periodMonth),
    form_type: formType,
    questions: toPublicForm(getFormByType(formType)),
  };
}

export async function submitMonthlyReport(user, childId, body = {}) {
  if (body.type !== "family_monthly") {
    throw new AppError(400, "Only type family_monthly is supported for now");
  }
  if (user.role !== "family") {
    throw new AppError(403, "Only the family can submit this report");
  }

  const periodMonth = body.period_month
    ? parsePeriodMonth(body.period_month)
    : currentPeriodMonth();
  if (!periodMonth) {
    throw new AppError(400, "period_month must be in YYYY-MM format");
  }

  const child = await loadChildForUser(user, childId);
  //  منع إن الأسرة ترفع تقرير على حالة مقفولة
  if (child.status !== "active") {
    throw new AppError(409, "This case is closed");
  }

  const formType = getFormTypeForChild(child.birthDate, periodMonth);
  const result = validateFormAnswers(formType, body.form_data);
  if (!result.valid) {
    throw new AppError(400, "Validation failed", result.errors);
  }

  const existing = await findReport(child.id, "family_monthly", periodMonth);
  if (existing && !["pending", "late"].includes(existing.status)) {
    throw new AppError(409, "A report for this month was already submitted");
  }

  const data = {
    submittedBy: user.id,
    formType: formType === FORM_TYPES.SIX_PLUS ? "six_plus" : "under_6",
    formData: result.cleaned,
    needsAttention: result.needsAttention,
    status: "submitted",
    submittedAt: new Date(),
  };

  const report = existing
    ? await updateReport(existing.id, data)
    : await createReport({
      ...data,
      childId: child.id,
      type: "family_monthly",
      periodMonth,
    });
  if (report.needsAttention) {
    try {
      await notify(child.family.socialWorkerId, {
        type: "needs_attention",
        title: "حالة تحتاج متابعة",
        body: `التقرير الشهري للطفل ${child.name} فيه إجابات تحتاج مراجعة`,
        relatedType: "report",
        relatedId: report.id,
      });
    } catch (err) {
      console.error("Notification failed", err);
    }
  }
  return {
    id: report.id,
    child_id: report.childId,
    type: report.type,
    period_month: periodMonth.toISOString().slice(0, 10),
    form_type: formType,
    status: report.status,
    needs_attention: report.needsAttention,
    submitted_at: report.submittedAt,
  };
}
////////////////////////////////////////////////////////////////////////
const FILE_REPORT_SUBTYPES = {
  school: ["exam_grades", "enrollment_proof"],
  medical: ["vaccine", "checkup", "diagnosis"],
};
const ONE_PER_PERIOD = {
  school: ["exam_grades", "enrollment_proof"],
  medical: ["checkup"],
};

const NOTES_MAX_LENGTH = 1000;

async function createFileReport(user, childId, body) {
  if (user.role !== "family") {
    throw new AppError(403, "Only the family can submit this report");
  }
  if (!FILE_REPORT_SUBTYPES[body.type].includes(body.subtype)) {
    throw new AppError(400, `subtype must be one of: ${FILE_REPORT_SUBTYPES[body.type].join(", ")}`);
  }

  const periodMonth = body.period_month
    ? parsePeriodMonth(body.period_month)
    : currentPeriodMonth();
  if (!periodMonth) {
    throw new AppError(400, "period_month must be in YYYY-MM format");
  }

  let notes = null;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== "string" || body.notes.length > NOTES_MAX_LENGTH) {
      throw new AppError(400, `notes must be text (max ${NOTES_MAX_LENGTH} characters)`);
    }
    notes = body.notes.trim() || null;
  }

  const child = await loadChildForUser(user, childId);
  if (child.status !== "active") {
    throw new AppError(409, "This case is closed");
  }

  let report = await findOpenFileReport(child.id, body.type, body.subtype, periodMonth);

  if (!report && ONE_PER_PERIOD[body.type]?.includes(body.subtype)) {
    const done = await findCompletedFileReport(child.id, body.type, body.subtype, periodMonth);
    if (done) {
      throw new AppError(
        409,
        `A report of this type for this month already exists (report ${done.id}). Upload extra files to it instead.`
      );
    }
  }

  if (report) {
    report = await updateReport(report.id, {
      submittedBy: user.id,
      ...(notes !== null && { notes }),
    });
  } else {
    report = await createReport({
      childId: child.id,
      submittedBy: user.id,
      type: body.type,
      subtype: body.subtype,
      periodMonth,
      status: "pending",
      notes,
    });
  }

  return {
    id: report.id,
    child_id: report.childId,
    type: report.type,
    subtype: report.subtype,
    period_month: periodMonth.toISOString().slice(0, 10),
    status: report.status,
  };
}

export function createReportForChild(user, childId, body = {}) {
  if (body.type === "family_monthly") {
    return submitMonthlyReport(user, childId, body);
  }
  if (body.type === "incident") {
    return createIncidentReport(user, childId, body);
  }
  if (Object.hasOwn(FILE_REPORT_SUBTYPES, body.type)) {
    return createFileReport(user, childId, body);
  }
  throw new AppError(400, "Unsupported report type");
}
///////////////////////////////////////////////////////////
export async function addFilesToReport(user, reportId, files) {
  const report = await findReportWithChild(reportId);
  if (!report) {
    throw new AppError(404, "Report not found");
  }
  assertCanAccessChild(user, report.child);

  if (user.role !== "family") {
    throw new AppError(403, "Only the family can upload files");
  }
  if (!Object.hasOwn(FILE_REPORT_SUBTYPES, report.type) && report.type !== "incident") {
    throw new AppError(400, "This report type does not accept files");
  }
  if (report.child.status !== "active") {
    throw new AppError(409, "This case is closed");
  }
  if (report.status === "reviewed") {
    throw new AppError(409, "This report was already reviewed");
  }
  if (files.length === 0) {
    throw new AppError(400, "At least one file is required (field name: files)");
  }

  const saved = await createReportFiles(
    report.id,
    files.map((f) => ({
      fileUrl: path.posix.join(UPLOAD_DIR, f.filename),
      fileType: fileTypeOf(f.mimetype),
    }))
  );

  let status = report.status;
  if (["pending", "late"].includes(report.status)) {
    const updated = await updateReport(report.id, {
      status: "submitted",
      submittedAt: new Date(),
    });
    status = updated.status;
  }

  return {
    report: { id: report.id, type: report.type, subtype: report.subtype, status },
    files: saved.map((f) => ({ id: f.id, file_type: f.fileType })),
  };
}
const REPORT_TYPES = ["family_monthly", "school", "medical", "incident", "specialist"];
const REPORT_STATUSES = ["pending", "submitted", "late", "reviewed"];
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function dateOnly(date) {
  return date ? date.toISOString().slice(0, 10) : null;
}

function parsePositiveInt(value, fallback, name) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new AppError(400, `${name} must be a positive integer`);
  }
  return n;
}

function toReportSummary(r, filesCount) {
  return {
    id: r.id,
    type: r.type,
    subtype: r.subtype,
    form_type: r.formType === "six_plus" ? "6_plus" : r.formType,
    period_month: dateOnly(r.periodMonth),
    due_date: dateOnly(r.dueDate),
    status: r.status,
    needs_attention: r.needsAttention,
    submitted_at: r.submittedAt,
    files_count: filesCount,
  };
}

export async function listChildReports(user, childId, query = {}) {
  const child = await loadChildForUser(user, childId);

  const page = parsePositiveInt(query.page, 1, "page");
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_LIMIT, "limit"), MAX_LIMIT);

  const { type, status } = query;
  if (type !== undefined && !REPORT_TYPES.includes(type)) {
    throw new AppError(400, `type must be one of: ${REPORT_TYPES.join(", ")}`);
  }
  if (status !== undefined && !REPORT_STATUSES.includes(status)) {
    throw new AppError(400, `status must be one of: ${REPORT_STATUSES.join(", ")}`);
  }

  let needsAttention;
  if (query.needs_attention !== undefined) {
    if (query.needs_attention !== "true" && query.needs_attention !== "false") {
      throw new AppError(400, "needs_attention must be true or false");
    }
    needsAttention = query.needs_attention === "true";
  }

  const hideSpecialist = user.role === "family";
  if (hideSpecialist && type === "specialist") {
    return { data: [], pagination: { page, limit, total: 0, total_pages: 0 } };
  }

  const where = { childId: child.id };
  where.type = type ?? (hideSpecialist ? { not: "specialist" } : undefined);
  if (status) where.status = status;
  if (needsAttention !== undefined) where.needsAttention = needsAttention;

  const { items, total } = await findReportsPage(where, (page - 1) * limit, limit);

  return {
    data: items.map((r) => toReportSummary(r, r._count.files)),
    pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
  };
}

export async function getReportById(user, reportId) {
  const report = await findReportDetails(reportId);
  if (!report) {
    throw new AppError(404, "Report not found");
  }
  assertCanAccessChild(user, report.child);

  if (user.role === "family" && report.type === "specialist") {
    throw new AppError(404, "Report not found");
  }

  return {
    ...toReportSummary(report, report.files.length),
    child: { id: report.child.id, name: report.child.name },
    form_data: report.formData,
    notes: report.notes,
    files: report.files.map((f) => ({
      id: f.id,
      file_type: f.fileType,
      url: `/files/${f.id}`,
    })),
  };
}
export async function reviewReport(user, reportId) {
  const report = await findReportWithChild(reportId);
  if (!report) {
    throw new AppError(404, "Report not found");
  }
  assertCanAccessChild(user, report.child);

  if (user.role === "family") {
    throw new AppError(403, "Only the specialist or admin can review reports");
  }
  if (report.status !== "submitted") {
    throw new AppError(409, "Only submitted reports can be reviewed");
  }

  const updated = await updateReport(report.id, { status: "reviewed" });

  return {
    id: updated.id,
    type: updated.type,
    subtype: updated.subtype,
    status: updated.status,
    needs_attention: updated.needsAttention,
  };
}
const INCIDENT_KINDS = ["danger", "death"];
const INCIDENT_DESCRIPTION_MIN = 10;
const INCIDENT_DESCRIPTION_MAX = 2000;

async function createIncidentReport(user, childId, body) {
  if (user.role !== "family") {
    throw new AppError(403, "Only the family can report an incident");
  }
  if (!INCIDENT_KINDS.includes(body.kind)) {
    throw new AppError(400, `kind must be one of: ${INCIDENT_KINDS.join(", ")}`);
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < INCIDENT_DESCRIPTION_MIN || description.length > INCIDENT_DESCRIPTION_MAX) {
    throw new AppError(
      400,
      `description is required (${INCIDENT_DESCRIPTION_MIN} to ${INCIDENT_DESCRIPTION_MAX} characters)`
    );
  }

  const child = await loadChildForUser(user, childId);

  const report = await createReport({
    childId: child.id,
    submittedBy: user.id,
    type: "incident",
    periodMonth: currentPeriodMonth(),
    status: "submitted",
    needsAttention: true,
    formData: { kind: body.kind, description },
    submittedAt: new Date(),
  });
  if (body.kind === "death") {
    await closeChildCase(child.id);
  }

  try {
    await notify(child.family.socialWorkerId, {
      type: "incident",
      title: "بلاغ طارئ",
      body:
        body.kind === "death"
          ? `تم الإبلاغ عن وفاة الطفل ${child.name}`
          : `تم الإبلاغ عن خطر على الطفل ${child.name}`,
      relatedType: "report",
      relatedId: report.id,
    });
  } catch (err) {
    console.error("Notification failed", err);
  }

  return {
    id: report.id,
    child_id: report.childId,
    type: report.type,
    kind: body.kind,
    status: report.status,
    needs_attention: report.needsAttention,
    submitted_at: report.submittedAt,
  };
}