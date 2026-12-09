/* ───────────────────────── Gemeinsame Bausteine ───────────────────────── */

/* ───────────────────────── Sprache und Formate ─────────────────────────
 * Englisch ist die Grundsprache, Deutsch die Übersetzung. Maßgeblich ist die Profilsprache in HA
 * (hass.locale.language): „de…“ → Deutsch, alles andere → Englisch.
 * Jede Datei trägt ihre Texte selbst ein: texte({ "schluessel": ["English", "Deutsch"] }); Abruf mit tr("schluessel", { platzhalter }).
 * Platzhalter {name} werden aus vars ersetzt; ein Eintrag darf auch eine Funktion (vars) => Text sein (Mehrzahl).
 * Konfigurationsschlüssel und -werte (farbe: orange, layout: liste …) werden nie übersetzt.
 */
const TEXTE = { en: {}, de: {} };
function texte(eintraege) {
  for (const [k, [en, de]] of Object.entries(eintraege)) {
    TEXTE.en[k] = en;
    TEXTE.de[k] = de ?? en;
  }
}
let _letzterHass = null;
/** Zuletzt gesehenes hass merken (für Editor-Texte und Kartenwähler, die kein hass bekommen). */
const merkeHass = (hass) => {
  if (hass) _letzterHass = hass;
};
const aktHass = () => _letzterHass || document.querySelector("home-assistant")?.hass || null;
const haLocale = (hass) => (hass || aktHass())?.locale || { language: (hass || aktHass())?.language || navigator.language || "en" };
/** „de“ oder „en“. */
const uiSprache = (hass) => (/^de\b/i.test(haLocale(hass).language || "") ? "de" : "en");
/** Übersetzter Text zu einem Schlüssel; fehlt er, der englische Text, sonst der Schlüssel selbst. */
function tr(schluessel, vars, hass) {
  const s = TEXTE[uiSprache(hass)][schluessel] ?? TEXTE.en[schluessel] ?? schluessel;
  if (typeof s === "function") return s(vars || {});
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
}
/** Sprache für Intl (Texte wie Wochentage, Monate). */
const sprachLocale = (hass) => haLocale(hass).language || "en";
/** Zahlenformat wie in HA (Profil → Zahlenformat). */
function zahlLocale(hass) {
  const l = haLocale(hass);
  switch (l.number_format) {
    case "comma_decimal":
      return ["en-US", "en"];
    case "decimal_comma":
      return ["de", "es", "it"];
    case "space_comma":
      return ["fr", "sv", "cs"];
    case "system":
      return undefined;
    default:
      return l.language || "en";
  }
}
/** 12- oder 24-Stunden-Uhr wie in HA (Profil → Zeitformat). */
function zwoelfStunden(hass) {
  const l = haLocale(hass);
  if (l.time_format === "12") return true;
  if (l.time_format === "24") return false;
  const lang = l.time_format === "system" ? undefined : l.language;
  try {
    return !!new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hour12;
  } catch (_) {
    return false;
  }
}
/** Zahl in der HA-Locale formatieren (Intl.NumberFormat-Optionen). */
const zahlFormat = (n, opt = {}, hass) => {
  try {
    return new Intl.NumberFormat(zahlLocale(hass), opt).format(n);
  } catch (_) {
    return String(n);
  }
};
/** Prozentwert (0–100) in der HA-Locale: „40%“ englisch, „40 %“ deutsch. */
const prozent = (n, hass) => zahlFormat(n / 100, { style: "percent", maximumFractionDigits: 0 }, hass);
/** Uhrzeit (Stunde:Minute) in der HA-Locale. */
const fmtUhrzeit = (d, hass) =>
  new Date(d).toLocaleTimeString(
    sprachLocale(hass),
    zwoelfStunden(hass) ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hour12: false },
  );
/** Uhrzeit getrennt in Ziffern und Tageszeit (AM/PM, leer bei 24 h), z. B. für große Uhren mit kleinem „PM“. */
function fmtUhrzeitTeile(d, hass) {
  const zwoelf = zwoelfStunden(hass);
  const teile = new Intl.DateTimeFormat(
    sprachLocale(hass),
    zwoelf ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hour12: false },
  ).formatToParts(new Date(d));
  return {
    zeit: teile
      .filter((x) => x.type !== "dayPeriod")
      .map((x) => x.value)
      .join("")
      .trim(),
    periode: teile.find((x) => x.type === "dayPeriod")?.value || "",
  };
}
/** Datum in der HA-Sprache (Intl.DateTimeFormat-Optionen, z. B. { weekday: "long" }). */
const fmtDatum = (d, opt, hass) =>
  new Date(d).toLocaleDateString(haLocale(hass).date_format === "system" ? undefined : sprachLocale(hass), opt);

texte({
  "color.orange": ["Orange (on / attention)", "Orange (an / Achtung)"],
  "color.blau": ["Blue (water / window / info)", "Blau (Wasser / Fenster / Info)"],
  "color.gruen": ["Green (done / ok)", "Grün (fertig / ok)"],
  "color.rot": ["Red (error / alarm)", "Rot (Fehler / Alarm)"],
  "color.lila": ["Purple", "Lila"],
  "color.tuerkis": ["Cyan", "Türkis"],
  "color.grau": ["Grey (neutral)", "Grau (neutral)"],
});
/** Farbauswahl für Editoren. Die Werte (orange, blau …) bleiben deutsch, damit bestehende Dashboards gültig bleiben. */
const farbOptionen = () =>
  ["orange", "blau", "gruen", "rot", "lila", "tuerkis", "grau"].map((value) => ({ value, label: tr("color." + value) }));
