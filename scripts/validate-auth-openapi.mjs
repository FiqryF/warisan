import assert from "node:assert/strict";
import process from "node:process";
import SwaggerParser from "@apidevtools/swagger-parser";

const specification = await SwaggerParser.validate(
  "docs/api/authentication.openapi.yaml",
);
assert.equal(
  Object.values(specification.paths).flatMap((path) => Object.keys(path))
    .length,
  9,
);
process.stdout.write(
  "OpenAPI 3.1: 9 validated authentication/profile operations.\n",
);

const culture = await SwaggerParser.validate(
  "docs/api/cultural-archive.openapi.yaml",
);
assert.deepEqual(
  Object.keys(culture.paths).sort((a, b) => a.localeCompare(b)),
  ["/culture-categories", "/cultures", "/cultures/{slug}", "/maps/cultures"],
);
for (const route of Object.values(culture.paths))
  assert.deepEqual(Object.keys(route), ["get"]);
process.stdout.write(
  "OpenAPI 3.1: 4 validated Cultural Archive/GIS operations.\n",
);

const learning = await SwaggerParser.validate("docs/api/learning.openapi.yaml");
const learningOps = Object.values(learning.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(learningOps.length, 9);
assert.ok(
  learning.paths["/lessons/{id}/pronunciation"].get.responses["200"].content[
    "audio/mpeg"
  ],
);
process.stdout.write(
  "OpenAPI 3.1: 9 validated Cultural Learning operations.\n",
);

const regeneration = await SwaggerParser.validate(
  "docs/api/regeneration.openapi.yaml",
);
const regenerationOps = Object.values(regeneration.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(regenerationOps.length, 14);
process.stdout.write(
  "OpenAPI 3.1: 14 validated Cultural Regeneration operations.\n",
);

const workshop = await SwaggerParser.validate("docs/api/workshop.openapi.yaml");
const workshopOps = Object.values(workshop.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(workshopOps.length, 9);
process.stdout.write(
  "OpenAPI 3.1: 9 validated Cultural Tourism & Workshop operations.\n",
);

const payment = await SwaggerParser.validate("docs/api/payment.openapi.yaml");
const paymentOps = Object.values(payment.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(paymentOps.length, 3);
process.stdout.write(
  "OpenAPI 3.1: 3 validated Midtrans Sandbox Payment operations.\n",
);

const portfolio = await SwaggerParser.validate(
  "docs/api/portfolio.openapi.yaml",
);
const portfolioOps = Object.values(portfolio.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(portfolioOps.length, 8);
process.stdout.write(
  "OpenAPI 3.1: 8 validated Cultural Skill Portfolio operations.\n",
);

const aiAssistant = await SwaggerParser.validate(
  "docs/api/ai-assistant.openapi.yaml",
);
const aiOps = Object.values(aiAssistant.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(aiOps.length, 3);
process.stdout.write(
  "OpenAPI 3.1: 3 validated Cultural AI Assistant operations.\n",
);

const supporting = await SwaggerParser.validate(
  "docs/api/supporting-features.openapi.yaml",
);
const supportingOps = Object.values(supporting.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(supportingOps.length, 18);
process.stdout.write(
  "OpenAPI 3.1: 18 validated Supporting Features operations.\n",
);

const partnerDashboard = await SwaggerParser.validate(
  "docs/api/partner.openapi.yaml",
);
const partnerOps = Object.values(partnerDashboard.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(partnerOps.length, 17);
process.stdout.write(
  "OpenAPI 3.1: 17 validated Partner Dashboard operations.\n",
);

const adminDashboard = await SwaggerParser.validate(
  "docs/api/admin.openapi.yaml",
);
const adminOps = Object.values(adminDashboard.paths).flatMap((path) =>
  Object.keys(path),
);
assert.equal(adminOps.length, 22);
process.stdout.write("OpenAPI 3.1: 22 validated Admin Dashboard operations.\n");
