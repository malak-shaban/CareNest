import { createDueMonthlyReports } from "./createDueReports.js";
import { processOverdueReports } from "./processOverdueReports.js";
import { prisma } from "../config/db.js";
import { createDueMedicalReports } from "./createMedicalReports.js";
import { createDueSchoolReports } from "./createSchoolReports.js";

try {
  console.log("createDueMonthlyReports:", await createDueMonthlyReports());
  console.log("createDueMedicalReports:", await createDueMedicalReports());
  console.log("createDueSchoolReports:", await createDueSchoolReports());
  console.log("processOverdueReports:", await processOverdueReports());
} finally {
  await prisma.$disconnect();
}