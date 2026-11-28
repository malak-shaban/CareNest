import express from "express";
import { env } from "./config/env.js";
import reportsRouter from "./modules/reports/reports.routes.js";
import { errorHandler } from "./common/middleware/errorHandler.js";
import { startScheduler } from "./jobs/scheduler.js";
import filesRouter from "./modules/files/files.routes.js";
import { mountSwagger } from "./config/swagger.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});
mountSwagger(app);
app.use(reportsRouter);
app.use(filesRouter);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
  startScheduler();
});