import fs from "node:fs";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

const spec = YAML.parse(
  fs.readFileSync(new URL("../docs/openapi.yaml", import.meta.url), "utf8")
);

export function mountSwagger(app) {
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));
}