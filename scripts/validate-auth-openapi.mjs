import assert from "node:assert/strict";
import process from "node:process";
import SwaggerParser from "@apidevtools/swagger-parser";

const specification = await SwaggerParser.validate(
  "docs/api/authentication.openapi.yaml",
);
assert.equal(
  Object.values(specification.paths).flatMap((path) => Object.keys(path))
    .length,
  7,
);
process.stdout.write(
  "OpenAPI 3.1: 7 validated authentication/profile operations.\n",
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
assert.equal(learningOps.length, 8);
process.stdout.write(
  "OpenAPI 3.1: 8 validated Cultural Learning operations.\n",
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
