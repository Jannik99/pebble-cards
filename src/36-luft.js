/* ───────────────────────── pebble-air-card ─────────────────────────
 * Luftbild: alle Raumklima-Werte eines Raums auf einen Blick.
 * Oben ein ruhig „atmender“ Lichtkreis in der Farbe des Gesamturteils mit einer Luftgüte 0–100,
 * darunter je Messwert eine Spur (rot · gelb · grün · gelb · rot) mit dem aktuellen Wert als Punkt
 * und der Spanne der letzten 24 Stunden als blasse Kapsel. Aus dem CO₂-Trend eine kurze Vorhersage.
 * Grenzen wie beim Wohlfühlfeld: Zahl oder Entität (input_number), Voreinstellung nach Geräteklasse.
 */
const LUFT_REIHENFOLGE = ["temperature", "humidity", "carbon_dioxide", "pm25", "pm10", "volatile_organic_compounds", "illuminance"];

texte({
  "air.l.name": ["Name (e.g. room)", "Name (z. B. Raum)"],
  "air.l.entities": [
    "Measurements (temperature, humidity, CO₂, particulate matter …)",
    "Messwerte (Temperatur, Luftfeuchte, CO₂, Feinstaub …)",
  ],
  "air.l.limits": ["Limits per measurement (optional, otherwise by device type)", "Grenzen je Messwert (optional, sonst nach Gerätetyp)"],
  "air.l.air_quality": ["Device air quality (optional)", "Luftqualität des Geräts (optional)"],
  "air.l.hours": ["Range of the last … hours", "Spanne der letzten … Stunden"],
  "air.l.adjust_action": ["Action for “Adjust” (empty = no button)", "Aktion für „Anpassen“ (leer = kein Knopf)"],
  "air.need_entity": ["Please select at least one measurement", "Bitte mindestens einen Messwert wählen"],
  "air.fresh": ["Fresh, pleasant air", "Frische, angenehme Luft"],
  "air.tip.heat_down": ["turn the heating down", "Heizung runter"],
  "air.tip.pm": [
    "particulate matter – better keep the windows closed, turn on the air purifier",
    "Feinstaub – Fenster eher zu, Luftreiniger an",
  ],
  "air.stuffy_soon": ["stuffy in about a quarter of an hour", "in etwa einer Viertelstunde stickig"],
  "air.stuffy_min": ["stuffy in about {n} min", "in etwa {n} min stickig"],
  "air.co2_falling": ["CO₂ falling, air getting fresher", "CO₂ sinkt, Luft wird frischer"],
  "air.no_values": ["The sensors aren't reporting any values right now.", "Die Sensoren liefern gerade keine Werte."],
  "air.all_ok": ["All values in the comfort zone.", "Alle Werte im Wohlfühlbereich."],
  "air.sensor": ["Sensor: {t}", "Sensor: {t}"],
  "air.score_aria": ["Air score {g} out of 100", "Luftgüte {g} von 100"],
  "air.unknown": ["unknown", "unbekannt"],
  "air.score": ["Air score", "Luftgüte"],
  "air.pleasant": ["pleasant", "angenehm"],
});
class PebbleLuftKarte extends PebbleKarte {
  static get datenSchluessel() {
    return [...super.datenSchluessel, "air_quality"];
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "name", selector: { text: {} } },
        { name: "entities", selector: { entity: { multiple: true, domain: ["sensor", "number", "input_number"] } } },
        { name: "limits", selector: grenzListe() },
        { name: "air_quality", selector: { entity: { domain: ["sensor", "air_quality"] } } },
        { name: "hours", selector: { number: { min: 1, max: 168, mode: "box" } } },
        { name: "adjust_action", selector: { ui_action: {} } },
      ],
      computeLabel: label(
        Object.fromEntries(["name", "entities", "limits", "air_quality", "hours", "adjust_action"].map((k) => [k, tr("air.l." + k)])),
      ),
    };
  }
  static getStubConfig(hass) {
    const finde = (dc) => Object.keys(hass.states).find((e) => e.startsWith("sensor.") && hass.states[e].attributes.device_class === dc);
    return { entities: ["temperature", "humidity", "carbon_dioxide", "pm25"].map(finde).filter(Boolean) };
  }
  _pruefe(c) {
    if (!Array.isArray(c.entities) || !c.entities.length) throw new Error(tr("air.need_entity"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  getCardSize() {
    return 7;
  }
  _roh() {
    return mitZusatz(this.config.entities, this.config.limits);
  }
  _entitaeten() {
    const ids = [];
    for (const r of this._roh())
      ids.push(
        r.entity,
        ...["min", "max", "tolerance"]
          .map((f) => r[f])
          .filter((v) => typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim()))
          .map((v) => v.trim()),
      );
    if (this.config.air_quality) ids.push(this.config.air_quality);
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
    if (!this._hass || !this.config) return;
    const nr = this._ladeNr || 0,
      ids = this._roh().map((r) => r.entity);
    let d;
    try {
      d = await verlauf(this._hass, ids, this.config.hours || 24, 120);
    } catch (e) {
      d = {};
    }
    if (nr !== (this._ladeNr || 0)) return;
    this._daten = d;
    this._html_alt = null;
    this._zeichne();
  }
  /** Eine Messgröße mit Voreinstellungen nach Geräteklasse (wie im Wohlfühlfeld). */
  _wert(r) {
    const st = this._hass.states[r.entity],
      dc = st?.attributes?.device_class || "";
    const art = WF_ARTEN[dc] || WF_ALLGEMEIN;
    const zahlOder = (v, std) => {
      const istId = typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim());
      const n = istId ? alsZahl(this._hass.states[v.trim()]?.state) : alsZahl(typeof v === "string" ? v.replace(",", ".") : v);
      return isNaN(n) ? std : n;
    };
    const w = {
      entity: r.entity,
      dc,
      name: r.label || r.name || art.name,
      low: r.low || art.low,
      high: r.high || art.high,
      lowSoft: r.low || art.lowSoft || art.low,
      min: zahlOder(r.min, art.min),
      max: zahlOder(r.max, art.max),
      tol: Math.max(0, zahlOder(r.tolerance, art.tolerance)),
      decimals: art.decimals,
      unit: st?.attributes?.unit_of_measurement || "",
      wert: istVerfuegbar(st) ? alsZahl(st.state) : NaN,
    };
    w.zone = isNaN(w.wert)
      ? null
      : w.wert < w.min - w.tol
        ? -2
        : w.wert < w.min
          ? -1
          : w.wert <= w.max
            ? 0
            : w.wert <= w.max + w.tol
              ? 1
              : 2;
    // Punkte 0–100: grün = 100, im Toleranzband linear bis 50, darüber hinaus bis 0 (nach einer weiteren Toleranz).
    const t = w.tol || Math.max((w.max - w.min) * 0.25, 1);
    const ab = isNaN(w.wert) ? null : w.wert < w.min ? w.min - w.wert : w.wert > w.max ? w.wert - w.max : 0;
    w.punkte = ab === null ? null : ab === 0 ? 100 : ab <= t ? 100 - 50 * (ab / t) : Math.max(0, 50 - 50 * ((ab - t) / t));
    // Untergrenze 0 bei Feinstaub/CO₂/VOC: „zu niedrig“ gibt es dort nicht.
    if (WF_NUR_OBEN.includes(dc) && w.zone < 0) {
      w.zone = 0;
      w.punkte = 100;
    }
    return w;
  }
  _css() {
    return `
      :host { container-type: inline-size; }
      .k { padding: 18px 18px 16px; display: flex; flex-direction: column; gap: 14px; }
      .kopf { display: grid; grid-template-columns: auto minmax(0,1fr); gap: 18px; align-items: center; }
      .orb { position: relative; width: 112px; height: 112px; display: grid; place-items: center; cursor: pointer; }
      .orb i { position: absolute; inset: 0; border-radius: 50%; }
      .orb .aura { background: radial-gradient(circle, var(--o) 0%, transparent 68%); opacity: .55; animation: atmen var(--dauer) ease-in-out infinite; }
      .orb .kern { inset: 22px; background: radial-gradient(circle at 35% 30%, var(--o2), var(--o)); box-shadow: 0 6px 22px var(--o3), inset 0 1px 1px rgba(255,255,255,.45); }
      .orb b { position: relative; font-size: 30px; font-weight: 600; letter-spacing: -1px; color: var(--pb-auf-farbe); font-variant-numeric: tabular-nums; text-shadow: 0 1px 6px rgba(0,0,0,.18); }
      .orb small { position: absolute; bottom: 4px; font-size: 10.5px; color: var(--pb-text3); letter-spacing: .2px; }
      @keyframes atmen { 0%,100% { transform: scale(.86); opacity: .45; } 50% { transform: scale(1.04); opacity: .75; } }
      @media (prefers-reduced-motion: reduce) { .orb .aura { animation: none; } }
      .raum { font-size: 13px; color: var(--pb-text2); font-weight: 500; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .marke { font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; cursor: pointer; }
      .urteil { font-size: 26px; font-weight: 600; letter-spacing: -0.3px; margin-top: 2px; line-height: 1.15; }
      .satz { font-size: 14px; color: var(--pb-text2); margin-top: 4px; line-height: 1.35; }
      .spuren { display: flex; flex-direction: column; gap: 4px; }
      .sp { display: grid; grid-template-columns: 104px minmax(0,1fr) 84px; align-items: center; gap: 12px; padding: 7px 4px; border-radius: 12px; cursor: pointer; }
      .sp:hover { background: var(--pb-flaeche); }
      .sp .n { font-size: 13px; color: var(--pb-text2); line-height: 1.2; }
      .sp .n em { display: block; font-style: normal; font-size: 12px; color: var(--pb-text3); }
      .sp .v { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; font-size: 15px; white-space: nowrap; }
      .sp .v small { font-weight: 500; font-size: 12px; color: var(--pb-text2); margin-left: 2px; }
      .sp svg { width: 100%; height: 26px; display: block; overflow: visible; }
      .fuss { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .hinweis { display: flex; align-items: center; gap: 6px; font-size: 13px; padding: 7px 12px; border-radius: 14px; background: var(--pb-flaeche); color: var(--pb-text2); }
      .hinweis ha-icon { --mdc-icon-size: 17px; }
      .anp { margin-left: auto; display: flex; align-items: center; gap: 5px; padding: 7px 12px; border-radius: 14px; font-size: 13px; font-weight: 600; color: var(--pb-text2); cursor: pointer; }
      .anp ha-icon { --mdc-icon-size: 18px; }
      @container (max-width: 430px) {
        .kopf { grid-template-columns: 1fr; justify-items: center; text-align: center; gap: 10px; } .raum { justify-content: center; }
        .sp { grid-template-columns: 82px minmax(0,1fr) 70px; gap: 8px; } .urteil { font-size: 22px; }
      }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel;
    const werte = this._roh()
      .map((r) => this._wert(r))
      .sort((a, b) => ((LUFT_REIHENFOLGE.indexOf(a.dc) + 99) % 99) - ((LUFT_REIHENFOLGE.indexOf(b.dc) + 99) % 99));
    const gueltig = werte.filter((w) => w.punkte !== null);
    const stufe = (z) => (z === null ? "grau" : z === 0 ? "gruen" : Math.abs(z) === 1 ? "orange" : "rot");
    // Gesamtwert: der schlechteste Wert zählt mehr als der Durchschnitt (eine stickige Luft macht keinen guten Raum).
    const minP = gueltig.length ? Math.min(...gueltig.map((w) => w.punkte)) : null;
    const mittel = gueltig.length ? gueltig.reduce((s, w) => s + w.punkte, 0) / gueltig.length : null;
    const guete = minP === null ? null : Math.round(0.6 * minP + 0.4 * mittel);
    const schwere = gueltig.length ? Math.max(...gueltig.map((w) => Math.abs(w.zone))) : -1;
    const gesamt = schwere < 0 ? "grau" : stufe(schwere);
    // Urteil + Tipp
    const T = werte.find((w) => w.dc === "temperature"),
      H = werte.find((w) => w.dc === "humidity"),
      C = werte.find((w) => w.dc === "carbon_dioxide"),
      P = werte.find((w) => w.dc === "pm25");
    const wortFuer = (w) =>
      w.zone === 0 || w.zone === null
        ? ""
        : w.zone === -2
          ? tr("comfort.too", { w: w.low })
          : w.zone === -1
            ? tr("comfort.slightly", { w: w.lowSoft })
            : w.zone === 1
              ? tr("comfort.slightly", { w: w.high })
              : tr("comfort.too", { w: w.high });
    const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const teile = gueltig
      .filter((w) => w.zone !== 0)
      .sort((a, b) => Math.abs(b.zone) - Math.abs(a.zone))
      .map(wortFuer)
      .filter(Boolean);
    let urteil = !gueltig.length
      ? tr("comfort.no_readings")
      : !teile.length
        ? C && C.wert < 800
          ? tr("air.fresh")
          : tr("comfort.pleasant")
        : gross(teile.slice(0, 2).join(tr("comfort.and")));
    const tipp = [];
    if (T && H && T.zone <= -1 && H.zone >= 1) tipp.push(tr("comfort.tip.mold"));
    else {
      if (C && C.zone >= 1) tipp.push(tr(C.zone === 2 ? "comfort.tip.air_now" : "comfort.tip.air_soon"));
      if (H && H.zone >= 1 && !(C && C.zone >= 1)) tipp.push(tr("comfort.tip.air_briefly"));
      if (H && H.zone === -2) tipp.push(tr("comfort.tip.very_dry"));
      if (T && T.zone === 2) tipp.push(tr("air.tip.heat_down"));
      if (T && T.zone === -2) tipp.push(tr("comfort.tip.heat_up"));
      if (P && P.zone >= 1) tipp.push(tr("air.tip.pm"));
    }
    // Vorhersage aus dem CO₂-Trend der letzten Stunde.
    let prognose = "";
    if (C && !isNaN(C.wert) && this._daten?.[C.entity]) {
      const seit = Date.now() - 60 * 60e3,
        p = this._daten[C.entity].filter(([t]) => t >= seit).concat([[Date.now(), C.wert]]);
      if (p.length >= 3) {
        const n = p.length,
          mx = p.reduce((s, q) => s + q[0], 0) / n,
          my = p.reduce((s, q) => s + q[1], 0) / n;
        const num = p.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0),
          den = p.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
        const proMin = den ? (num / den) * 60e3 : 0;
        if (C.wert < C.max && proMin > 1.5) {
          const m = (C.max - C.wert) / proMin;
          if (m <= 180) prognose = m < 15 ? tr("air.stuffy_soon") : tr("air.stuffy_min", { n: Math.round(m / 5) * 5 });
        } else if (C.wert > C.max && proMin < -3) prognose = tr("air.co2_falling");
      }
    }
    const satz = !gueltig.length ? tr("air.no_values") : tipp.length ? gross([...new Set(tipp)].join(", ")) + "." : tr("air.all_ok");
    // Luftqualität des Geräts (z. B. IKEA ALPSTUGA: good/fair/poor …)
    let marke = "";
    const aq = c.air_quality && this._hass.states[c.air_quality];
    if (istVerfuegbar(aq)) {
      const [txt, f] = WF_QUALITAET[aq.state] || [aq.state, "grau"];
      marke = `<span class="marke" id="aq" style="background:${bg(f, d)};color:${tx(f, d)}">${esc(tr("air.sensor", { t: txt }))}</span>`;
    }
    // Orb
    const of = fg(gesamt, d);
    const dauer = schwere <= 0 ? 6 : schwere === 1 ? 4 : 2.6;
    const orb = `<div class="orb" id="orb" style="--o:${of};--o2:${of}CC;--o3:${of}55;--dauer:${dauer}s" role="img" aria-label="${esc(tr("air.score_aria", { g: guete ?? tr("air.unknown") }))}">
      <i class="aura"></i><i class="kern"></i><b>${guete ?? "–"}</b><small>${tr("air.score")}</small></div>`;
    // Spuren
    const F = ZONEN;
    const spur = (w, i) => {
      const nurOben = WF_NUR_OBEN.includes(w.dc);
      const rand = Math.max(w.tol * 2, (w.max - w.min) * 0.35, 1);
      const lo = nurOben ? Math.min(w.min, 0) : w.min - rand,
        hi = w.max + rand;
      const X = (v) => 4 + Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))) * 292;
      const seg = (a, b, f) => `<rect x="${X(a).toFixed(1)}" y="9" width="${Math.max(0, X(b) - X(a)).toFixed(1)}" height="8" fill="${f}"/>`;
      let band = nurOben
        ? seg(lo, w.max, F.gruen)
        : seg(lo, w.min - w.tol, F.rot) + seg(w.min - w.tol, w.min, F.gelb) + seg(w.min, w.max, F.gruen);
      band += seg(w.max, w.max + w.tol, F.gelb) + seg(w.max + w.tol, hi, F.rot);
      const clip = `<clipPath id="c${i}"><rect x="4" y="9" width="292" height="8" rx="4"/></clipPath>`;
      let spanne = "";
      const h = this._daten?.[w.entity];
      if (h && h.length > 1) {
        const [a, b] = minMax(h.map((q) => q[1]));
        spanne = `<rect x="${(X(a) - 5).toFixed(1)}" y="5" width="${(X(b) - X(a) + 10).toFixed(1)}" height="16" rx="8" fill="none" stroke="${tx("grau", d)}" stroke-opacity=".35" stroke-width="1.2"/>`;
      }
      const pkt = isNaN(w.wert)
        ? ""
        : `<circle cx="${X(w.wert).toFixed(1)}" cy="13" r="10" fill="${fg(stufe(w.zone), d)}" opacity=".22"/><circle cx="${X(w.wert).toFixed(1)}" cy="13" r="6" fill="${fg(stufe(w.zone), d)}" stroke="var(--pb-karte-voll)" stroke-width="2"/>`;
      const ziel = nurOben ? tr("comfort.up_to", { v: zahl(w.max, w.decimals) }) : `${zahl(w.min, w.decimals)}–${zahl(w.max, w.decimals)}`;
      const wort = w.zone === 0 ? (nurOben ? w.low : tr("air.pleasant")) : wortFuer(w);
      return `<div class="sp" data-e="${esc(w.entity)}" role="button" tabindex="0">
        <div class="n">${esc(w.name)}<em>${esc(wort || "–")}</em></div>
        <svg viewBox="0 0 300 26" aria-hidden="true"><defs>${clip}</defs><g clip-path="url(#c${i})">${band}</g>${spanne}${pkt}</svg>
        <div class="v" title="${esc(tr("comfort.target", { z: ziel }))}">${zahl(w.wert, w.decimals)}<small>${esc(w.unit)}</small></div></div>`;
    };
    const anp =
      c.adjust_action?.action && c.adjust_action.action !== "none"
        ? `<div class="anp" id="anp" role="button" tabindex="0"><ha-icon icon="mdi:tune-variant"></ha-icon>${tr("comfort.adjust")}</div>`
        : "";
    const hinweis = prognose ? `<div class="hinweis"><ha-icon icon="mdi:weather-windy"></ha-icon>${esc(gross(prognose))}</div>` : "";
    return `<div class="karte k">
      <div class="kopf">${orb}<div>
        <div class="raum">${c.name ? esc(c.name) : ""}${marke}</div>
        <div class="urteil" style="color:${tx(gesamt, d)}">${esc(urteil)}</div>
        <div class="satz">${esc(satz)}</div></div></div>
      <div class="spuren">${werte.map(spur).join("")}</div>
      ${hinweis || anp ? `<div class="fuss">${hinweis}${anp}</div>` : ""}</div>`;
  }
  _binde() {
    const s = this.shadowRoot,
      c = this.config;
    s.querySelectorAll(".sp[data-e]").forEach((el) => tippen(el, () => mehrInfo(this, el.dataset.e)));
    const aq = s.getElementById("aq");
    if (aq) tippen(aq, () => mehrInfo(this, c.air_quality));
    const hatAnp = c.adjust_action?.action && c.adjust_action.action !== "none";
    tippen(s.getElementById("orb"), () => (hatAnp ? aktion(this, this._hass, c.adjust_action) : mehrInfo(this, this._roh()[0]?.entity)));
    const a = s.getElementById("anp");
    if (a) tippen(a, () => aktion(this, this._hass, c.adjust_action));
  }
}
