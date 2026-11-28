import { Router } from "express";
import { devAuth } from "../../common/middleware/devAuth.js";
import { upload } from "../../config/upload.js";
import * as reportsController from "./reports.controller.js";

const router = Router();

router.get("/children/:id/monthly-form", devAuth, reportsController.getMonthlyForm);
router.post("/children/:id/reports", devAuth, reportsController.submitReport);
router.post("/reports/:id/files", devAuth, upload.array("files", 5), reportsController.uploadFiles);
router.get("/children/:id/reports", devAuth, reportsController.listReports);
router.get("/reports/:id", devAuth, reportsController.getReport);
router.patch("/reports/:id/review", devAuth, reportsController.reviewReport);

export default router;