#!/usr/bin/env node
/* Packs the Pebble TV app for one screen, with the Home Assistant address built in.
 *
 *   node pack.mjs --url http://homeassistant.local:8123 --room wohnzimmer [--path /dashboard-tv] [--params zoom=1.5]
 *                 [--page morgen=/dashboard-tv/morgen] [--out ipk] [--install <ares device>]
 *
 * Writes config.json (with a new "build" id) into a copy of the app, runs ares-package and, with --install,
 * ares-install for the named device (see `ares-setup-device --list`). Settings changed on the device only last
 * until a package with a new build id is installed, so a new address reaches every screen with one install.
 * Needs the webOS CLI (`npm install -g @webos-tools/cli`). */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const args = { path: "/dashboard-tv", params: "", out: "ipk", pages: {} };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const name = argv[i].replace(/^--/, "");
  const wert = argv[++i];
  if (wert === undefined) throw new Error(`--${name} needs a value`);
  if (name === "page") {
    const [seite, pfad] = wert.split("=");
    args.pages[seite] = pfad;
  } else args[name] = wert;
}
if (!/^https?:\/\/[^\s/]+/i.test(args.url || "")) {
  console.error("Usage: node pack.mjs --url http://<home-assistant>:8123 [--room <view path>] [--install <device>]");
  process.exit(1);
}
const room = (args.room || "").trim().toLowerCase().replace(/\s+/g, "-");
const config = {
  url: args.url.replace(/\/+$/, ""),
  path: "/" + args.path.replace(/^\/+|\/+$/g, ""),
  room,
  params: args.params.replace(/^[?&]+/, ""),
  pages: args.pages,
  build: new Date().toISOString(),
};

const app = JSON.parse(readFileSync(join(hier, "appinfo.json"), "utf8"));
const arbeit = mkdtempSync(join(tmpdir(), "pebbletv-"));
try {
  for (const datei of ["appinfo.json", "index.html", app.icon, app.largeIcon]) copyFileSync(join(hier, datei), join(arbeit, datei));
  writeFileSync(join(arbeit, "config.json"), JSON.stringify(config, null, 2) + "\n");
  const ziel = resolve(args.out, room || "standard");
  mkdirSync(ziel, { recursive: true });
  execFileSync("ares-package", ["--no-minify", "-o", ziel, arbeit], { stdio: "inherit" });
  const ipk = join(ziel, `${app.id}_${app.version}_all.ipk`);
  console.log(`\n${ipk}\n${JSON.stringify(config)}`);
  if (args.install) execFileSync("ares-install", ["--device", args.install, ipk], { stdio: "inherit" });
} finally {
  rmSync(arbeit, { recursive: true, force: true });
}
