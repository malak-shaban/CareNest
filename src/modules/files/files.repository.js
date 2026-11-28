import { prisma } from "../../config/db.js";

export function findFileWithOwner(id) {
  return prisma.reportFile.findUnique({
    where: { id },
    select: {
      id: true,
      fileUrl: true,
      fileType: true,
      report: {
        select: {
          type: true,
          child: {
            select: {
              id: true,
              family: { select: { userId: true, socialWorkerId: true } },
            },
          },
        },
      },
    },
  });
}