/** Blasse Ampel-Flächen (Wohlfühlfeld, Zielbereich, Raumklima); Werte aus dem Theme. */
const ZONEN = { rot: "var(--pb-zone-schlecht)", gelb: "var(--pb-zone-mittel)", gruen: "var(--pb-zone-gut)" };
const PALETTE = ["orange", "blau", "gruen", "lila", "tuerkis", "rot", "grau"];

/* ───────────────────────── Design-Variablen (Theme-Schnittstelle) ─────────────────────────
 * Jede Karte rechnet ihre internen Variablen (--pb-…) auf :host aus. Reihenfolge:
 *   1. Pebble-Variable aus dem Theme (--pebble-…), falls gesetzt,
 *   2. passende HA-Standardvariable (--primary-text-color, --primary-color …),
 *   3. eingebaute Pebble-Vorgabe (hell bzw. dunkel).
 * Abgeleitete Werte (Flächen, Tönungen, Text auf Akzent) entstehen per color-mix() aus den Grundfarben,
 * sodass ein fremdes Theme mit nur --primary-color stimmige Akzentflächen bekommt.
 * Karten-CSS nutzt nur --pb-…; Themes setzen nur --pebble-…. Liste aller Variablen: docs/theming.md.
 * Felder: [intern, Theme-Variable ohne „--pebble-“, HA-Variablen (Reihenfolge), hell, dunkel (leer = wie hell)]
 */
const TOKENS = [
  [
    "font",
    "font-family",
    ["--primary-font-family"],
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Inter, system-ui, sans-serif',
  ],
  ["text", "text-color", ["--primary-text-color"], "#1D1D1F", "#F5F5F7"],
  ["text2", "secondary-text-color", ["--secondary-text-color"], "#6E6E73", "#98989D"],
  ["karte-voll", "card-background-solid", ["--card-background-color"], "#FAFAFC", "#1C1C1E"],
  ["text3", "tertiary-text-color", [], "color-mix(in srgb, var(--pb-text2) 75%, var(--pb-karte-voll))"],
  ["linie", "divider-color", ["--divider-color"], "#ECECF0", "#2C2C2E"],
  ["flaeche", "fill-color", [], "color-mix(in srgb, var(--pb-text) 6%, transparent)", "color-mix(in srgb, var(--pb-text) 8%, transparent)"],
  ["karte", "card-background", ["--ha-card-background", "--card-background-color"], "rgba(250,250,252,0.94)", "rgba(28,28,30,0.92)"],
  ["unschaerfe", "card-backdrop-filter", ["--ha-card-backdrop-filter"], "none"],
  [
    "schatten",
    "card-shadow",
    ["--ha-card-box-shadow"],
    "0 1px 2px rgba(0,0,0,0.05), 0 8px 24px rgba(30,40,80,0.08)",
    "0 1px 2px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.25)",
  ],
  ["rahmen-breite", "card-border-width", ["--ha-card-border-width"], "0px"],
  ["rahmen-farbe", "card-border-color", ["--ha-card-border-color", "--divider-color"], "transparent"],
  ["radius", "card-border-radius", ["--ha-card-border-radius"], "28px"],
  ["r-m", "radius-medium", [], "calc(var(--pb-radius) * 0.64)"],
  ["r-s", "radius-small", [], "calc(var(--pb-radius) * 0.43)"],
  ["akzent", "accent-color", ["--primary-color"], "#FF9500", "#FF9F0A"],
  ["tint", "tint-amount", [], "9%", "16%"],
  ["akzent-fuell", "accent-fill", [], "color-mix(in srgb, var(--pb-akzent) 75%, white)", "var(--pb-akzent)"],
  [
    "akzent-flaeche",
    "accent-surface",
    [],
    "color-mix(in srgb, var(--pb-akzent) var(--pb-tint), var(--pb-karte-voll))",
    "color-mix(in srgb, var(--pb-akzent) 18%, transparent)",
  ],
  [
    "akzent-text",
    "accent-text",
    [],
    "color-mix(in srgb, var(--pb-akzent) 55%, var(--pb-text))",
    "color-mix(in srgb, var(--pb-akzent) 70%, var(--pb-text))",
  ],
  [
    "akzent-auf",
    "on-accent-fill",
    [],
    "color-mix(in srgb, var(--pb-akzent) 40%, black)",
    "color-mix(in srgb, var(--pb-akzent) 16%, black)",
  ],
  ["auf-farbe", "on-color", ["--text-primary-color"], "#FFFFFF"],
  ["gruen", "success-color", ["--success-color"], "#34C759", "#30D158"],
  ["rot", "error-color", ["--error-color"], "#FF3B30", "#FF453A"],
  ["blau", "info-color", ["--info-color"], "#1D5BD6", "#0A84FF"],
  ["schalter-an", "switch-on-color", [], "var(--pb-gruen)"],
  ["schalter-aus", "switch-off-color", [], "var(--pb-linie)", "color-mix(in srgb, var(--pb-text) 16%, var(--pb-karte-voll))"],
  ["schalter-knopf", "switch-knob-color", [], "#FFFFFF"],
  ["dunkelknopf", "contrast-button", [], "var(--pb-text)"],
  ["dunkelknopf-text", "on-contrast-button", [], "var(--pb-karte-voll)"],
  ["zone-anteil", "zone-amount", [], "16%", "14%"],
];
/** Farbpalette der Karten (Hinweise, Termine, Ampeln …): [intern, Theme-Name, HA-Variable, hell, dunkel].
 *  Je Farbe gibt es drei Variablen: Grundfarbe, Fläche (-surface) und Text auf heller Fläche (-text). */
