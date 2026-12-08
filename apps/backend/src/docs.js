const fs = require("fs");
const path = require("path");
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");

const spek = YAML.parse(fs.readFileSync(path.join(__dirname, "..", "docs", "openapi.yaml"), "utf8"));
const router = express.Router();
router.get("/openapi.json", (req, res) => res.json(spek));
router.use("/", swaggerUi.serve, swaggerUi.setup(spek, { customSiteTitle: "API Herry Cool" }));
module.exports = router;
