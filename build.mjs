// Baut dist/pebble-cards.js aus src/*.js.
// Die Teile teilen sich einen Gültigkeitsbereich (Dateinamen-Reihenfolge, in eine Funktion gekapselt);
// esbuild prüft die Syntax, verkleinert und übersetzt für ältere Browser (iPadOS 15).
// Aufruf: node build.mjs [--dev]   (--dev: lesbar, ohne Verkleinern)
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { transform } from "esbuild";

const dev = process.argv.includes("--dev");
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const teile = readdirSync(new URL("./src/", import.meta.url))
  .filter((f) => f.endsWith(".js"))
  .sort();

const kopf = `/*! Pebble Cards ${pkg.version} – calm, Apple-like cards for Home Assistant | MIT | https://github.com/Jannik99/pebble-cards */\n`;
const inhalt =
  `const VERSION = ${JSON.stringify(pkg.version)};\n` +
  teile.map((f) => `\n/* ===== src/${f} ===== */\n` + readFileSync(new URL(`./src/${f}`, import.meta.url), "utf8")).join("\n");
// In eine Funktion gekapselt: keine globalen Namen, auch wenn jemand die Datei als klassisches Skript einbindet.
const quelle = "(() => {\n" + inhalt + "\n})();\n";

const { code, warnings } = await transform(quelle, {
  loader: "js",
  minify: !dev,
  target: ["es2020", "safari15"],
  legalComments: "none",
  charset: "utf8",
  sourcefile: "pebble-cards.js",
});
for (const w of warnings) console.warn("Warnung:", w.text, w.location ? `(Zeile ${w.location.line})` : "");

mkdirSync(new URL("./dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("./dist/pebble-cards.js", import.meta.url), kopf + code);
console.log(
  `dist/pebble-cards.js ${pkg.version}: ${teile.length} Teile, ${Math.round((kopf + code).length / 1024)} KB${dev ? " (lesbar)" : ""}`,
);