const PALETTE_FARBEN = [
  ["orange", "orange", "--orange-color", "#FF9500", "#FF9F0A"],
  ["blau", "blue", "--blue-color", "#1D5BD6", "#0A84FF"],
  ["gruen", "green", "--green-color", "#34C759", "#30D158"],
  ["rot", "red", "--red-color", "#FF3B30", "#FF453A"],
  ["lila", "purple", "--purple-color", "#AF52DE", "#BF5AF2"],
  ["tuerkis", "cyan", "--cyan-color", "#30B0C7", "#40C8E0"],
  ["grau", "grey", "--grey-color", "#8E8E93", "#98989D"],
];
for (const [n, en, ha, hell, dunkel] of PALETTE_FARBEN) {
  TOKENS.push([`c-${n}`, `color-${en}`, [ha], hell, dunkel]);
  TOKENS.push([`c-${n}-flaeche`, `color-${en}-surface`, [], `color-mix(in srgb, var(--pb-c-${n}) var(--pb-tint), var(--pb-karte-voll))`]);
  TOKENS.push([`c-${n}-text`, `color-${en}-text`, [], `color-mix(in srgb, var(--pb-c-${n}) 60%, var(--pb-text))`]);
}
// Ampel-Zonen (Wohlfühlfeld, Zielbereich, Raumklima): gut, mittel, schlecht.
TOKENS.push(["zone-gut", "zone-good", [], "color-mix(in srgb, var(--pb-c-gruen) var(--pb-zone-anteil), var(--pb-karte-voll))"]);
TOKENS.push(["zone-mittel", "zone-fair", [], "color-mix(in srgb, var(--pb-c-orange) var(--pb-zone-anteil), var(--pb-karte-voll))"]);
TOKENS.push(["zone-schlecht", "zone-poor", [], "color-mix(in srgb, var(--pb-c-rot) var(--pb-zone-anteil), var(--pb-karte-voll))"]);

const tokenWert = (pub, ha, wert) => `var(--pebble-${pub}, ${ha.reduceRight((rest, v) => `var(${v}, ${rest})`, wert)})`;
/** :host-Regeln mit allen internen Variablen; von allen Karten (auch der Chat-Karte) genutzt. */
const TOKEN_CSS = `
  :host {
    ${TOKENS.map(([n, pub, ha, hell]) => `--pb-${n}: ${tokenWert(pub, ha, hell)};`).join("\n    ")}
  }
  :host([dunkel]) {
    ${TOKENS.filter((t) => t[4])
      .map(([n, pub, ha, , dunkel]) => `--pb-${n}: ${tokenWert(pub, ha, dunkel)};`)
      .join("\n    ")}
  }
`;

