// Smoke-Tests: Jede Karte rendert mit einem nachgebauten Home Assistant, jeder Editor lädt.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { fakeHass } from "./fake-hass.js";

const warte = (ms = 30) => new Promise((r) => setTimeout(r, ms));

// Karten in Karten (Bereich, Raumwahl …) bekommen von HA fertige Elemente; hier reicht ein leeres.
window.loadCardHelpers = async () => ({
  createCardElement: (cfg) => Object.assign(document.createElement("div"), { setConfig() {}, config: cfg }),
});
// Das Bündel als klassisches Skript ausführen, wie HA es lädt (vor dem Sammeln der Tests: Typen kommen daraus).
new Function(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../dist/pebble-cards.js"), "utf8"))();

// Alle Karten im Kartenpicker, dazu registrierte Karten, die dort bewusst fehlen.
const typen = () => [...window.customCards.map((k) => k.type), "pebble-assistant-section"];

describe("Registrierung", () => {
  it("meldet alle Karten im Kartenpicker an", () => {
    expect(typen().length).toBeGreaterThanOrEqual(35);
    for (const k of window.customCards) {
      expect(customElements.get(k.type), k.type).toBeTruthy();
      expect(k.name, k.type).toBeTruthy();
      expect(k.name, k.type).not.toMatch(/^picker\./);
      expect(k.description, k.type).toBeTruthy();
    }
  });
});

describe.each(["en", "de"])("Karten (%s)", (sprache) => {
  it.each(typen())("%s rendert ohne Fehler", async (typ) => {
    const hass = fakeHass();
    hass.language = hass.locale.language = sprache;
    const Klasse = customElements.get(typ);
    const stub = Klasse.getStubConfig?.(hass, Object.keys(hass.states), Object.keys(hass.states)) ?? {};
    const el = document.createElement(typ);
    el.setConfig({ ...stub, type: `custom:${typ}` });
    document.body.appendChild(el);
    el.hass = hass;
    await warte();
    el.hass = { ...hass }; // zweites Update wie bei einer Zustandsänderung
    await warte();
    const inhalt = el.shadowRoot?.innerHTML ?? el.innerHTML;
    expect(inhalt.length, typ).toBeGreaterThan(0);
    expect(inhalt, typ).not.toMatch(/undefined|NaN|\[object Object\]/);
    expect(typeof (el.getCardSize?.() ?? 1), typ).toBe("number");
    el.remove();
  });
});

describe("Editoren", () => {
  it.each(typen())("%s: Editor lädt", async (typ) => {
    const hass = fakeHass();
    const Klasse = customElements.get(typ);
    const stub = Klasse.getStubConfig?.(hass, Object.keys(hass.states), Object.keys(hass.states)) ?? {};
    const config = { ...stub, type: `custom:${typ}` };
    if (Klasse.getConfigElement) {
      const ed = await Klasse.getConfigElement();
      expect(ed, typ).toBeTruthy();
      ed.hass = hass;
      ed.setConfig?.(config);
      document.body.appendChild(ed);
      await warte();
      ed.remove();
    } else if (Klasse.getConfigForm) {
      const form = Klasse.getConfigForm();
      expect(Array.isArray(form.schema), typ).toBe(true);
      const namen = [];
      const sammle = (liste) => {
        for (const s of liste) {
          if (s.name) namen.push(s);
          if (Array.isArray(s.schema)) sammle(s.schema);
        }
      };
      sammle(form.schema);
      for (const s of namen) {
        const label = form.computeLabel?.(s);
        if (label !== undefined) expect(String(label), `${typ}.${s.name}`).not.toMatch(/^(undefined|[a-z]+\.label\.)/);
        form.computeHelper?.(s);
      }
      form.assertConfig?.(config);
    } else {
      throw new Error(`${typ} hat keinen Editor`);
    }
  });
});
