import express from "express";
import reportsRouter from "./modules/reports/reports.routes.js";
import filesRouter from "./modules/files/files.routes.js";
import { errorHandler } from "./common/middleware/errorHandler.js";
import { mountSwagger } from "./config/swagger.js";

export const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

mountSwagger(app);
app.use(reportsRouter);
app.use(filesRouter);

app.use(errorHandler);