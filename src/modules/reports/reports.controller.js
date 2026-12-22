import { removeFiles, assertRealFileTypes } from "../../config/upload.js"; import { AppError } from "../../common/utils/errors.js";
import * as reportsService from "./reports.service.js";

function parseChildId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(400, "Invalid child id");
  }
  return id;
}

export async function getMonthlyForm(req, res, next) {
  try {
    const childId = parseChildId(req.params.id);
    const data = await reportsService.getMonthlyForm(req.user, childId, req.query.month);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function submitReport(req, res, next) {
  try {
    const childId = parseChildId(req.params.id);
    const data = await reportsService.createReportForChild(req.user, childId, req.body ?? {});
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}
export async function uploadFiles(req, res, next) {
  try {
    const reportId = parseChildId(req.params.id);
    await assertRealFileTypes(req.files);
    const data = await reportsService.addFilesToReport(req.user, reportId, req.files ?? []);
    res.status(201).json(data);
  } catch (err) {
    await removeFiles(req.files);
    next(err);
  }
}
function parseReportId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(400, "Invalid report id");
  }
  return id;
}

export async function listReports(req, res, next) {
  try {
    const childId = parseChildId(req.params.id);
    res.json(await reportsService.listChildReports(req.user, childId, req.query));
  } catch (err) {
    next(err);
  }
}

export async function getReport(req, res, next) {
  try {
    const reportId = parseReportId(req.params.id);
    res.json(await reportsService.getReportById(req.user, reportId));
  } catch (err) {
    next(err);
  }
}
export async function reviewReport(req, res, next) {
  try {
    const reportId = parseReportId(req.params.id);
    res.json(await reportsService.reviewReport(req.user, reportId));
  } catch (err) {
    next(err);
  }
}