import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**",
    ".next-release/**",
    "out/**",
    "build/**",
    "test-results/**",
    "tmp/**",
    "next-env.d.ts",
    "public/pdf.worker.min.mjs",
  ]),
]);
