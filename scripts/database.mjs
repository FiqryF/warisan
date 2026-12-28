import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";
import { parseEnv } from "node:util";
import { format, resolveConfig } from "prettier";

const project = "dodcgsuvunvkeihxmtmi";
const fileEnv = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : {};
const env = { ...fileEnv, ...process.env };
const cliEnv = {
  ...process.env,
  SUPABASE_DB_PASSWORD: env.SUPABASE_DB_PASSWORD,
  SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN,
};
const target = "--remote=" + project;
const [action, ...options] = process.argv.slice(2);
const url = URL.parse(env.NEXT_PUBLIC_SUPABASE_URL ?? "");

if (
  env.SUPABASE_PROJECT_REF !== project ||
  url?.href !== `https://${project}.supabase.co/`
) {
  process.stderr.write(
    `Set the matching project reference and HTTPS URL for development (${project}) in .env.local.\n`,
  );
  process.exit(1);
}
delete cliEnv.SUPABASE_YES;
delete cliEnv.SUPABASE_SECRET_KEY;
delete cliEnv.SUPABASE_SERVICE_ROLE_KEY;

function run(args, capture = false) {
  const command = spawnSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", ...args],
    {
      env: cliEnv,
      encoding: "utf8",
      maxBuffer: 12 * 1024 * 1024,
      stdio: ["inherit", "pipe", "pipe"],
    },
  );
  const scrub = (output) =>
    [env.SUPABASE_DB_PASSWORD, env.SUPABASE_ACCESS_TOKEN]
      .filter(Boolean)
      .reduce(
        (result, secret) =>
          result
            .replaceAll(secret, "[REDACTED]")
            .replaceAll(encodeURIComponent(secret), "[REDACTED]"),
        output ?? "",
      );
  process.stderr.write(scrub(command.stderr));
  if (command.status !== 0 || !capture)
    process.stdout.write(scrub(command.stdout));
  if (command.status !== 0) process.exit(command.status ?? 1);
  return scrub(command.stdout);
}

