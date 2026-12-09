/* ───────────────────────── pebble-comfort-card ─────────────────────────
 * Wohlfühlfeld: zwei Messwerte in einem ruhigen Feld, Standard Temperatur (waagerecht) und Luftfeuchte (senkrecht).
 * Grün = Wohlfühlbereich, darum herum gelb (Toleranz) und rot. Ein Punkt zeigt den aktuellen Wert.
 * Welche Achse was zeigt, ist frei einstellbar (x/y je mit Sensor, Name, Randwörtern und Grenzen).
 * Grenzen sind Zahlen oder Entitäten (z. B. input_number), damit man sie im Dashboard einstellen kann.
 * Optional: weitere Werte (`extra`, z. B. CO₂, Feinstaub) als Ampel-Chips unter dem Feld; sie zählen fürs Urteil mit.
 * Optional: `air_quality` = Luftqualität des Geräts (good/fair/poor …) als Chip.
 * Optional: `ring` = dritter Wert als Rahmen ums Feld. Der Rand füllt sich von oben im Uhrzeigersinn und färbt sich nach Zone.
 */
const WF_NUR_OBEN = ["pm25", "pm10", "volatile_organic_compounds", "carbon_dioxide"];
texte({
  "comfort.aq.excellent": ["excellent", "sehr gut"],
  "comfort.aq.good": ["good", "gut"],
  "comfort.aq.fair": ["fair", "mäßig"],
  "comfort.aq.moderate": ["moderate", "mittel"],
  "comfort.aq.poor": ["poor", "schlecht"],
  "comfort.aq.very_poor": ["very poor", "sehr schlecht"],
  "comfort.aq.extremely_poor": ["extremely poor", "extrem schlecht"],
  "comfort.temperature.name": ["Temperature", "Temperatur"],
  "comfort.temperature.low": ["cold", "kalt"],
  "comfort.temperature.high": ["warm", "warm"],
  "comfort.temperature.lowSoft": ["cool", "kühl"],
  "comfort.humidity.name": ["Humidity", "Luftfeuchte"],
  "comfort.humidity.low": ["dry", "trocken"],
  "comfort.humidity.high": ["humid", "feucht"],
  "comfort.carbon_dioxide.name": ["CO₂", "CO₂"],
  "comfort.carbon_dioxide.low": ["fresh", "frisch"],
  "comfort.carbon_dioxide.high": ["stuffy", "stickig"],
  "comfort.volatile_organic_compounds.name": ["VOC", "VOC"],
  "comfort.volatile_organic_compounds.low": ["clean", "rein"],
  "comfort.volatile_organic_compounds.high": ["polluted", "belastet"],
  "comfort.pm25.name": ["Particulate matter", "Feinstaub"],
  "comfort.pm25.low": ["clean", "rein"],
  "comfort.pm25.high": ["dusty", "staubig"],
  "comfort.illuminance.name": ["Illuminance", "Helligkeit"],
  "comfort.illuminance.low": ["dark", "dunkel"],
  "comfort.illuminance.high": ["bright", "hell"],
  "comfort.allgemein.name": ["Value", "Wert"],
  "comfort.allgemein.low": ["low", "niedrig"],
  "comfort.allgemein.high": ["high", "hoch"],
});
/** Objekt mit festen Werten und Textfeldern, die erst beim Lesen übersetzt werden (Sprache kann wechseln). */
function wfTexte(praefix, felder, werte) {
  const o = { ...werte };
  for (const f of felder) Object.defineProperty(o, f, { get: () => tr(`${praefix}.${f}`), enumerable: true });
  return o;
}
// Luftqualität des Geräts → [Text, Farbe]; der Text wird beim Lesen übersetzt.
const WF_QUALITAET = {};
for (const [k, f] of [
  ["excellent", "gruen"],
  ["good", "gruen"],
  ["fair", "orange"],
  ["moderate", "orange"],
  ["poor", "rot"],
  ["very_poor", "rot"],
  ["extremely_poor", "rot"],
]) {
  Object.defineProperty(WF_QUALITAET, k, { get: () => [tr("comfort.aq." + k), f], enumerable: true });
}
// Voreinstellungen je Geräteklasse: Name, Randwörter (niedrig/hoch), Grenzen, Nachkommastellen.
const WF_ARTEN = {
  temperature: wfTexte("comfort.temperature", ["name", "low", "high", "lowSoft"], { min: 17, max: 20, tolerance: 2, decimals: 1 }),
  humidity: wfTexte("comfort.humidity", ["name", "low", "high"], { min: 40, max: 60, tolerance: 5, decimals: 0 }),
  carbon_dioxide: wfTexte("comfort.carbon_dioxide", ["name", "low", "high"], { min: 400, max: 1000, tolerance: 400, decimals: 0 }),
  volatile_organic_compounds: wfTexte("comfort.volatile_organic_compounds", ["name", "low", "high"], {
    min: 0,
    max: 300,
    tolerance: 200,
    decimals: 0,
  }),
  pm25: wfTexte("comfort.pm25", ["name", "low", "high"], { min: 0, max: 12, tolerance: 13, decimals: 0 }),
  illuminance: wfTexte("comfort.illuminance", ["name", "low", "high"], { min: 100, max: 500, tolerance: 200, decimals: 0 }),
};
const WF_ALLGEMEIN = wfTexte("comfort.allgemein", ["name", "low", "high"], { min: 0, max: 100, tolerance: 10, decimals: 1 });
// Alte, flache Schlüssel (0.4.0) weiter unterstützen.
const WF_ALT = {
  x: { entity: "temperature", min: "temp_min", max: "temp_max", tolerance: "temp_tolerance" },
  y: { entity: "humidity", min: "humidity_min", max: "humidity_max", tolerance: "humidity_tolerance" },
};

