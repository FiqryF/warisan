import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function read(path: string) {
  return readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
}

const dbml = read("docs/architecture/database.dbml");
const ddl = read("supabase/migrations/20261208010200_application_tables.sql");
const foreignKeys = read(
  "supabase/migrations/20261208010300_relationships.sql",
);

const postBaselineTables = new Set([
  "regeneration_public_summaries",
  "midtrans_payments",
  "workshop_tickets",
]);

describe("Phase 7.2 migration baseline", () => {
  it("preserves DBML table and column definitions and enables RLS before grants", () => {
    const expected = [
      ...dbml.matchAll(/^Table (\w+) \{\r?\n([\s\S]*?)^}/gm),
    ].filter(([, name]) => !postBaselineTables.has(name));
    const actual = [
      ...ddl.matchAll(/^CREATE TABLE public\.(\w+) \(\r?\n([\s\S]*?)^\);/gm),
    ];
    expect(expected).toHaveLength(34);
    expect(actual.map(([, name]) => name)).toEqual(
      expected.map(([, name]) => name),
    );

    for (let index = 0; index < expected.length; index++) {
      const [, name, source] = expected[index];
      const expectedColumns = [
        ...source
          .split(/  indexes \{/)[0]
          .matchAll(/^  (\w+) ([\w(),]+)(?: \[(.*)\])?\s*$/gm),
      ].map(([, field, type, attributes = ""]) => {
        const defaultValue = attributes
          .match(/default: (.*)$/)?.[1]
          .replace(/^\x60|\x60$/g, "");
        return [
          field,
          type.replace(/^vector/, "extensions.vector"),
          attributes.includes("not null") ? "NOT NULL" : "",
          defaultValue ? `DEFAULT ${defaultValue}` : "",
          attributes.includes("pk") ? "PRIMARY KEY" : "",
          attributes.includes("unique") ? "UNIQUE" : "",
        ]
          .filter(Boolean)
          .join(" ");
      });
      const actualColumns = actual[index][2]
        .split(/\r?\n/)
        .map((line) => line.trim().replace(/,$/, ""))
        .filter((line) => line && !line.startsWith("PRIMARY KEY ("));
      expect(actualColumns, name).toEqual(expectedColumns);
      expect(ddl).toContain(
        `ALTER TABLE public.${name} ENABLE ROW LEVEL SECURITY;`,
      );
      expect(ddl).toContain(
        `REVOKE ALL ON public.${name} FROM PUBLIC, anon, authenticated, service_role;`,
      );
    }
  });

  it("preserves the 51 internal relationships and the managed Auth link", () => {
    const expected = [
      ...dbml.matchAll(/^Ref: (\w+)\.(\w+) [<-] (\w+)\.(\w+)/gm),
    ]
      .filter(([, , , child]) => !postBaselineTables.has(child))
      .map(([, parent, pk, child, fk]) => `${child}.${fk} -> ${parent}.${pk}`);
    const actual = [
      ...foreignKeys.matchAll(
        /ALTER TABLE public\.(\w+) ADD CONSTRAINT \w+\s+FOREIGN KEY \((\w+)\) REFERENCES public\.(\w+) \((\w+)\)/g,
      ),
    ].map(([, child, fk, parent, pk]) => `${child}.${fk} -> ${parent}.${pk}`);
    expect(expected).toHaveLength(51);
    expect(actual).toEqual(expected);
    expect(foreignKeys).toMatch(
      /ALTER TABLE public\.profiles ADD CONSTRAINT profiles_auth_user_fkey\s+FOREIGN KEY \(id\) REFERENCES auth\.users \(id\)/,
    );
  });
});