function verifySchema() {
  const output = run(
    [
      "db",
      "query",
      target,
      "--read-only",
      "--output",
      "json",
      "--file",
      "supabase/tests/verify-schema.sql",
    ],
    true,
  );
  const [inventory] = JSON.parse(output).rows;
  const {
    column_catalog: actualColumns,
    relationship_catalog: actualRelations,
    table_names: tableNames,
    bucket_names: buckets,
    ...counts
  } = inventory;
  const baseline = readFileSync("docs/architecture/database.dbml", "utf8");
  const definitions = [
    ...baseline.matchAll(/^Table (\w+) \{\r?\n([\s\S]*?)^}/gm),
  ];
  const expectedColumns = new Map();
  for (const [, table, definition] of definitions) {
    const rawColumns = definition.split("  indexes {")[0];
    for (const [, column, type, flags = ""] of rawColumns.matchAll(
      /^ {2}(\w+) ([\w(),]+)(?: \[(.*)\])?$/gm,
    )) {
      const sqlType = type
        .replace(/^varchar/, "character varying")
        .replace(/^timestamptz$/, "timestamp with time zone")
        .replace(/^vector/, "extensions.vector");
      const defaultValue =
        flags.match(/default: (.*)$/)?.[1].replace(/^\x60|\x60$/g, "") ?? null;
      expectedColumns.set(`${table}.${column}`, [
        sqlType,
        flags.includes("not null"),
        defaultValue,
        flags.includes("generated stored"),
      ]);
    }
  }
  const expectedRelations = [
    ...baseline.matchAll(/^Ref: (\w+)\.(\w+) [<-] (\w+)\.(\w+)/gm),
  ].map(([, parent, pk, child, fk]) => `${child}.${fk} -> ${parent}.${pk}`);
  const relationNames = actualRelations.map(
    ({ child, fk, parent, pk }) => `${child}.${fk} -> ${parent}.${pk}`,
  );
  const sorted = (values) =>
    JSON.stringify(
      [...values].sort((left, right) => {
        if (left === right) return 0;
        return left < right ? -1 : 1;
      }),
    );
  const mismatches = actualColumns.filter((column) => {
    const expected = expectedColumns.get(
      `${column.table_name}.${column.column_name}`,
    );
    const actualDefault =
      column.default_value?.replace(/::(?:character varying|text)$/, "") ??
      null;
    // format_type omits the extension schema when it is on the search path.
    const actualType = column.type.replace(
      /^vector(?=\()/u,
      "extensions.vector",
    );
    return (
      !expected ||
      expected[0] !== actualType ||
      expected[1] !== column.required ||
      expected[2] !== actualDefault ||
      expected[3] !== column.generated
    );
  });
  if (
    sorted(tableNames) !== sorted(definitions.map(([, table]) => table)) ||
    sorted(relationNames) !== sorted(expectedRelations) ||
    actualColumns.length !== expectedColumns.size ||
    mismatches.length ||
    Number(counts.application_tables) !== definitions.length ||
    Number(counts.primary_keys) !== definitions.length ||
    Number(counts.internal_relationships) !== expectedRelations.length ||
    Number(counts.auth_relationships) !== 1 ||
    !counts.all_rls ||
    !counts.vector_768 ||
    !counts.protected_privileges ||
    !counts.private_buckets_protected ||
    Number(counts.storage_policies) !== 9 ||
    !buckets.includes("upload-staging") ||
    Number(counts.storage_buckets) !== 12
  ) {
    const columns = mismatches.map(
      ({ table_name, column_name }) => table_name + "." + column_name,
    );
    throw new Error(
      `Applied schema differs from baseline. Column differences: ${columns.join(", ") || "none"}.`,
    );
  }
  process.stdout.write(
    JSON.stringify({ ...counts, schemasMatchDbml: true }, null, 2) + "\n",
  );
}

switch (action) {
  case "inspect":
    run([
      "db",
      "query",
      target,
      "--read-only",
      "--file",
      "supabase/tests/inspect-development.sql",
    ]);
    run(["migration", "list", target]);
    break;
  case "dry-run":
    run(["db", "push", target, "--dry-run", "--skip-vault"]);
    break;
  case "apply-regeneration-summary": {
    if (
      options.length !== 1 ||
      options[0] !== "--approved-regeneration-development"
    ) {
      process.stderr.write(
        "Explicit approval is required for the regeneration migration.\n",
      );
      process.exit(1);
    }
    const preview = JSON.parse(
      run(["db", "push", target, "--dry-run", "--skip-vault"], true),
    );
    if (
      preview.target?.project_ref !== project ||
      JSON.stringify(preview.migrations) !==
        JSON.stringify(["20261216010100_regeneration_public_summaries.sql"]) ||
      preview.seeds?.length !== 0 ||
      preview.roles?.length !== 0
    ) {
      throw new Error(
        "The approved regeneration migration must be the only pending change.",
      );
    }
    run(["db", "push", target, "--skip-vault", "--yes"]);
    break;
  }
  case "apply-workshop-midtrans": {
    if (
      options.length !== 1 ||
      options[0] !== "--approved-workshop-development"
    ) {
      process.stderr.write(
        "Explicit approval is required for the Phase 7.9 workshop migration.\n",
      );
      process.exit(1);
    }
    const preview = JSON.parse(
      run(["db", "push", target, "--dry-run", "--skip-vault"], true),
    );
    if (
      preview.target?.project_ref !== project ||
      JSON.stringify(preview.migrations) !==
        JSON.stringify(["20261216020100_workshop_midtrans_ticketing.sql"]) ||
      preview.seeds?.length !== 0 ||
      preview.roles?.length !== 0
    ) {
      throw new Error(
        "The approved Phase 7.9 migration must be the only pending change.",
      );
    }
    run(["db", "push", target, "--skip-vault", "--yes"]);
    break;
  }
  case "verify-regeneration-public":
    if (
      options.length !== 1 ||
      options[0] !== "--approved-regeneration-rollback"
    ) {
      process.stderr.write(
        "Explicit approval is required for the regeneration rollback fixture.\n",
      );
      process.exit(1);
    }
    run([
      "db",
      "query",
      target,
      "--file",
      "supabase/tests/verify-regeneration-public.sql",
      "--agent=no",
      "--yes",
    ]);
    break;
  case "verify":
    verifySchema();
    break;
  case "verify-culture-public":
    if (
      options.length !== 1 ||
      options[0] !== "--approved-culture-rollback-check"
    ) {
      process.stderr.write(
        "Pass --approved-culture-rollback-check only for the approved development fixture.\n",
      );
      process.exit(1);
    }
    run([
      "db",
      "query",
      target,
      "--file",
      "supabase/tests/verify-culture-public.sql",
      "--agent=no",
      "--yes",
    ]);
    break;
  case "test":
    if (options.length !== 1 || options[0] !== "--approved-rollback-tests") {
      process.stderr.write(
        "Passing --approved-rollback-tests requires explicit approval for development fixture execution.\n",
      );
      process.exit(1);
    }
    // Preserve the CLI's hosted confirmation prompt on the approved test path.
    process.exit(
      spawnSync(
        process.execPath,
        [
          "node_modules/supabase/dist/supabase.js",
          "db",
          "query",
          target,
          "--file",
          "supabase/tests/verify-integrity.sql",
          "--agent=no",
        ],
        { env: cliEnv, stdio: "inherit" },
      ).status ?? 1,
    );
    break;
  case "types": {
    verifySchema();
    const generated = run(
      ["gen", "types", target, "--lang", "typescript", "--schema", "public"],
      true,
    );
    if (
      !/^export type Database\b/m.test(generated) ||
      !/["']?knowledge_chunks["']?\s*:\s*\{/.test(generated)
    ) {
      process.stderr.write(
        "Type generation did not return the expected database baseline.\n",
      );
      process.exit(1);
    }
    const destination = "src/types/database.generated.ts";
    const formatted = await format(generated, {
      ...(await resolveConfig(destination)),
      filepath: destination,
    });
    writeFileSync(destination + ".tmp", formatted, "utf8");
    renameSync(destination + ".tmp", destination);
    break;
  }
  default:
    process.stderr.write(
      "Expected inspect, dry-run, verify, test, or types.\n",
    );
    process.exit(1);
}
