// Prüft alle Teile aus src/ zusammen, so wie build.mjs sie verbindet: unbekannte und ungenutzte Namen
// über Dateigrenzen hinweg. Meldet Fundstellen als src/<datei>:<zeile>.
import { readFileSync, readdirSync } from "node:fs";
import { ESLint } from "eslint";
import globals from "globals";

const ordner = new URL("../src/", import.meta.url);
const teile = readdirSync(ordner)
  .filter((f) => f.endsWith(".js"))
  .sort();
const karte = []; // Zeile im Ganzen → [datei, zeile]
let text = "(() => {\nconst VERSION = '';\n";
karte.push(null, null);
for (const f of teile) {
  const zeilen = readFileSync(new URL(f, ordner), "utf8").split("\n");
  zeilen.forEach((_, i) => karte.push([f, i + 1]));
  text += zeilen.join("\n") + "\n";
}
text += "})();\n";

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: {
    linterOptions: { reportUnusedDisableDirectives: "off" },
    languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: { ...globals.browser } },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
      "no-redeclare": "error",
    },
  },
});
const [ergebnis] = await eslint.lintText(text, { filePath: "bundle.js" });
let fehler = 0;
for (const m of ergebnis.messages) {
  const ort = karte[m.line - 1];
  const wo = ort ? `src/${ort[0]}:${ort[1]}` : `bundle:${m.line}`;
  console.log(`${m.severity === 2 ? "Fehler" : "Hinweis"} ${wo}  ${m.message}  (${m.ruleId})`);
  if (m.severity === 2) fehler++;
}
console.log(`${ergebnis.messages.length} Meldungen, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
