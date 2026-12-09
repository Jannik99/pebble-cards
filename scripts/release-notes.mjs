// Prints the CHANGELOG.md section for one version (used by the release workflow).
// Usage: node scripts/release-notes.mjs 1.0.0
import { readFileSync } from "node:fs";

const version = process.argv[2];
const text = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const start = text.indexOf(`\n## ${version}\n`);
if (start < 0) {
  console.error(`No section "## ${version}" in CHANGELOG.md`);
  process.exit(1);
}
const rest = text.slice(start + 1);
const end = rest.indexOf("\n## ", 4);
console.log((end < 0 ? rest : rest.slice(0, end)).replace(/^## .*\n/, "").trim());
