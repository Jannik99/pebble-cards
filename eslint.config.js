import js from "@eslint/js";
import globals from "globals";

// Die Teile in src/ teilen sich beim Bauen einen Gültigkeitsbereich (siehe build.mjs).
// Darum prüft `no-undef` hier nicht je Datei, sondern scripts/lint-bundle.mjs über alle Teile zusammen.
export default [
  { ignores: ["dist/", "node_modules/", "extras/webos-app/", "coverage/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: { ...globals.browser },
    },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-redeclare": "off",
    },
  },
  {
    files: ["*.js", "*.mjs", "scripts/**/*.mjs", "test/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.node, ...globals.browser } },
  },
];
