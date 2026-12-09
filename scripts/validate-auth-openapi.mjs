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
