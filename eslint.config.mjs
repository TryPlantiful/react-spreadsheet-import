import { defineConfig } from "eslint/config"
import { fixupConfigRules } from "@eslint/compat"
import tseslint from "typescript-eslint"
import react from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"
import prettierRecommended from "eslint-plugin-prettier/recommended"
import globals from "globals"

export default defineConfig(
  { ignores: [".build", "dist", "dist-commonjs", "types", "docs-build"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.recommended,
      // eslint-plugin-react 7.37 still calls context APIs that ESLint 10 removed
      fixupConfigRules([react.configs.flat.recommended, react.configs.flat["jsx-runtime"]]),
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      parserOptions: { project: "./tsconfig.json" },
      globals: { ...globals.browser, ...globals.node },
    },
    settings: { react: { version: "detect" } },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-empty-function": "off",
      "react/prop-types": "off",
    },
  },
  prettierRecommended,
)