const BASIS_CSS =
  TOKEN_CSS +
  `
  :host { display: block; font-family: var(--pb-font); color: var(--pb-text); -webkit-font-smoothing: antialiased; }
  * { box-sizing: border-box; }
  .wurzel { display: contents; }
  .karte { background: var(--pb-karte); border-radius: var(--pb-radius); box-shadow: var(--pb-schatten), inset 0 0 0 var(--pb-rahmen-breite) var(--pb-rahmen-farbe); backdrop-filter: var(--pb-unschaerfe); -webkit-backdrop-filter: var(--pb-unschaerfe); }
  .klein { font-size: 13px; color: var(--pb-text2); }
  .titel { font-size: 13px; font-weight: 600; color: var(--pb-text2); padding: 4px 8px 8px; }
  button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; padding: 0; -webkit-tap-highlight-color: transparent; }
  ha-icon, ha-state-icon { display: inline-flex; }
  .tippbar { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; cursor: pointer; }
  .tippbar:focus { outline: none; }
  .tippbar:focus-visible, button:focus-visible, .schalter:focus-visible { outline: var(--pebble-focus-width, 2px) solid var(--pebble-focus-color, var(--pb-akzent)); outline-offset: var(--pebble-focus-offset, 2px); }
  .nv { opacity: 0.45; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

/** SVG-Farbattribute mit var() in style umschreiben: fill="var(--pb-…)" → style="fill:var(--pb-…)".
 *  Präsentationsattribute verstehen var() nicht in jedem Browser, style schon. */
const SVG_FARBATTR = /\s(fill|stroke|stop-color)="([^"]*var\([^"]*)"/g;
const svgFarben = (html) =>
  html.includes('="var(') || html.includes("color-mix(")
    ? html.replace(/<(path|rect|circle|line|polyline|polygon|ellipse|stop|text|g)\b([^>]*?)(\/?)>/g, (m, tag, attr, zu) => {
        if (!SVG_FARBATTR.test(attr)) return m;
        SVG_FARBATTR.lastIndex = 0;
        const stil = [];
        attr = attr.replace(SVG_FARBATTR, (_, n, w) => {
          stil.push(`${n}:${w}`);
          return "";
        });
        const alt = attr.match(/\sstyle="([^"]*)"/);
        attr = alt
          ? attr.replace(alt[0], ` style="${alt[1].replace(/;?\s*$/, ";")}${stil.join(";")}"`)
          : `${attr} style="${stil.join(";")}"`;
        return `<${tag}${attr}${zu}>`;
      })
    : html;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const name = (hass, id) => hass?.states[id]?.attributes?.friendly_name || id;
const istAn = (st) => !!st && ["on", "open", "playing", "cleaning", "home", "active"].includes(st.state);
/** false bei fehlender, „unavailable“ oder „unknown“ Entität. */
const istVerfuegbar = (st) => !!st && !["unavailable", "unknown"].includes(st.state);
/** Nur http(s)- und relative Pfade zulassen (kein javascript: & Co.). */
const sichereUrl = (u) => {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) || (s.startsWith("/") && !s.startsWith("//")) ? s : "";
};
/** CSS-url(...) sicher bauen. */
const cssUrl = (u) =>
  `url("${sichereUrl(u)
    .replace(/[\\"]/g, "\\$&")
    .replace(/[\n\r]/g, "")}")`;
/** Zahl aus einem Zustand, nur wenn er wirklich numerisch ist (keine Zeitstempel). */
const alsZahl = (v) => {
  const n = Number(v);
  return v !== "" && v !== null && isFinite(n) ? n : NaN;
};
/** Palettenfarben als CSS-Werte (var(--pb-c-…)), damit Themes sie überschreiben können; hell/dunkel regelt das CSS. */
const farbName = (f) => (PALETTE.includes(f) ? f : "grau");
const fg = (f) => `var(--pb-c-${farbName(f)})`;
const bg = (f) => `var(--pb-c-${farbName(f)}-flaeche)`;
const tx = (f) => `var(--pb-c-${farbName(f)}-text)`;

function feuern(el, typ, detail) {
  el.dispatchEvent(new CustomEvent(typ, { detail, bubbles: true, composed: true }));
}
function mehrInfo(el, entityId) {
  if (entityId) feuern(el, "hass-more-info", { entityId });
}
/** Führt eine HA-Aktion aus (Format wie tap_action im UI-Editor). HA selbst übernimmt Bestätigung, Navigation,
 *  Dienste, Assist usw. über das Ereignis „hass-action“ – wie bei den Standardkarten. */
function aktion(el, hass, a, entityId, art = "tap") {
  if (!a || a.action === "none") return;
  feuern(el, "hass-action", { config: { entity: a.entity || entityId, [art + "_action"]: a }, action: art });
}
/** Tippen und Halten (500 ms) an einem Element. Scrollen bricht ab; Enter/Leertaste lösen Tippen aus. */
function tippen(knoten, beiTipp, beiHalten) {
  let timer = null,
    gehalten = false,
    bewegt = false,
    x0 = 0,
    y0 = 0;
  knoten.classList.add("tippbar");
  if (knoten.tagName !== "BUTTON") {
    knoten.setAttribute("role", knoten.getAttribute("role") || "button");
    knoten.tabIndex = 0;
  }
  const stopp = () => {
    clearTimeout(timer);
    timer = null;
  };
  knoten.addEventListener("pointerdown", (e) => {
    gehalten = false;
    bewegt = false;
    x0 = e.clientX;
    y0 = e.clientY;
    if (beiHalten && e.isPrimary && e.button === 0)
      timer = setTimeout(() => {
        gehalten = true;
        beiHalten();
      }, 500);
  });
  knoten.addEventListener("pointermove", (e) => {
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) {
      bewegt = true;
      stopp();
    }
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((t) => knoten.addEventListener(t, stopp));
  knoten.addEventListener("contextmenu", (e) => e.preventDefault());
  knoten.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.detail === 0) {
      gehalten = bewegt = false;
    } // Tastatur-Klick
    if (!gehalten && !bewegt) beiTipp?.();
  });
  // <button> wird vom Browser selbst per Tastatur ausgelöst; nur andere Elemente brauchen das.
  if (knoten.tagName !== "BUTTON")
    knoten.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        beiTipp?.();
      }
    });
}

/** Vorlagen ({{ … }}) über HA rendern, sonst Text unverändert. */
class Vorlagen {
  constructor(beiAenderung) {
    this.werte = {};
    this.abos = {};
    this.beiAenderung = beiAenderung;
  }
  setze(hass, schluessel, text) {
    if (!text || !String(text).includes("{")) {
      this.werte[schluessel] = text ?? "";
      this._stopp(schluessel);
      return;
    }
    const alt = this.abos[schluessel];
    if (alt && alt.text === text) return;
    this._stopp(schluessel);
    const abo = { text, aus: null };
    this.abos[schluessel] = abo;
    hass.connection
      .subscribeMessage(
        (m) => {
          if (m.result !== undefined) {
            this.werte[schluessel] = String(m.result);
            this.beiAenderung();
          } else if (m.error) {
            this.werte[schluessel] = "";
            this.beiAenderung();
          }
        },
        { type: "render_template", template: text, strict: false },
      )
      .then((aus) => {
        if (this.abos[schluessel] === abo) abo.aus = aus;
        else aus();
      })
      .catch(() => {
        // Abo-Eintrag behalten (mit Fehler), damit derselbe kaputte Text nicht bei jedem hass-Update neu angefragt wird.
        if (this.abos[schluessel] === abo) abo.fehler = true;
        this.werte[schluessel] = "";
        this.beiAenderung();
      });
  }
  hole(s) {
    return this.werte[s] ?? "";
  }
  _stopp(s) {
    const a = this.abos[s];
    if (a?.aus) a.aus();
    delete this.abos[s];
  }
  alleStopp() {
    Object.keys(this.abos).forEach((s) => this._stopp(s));
  }
}

