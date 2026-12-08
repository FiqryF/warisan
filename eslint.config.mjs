import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import prettier from "eslint-config-prettier/flat";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default defineConfig([
  { files: ["**/*.{js,mjs,cjs}"], extends: [js.configs.recommended] },
  { files: ["**/*.{ts,tsx}"], extends: [tseslint.configs.recommended] },
  { files: ["src/**/*.{ts,tsx}"], extends: [next.configs["core-web-vitals"]] },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    rules: {
      "no-console": "error",
    },
  },
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "playwright-report/**",
    "playwright/.cache/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);
