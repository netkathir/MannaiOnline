import { fixupConfigRules } from "@eslint/compat";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  globalIgnores([".next/**", "node_modules/**", "next-env.d.ts"]),
  ...fixupConfigRules(nextVitals),
  ...fixupConfigRules(nextTs),
  {
    name: "storefront/typescript-discipline",
    files: ["**/*.{ts,tsx,mts}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    name: "storefront/database-access-boundary",
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/repositories/**", "src/lib/prisma.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@prisma/client", message: "Database access belongs in src/repositories." },
            { name: "@/lib/prisma", message: "Only repositories may import the Prisma client." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