class PebbleKarte extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style></style><div class="wurzel"></div>`;
    this._vorlagen = new Vorlagen(() => this._zeichne());
  }
  /** Schlüssel, deren Änderung im Editor Abos/Ladevorgänge neu startet (Rest wird nur neu gezeichnet). */
  static get datenSchluessel() {
    return ["entity", "entities", "hours", "graph", "calendars", "weather", "progress", "title", "subtitle", "caption", "items_attribute"];
  }
  setConfig(config) {
    this._pruefe?.(config);
    const alt = this.config;
    this.config = { ...config };
    const teil = (c) => JSON.stringify(this.constructor.datenSchluessel.map((k) => c?.[k]));
    if (alt && teil(alt) !== teil(this.config) && this._hass && this.isConnected) {
      // Im Editor geändert: Abos und Ladevorgänge mit der neuen Konfiguration neu starten.
      this._ladeNr = (this._ladeNr || 0) + 1;
      this._zuruecksetzen?.();
      this._vorlagen.alleStopp();
      this._trennen?.();
      this._verbinden?.();
      this._beiHass?.(this._hass, null);
    }
    this._html_alt = null;
    this._zeichne();
  }
  set hass(hass) {
    const alt = this._hass;
    this._hass = hass;
    merkeHass(hass);
    this.toggleAttribute("dunkel", !!hass.themes?.darkMode);
    // Abos/Ladevorgänge nur für Karten, die wirklich im DOM hängen (verborgene Karten laufen nicht weiter).
    if (this.isConnected) this._beiHass?.(hass, this._gestartet ? alt : null);
    if (this.isConnected) this._gestartet = true;
    if (!alt || this._relevantGeaendert(alt, hass)) this._zeichne();
  }
  get hass() {
    return this._hass;
  }
  get dunkel() {
    return this.hasAttribute("dunkel");
  }
  /** Aufgelöster Wert einer internen Variable (für Canvas, das kein var() versteht), z. B. this._cssWert("text"). */
  _cssWert(name) {
    return getComputedStyle(this).getPropertyValue(`--pb-${name}`).trim();
  }
  _entitaeten() {
    return [];
  }
  _relevantGeaendert(alt, neu) {
    if (alt.themes?.darkMode !== neu.themes?.darkMode) return true;
    if (alt.locale !== neu.locale || alt.language !== neu.language) return true;
    return this._entitaeten().some((id) => alt.states[id] !== neu.states[id]);
  }
  disconnectedCallback() {
    this._vorlagen.alleStopp();
    this._trennen?.();
    this._ziehen = false;
    this._gestartet = false;
  }
  connectedCallback() {
    this._verbinden?.();
    if (this._hass && this.config) {
      this._beiHass?.(this._hass, null);
      this._gestartet = true;
    }
    this._html_alt = null;
    this._zeichne();
  }
  getCardSize() {
    return 2;
  }
  /** Zeichnet nur, wenn sich Stil oder Inhalt wirklich geändert haben (schont das iPad 6). */
  _zeichne() {
    if (!this.config || !this._hass || this._ziehen) return;
    const css = BASIS_CSS + (this._css?.() || "");
    if (css !== this._css_alt) {
      this.shadowRoot.querySelector("style").textContent = css;
      this._css_alt = css;
    }
    const html = svgFarben(this._html());
    if (html === this._html_alt) {
      this._symboleAktualisieren();
      return;
    }
    this._html_alt = html;
    // Fokus merken (Tastaturbedienung), nach dem Neuzeichnen wiederherstellen.
    const f = this.shadowRoot.activeElement;
    const fokus = f
      ? f.id
        ? `#${CSS.escape(f.id)}`
        : ["data-i", "data-s", "data-m", "data-n"]
            .map((a) => (f.hasAttribute(a) ? `[${a}="${CSS.escape(f.getAttribute(a))}"]` : ""))
            .join("")
      : "";
    this.shadowRoot.querySelector(".wurzel").innerHTML = html;
    this._symboleAktualisieren();
    this._binde?.();
    if (fokus) this.shadowRoot.querySelector(fokus)?.focus();
  }
  /** Automatische HA-Symbole (wie in den Standardkarten): <ha-state-icon data-sid="entity_id"> */
  _symboleAktualisieren() {
    this.shadowRoot.querySelectorAll("ha-state-icon[data-sid]").forEach((el) => {
      const neu = this._hass.states[el.dataset.sid];
      if (el.stateObj !== neu) {
        el.hass = this._hass;
        el.stateObj = neu;
      } else if (el.hass !== this._hass) el.hass = this._hass;
    });
  }
  /** Nach direkten DOM-Änderungen (Schieber, Abhaken): beim nächsten Mal sicher neu zeichnen, Rückfall nach 2 s. */
  _spaeterNeuZeichnen() {
    this._html_alt = null;
    clearTimeout(this._rueckfall);
    this._rueckfall = setTimeout(() => {
      this._html_alt = null;
      this._zeichne();
    }, 2000);
  }
}

texte({
  "label.entity": ["Entity", "Entität"],
  "label.entities": ["Entities", "Entitäten"],
  "label.name": ["Name", "Name"],
  "label.title": ["Title", "Titel"],
  "label.icon": ["Icon", "Symbol"],
  "label.color": ["Color", "Farbe"],
  "label.subtitle": ["Subtitle (templates with {{ }} allowed)", "Untertitel (Vorlagen mit {{ }} möglich)"],
  "label.progress": ["Progress 0–100 (number, entity or template)", "Fortschritt 0–100 (Zahl, Entität oder Vorlage)"],
  "label.weather": ["Weather", "Wetter"],
  "label.calendars": ["Calendars", "Kalender"],
  "label.greeting_name": ["Name for the greeting (optional)", "Name für den Gruß (optional)"],
  "label.days": ["Days", "Tage"],
  "label.show_tomorrow": ["Show “Tomorrow” line", "„Morgen“-Zeile zeigen"],
  "label.hours": ["Hours", "Stunden"],
  "label.lights": ["Lights", "Lichter"],
  "label.scenes": ["Scenes (switches or scenes)", "Szenen (Schalter oder Szenen)"],
  "label.tap_action": ["Tap action", "Aktion beim Tippen"],
  "label.hold_action": ["Hold action", "Aktion beim Halten"],
  "label.style": ["Style", "Stil"],
  "label.emphasis": ["Emphasize", "Hervorheben"],
  "label.max_items": ["Max. items", "Max. Einträge"],
  "label.show_completed": ["Show completed", "Erledigte zeigen"],
  "label.area": ["Room (subtitle)", "Raum (Untertitel)"],
  "label.layout": ["Layout", "Darstellung"],
});
/** computeLabel für Editoren: eigene Beschriftungen (extra, schon übersetzt) vor den gemeinsamen. */
const label =
  (extra = {}) =>
  (s) =>
    extra[s.name] || (TEXTE.en["label." + s.name] !== undefined ? tr("label." + s.name) : s.name);

