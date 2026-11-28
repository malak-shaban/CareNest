import { Router } from "express";
import { devAuth } from "../../common/middleware/devAuth.js";
import * as filesController from "./files.controller.js";

const router = Router();

router.get("/files/:id", devAuth, filesController.downloadFile);
router.post("/files/:id/link", devAuth, filesController.createLink);
router.get("/files/:id/content", filesController.downloadSigned);

export default router;