import { env } from "./config/env.js";
import { app } from "./app.js";
import { startScheduler } from "./jobs/scheduler.js";

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
  startScheduler();
});