/* ───────────────────────── Zielbereich-Karten: Verlauf und Säule ─────────────────────────
 * Ein Messwert mit Ampelzonen (rot · gelb · grün · gelb · rot) wie im Wohlfühlfeld.
 * Grenzen: Zahl oder Entität (input_number), Voreinstellung nach Geräteklasse (WF_ARTEN).
 * pebble-range-history-card: Verlauf der letzten Stunden über den Zonen, mit Vorhersage aus dem Trend.
 * pebble-pillar-card: senkrechte Ampel-Säule mit Wert, Punkt und Spanne der letzten Stunden.
 */
texte({
  "range.l.name": ["Name", "Name"],
  "range.l.min": ["Green from", "Grün ab"],
  "range.l.max": ["Green up to", "Grün bis"],
  "range.l.tolerance": ["Yellow ±", "Gelb ±"],
  "range.l.low": ["Word for low", "Wort für niedrig"],
  "range.l.high": ["Word for high", "Wort für hoch"],
  "range.l.hours": ["Time span (hours)", "Zeitraum (Stunden)"],
  "range.l.forecast": ["Forecast (minutes, 0 = off)", "Vorhersage (Minuten, 0 = aus)"],
  "range.l.only_upper": ["Upper limit only (no “too low”)", "Nur Obergrenze (kein „zu niedrig“)"],
  "range.h.limit": [
    "Number or entity, e.g. input_number.…; empty = matching the sensor",
    "Zahl oder Entität, z. B. input_number.…; leer = passend zum Sensor",
  ],
  "range.need_sensor": ["Please select a sensor", "Bitte einen Sensor wählen"],
  "range.in_target": ["in target range", "im Zielbereich"],
  "range.in_about": ["{w} in about {t}", "in etwa {t} {w}"],
  "range.quarter": ["a quarter of an hour", "einer Viertelstunde"],
  "range.minutes": ["{n} min", "{n} min"],
  "range.improving": ["improving", "wird besser"],
  "range.rising": ["rising", "steigt"],
  "range.falling": ["falling", "sinkt"],
  "range.stable": ["stable", "stabil"],
  "range.ago": ["{n} h ago", "vor {n} h"],
  "range.now": ["now", "jetzt"],
  "range.no_values": ["No values", "Keine Werte"],
  "range.frame": ["Frame: range of the last {n} h", "Rahmen: Spanne der letzten {n} h"],
});
/* Editor-Formular beider Karten; eine Funktion, damit die Texte erst beim Öffnen übersetzt werden. */
const ZB_FORM = (extra = []) => ({
  schema: [
    { name: "entity", required: true, selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
    { name: "name", selector: { text: {} } },
    {
      type: "grid",
      name: "",
      schema: [
        { name: "min", selector: { text: {} } },
        { name: "max", selector: { text: {} } },
        { name: "tolerance", selector: { text: {} } },
      ],
    },
    {
      type: "grid",
      name: "",
      schema: [
        { name: "low", selector: { text: {} } },
        { name: "high", selector: { text: {} } },
      ],
    },
    ...extra,
  ],
  computeLabel: label(
    Object.fromEntries(
      ["name", "min", "max", "tolerance", "low", "high", "hours", "forecast", "only_upper"].map((k) => [k, tr("range.l." + k)]),
    ),
  ),
  computeHelper: (s) => (["min", "max", "tolerance"].includes(s.name) ? tr("range.h.limit") : undefined),
});

class PebbleZielbereichBasis extends PebbleKarte {
  static getStubConfig(hass) {
    const id = Object.keys(hass.states).find((e) => e.startsWith("sensor.") && WF_ARTEN[hass.states[e].attributes.device_class]) || "";
    return { entity: id };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("range.need_sensor"));
  }
  _entitaeten() {
    const c = this.config,
      ids = [c.entity];
    for (const f of ["min", "max", "tolerance"])
      if (typeof c[f] === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(c[f].trim())) ids.push(c[f].trim());
    return ids;
  }
  _beiHass(hass, alt) {
    if (!alt) this._lade();
  }
  _zuruecksetzen() {
    this._daten = null;
  }
  _verbinden() {
    this._t = setInterval(() => this._lade(), 5 * 60000);
  }
  _trennen() {
    clearInterval(this._t);
  }
  async _lade() {
    if (!this._hass || !this.config?.entity) return;
    const nr = this._ladeNr || 0;
    let d;
    try {
      d = await verlauf(this._hass, [this.config.entity], this._stunden(), 150);
    } catch (e) {
      d = {};
    }
    if (nr !== (this._ladeNr || 0)) return;
    this._daten = d[this.config.entity] || [];
    this._html_alt = null;
    this._zeichne();
  }
  /** Messgröße mit Grenzen, Zone und Wörtern. */
  _groesse() {
    const c = this.config,
      st = this._hass.states[c.entity],
      dc = st?.attributes?.device_class || "";
    const art = WF_ARTEN[dc] || WF_ALLGEMEIN;
    const zahlOder = (v, std) => {
      const istId = typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim());
      const n = istId ? alsZahl(this._hass.states[v.trim()]?.state) : alsZahl(typeof v === "string" ? v.replace(",", ".") : v);
      return isNaN(n) ? std : n;
    };
    const wort = (v, std) => (typeof v === "string" && v.trim() ? v.trim() : std);
    const A = {
      name: wort(c.name, st?.attributes?.friendly_name || art.name),
      low: wort(c.low, art.low),
      high: wort(c.high, art.high),
      min: zahlOder(c.min, art.min),
      max: zahlOder(c.max, art.max),
      tol: Math.max(0, zahlOder(c.tolerance, art.tolerance)),
      decimals: art.decimals,
      unit: st?.attributes?.unit_of_measurement || "",
      wert: istVerfuegbar(st) ? alsZahl(st.state) : NaN,
      nurOben: c.only_upper ?? WF_NUR_OBEN.includes(dc),
    };
    A.zone = this._zone(A, A.wert);
    const rand = Math.max(A.tol * 2, (A.max - A.min) * 0.3, 1);
    A.lo = A.nurOben ? Math.min(A.min, 0) : A.min - rand;
    A.hi = A.max + rand;
    return A;
  }
  _zone(A, v) {
    if (isNaN(v)) return null;
    const z = v < A.min - A.tol ? -2 : v < A.min ? -1 : v <= A.max ? 0 : v <= A.max + A.tol ? 1 : 2;
    return A.nurOben && z < 0 ? 0 : z;
  }
  _stufe(z) {
    return z === null ? "grau" : z === 0 ? "gruen" : Math.abs(z) === 1 ? "orange" : "rot";
  }
  _wortZone(A, z) {
    return z === null
      ? "–"
      : z === 0
        ? A.nurOben
          ? A.low
          : tr("range.in_target")
        : tr(Math.abs(z) === 1 ? "comfort.slightly" : "comfort.too", { w: z < 0 ? A.low : A.high });
  }
  /** Zonenfarben (blass) für Flächen. */
  _F() {
    return ZONEN;
  }
  /** Zonen als Liste [von, bis, farbe] innerhalb lo…hi. */
  _baender(A, lo, hi) {
    const F = this._F(),
      b = [];
    const add = (a, z, f) => {
      a = Math.max(a, lo);
      z = Math.min(z, hi);
      if (z > a) b.push([a, z, f]);
    };
    if (A.nurOben) add(lo, A.max, F.gruen);
    else {
      add(lo, A.min - A.tol, F.rot);
      add(A.min - A.tol, A.min, F.gelb);
      add(A.min, A.max, F.gruen);
    }
    add(A.max, A.max + A.tol, F.gelb);
    add(A.max + A.tol, hi, F.rot);
    return b;
  }
}