/* Editor-Bausteine für Listen von Objekten. HAs Objektliste (seit 2025) hat Zeilen mit eigenem Formular und braucht kein YAML.
 * fields: { schluessel: { label, required, selector } } */
const objektListe = (fields, label_field, description_field) => ({ object: { multiple: true, label_field, description_field, fields } });
/** Kurznamen für Lampen (Raum, Raumlicht): [{ entity, name }]. */
texte({
  "list.lamp": ["Lamp", "Lampe"],
  "list.short_name": ["Short name", "Kurzer Name"],
  "list.measurement": ["Measurement", "Messwert"],
  "list.label": ["Label (empty = matching the sensor)", "Bezeichnung (leer = passend zum Sensor)"],
  "list.min": ["Green from (number or entity)", "Grün ab (Zahl oder Entität)"],
  "list.max": ["Green up to (number or entity)", "Grün bis (Zahl oder Entität)"],
  "list.tolerance": ["Yellow ± (number or entity)", "Gelb ± (Zahl oder Entität)"],
});
const namenListe = () =>
  objektListe(
    {
      entity: { label: tr("list.lamp"), required: true, selector: { entity: { domain: ["light", "switch"] } } },
      name: { label: tr("list.short_name"), required: true, selector: { text: {} } },
    },
    "name",
    "entity",
  );
