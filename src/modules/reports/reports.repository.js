import { prisma } from "../../config/db.js";

export function findChildById(id) {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      birthDate: true,
      status: true,
      family: { select: { userId: true, socialWorkerId: true } },
    },
  });
}

export function findReport(childId, type, periodMonth) {
  return prisma.report.findFirst({ where: { childId, type, periodMonth } });
}

export function createReport(data) {
  return prisma.report.create({ data });
}

export function updateReport(id, data) {
  return prisma.report.update({ where: { id }, data });
}
/////////////////////////////////////////////////////////////////
export function findReportWithChild(id) {
  return prisma.report.findUnique({
    where: { id },
    include: {
      child: {
        select: {
          id: true,
          name: true,
          status: true,
          family: { select: { userId: true, socialWorkerId: true } },
        },
      },
    },
  });
}

export function createReportFiles(reportId, files) {
  return prisma.$transaction(
    files.map((f) =>
      prisma.reportFile.create({
        data: { reportId, fileUrl: f.fileUrl, fileType: f.fileType },
      })
    )
  );
}
///////////////////////////////////////////////////////
export async function findReportsPage(where, skip, take) {
  const [items, total] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      orderBy: [{ periodMonth: "desc" }, { id: "desc" }],
      skip,
      take,
      select: {
        id: true,
        type: true,
        subtype: true,
        formType: true,
        periodMonth: true,
        dueDate: true,
        status: true,
        needsAttention: true,
        submittedAt: true,
        _count: { select: { files: true } },
      },
    }),
    prisma.report.count({ where }),
  ]);
  return { items, total };
}

export function findReportDetails(id) {
  return prisma.report.findUnique({
    where: { id },
    include: {
      child: {
        select: {
          id: true,
          name: true,
          status: true,
          family: { select: { userId: true, socialWorkerId: true } },
        },
      },
      files: { select: { id: true, fileType: true } },
    },
  });
}
export function findOpenFileReport(childId, type, subtype, periodMonth) {
  return prisma.report.findFirst({
    where: { childId, type, subtype, periodMonth, status: { in: ["pending", "late"] } },
  });
}
export function findCompletedFileReport(childId, type, subtype, periodMonth) {
  return prisma.report.findFirst({
    where: { childId, type, subtype, periodMonth, status: { in: ["submitted", "reviewed"] } },
    select: { id: true },
  });
}
export function closeChildCase(id) {
  return prisma.child.update({ where: { id }, data: { status: "closed" } });
}