/* pebble-range-history-card – Verlauf mit Zielband und Vorhersage */
class PebbleZielverlaufKarte extends PebbleZielbereichBasis {
  static getConfigForm() {
    return ZB_FORM([
      {
        type: "grid",
        name: "",
        schema: [
          { name: "hours", selector: { number: { min: 1, max: 48, mode: "box" } } },
          { name: "forecast", selector: { number: { min: 0, max: 240, mode: "box" } } },
        ],
      },
      { name: "only_upper", selector: { boolean: {} } },
    ]);
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  getCardSize() {
    return 3;
  }
  _stunden() {
    return this.config.hours || 3;
  }
  /** Vorhersage aus dem linearen Trend der letzten Stunde: [Text, Stufe, Steigung pro Minute]. */
  _prognose(A) {
    const h = this._daten || [],
      jetzt = Date.now(),
      seit = jetzt - 60 * 60e3;
    const p = h.filter(([t]) => t >= seit).concat(isNaN(A.wert) ? [] : [[jetzt, A.wert]]);
    if (p.length < 3 || isNaN(A.wert)) return ["", "grau", 0];
    const n = p.length,
      mx = p.reduce((s, q) => s + q[0], 0) / n,
      my = p.reduce((s, q) => s + q[1], 0) / n;
    const num = p.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0),
      den = p.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
    const m = den ? (num / den) * 60e3 : 0,
      horizont = this.config.forecast ?? 45,
      spanne = A.max - (A.nurOben ? Math.min(A.min, 0) : A.min) || 1;
    const merklich = Math.abs(m) * 60 > spanne * 0.05; // mehr als 5 % des Zielbereichs pro Stunde
    const minuten = (ziel) => (ziel - A.wert) / m;
    const runde = (x) =>
      x < 15 ? tr("range.quarter") : tr("range.minutes", { n: x < 50 ? Math.round(x / 5) * 5 : Math.round(x / 15) * 15 });
    if (A.zone === 0 && merklich && horizont > 0) {
      if (m > 0 && minuten(A.max) <= horizont * 3)
        return [tr("range.in_about", { t: runde(minuten(A.max)), w: A.high }), minuten(A.max) <= horizont ? "orange" : "gruen", m];
      if (m < 0 && !A.nurOben && minuten(A.min) <= horizont * 3)
        return [tr("range.in_about", { t: runde(minuten(A.min)), w: A.low }), minuten(A.min) <= horizont ? "orange" : "gruen", m];
    }
    if (A.zone > 0)
      return m < 0 && merklich
        ? [tr("range.improving"), "gruen", m]
        : [tr(A.zone === 2 ? "comfort.too" : "comfort.slightly", { w: A.high }), this._stufe(A.zone), m];
    if (A.zone < 0)
      return m > 0 && merklich ? [tr("range.improving"), "gruen", m] : [tr("comfort.too", { w: A.low }), this._stufe(A.zone), m];
    return [tr(merklich ? (m > 0 ? "range.rising" : "range.falling") : "range.stable"), "gruen", m];
  }
  _css() {
    return `
      .k { padding: 16px 18px 12px; }
      .kopf { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap; cursor: pointer; }
      .n { font-size: 13px; color: var(--pb-text2); font-weight: 500; }
      .w { font-size: 26px; font-weight: 600; letter-spacing: -0.5px; font-variant-numeric: tabular-nums; line-height: 1.1; }
      .w small { font-size: 14px; font-weight: 500; color: var(--pb-text2); margin-left: 3px; letter-spacing: 0; }
      .p { font-size: 14px; font-weight: 600; text-align: right; }
      .fig { position: relative; height: 84px; margin-top: 10px; border-radius: 10px; overflow: hidden; }
      .fig svg { position: absolute; inset: 0; width: 100%; height: 100%; }
      .dot { position: absolute; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; border-radius: 50%; border: 2px solid var(--pb-karte-voll); }
      .ach { display: flex; font-size: 12px; color: var(--pb-text3); margin-top: 4px; }
      .ach span:nth-child(2) { margin-left: auto; }
      .leer { font-size: 13px; color: var(--pb-text3); padding: 30px 0; text-align: center; }
    `;
  }
  _html() {
    const A = this._groesse(),
      d = this.dunkel,
      [txt, stufe, m] = this._prognose(A);
    const roh = !!this._daten?.roh,
      h = (this._daten || []).slice(),
      jetzt = Date.now(),
      dauer = this._stunden() * 3600e3,
      horizont = this.config.forecast ?? 45;
    const anteilJetzt = horizont > 0 ? dauer / (dauer + horizont * 60e3) : 1;
    if (!isNaN(A.wert)) h.push([jetzt, A.wert]);
    const werte = h.map((q) => q[1]);
    const [wmin, wmax] = werte.length ? minMax(werte) : [A.lo, A.hi];
    const lo = Math.min(A.lo, wmin - A.tol * 0.3),
      hi = Math.max(A.hi, wmax + A.tol * 0.3);
    const W = 600,
      H = 84,
      y = (v) => H - ((v - lo) / (hi - lo || 1)) * H,
      x = (t) => ((t - (jetzt - dauer)) / dauer) * W * anteilJetzt;
    const baender = this._baender(A, lo, hi)
      .map(([a, b, f]) => `<rect x="0" y="${y(b).toFixed(1)}" width="${W}" height="${(y(a) - y(b)).toFixed(1)}" fill="${f}"/>`)
      .join("");
    const linie =
      h.length > 1
        ? `<path d="${glattePfad(roh ? stufen(h.map(([t, v]) => [x(t), y(v)])) : h.map(([t, v]) => [x(t), y(v)]))}" fill="none" stroke="var(--pb-text)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`
        : "";
    let prog = "";
    if (horizont > 0 && !isNaN(A.wert)) {
      const xe = W,
        ye = y(Math.max(lo, Math.min(hi, A.wert + m * horizont)));
      prog = `<line x1="${x(jetzt).toFixed(1)}" y1="${y(A.wert).toFixed(1)}" x2="${xe}" y2="${ye.toFixed(1)}" stroke="var(--pb-text2)" stroke-width="2" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>
        <line x1="${(W * anteilJetzt).toFixed(1)}" x2="${(W * anteilJetzt).toFixed(1)}" y1="0" y2="${H}" stroke="var(--pb-text3)" stroke-opacity=".6" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
    }
    const dot = isNaN(A.wert)
      ? ""
      : `<i class="dot" style="left:${(anteilJetzt * 100).toFixed(2)}%;top:${((y(A.wert) / H) * 100).toFixed(2)}%;background:${fg(this._stufe(A.zone), d)}"></i>`;
    const std = this._stunden();
    return `<div class="karte k">
      <div class="kopf" id="kopf"><div><div class="n">${esc(A.name)}</div><div class="w" style="color:${tx(this._stufe(A.zone), d)}">${zahl(A.wert, A.decimals)}<small>${esc(A.unit)}</small></div></div>
        <div class="p" style="color:${tx(stufe, d)}">${esc(txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : "")}</div></div>
      ${
        h.length > 1 || !isNaN(A.wert)
          ? `<div class="fig"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${baender}${linie}${prog}</svg>${dot}</div>
      <div class="ach"><span>${tr("range.ago", { n: std })}</span>${horizont > 0 ? `<span style="margin-right:${((1 - anteilJetzt) * 100 - 3).toFixed(1)}%">${tr("range.now")}</span><span style="margin-left:0">+${horizont} min</span>` : `<span>${tr("range.now")}</span>`}</div>`
          : `<div class="leer">${tr("range.no_values")}</div>`
      }</div>`;
  }
  _binde() {
    tippen(this.shadowRoot.getElementById("kopf"), () => mehrInfo(this, this.config.entity));
  }
}

/* pebble-pillar-card – senkrechte Ampel-Säule */
class PebbleSaeuleKarte extends PebbleZielbereichBasis {
  static getConfigForm() {
    return ZB_FORM([
      { name: "hours", selector: { number: { min: 0, max: 168, mode: "box" } } },
      { name: "only_upper", selector: { boolean: {} } },
    ]);
  }
  getGridOptions() {
    return { columns: 3, rows: 4, min_columns: 3 };
  }
  getCardSize() {
    return 4;
  }
  _stunden() {
    return this.config.hours ?? 24;
  }
  _beiHass(hass, alt) {
    if (!alt && this._stunden() > 0) this._lade();
  }
  _css() {
    return `
      :host { height: 100%; }
      .k { height: 100%; padding: 14px 12px 14px; display: flex; flex-direction: column; align-items: center; cursor: pointer; box-sizing: border-box; }
      .n { font-size: 13px; color: var(--pb-text2); font-weight: 500; text-align: center; line-height: 1.2; }
      .w { font-size: 26px; font-weight: 600; letter-spacing: -0.5px; font-variant-numeric: tabular-nums; line-height: 1.1; margin-top: 2px; }
      .e { font-size: 12px; color: var(--pb-text2); }
      .z { font-size: 12.5px; margin-top: 2px; }
      .bahn { position: relative; flex: 1; width: 26px; min-height: 90px; border-radius: 13px; margin-top: 10px; }
      .bahn i { position: absolute; left: 50%; width: 14px; height: 14px; margin: 0 0 -7px -7px; border-radius: 50%; border: 2px solid var(--pb-karte-voll); }
      .bahn .halo { width: 26px; height: 26px; margin: 0 0 -13px -13px; border: 0; opacity: .25; }
      .bahn .sp { position: absolute; left: -5px; right: -5px; border-radius: 10px; border: 1.2px solid var(--pb-text3); opacity: .55; }
      .bahn .m { position: absolute; right: calc(100% + 7px); font-size: 11px; color: var(--pb-text3); transform: translateY(50%); white-space: nowrap; }
    `;
  }
  _html() {
    const A = this._groesse(),
      d = this.dunkel;
    const h = this._daten || [],
      [a, b] = h.length > 1 ? minMax(h.map((q) => q[1])) : [NaN, NaN];
    const lo = Math.min(A.lo, isNaN(a) ? A.lo : a),
      hi = Math.max(A.hi, isNaN(b) ? A.hi : b, isNaN(A.wert) ? A.hi : A.wert);
    const pc = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo || 1)) * 100));
    const stops = this._baender(A, lo, hi)
      .map(([u, o, f]) => `${f} ${pc(u).toFixed(1)}% ${pc(o).toFixed(1)}%`)
      .join(",");
    const f = fg(this._stufe(A.zone), d);
    const marken = [A.max, ...(A.nurOben ? [] : [A.min])]
      .map((v) => `<span class="m" style="bottom:${pc(v).toFixed(1)}%">${zahl(v, A.decimals)}</span>`)
      .join("");
    const spanne = isNaN(a)
      ? ""
      : `<span class="sp" style="bottom:calc(${pc(a).toFixed(1)}% - 5px);height:calc(${(pc(b) - pc(a)).toFixed(1)}% + 10px)"></span>`;
    const punkt = isNaN(A.wert)
      ? ""
      : `<i class="halo" style="bottom:${pc(A.wert).toFixed(1)}%;background:${f}"></i><i style="bottom:${pc(A.wert).toFixed(1)}%;background:${f}"></i>`;
    return `<div class="karte k" id="k" title="${esc(this._stunden() ? tr("range.frame", { n: this._stunden() }) : "")}">
      <div class="n">${esc(A.name)}</div><div class="w" style="color:${tx(this._stufe(A.zone), d)}">${zahl(A.wert, A.decimals)}</div><div class="e">${esc(A.unit)}</div>
      <div class="z" style="color:${tx(this._stufe(A.zone), d)}">${esc(this._wortZone(A, A.zone))}</div>
      <div class="bahn" style="background:linear-gradient(0deg,${stops})">${spanne}${marken}${punkt}</div></div>`;
  }
  _binde() {
    tippen(this.shadowRoot.getElementById("k"), () => mehrInfo(this, this.config.entity));
  }
}