/** Grenzen je Messwert (Wohlfühlfeld-Zusätze, Luftbild): [{ entity, label, min, max, tolerance }]. */
const grenzListe = () =>
  objektListe(
    {
      entity: { label: tr("list.measurement"), required: true, selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
      label: { label: tr("list.label"), selector: { text: {} } },
      min: { label: tr("list.min"), selector: { text: {} } },
      max: { label: tr("list.max"), selector: { text: {} } },
      tolerance: { label: tr("list.tolerance"), selector: { text: {} } },
    },
    "entity",
    "label",
  );
/** Entitätsliste in der HA-üblichen Form: Einträge als ID oder { entity, name?, icon?, … } → [{ entity, … }].
 *  Leere und kaputte Einträge fallen weg. */
const entitaetsListe = (liste) =>
  (Array.isArray(liste) ? liste : liste ? [liste] : [])
    .map((e) => (typeof e === "string" ? { entity: e } : e && typeof e === "object" ? { ...e } : null))
    .filter((r) => r && typeof r.entity === "string" && r.entity);
/** Nur die IDs einer Entitätsliste. */
const entitaetsIds = (liste) => entitaetsListe(liste).map((r) => r.entity);
/** Liste aus IDs oder { entity, … } (YAML) mit den Einträgen einer Objektliste aus dem Editor zusammenführen; der Editor gewinnt. */
const mitZusatz = (liste, zusatz) =>
  (liste || [])
    .map((e) => (typeof e === "string" ? { entity: e } : { ...e }))
    .filter((r) => r.entity)
    .map((r) => ({
      ...r,
      ...Object.fromEntries(
        Object.entries((zusatz || []).find((z) => z?.entity === r.entity) || {}).filter(([, v]) => v !== "" && v != null),
      ),
    }));
/** Eigener Name einer Lampe: Editor-Liste `names` oder alte Form lights: [{ entity, name }]. */
const lampenName = (c, id) =>
  (c.names || []).find((n) => n?.entity === id)?.name ||
  (c.lights || []).find((x) => typeof x === "object" && x?.entity === id)?.name ||
  "";

/* ───────────────────────── Gemeinsame Bedienelemente (Designsystem) ─────────────────────────
 * Diese CSS-Bausteine nutzen alle Karten. Neue Karten sollen sie verwenden statt eigener Varianten:
 *   .schalter  – iOS-Kippschalter (51×31), Klasse .an für eingeschaltet
 *   .schieber  – dicker Schieberegler mit Füllung, Symbol und Wert (waagerecht oder .senkrecht)
 *   .kapsel    – kleine Statuskapsel (Chip), Klasse .an für aktiv
 */
const BEDIEN_CSS = `
  .schalter { position: relative; width: 51px; height: 31px; flex-shrink: 0; border-radius: 16px; background: var(--pb-schalter-aus); transition: background 0.2s; cursor: pointer; }
  .schalter::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: var(--pb-schalter-knopf); box-shadow: 0 2px 6px rgba(0,0,0,0.2); transition: transform 0.2s; }
  .schalter.an { background: var(--pb-schalter-an); }
  .schalter.an::after { transform: translateX(20px); }
  .schieber { position: relative; height: 56px; border-radius: 18px; background: var(--pb-flaeche); overflow: hidden; touch-action: pan-y; cursor: pointer; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .schieber.senkrecht { touch-action: pan-x; }
  .schieber .fuell { position: absolute; left: 0; top: 0; bottom: 0; background: var(--pb-fuell, var(--pb-akzent-fuell)); transition: width 0.15s; }
  .schieber.senkrecht .fuell { top: auto; right: 0; width: 100% !important; transition: height 0.15s; }
  .schieber.zieht .fuell { transition: none !important; }
  .schieber .inhalt { position: relative; height: 100%; display: flex; align-items: center; gap: 10px; padding: 0 16px; pointer-events: none; }
  .schieber.senkrecht .inhalt { flex-direction: column; justify-content: flex-start; align-items: flex-start; gap: 2px; padding: 16px; }
  .schieber.senkrecht .inhalt > :first-child { margin-bottom: auto; }
  .schieber.senkrecht .sn { flex: none; font-size: 14px; }
  .schieber.senkrecht .sw { font-size: 22px; font-weight: 600; }
  .schieber ha-icon, .schieber ha-state-icon { --mdc-icon-size: 22px; }
  .schieber .sn { font-size: 15px; font-weight: 600; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .schieber .sw { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .kapsel { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px 0 10px; border-radius: 17px; background: var(--pb-karte); box-shadow: var(--pb-schatten); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; }
  .kapsel ha-icon, .kapsel ha-state-icon { --mdc-icon-size: 16px; color: var(--pb-text2); }
  .kapsel.an { background: var(--pb-akzent-flaeche); color: var(--pb-akzent-text); } .kapsel.an ha-icon, .kapsel.an ha-state-icon { color: var(--pb-akzent); }
`;

/** Zahl in der HA-Locale formatieren, höchstens `stellen` Nachkommastellen. */
const zahl = (n, stellen = 1) => (isNaN(n) ? "–" : zahlFormat(n, { maximumFractionDigits: stellen }));

/** Verlauf numerischer Entitäten laden und auf max. `punkte` Mittelwerte ausdünnen: { entity_id: [[zeitMs, wert], …] } */
async function verlauf(hass, ids, stunden, punkte = 150) {
  const ende = Date.now(),
    start = ende - stunden * 3600e3;
  const r = await hass.callWS({
    type: "history/history_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(ende).toISOString(),
    entity_ids: ids,
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });
  const aus = {};
  const breite = (ende - start) / punkte;
  for (const id of ids) {
    const roh = [];
    for (const p of r[id] || []) {
      const t = (p.lu ?? p.lc ?? 0) * 1000 || Date.parse(p.last_updated || p.last_changed);
      const v = alsZahl(p.s ?? p.state);
      if (!isNaN(v) && t) roh.push([Math.max(t, start), v]);
    }
    if (roh.length <= punkte) {
      roh.roh = true;
      aus[id] = roh;
      continue;
    } // Rohdaten = nur Änderungen → als Stufen zeichnen
    const summe = new Array(punkte).fill(0),
      anzahl = new Array(punkte).fill(0);
    for (const [t, v] of roh) {
      const i = Math.min(punkte - 1, Math.floor((t - start) / breite));
      summe[i] += v;
      anzahl[i]++;
    }
    aus[id] = [];
    for (let i = 0; i < punkte; i++) if (anzahl[i]) aus[id].push([start + (i + 0.5) * breite, summe[i] / anzahl[i]]);
  }
  return aus;
}
/** Verlauf als Fläche mit Linie (SVG, 300 breit, `h` hoch, füllt die Breite). Für Wert- und Hinweiskarte. */
function flaechenSvg(daten, farbe, h = 44, deckkraft = 0.25, linie = 1, staerke = 2) {
  const p = daten?.length === 1 ? [...daten, [Date.now(), daten[0][1]]] : daten;
  if (!p || p.length < 2) return "";
  const t0 = p[0][0],
    t1 = Date.now();
  const [min, max] = minMax(p.map((x) => x[1])),
    spanne = max - min || 1;
  let pkt = p.map(([t, v]) => [((t - t0) / (t1 - t0)) * 300, h - 4 - ((v - min) / spanne) * (h - 8)]);
  pkt.push([300, pkt[pkt.length - 1][1]]);
  if (daten.roh) pkt = stufen(pkt);
  const pfad = glattePfad(pkt),
    id = "pbg";
  return `<svg viewBox="0 0 300 ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${farbe}" stop-opacity="${deckkraft}"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></linearGradient></defs><path d="${pfad} L300,${h} L0,${h} Z" fill="url(#${id})"/><path d="${pfad}" fill="none" stroke="${farbe}" stroke-opacity="${linie}" stroke-width="${staerke}" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
}
/** Minimum und Maximum ohne Spread (große Arrays). */
function minMax(werte) {
  let a = Infinity,
    b = -Infinity;
  for (const v of werte) {
    if (v < a) a = v;
    if (v > b) b = v;
  }
  return [a, b];
}

/** HA-Verlauf enthält nur Änderungen: Wert gilt bis zur nächsten Änderung → Haltepunkte einfügen (Stufen). */
function stufen(pkt) {
  if (pkt.length < 2) return pkt;
  const aus = [pkt[0]];
  for (let i = 1; i < pkt.length; i++) {
    if (pkt[i][1] !== pkt[i - 1][1]) aus.push([pkt[i][0], pkt[i - 1][1]]);
    aus.push(pkt[i]);
  }
  return aus;
}

/** Glatte SVG-Linie durch Punkte, monoton in x (wie d3 curveMonotoneX): keine Schlaufen, kein Überschwingen.
 *  Senkrechte Sprünge (gleiches x) werden als gerade Linie gezeichnet. */
function glattePfad(pkt) {
  const p = pkt.filter((q, i) => i === 0 || q[0] > pkt[i - 1][0] || q[1] !== pkt[i - 1][1]);
  if (p.length < 2) return "";
  const n = p.length,
    m = new Array(n - 1),
    t = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) {
    const dx = p[i + 1][0] - p[i][0];
    m[i] = dx > 0 ? (p[i + 1][1] - p[i][1]) / dx : null;
  }
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? m[i - 1] : null,
      b = i < n - 1 ? m[i] : null;
    if (a === null && b === null) t[i] = 0;
    else if (a === null)
      t[i] = i === 0 ? b : 0; // Rand oder nach einem Sprung: flach ansetzen
    else if (b === null) t[i] = i === n - 1 ? a : 0;
    else t[i] = a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); // harmonisches Mittel → monoton
  }
  const f = (v) => v.toFixed(1);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = p[i],
      [x1, y1] = p[i + 1],
      dx = x1 - x0;
    if (dx <= 0) {
      d += ` L${f(x1)},${f(y1)}`;
      continue;
    }
    d += ` C${f(x0 + dx / 3)},${f(y0 + (t[i] * dx) / 3)} ${f(x1 - dx / 3)},${f(y1 - (t[i + 1] * dx) / 3)} ${f(x1)},${f(y1)}`;
  }
  return d;
}

/** Schieberegler-Verhalten an ein .schieber-Element binden. beiEnde(wert0bis100), text(wert0bis100) für die Anzeige beim Ziehen.
 *  opt.relativ: Antippen springt nicht, Ziehen verändert den aktuellen Wert um die Wegstrecke (wie im iOS-Kontrollzentrum);
 *  ohne Bewegung wird nichts gesendet. */
function schieberBinden(karte, el, senkrecht, beiEnde, text = (v) => prozent(v), opt = {}) {
  const klemme = (v) => Math.round(Math.max(0, Math.min(100, v)));
  const pos = (e) => (senkrecht ? e.clientY : e.clientX);
  const wert = (e) => {
    const r = el.getBoundingClientRect();
    const v = senkrecht ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width;
    return klemme(v * 100);
  };
  // Pro Bildschirmbild höchstens einmal zeichnen; --anteil erlaubt GPU-Skalierung (scaleY) statt Höhe.
  let rahmen = 0,
    offen = 0;
  const zeigeJetzt = (v) => {
    const f = el.querySelector(".fuell");
    if (senkrecht) f.style.height = v + "%";
    else f.style.width = v + "%";
    el.style.setProperty("--anteil", v / 100);
    const w = el.querySelector(".sw");
    if (w) w.textContent = text(v);
  };
  const zeige = (v) => {
    offen = v;
    if (!rahmen)
      rahmen = requestAnimationFrame(() => {
        rahmen = 0;
        zeigeJetzt(offen);
      });
  };
  let aktiv = false,
    bewegt = false,
    v0 = 0,
    start = 0,
    startWert = 0,
    groesse = 1;
  el.setAttribute("role", "slider");
  el.tabIndex = 0;
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || aktiv) return;
    aktiv = true;
    bewegt = false;
    karte._ziehen = true;
    el.classList.add("zieht");
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {
      /* ältere WebViews */
    }
    const r = el.getBoundingClientRect();
    groesse = Math.max(1, senkrecht ? r.height : r.width);
    start = pos(e);
    startWert = parseInt(el.getAttribute("aria-valuenow") || "0", 10) || 0;
    v0 = opt.relativ ? startWert : wert(e);
    if (!opt.relativ) {
      bewegt = true;
      zeige(v0);
    }
  });
  el.addEventListener("pointermove", (e) => {
    if (!aktiv) return;
    const d = pos(e) - start;
    if (opt.relativ) {
      if (!bewegt && Math.abs(d) < 6) return; // Zittern beim Antippen ignorieren
      bewegt = true;
      v0 = klemme(startWert + ((senkrecht ? -d : d) / groesse) * 100);
    } else v0 = wert(e);
    zeige(v0);
  });
  // Solange gezogen wird, darf der Browser nicht scrollen (Fallback für WebViews ohne touch-action).
  el.addEventListener(
    "touchmove",
    (e) => {
      if (aktiv) e.preventDefault();
    },
    { passive: false },
  );
  const ende = () => {
    if (!aktiv) return;
    aktiv = false;
    karte._ziehen = false;
    el.classList.remove("zieht");
    if (!bewegt) {
      karte._html_alt = null;
      karte._zeichne();
      return;
    }
    el.setAttribute("aria-valuenow", v0);
    karte._spaeterNeuZeichnen();
    beiEnde(v0);
  };
  const abbruch = () => {
    if (!aktiv) return;
    aktiv = false;
    karte._ziehen = false;
    el.classList.remove("zieht");
    karte._html_alt = null;
    karte._zeichne();
  };
  el.addEventListener("pointerup", ende);
  el.addEventListener("pointercancel", abbruch);
  el.addEventListener("lostpointercapture", ende);
  el.addEventListener("keydown", (e) => {
    const jetzt = parseInt(el.getAttribute("aria-valuenow") || "0", 10);
    const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key];
    if (d) {
      e.preventDefault();
      const v = klemme(jetzt + d);
      zeige(v);
      el.setAttribute("aria-valuenow", v);
      karte._spaeterNeuZeichnen();
      beiEnde(v);
    }
  });
}

/** Symbol einer Entität: eigenes Symbol (Konfiguration) oder automatisches HA-Symbol passend zu Domäne und Zustand. */
const symbol = (id, eigenes) =>
  eigenes ? `<ha-icon icon="${esc(eigenes)}"></ha-icon>` : `<ha-state-icon data-sid="${esc(id)}"></ha-state-icon>`;

/** Kurzer Anzeigename: Gerätename, sonst Anzeigename der Entität. Für Kapseln, wo der Zustand den Rest erklärt. */
function geraetName(hass, id) {
  const e = hass.entities?.[id],
    dev = e?.device_id ? hass.devices?.[e.device_id] : null;
  return dev?.name_by_user || dev?.name || name(hass, id);
}
/** Zustand lesbar (übersetzt, mit Einheit), wie HA ihn anzeigt. */
const zustandText = (hass, st) => (hass.formatEntityState ? hass.formatEntityState(st) : st.state);