texte({
  "comfort.axis_x": ["Horizontal axis (left → right)", "Waagerechte Achse (links → rechts)"],
  "comfort.axis_y": ["Vertical axis (bottom → top)", "Senkrechte Achse (unten → oben)"],
  "comfort.axis_ring": ["Frame: third value (optional)", "Rahmen: dritter Wert (optional)"],
  "comfort.l.name": ["Name (e.g. room)", "Name (z. B. Raum)"],
  "comfort.l.label": ["Label", "Bezeichnung"],
  "comfort.l.entity": ["Sensor", "Sensor"],
  "comfort.l.low": ["Word for low", "Wort für niedrig"],
  "comfort.l.high": ["Word for high", "Wort für hoch"],
  "comfort.l.min": ["Green from", "Grün ab"],
  "comfort.l.max": ["Green up to", "Grün bis"],
  "comfort.l.tolerance": ["Yellow ±", "Gelb ±"],
  "comfort.l.extra": ["More values (e.g. CO₂, particulate matter)", "Weitere Werte (z. B. CO₂, Feinstaub)"],
  "comfort.l.limits": [
    "Limits for the extra values (optional, otherwise by device type)",
    "Grenzen der weiteren Werte (optional, sonst nach Gerätetyp)",
  ],
  "comfort.l.nur_feld": [
    "Only field and axis values (no header, verdict or extra values)",
    "Nur Feld und Achsenwerte (ohne Kopf, Urteil und weitere Werte)",
  ],
  "comfort.l.air_quality": ["Device air quality (optional)", "Luftqualität des Geräts (optional)"],
  "comfort.l.adjust_action": ["Action for “Adjust” (empty = no button)", "Aktion für „Anpassen“ (leer = kein Knopf)"],
  "comfort.h.limit": ["Number or entity, e.g. input_number.…", "Zahl oder Entität, z. B. input_number.…"],
  "comfort.h.word": ["empty = matching the sensor", "leer = passend zum Sensor"],
  "comfort.need_sensors": ["Please select a sensor for both axes", "Bitte für beide Achsen einen Sensor wählen"],
  "comfort.too": ["too {w}", "zu {w}"],
  "comfort.slightly": ["a bit {w}", "etwas {w}"],
  "comfort.and": [" and ", " und "],
  "comfort.no_readings": ["No readings", "Keine Messwerte"],
  "comfort.no_value": ["At least one sensor isn't reporting a value right now.", "Mindestens ein Sensor liefert gerade keinen Wert."],
  "comfort.pleasant": ["Comfortable", "Angenehm"],
  "comfort.tip.mold": ["risk of mold – air the room and heat a little", "Schimmelgefahr – lüften und etwas heizen"],
  "comfort.tip.heat_down": ["turn the heating down or air the room", "Heizung runter oder lüften"],
  "comfort.tip.heat_up": ["turn the heating up a little", "Heizung etwas hoch"],
  "comfort.tip.air_briefly": ["air the room briefly", "kurz lüften"],
  "comfort.tip.very_dry": ["the air is very dry", "die Luft ist sehr trocken"],
  "comfort.tip.air_now": ["air the room now", "jetzt lüften"],
  "comfort.tip.air_soon": ["air the room soon", "bald lüften"],
  "comfort.tip.pm": ["particulate matter – better keep the windows closed", "Feinstaub – Fenster eher zu"],
  "comfort.temp_hum": ["{x} and {y} humidity", "{x} und {y} Luftfeuchte"],
  "comfort.all_ok": ["everything in the comfort zone.", "alles im Wohlfühlbereich."],
  "comfort.ok": ["in the comfort zone.", "im Wohlfühlbereich."],
  "comfort.near": ["just outside the comfort zone.", "knapp neben dem Wohlfühlbereich."],
  "comfort.zone": ["Comfort zone", "Wohlfühlbereich"],
  "comfort.up_to": ["up to {v}", "bis {v}"],
  "comfort.target": ["Target {z}", "Ziel {z}"],
  "comfort.air_quality": ["Air quality", "Luftqualität"],
  "comfort.adjust": ["Adjust", "Anpassen"],
});
class PebbleWohlfuehlKarte extends PebbleKarte {
  static getConfigForm() {
    const achse = (k, titel, offen = true) => ({
      type: "expandable",
      name: k,
      title: titel,
      expanded: offen,
      schema: [
        { name: "entity", selector: { entity: { domain: ["sensor", "climate", "weather", "number", "input_number"] } } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "label", selector: { text: {} } },
            { name: "low", selector: { text: {} } },
            { name: "high", selector: { text: {} } },
          ],
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "min", selector: { text: {} } },
            { name: "max", selector: { text: {} } },
            { name: "tolerance", selector: { text: {} } },
          ],
        },
      ],
    });
    return {
      schema: [
        { name: "name", selector: { text: {} } },
        achse("x", tr("comfort.axis_x")),
        achse("y", tr("comfort.axis_y")),
        achse("ring", tr("comfort.axis_ring"), false),
        { name: "extra", selector: { entity: { multiple: true, domain: ["sensor", "number", "input_number"] } } },
        { name: "limits", selector: grenzListe() },
        { name: "air_quality", selector: { entity: { domain: ["sensor", "air_quality"] } } },
        { name: "adjust_action", selector: { ui_action: {} } },
        { name: "nur_feld", selector: { boolean: {} } },
      ],
      computeLabel: label(
        Object.fromEntries(
          [
            "name",
            "label",
            "entity",
            "low",
            "high",
            "min",
            "max",
            "tolerance",
            "extra",
            "limits",
            "nur_feld",
            "air_quality",
            "adjust_action",
          ].map((k) => [k, tr("comfort.l." + k)]),
        ),
      ),
      computeHelper: (s) =>
        ["min", "max", "tolerance"].includes(s.name)
          ? tr("comfort.h.limit")
          : ["label", "low", "high"].includes(s.name)
            ? tr("comfort.h.word")
            : undefined,
    };
  }
  static getStubConfig(hass) {
    const finde = (dc) =>
      Object.keys(hass.states).find((e) => e.startsWith("sensor.") && hass.states[e].attributes.device_class === dc) || "";
    return { x: { entity: finde("temperature") }, y: { entity: finde("humidity") } };
  }
  _pruefe(c) {
    if (!this._roh(c, "x").entity || !this._roh(c, "y").entity) throw new Error(tr("comfort.need_sensors"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  getCardSize() {
    return 6;
  }
  /** Rohkonfiguration einer Achse: verschachtelt (x/y) oder alte flache Schlüssel. */
  _roh(c, k) {
    const r = { ...(c[k] || {}) };
    for (const [feld, alt] of Object.entries(WF_ALT[k] || {})) if (r[feld] == null && c[alt] != null) r[feld] = c[alt];
    return r;
  }
  /** Fertige Achse: Voreinstellung nach Geräteklasse, überschrieben durch die Konfiguration. */
  _achse(k) {
    return this._groesse(this._roh(this.config, k), k);
  }
  /** Zusatzwerte (Liste aus Entitäten oder {entity, label, min, max, tolerance}). */
  _extras() {
    return mitZusatz(this.config.extra, this.config.limits)
      .filter((r) => this._hass.states[r.entity])
      .map((r) => this._groesse(r, null));
  }
  /** Dritter Wert als Rahmen (optional). */
  _ring() {
    const r = this._roh(this.config, "ring");
    return r.entity && this._hass.states[r.entity] ? this._groesse(r, null) : null;
  }
  _groesse(r, k) {
    const st = this._hass.states[r.entity];
    const dom = (r.entity || "").split(".")[0];
    const dc =
      st?.attributes?.device_class || ((dom === "climate" || dom === "weather") && k ? (k === "x" ? "temperature" : "humidity") : "");
    const art = WF_ARTEN[dc] || WF_ALLGEMEIN;
    const zahlOder = (v, std) => {
      const istId = typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim());
      const n = istId ? alsZahl(this._hass.states[v.trim()]?.state) : alsZahl(typeof v === "string" ? v.replace(",", ".") : v);
      return isNaN(n) ? std : n;
    };
    const wort = (v, std) => (typeof v === "string" && v.trim() ? v.trim() : std);
    const low = wort(r.low, art.low);
    return {
      entity: r.entity,
      dc,
      name: wort(r.label ?? r.name, art.name),
      low,
      high: wort(r.high, art.high),
      lowSoft: r.low ? low : art.lowSoft || art.low,
      min: zahlOder(r.min, art.min),
      max: zahlOder(r.max, art.max),
      tol: Math.max(0, zahlOder(r.tolerance, art.tolerance)),
      decimals: art.decimals,
      unit: st?.attributes?.unit_of_measurement || (dc === "temperature" ? "°C" : dc === "humidity" ? "%" : ""),
      wert: this._messwert(r.entity, k || "x"),
    };
  }
  _entitaeten() {
    const ids = [];
    for (const k of ["x", "y", "ring"]) {
      const r = this._roh(this.config, k);
      ids.push(
        r.entity,
        ...["min", "max", "tolerance"]
          .map((f) => r[f])
          .filter((v) => typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim()))
          .map((v) => v.trim()),
      );
    }
    for (const r of mitZusatz(this.config.extra, this.config.limits)) {
      ids.push(
        r.entity,
        ...["min", "max", "tolerance"]
          .map((f) => r[f])
          .filter((v) => typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim()))
          .map((v) => v.trim()),
      );
    }
    if (this.config.air_quality) ids.push(this.config.air_quality);
    return ids.filter(Boolean);
  }
  /** Messwert (bei Klima/Wetter das passende Attribut). */
  _messwert(id, k) {
    const st = this._hass.states[id];
    if (!istVerfuegbar(st)) return NaN;
    const d = id.split(".")[0];
    if (d === "climate") return alsZahl(st.attributes[k === "x" ? "current_temperature" : "current_humidity"]);
    if (d === "weather") return alsZahl(st.attributes[k === "x" ? "temperature" : "humidity"]);
    return alsZahl(st.state);
  }
  _css() {
    return `
      :host { container-type: inline-size; }
      .k { padding: 18px 18px 14px; display: flex; flex-direction: column; }
      .raum { font-size: 13px; color: var(--pb-text2); font-weight: 500; }
      .urteil { font-size: 26px; font-weight: 600; letter-spacing: -0.3px; margin-top: 2px; line-height: 1.15; }
      .satz { font-size: 14px; color: var(--pb-text2); margin-top: 3px; line-height: 1.35; }
      svg { width: 100%; height: auto; margin-top: 12px; display: block; cursor: pointer; }
      svg text { font-family: inherit; }
      .unten { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto; gap: 8px; margin-top: 10px; align-items: stretch; }
      .chip { background: var(--pb-flaeche); border-radius: 14px; padding: 8px 12px; cursor: pointer; min-width: 0; }
      .chip small { display: block; font-size: 12px; color: var(--pb-text3); }
      .chip b { font-weight: 600; font-variant-numeric: tabular-nums; }
      .chip span { font-size: 12px; color: var(--pb-text2); white-space: nowrap; }
      .punkt { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; vertical-align: 1px; }
      .mehr { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
      .mehr .chip { flex: 1 1 120px; }
      .anp { display: flex; align-items: center; gap: 5px; padding: 0 12px; border-radius: 14px; font-size: 13px; font-weight: 600; color: var(--pb-text2); cursor: pointer; }
      .anp ha-icon { --mdc-icon-size: 18px; }
      .unten.zwei { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
      @container (max-width: 420px) { .unten { grid-template-columns: 1fr 1fr; } .anp { grid-column: 1 / -1; justify-content: center; padding: 8px; background: var(--pb-flaeche); } .urteil { font-size: 22px; } }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel;
    const X = this._achse("x"),
      Y = this._achse("y");
    // Zone je Achse: -2 zu niedrig, -1 etwas niedrig, 0 gut, 1 etwas hoch, 2 zu hoch
    const zone = (A) =>
      isNaN(A.wert) ? null : A.wert < A.min - A.tol ? -2 : A.wert < A.min ? -1 : A.wert <= A.max ? 0 : A.wert <= A.max + A.tol ? 1 : 2;
    const zx = zone(X),
      zy = zone(Y);
    const ok = zx !== null && zy !== null;
    // Zusatzwerte: bei CO₂/Feinstaub/VOC gibt es kein „zu niedrig“.
    const extras = this._extras().map((A) => {
      let z = zone(A);
      if (z !== null && z < 0 && WF_NUR_OBEN.includes(A.dc)) z = 0;
      return [A, z];
    });
    const RG = this._ring();
    let zr = RG ? zone(RG) : null;
    if (zr !== null && zr < 0 && WF_NUR_OBEN.includes(RG.dc)) zr = 0;
    const zusatz = RG ? [...extras, [RG, zr]] : extras;
    const zex = zusatz.map(([, z]) => z).filter((z) => z !== null);
    const schwere = ok ? Math.max(Math.abs(zx), Math.abs(zy), ...zex.map(Math.abs)) : -1;
    const stufe = (z) => (z === null ? "grau" : z === 0 ? "gruen" : Math.abs(z) === 1 ? "orange" : "rot");
    const stufeFarbe = schwere < 0 ? "grau" : stufe(schwere);
    const wortFuer = (A, z) =>
      z === 0
        ? ""
        : z === -2
          ? tr("comfort.too", { w: A.low })
          : z === -1
            ? tr("comfort.slightly", { w: A.lowSoft })
            : z === 1
              ? tr("comfort.slightly", { w: A.high })
              : tr("comfort.too", { w: A.high });
    const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const mit = (A) => `${zahl(A.wert, A.decimals)}${A.unit ? (A.unit === "°C" || A.unit === "%" ? " " : " ") + A.unit : ""}`;
    let urteil = tr("comfort.no_readings"),
      satz = tr("comfort.no_value");
    if (ok) {
      const teile = [[X, zx], [Y, zy], ...zusatz]
        .filter(([, z]) => z)
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .slice(0, 2)
        .map(([A, z]) => wortFuer(A, z))
        .filter(Boolean);
      urteil = teile.length ? gross(teile.join(tr("comfort.and"))) : tr("comfort.pleasant");
      // Tipps nur, wo sie sicher passen.
      const T = X.dc === "temperature" ? zx : Y.dc === "temperature" ? zy : null;
      const H = X.dc === "humidity" ? zx : Y.dc === "humidity" ? zy : null;
      const tipp = []; // Schlüssel der Tipps (comfort.tip.…)
      if (T !== null && H !== null && T <= -1 && H >= 1) tipp.push("mold");
      else {
        if (T === 2) tipp.push("heat_down");
        if (T === -2) tipp.push("heat_up");
        if (H !== null && H >= 1) tipp.push("air_briefly");
        if (H === -2) tipp.push("very_dry");
        for (const [A, z] of [[X, zx], [Y, zy], ...zusatz]) {
          if (A.dc === "carbon_dioxide" && z >= 1) tipp.unshift(z === 2 ? "air_now" : "air_soon");
          if ((A.dc === "pm25" || A.dc === "pm10") && z >= 1) tipp.push("pm");
        }
      }
      const werte =
        X.dc === "temperature" && Y.dc === "humidity"
          ? tr("comfort.temp_hum", { x: mit(X), y: mit(Y) })
          : `${X.name} ${mit(X)}, ${Y.name} ${mit(Y)}`;
      // „kurz lüften“ weglassen, wenn schon ein anderer Lüften-Tipp dasteht.
      const LUEFTEN = ["heat_down", "air_now", "air_soon"];
      const t = [...new Set(tipp)]
        .filter((x, i, a) => !(x === "air_briefly" && a.some((y) => LUEFTEN.includes(y))))
        .map((k) => tr("comfort.tip." + k));
      satz =
        `${werte} – ` +
        (schwere === 0 ? (zusatz.length ? tr("comfort.all_ok") : tr("comfort.ok")) : t.length ? t.join(", ") + "." : tr("comfort.near"));
    }
    // Feld: Achsenbereich so, dass Grün in der Mitte liegt und Gelb/Rot sichtbar bleiben.
    const X0 = 40,
      X1 = 560,
      Y0 = 20,
      Y1 = 270;
    const spanne = (A) => {
      const rand = Math.max(A.tol * 2, (A.max - A.min) * 0.3, 1);
      return [A.min - rand, A.max + rand];
    };
    const [xLo, xHi] = spanne(X),
      [yLo, yHi] = spanne(Y);
    const px = (v) => X0 + ((v - xLo) / (xHi - xLo || 1)) * (X1 - X0);
    const py = (v) => Y1 - ((v - yLo) / (yHi - yLo || 1)) * (Y1 - Y0);
    const box = (a, b, ya, yb) => {
      const x = Math.max(X0, px(a)),
        y = Math.max(Y0, py(yb));
      const w = Math.min(X1, px(b)) - x,
        h = Math.min(Y1, py(ya)) - y;
      return { x, y, w: Math.max(w, 4), h: Math.max(h, 4) };
    };
    const gelb = box(X.min - X.tol, X.max + X.tol, Y.min - Y.tol, Y.max + Y.tol),
      gruen = box(X.min, X.max, Y.min, Y.max);
    const r = (b) => Math.min(30, b.h / 2, b.w / 2).toFixed(1);
    const F = ZONEN;
    const wort = tx("rot", d),
      gtext = tx("gruen", d);
    const rect = (b, f) =>
      `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" rx="${r(b)}" fill="${f}"/>`;
    let punkt = "";
    if (ok) {
      const cx = Math.max(X0 + 12, Math.min(X1 - 12, px(X.wert))),
        cy = Math.max(Y0 + 12, Math.min(Y1 - 12, py(Y.wert)));
      const pf = fg(stufeFarbe, d);
      punkt = `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="17" fill="${pf}" opacity="0.2"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8.5" fill="${pf}" stroke="var(--pb-karte-voll)" stroke-width="2.5"/>`;
    }
    const gruenLabel =
      gruen.h > 34 && gruen.w > 110
        ? `<text x="${(gruen.x + gruen.w / 2).toFixed(1)}" y="${(gruen.y + gruen.h - 12).toFixed(1)}" text-anchor="middle" font-size="12" fill="${gtext}">${esc(tr("comfort.zone"))}</text>`
        : "";
    // Rahmen: dritter Wert, füllt sich ab oben Mitte im Uhrzeigersinn.
    let rahmen = "",
      oben = 0;
    if (RG) {
      oben = 16;
      const nurOben = WF_NUR_OBEN.includes(RG.dc),
        rand = Math.max(RG.tol * 2, (RG.max - RG.min) * 0.3, 1);
      const lo = nurOben ? Math.min(RG.min, 0) : RG.min - rand,
        hi = RG.max + rand;
      const anteil = isNaN(RG.wert) ? 0 : Math.max(0.02, Math.min(1, (RG.wert - lo) / (hi - lo || 1)));
      const rx0 = X0 - 10,
        ry0 = Y0 - 10,
        rw = X1 - X0 + 20,
        rh = Y1 - Y0 + 20,
        rad = 50;
      const umf = 2 * (rw + rh) - (8 - 2 * Math.PI) * rad,
        st = ((rw / 2 - rad) / umf) * 100,
        len = anteil * 100;
      const da = `${len.toFixed(2)} ${(100 - len).toFixed(2)}`; // Muster wiederholt sich alle 100 → Start per Versatz
      const rf = fg(stufe(zr), d),
        geo = `x="${rx0}" y="${ry0}" width="${rw}" height="${rh}" rx="${rad}" fill="none" stroke-width="7"`;
      const txt = `${RG.name} ${isNaN(RG.wert) ? "–" : zahl(RG.wert, RG.decimals)}${RG.unit ? " " + RG.unit : ""}`,
        bw = Math.max(90, txt.length * 7.6 + 24);
      rahmen = `<rect ${geo} stroke="var(--pb-flaeche)"/>
        <rect ${geo} stroke="${rf}" stroke-linecap="round" pathLength="100" stroke-dasharray="${da}" stroke-dashoffset="${(-st).toFixed(2)}"/>
        <g id="ring" style="cursor:pointer"><rect x="${300 - bw / 2}" y="${ry0 - 13}" width="${bw}" height="26" rx="13" fill="var(--pb-karte-voll)"/>
        <text x="300" y="${ry0 + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="${tx(stufe(zr), d)}">${esc(txt)}</text></g>`;
    }
    const svg = `<svg id="feld" viewBox="0 ${-oben} 600 ${290 + oben}" role="img" aria-label="${esc(urteil)}">${rahmen}
      <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="40" fill="${F.rot}"/>
      ${rect(gelb, F.gelb)}${rect(gruen, F.gruen)}${gruenLabel}
      <text x="${X0 + 14}" y="${(Y0 + Y1) / 2 + 5}" font-size="13" fill="${wort}">${esc(X.low)}</text>
      <text x="${X1 - 14}" y="${(Y0 + Y1) / 2 + 5}" text-anchor="end" font-size="13" fill="${wort}">${esc(X.high)}</text>
      <text x="300" y="${Y0 + 20}" text-anchor="middle" font-size="13" fill="${wort}">${esc(Y.high)}</text>
      <text x="300" y="${Y1 - 10}" text-anchor="middle" font-size="13" fill="${wort}">${esc(Y.low)}</text>
      ${punkt}</svg>`;
    const ziel = (A) =>
      WF_NUR_OBEN.includes(A.dc)
        ? tr("comfort.up_to", { v: zahl(A.max, A.decimals) })
        : `${zahl(A.min, A.decimals)}–${zahl(A.max, A.decimals)}`;
    const chip = (A, z, id, attr = "") =>
      `<div class="chip" ${id ? `id="${id}"` : ""} ${attr}><small>${esc(A.name)}</small><b><i class="punkt" style="background:${fg(stufe(z), d)}"></i>${esc(mit(A))}</b> <span>· ${esc(tr("comfort.target", { z: ziel(A) }))}</span></div>`;
    let mehr = extras.map(([A, z]) => chip(A, z, "", `data-e="${esc(A.entity)}"`)).join("");
    const aq = c.air_quality && this._hass.states[c.air_quality];
    if (istVerfuegbar(aq)) {
      const [txt, f] = WF_QUALITAET[aq.state] || [aq.state, "grau"];
      mehr += `<div class="chip" data-e="${esc(c.air_quality)}"><small>${tr("comfort.air_quality")}</small><b><i class="punkt" style="background:${fg(f, d)}"></i>${esc(txt)}</b></div>`;
    }
    // Nur Feld und Werte (für die Raumklima-Karte, die Urteil und Rahmen selbst zeichnet).
    if (c.nur_feld) return `<div class="nf">${svg}<div class="unten zwei">${chip(X, zx, "cx")}${chip(Y, zy, "cy")}</div></div>`;
    const anp =
      c.adjust_action?.action && c.adjust_action.action !== "none"
        ? `<div class="anp" id="anp" role="button" tabindex="0"><ha-icon icon="mdi:tune-variant"></ha-icon>${tr("comfort.adjust")}</div>`
        : "";
    return `<div class="karte k">
      ${c.name ? `<div class="raum">${esc(c.name)}</div>` : ""}
      <div class="urteil" style="color:${tx(stufeFarbe, d)}">${esc(urteil)}</div>
      <div class="satz">${esc(satz)}</div>
      ${svg}
      <div class="unten">${chip(X, zx, "cx")}${chip(Y, zy, "cy")}${anp}</div>
      ${mehr ? `<div class="mehr">${mehr}</div>` : ""}</div>`;
  }
  _binde() {
    const s = this.shadowRoot,
      c = this.config,
      hatAnp = c.adjust_action?.action && c.adjust_action.action !== "none";
    tippen(s.getElementById("cx"), () => mehrInfo(this, this._roh(c, "x").entity));
    tippen(s.getElementById("cy"), () => mehrInfo(this, this._roh(c, "y").entity));
    tippen(s.getElementById("feld"), () => (hatAnp ? aktion(this, this._hass, c.adjust_action) : mehrInfo(this, this._roh(c, "x").entity)));
    const rg = s.getElementById("ring");
    if (rg) tippen(rg, () => mehrInfo(this, this._roh(c, "ring").entity));
    s.querySelectorAll(".mehr [data-e]").forEach((el) => tippen(el, () => mehrInfo(this, el.dataset.e)));
    const a = s.getElementById("anp");
    if (a) tippen(a, () => aktion(this, this._hass, c.adjust_action));
  }
}
