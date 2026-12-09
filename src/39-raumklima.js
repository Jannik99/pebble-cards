/* ───────────────────────── pebble-room-climate-card und pebble-room-tabs-card ─────────────────────────
 * Raumklima-Karte: ein Raum, eine Bildsprache.
 *   Oben Urteil und Tipp in Klartext (dieselben Wörter wie Luftfenster und Luftgüte-Push).
 *   Links das Wohlfühlfeld (Temperatur × Feuchte, echtes glas-wohlfuehl-Feld).
 *   Rechts CO₂ groß mit Ampel-Streifen, Tagesverlauf über den Zonen und Bilanz (Stunden über der Grenze);
 *   ohne CO₂-Sensor stattdessen die Verläufe von Temperatur und Feuchte.
 *   Feinstaub als kleine Zeile, Verläufe zum Aufklappen, optional „Grenzen anpassen“.
 *   kompakt: true → Kachel für „Alle Räume“ (Name, Urteil, kleines Feld, CO₂), Tippen = tap_action.
 * Raumwahl-Karte: Chip-Leiste, die zwischen Dashboard-Ansichten wechselt und die aktive hervorhebt.
 */
texte({
  "roomclimate.label.hours": ["History (hours)", "Verlauf (Stunden)"],
  "roomclimate.label.kompakt": ["Compact (tile for “All rooms”)", "Kompakt (Kachel für „Alle Räume“)"],
  "roomclimate.label.tap_action": ["Tap action (compact)", "Tippen (kompakt)"],
  "roomclimate.label.adjust_action": [
    "Action for “Adjust limits” (empty = no button)",
    "Aktion für „Grenzen anpassen“ (leer = kein Knopf)",
  ],
  "roomclimate.room": ["Room", "Raum"],
  "roomclimate.no_history": ["No history", "Kein Verlauf"],
  "roomclimate.loading": ["Loading history …", "Lade Verlauf …"],
  "roomclimate.ago": ["{h} h ago", "vor {h} h"],
  "roomclimate.now": ["now", "jetzt"],
  // Bilanz der letzten Stunden (h ≥ 3, Mehrzahl trotzdem sauber); unit ist bereits HTML-maskiert.
  "roomclimate.always_below": [
    (v) => `Always below ${v.max} ${v.unit} in the last ${v.h === 1 ? "hour" : `${v.h} hours`}.`,
    (v) => `In den letzten ${v.h === 1 ? "Stunde" : `${v.h} Stunden`} immer unter ${v.max} ${v.unit}.`,
  ],
  "roomclimate.above": [
    (v) => `<b>${v.dauer} h above ${v.max} ${v.unit}</b> in the last ${v.h === 1 ? "hour" : `${v.h} hours`}, peak ${v.spitze} ${v.unit}.`,
    (v) =>
      `In den letzten ${v.h === 1 ? "Stunde" : `${v.h} Stunden`} <b>${v.dauer} h über ${v.max} ${v.unit}</b>, Spitze ${v.spitze} ${v.unit}.`,
  ],
  "roomclimate.advice": [
    " Air the room briefly before bed or leave the door ajar.",
    " Vor dem Schlafen kurz lüften oder die Tür einen Spalt offen lassen.",
  ],
  "roomclimate.co2.0": ["fresh", "frisch"],
  "roomclimate.co2.1": ["a bit stuffy", "etwas stickig"],
  "roomclimate.co2.2": ["stuffy", "stickig"],
  "roomclimate.no_value": ["no value", "kein Wert"],
  "roomclimate.history_th": ["Temperature and humidity history", "Verlauf Temperatur und Feuchte"],
  "roomclimate.history": ["History", "Verlauf"],
  "roomclimate.adjust": ["Adjust limits", "Grenzen anpassen"],
});

class PebbleRaumklimaKarte extends PebbleLuftfensterKarte {
  static get datenSchluessel() {
    return [...super.datenSchluessel, "hours", "kompakt"];
  }
  static getConfigForm() {
    const f = super.getConfigForm();
    return {
      ...f,
      schema: [
        ...f.schema,
        {
          type: "grid",
          name: "",
          schema: [
            { name: "hours", selector: { number: { min: 3, max: 72, mode: "box" } } },
            { name: "kompakt", selector: { boolean: {} } },
          ],
        },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: (s) =>
        ["hours", "kompakt", "tap_action", "adjust_action"].includes(s.name) ? tr("roomclimate.label." + s.name) : f.computeLabel(s),
    };
  }
  getGridOptions() {
    return this.config?.kompakt ? { columns: 12, rows: "auto" } : { columns: "full", rows: "auto" };
  }
  getCardSize() {
    return this.config?.kompakt ? 4 : 8;
  }
  _stunden() {
    return Math.max(3, Number(this.config.hours) || 24);
  }
  _verbinden() {
    this._t = setInterval(() => this._lade(), 5 * 60000);
  }
  _trennen() {
    clearInterval(this._t);
  }
  _beiHass(hass, alt) {
    if (!alt && !this.config.kompakt) this._lade();
  }
  _zuruecksetzen() {
    this._daten = null;
  }
  async _lade() {
    if (!this._hass || this.config.kompakt) return;
    const ids = this._werte().map((A) => A.entity),
      nr = this._ladeNr || 0;
    if (!ids.length) return;
    let d;
    try {
      d = await verlauf(this._hass, ids, this._stunden(), 96);
    } catch (e) {
      d = {};
    }
    if (nr !== (this._ladeNr || 0)) return;
    this._daten = d;
    this._html_alt = null;
    this._zeichne();
  }
  /** Das echte Wohlfühlfeld, gezeichnet über die Wohlfühl-Karte im Modus „nur Feld“. */
  _helfer() {
    if (!this._wf) this._wf = Object.create(PebbleWohlfuehlKarte.prototype);
    Object.defineProperty(this._wf, "dunkel", { value: this.dunkel, configurable: true });
    return this._wf;
  }
  _feld() {
    const t = this._roh(this.config, "temperature"),
      h = this._roh(this.config, "humidity");
    if (!t.entity || !h.entity || !this._hass.states[t.entity] || !this._hass.states[h.entity]) return "";
    const wf = this._helfer();
    wf.config = { x: t, y: h, nur_feld: true };
    wf._hass = this._hass;
    return wf._html();
  }
  _css() {
    return (
      PebbleWohlfuehlKarte.prototype._css.call(this._helfer()) +
      `
      .k { padding: 18px; }
      .kopf { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; flex-wrap: wrap; }
      .urteil { font-size: 30px; letter-spacing: -0.5px; }
      .satz { font-size: 15px; }
      .marke { font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 999px; }
      .gitter { display: grid; grid-template-columns: minmax(0,1.2fr) minmax(0,1fr); gap: 16px; margin-top: 8px; align-items: start; }
      @container (max-width: 640px) { .gitter { grid-template-columns: minmax(0,1fr); } }
      .block { background: var(--pb-flaeche); border-radius: 18px; padding: 14px 14px 10px; }
      .rechts { display: grid; gap: 10px; }
      .zeile { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
      .titel { font-size: 15px; font-weight: 600; }
      .zw { font-size: 14px; font-weight: 600; }
      .gross { font-size: 40px; font-weight: 650; letter-spacing: -1px; line-height: 1.05; font-variant-numeric: tabular-nums; margin-top: 2px; }
      .gross small { font-size: 15px; font-weight: 500; color: var(--pb-text2); letter-spacing: 0; margin-left: 4px; }
      .streifen { position: relative; height: 12px; border-radius: 6px; margin: 14px 0 22px; }
      .streifen.ohne { margin: 0; flex: 1; }
      .streifen i { position: absolute; top: 50%; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; border: 3px solid var(--pb-karte-voll); box-shadow: 0 1px 4px rgba(0,0,0,.25); }
      .streifen span { position: absolute; top: 16px; font-size: 11.5px; color: var(--pb-text3); transform: translateX(-50%); white-space: nowrap; }
      .kurve { position: relative; height: 84px; margin-top: 4px; }
      .kurve svg { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; cursor: default; }
      .kurve b { position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: var(--pb-text); border: 2px solid var(--pb-karte-voll); }
      .achse { display: flex; justify-content: space-between; font-size: 11.5px; color: var(--pb-text3); margin-top: 2px; }
      .notiz { font-size: 13.5px; color: var(--pb-text2); margin-top: 8px; line-height: 1.4; }
      .mini { display: flex; align-items: center; gap: 12px; font-size: 14px; color: var(--pb-text2); padding: 12px 14px; }
      .mini b { color: var(--pb-text); font-variant-numeric: tabular-nums; }
      .klein { font-size: 13px; color: var(--pb-text2); margin-top: 6px; }
      details { background: var(--pb-flaeche); border-radius: 18px; padding: 0 14px; }
      details[open] { padding-bottom: 12px; }
      summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; min-height: 46px; font-size: 14px; color: var(--pb-text2); }
      summary::-webkit-details-marker { display: none; }
      summary::after { content: "›"; font-size: 20px; transition: transform .2s; }
      details[open] summary::after { transform: rotate(90deg); }
      .knopf { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; border-radius: 14px; background: var(--pb-flaeche); font-size: 14px; font-weight: 600; color: var(--pb-text2); cursor: pointer; }
      .knopf ha-icon { --mdc-icon-size: 18px; }
      .kompakt { cursor: pointer; }
      .kompakt .titel { font-size: 17px; }
      .kompakt svg { margin-top: 8px; }
      .kompakt .unten { pointer-events: none; }
      .kompakt .nf svg { pointer-events: none; }
    `
    );
  }
  _F() {
    return ZONEN;
  }
  _stufe(z) {
    return z === null || z === undefined ? "grau" : z === 0 ? "gruen" : Math.abs(z) === 1 ? "orange" : "rot";
  }
  /** Ampel-Streifen in einer Dimension; CO₂ und Feinstaub kennen kein „zu niedrig“. */
  _streifen(A, marken = true) {
    const F = this._F(),
      lo = A.nurOben ? Math.min(A.min, A.k === "co2" ? 400 : 0) : A.min - 2 * A.tol,
      hi = A.max + 2 * A.tol;
    const P = (v) => Math.min(100, Math.max(0, ((v - lo) / (hi - lo || 1)) * 100));
    const g1 = P(A.max),
      g2 = P(A.max + A.tol);
    let bg;
    if (A.nurOben) bg = `linear-gradient(90deg,${F.gruen} ${g1}%,${F.gelb} ${g1}% ${g2}%,${F.rot} ${g2}%)`;
    else {
      const u1 = P(A.min - A.tol),
        u2 = P(A.min);
      bg = `linear-gradient(90deg,${F.rot} ${u1}%,${F.gelb} ${u1}% ${u2}%,${F.gruen} ${u2}% ${g1}%,${F.gelb} ${g1}% ${g2}%,${F.rot} ${g2}%)`;
    }
    const punkt = isNaN(A.wert) ? "" : `<i style="left:${P(A.wert).toFixed(1)}%;background:${fg(this._stufe(A.zone), this.dunkel)}"></i>`;
    const m = marken
      ? `<span style="left:${g1.toFixed(1)}%">${zahl(A.max, A.decimals)}</span><span style="left:${g2.toFixed(1)}%">${zahl(A.max + A.tol, A.decimals)} ${esc(A.unit)}</span>`
      : "";
    return `<div class="streifen${marken ? "" : " ohne"}" style="background:${bg}">${punkt}${m}</div>`;
  }
  /** Tagesverlauf über den Zonen. Linie per SVG (gestreckt), Endpunkt als HTML, damit er rund bleibt. */
  _kurve(A) {
    const roh = this._daten?.[A.entity];
    if (!roh?.length)
      return `<div class="kurve"></div><div class="achse"><span>${esc(tr(this._daten ? "roomclimate.no_history" : "roomclimate.loading"))}</span></div>`;
    const ende = Date.now(),
      start = ende - this._stunden() * 3600e3;
    let pts = roh.roh ? stufen(roh) : roh.slice();
    if (!isNaN(A.wert)) pts = [...pts, [ende, A.wert]];
    const [dmin, dmax] = minMax(pts.map((p) => p[1]));
    const lo = A.nurOben ? Math.min(A.min, dmin) : Math.min(A.min - 2 * A.tol, dmin),
      hi = Math.max(A.max + 2 * A.tol, dmax);
    const X = (t) => ((t - start) / (ende - start)) * 300,
      Y = (v) => 80 - ((v - lo) / (hi - lo || 1)) * 76;
    const F = this._F(),
      band = (a, b, f) => {
        const y1 = Y(Math.min(b, hi)),
          y2 = Y(Math.max(a, lo));
        return y2 > y1 ? `<rect x="0" y="${y1.toFixed(1)}" width="300" height="${(y2 - y1).toFixed(1)}" fill="${f}"/>` : "";
      };
    let bg = band(A.nurOben ? lo : A.min, A.max, F.gruen) + band(A.max, A.max + A.tol, F.gelb) + band(A.max + A.tol, hi, F.rot);
    if (!A.nurOben) bg += band(A.min - A.tol, A.min, F.gelb) + band(lo, A.min - A.tol, F.rot);
    const linie = pts.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
    const [, vEnde] = pts[pts.length - 1];
    const mitte = this._stunden() / 2;
    return `<div class="kurve"><svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">${bg}
      <polyline points="${linie}" fill="none" stroke="var(--pb-text)" stroke-opacity=".75" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
      <b style="left:100%;top:${((Y(vEnde) / 80) * 100).toFixed(1)}%"></b></div>
      <div class="achse"><span>${esc(tr("roomclimate.ago", { h: zahl(this._stunden(), 0) }))}</span><span>${esc(tr("roomclimate.ago", { h: zahl(mitte, mitte % 1 ? 1 : 0) }))}</span><span>${esc(tr("roomclimate.now"))}</span></div>`;
  }
  /** Wie lange lag der Wert über der Grenze, und wie hoch war die Spitze? */
  _bilanz(A) {
    const roh = this._daten?.[A.entity];
    if (!roh?.length) return "";
    const ende = Date.now(),
      h = this._stunden();
    let ueber = 0,
      spitze = -Infinity;
    roh.forEach(([t, v], i) => {
      const t2 = i + 1 < roh.length ? roh[i + 1][0] : ende;
      if (v > A.max) ueber += t2 - t;
      spitze = Math.max(spitze, v);
    });
    const std = ueber / 3600e3;
    if (std < 0.25) return tr("roomclimate.always_below", { h, max: zahl(A.max), unit: esc(A.unit) });
    const rat = std >= 2 ? esc(tr("roomclimate.advice")) : "";
    return (
      tr("roomclimate.above", { h, dauer: zahl(std, std < 10 ? 1 : 0), max: zahl(A.max), spitze: zahl(spitze, 0), unit: esc(A.unit) }) + rat
    );
  }
  _html() {
    const c = this.config,
      d = this.dunkel,
      W = this._werte(),
      U = this._urteil(W),
      by = Object.fromEntries(W.map((A) => [A.k, A]));
    this._stand = { W };
    const gesamt = U.schwere < 0 ? "grau" : this._stufe(U.schwere);
    const C = by.co2,
      P = by.pm25,
      T = by.temperature,
      H = by.humidity;
    if (c.kompakt) {
      return `<div class="karte k kompakt" id="ganz"><div class="zeile"><span class="titel">${esc(c.name || tr("roomclimate.room"))}</span><span class="zw" style="color:${tx(gesamt, d)}">${esc(U.urteil)}</span></div>
        ${this._feld()}${C ? `<div class="klein"><i class="punkt" style="background:${fg(this._stufe(C.zone), d)}"></i>CO₂ <b>${zahl(C.wert, 0)}</b> ppm</div>` : ""}</div>`;
    }
    let marke = "";
    const aq = c.air_quality && this._hass.states[c.air_quality];
    if (istVerfuegbar(aq)) {
      const [txt, f] = lfQualitaet(aq.state);
      marke = `<span class="marke" data-e="${esc(c.air_quality)}" style="background:${bg(f, d)};color:${tx(f, d)}">${esc(tr("airwindow.sensor_badge", { state: txt }))}</span>`;
    }
    const verlaeufe = [T, H]
      .filter(Boolean)
      .map((A) => `<div class="klein">${esc(A.name)}</div>${this._kurve(A)}`)
      .join("");
    let rechts = "";
    if (C) {
      const wort = tr("roomclimate.co2." + Math.abs(C.zone ?? 0));
      rechts += `<div class="block" data-e="${esc(C.entity)}"><div class="zeile"><span class="titel">CO₂</span><span class="zw" style="color:${tx(this._stufe(C.zone), d)}">${esc(isNaN(C.wert) ? tr("roomclimate.no_value") : wort)}</span></div>
        <div class="gross">${isNaN(C.wert) ? "–" : zahl(C.wert, 0)}<small>${esc(C.unit || "ppm")}</small></div>${this._streifen(C)}${this._kurve(C)}
        <div class="notiz">${this._bilanz(C)}</div></div>`;
      if (P)
        rechts += `<div class="block mini" data-e="${esc(P.entity)}"><span><i class="punkt" style="background:${fg(this._stufe(P.zone), d)}"></i>${esc(tr("airwindow.pm25"))} <b>${zahl(P.wert, 0)}</b> ${esc(P.unit)}</span>${this._streifen(P, false)}</div>`;
      if (verlaeufe)
        rechts += `<details id="mehr"${this._offen ? " open" : ""}><summary>${esc(tr("roomclimate.history_th"))}</summary>${verlaeufe}</details>`;
    } else if (verlaeufe) {
      rechts += `<div class="block"><span class="titel">${esc(tr("roomclimate.history"))}</span>${verlaeufe}</div>`;
    }
    if (c.adjust_action?.action && c.adjust_action.action !== "none")
      rechts += `<div class="knopf" id="anp"><ha-icon icon="mdi:tune-variant"></ha-icon>${esc(tr("roomclimate.adjust"))}</div>`;
    return `<div class="karte k">
      <div class="kopf"><div>${c.name ? `<div class="raum">${esc(c.name)}</div>` : ""}<div class="urteil" style="color:${tx(gesamt, d)}">${esc(U.urteil)}</div><div class="satz">${esc(U.tipp)}</div></div>${marke}</div>
      <div class="gitter"><div class="links">${this._feld()}</div><div class="rechts">${rechts}</div></div></div>`;
  }
  _binde() {
    const s = this.shadowRoot,
      c = this.config;
    if (c.kompakt) {
      const g = s.getElementById("ganz");
      if (g) tippen(g, () => aktion(this, this._hass, c.tap_action || { action: "more-info" }, this._stand?.W[0]?.entity));
      return;
    }
    const by = Object.fromEntries((this._stand?.W || []).map((A) => [A.k, A]));
    const cx = s.getElementById("cx"),
      cy = s.getElementById("cy"),
      feld = s.getElementById("feld");
    if (cx && by.temperature) tippen(cx, () => mehrInfo(this, by.temperature.entity));
    if (cy && by.humidity) tippen(cy, () => mehrInfo(this, by.humidity.entity));
    if (feld && by.temperature) tippen(feld, () => mehrInfo(this, by.temperature.entity));
    s.querySelectorAll("[data-e]").forEach((el) => tippen(el, () => mehrInfo(this, el.dataset.e)));
    const m = s.getElementById("mehr");
    if (m)
      m.addEventListener("toggle", () => {
        this._offen = m.open;
      });
    const a = s.getElementById("anp");
    if (a) tippen(a, () => aktion(this, this._hass, c.adjust_action));
  }
}

texte({
  "roomtabs.page": ["Page", "Seite"],
  "roomtabs.rooms": ["Rooms", "Räume"],
  "roomtabs.default_title": ["Room climate", "Raumklima"],
  "roomtabs.all_rooms": ["All rooms", "Alle Räume"],
  "roomtabs.error.no_room": ["Please add at least one room with a page", "Bitte mindestens einen Raum mit Seite angeben"],
  "roomtabs.choose": ["Choose room", "Raum wählen"],
});

class PebbleRaumwahlKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "rooms",
          selector: objektListe(
            {
              name: { label: tr("label.name"), required: true, selector: { text: {} } },
              path: { label: tr("roomtabs.page"), required: true, selector: { navigation: {} } },
            },
            "name",
            "path",
          ),
        },
      ],
      computeLabel: label({ rooms: tr("roomtabs.rooms") }),
    };
  }
  static getStubConfig() {
    return { title: tr("roomtabs.default_title"), rooms: [{ name: tr("roomtabs.all_rooms"), path: location.pathname }] };
  }
  _pruefe(c) {
    if (!Array.isArray(c.rooms) || !c.rooms.length) throw new Error(tr("roomtabs.error.no_room"));
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  getCardSize() {
    return 1;
  }
  _verbinden() {
    this._lc =
      this._lc ||
      (() => {
        this._html_alt = null;
        this._zeichne();
      });
    window.addEventListener("location-changed", this._lc);
    window.addEventListener("popstate", this._lc);
  }
  _trennen() {
    if (this._lc) {
      window.removeEventListener("location-changed", this._lc);
      window.removeEventListener("popstate", this._lc);
    }
  }
  _css() {
    return `
      .rw { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; padding: 4px 2px; }
      .rw b { font-size: 24px; font-weight: 600; letter-spacing: -0.4px; color: var(--pb-text); }
      .chips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px; max-width: 100%; }
      .chips::-webkit-scrollbar { display: none; }
      .chips button { flex: none; min-height: 44px; padding: 0 18px; border-radius: 999px; border: 0; background: var(--pb-karte); box-shadow: var(--pb-schatten); backdrop-filter: var(--pb-unschaerfe); -webkit-backdrop-filter: var(--pb-unschaerfe); font: inherit; font-size: 15px; color: var(--pb-text2); cursor: pointer; }
      .chips button[aria-current="page"] { background: var(--pb-text); color: var(--pb-karte-voll); font-weight: 600; }
    `;
  }
  _html() {
    const c = this.config,
      hier = location.pathname.replace(/\/$/, "");
    const chips = c.rooms
      .map(
        (r, i) =>
          `<button data-i="${i}"${String(r.path || "").replace(/\/$/, "") === hier ? ' aria-current="page"' : ""}>${esc(r.name || "")}</button>`,
      )
      .join("");
    return `<div class="rw">${c.title ? `<b>${esc(c.title)}</b>` : "<span></span>"}<nav class="chips" aria-label="${esc(tr("roomtabs.choose"))}">${chips}</nav></div>`;
  }
  _binde() {
    this.shadowRoot.querySelectorAll("button[data-i]").forEach((b) =>
      tippen(b, () => {
        const r = this.config.rooms[Number(b.dataset.i)];
        if (r?.path) aktion(this, this._hass, { action: "navigate", navigation_path: r.path });
      }),
    );
    // Aktiven Chip sichtbar machen, ohne die Seite zu scrollen.
    const nav = this.shadowRoot.querySelector(".chips"),
      akt = nav?.querySelector('[aria-current="page"]');
    if (nav && akt) nav.scrollLeft = akt.offsetLeft - (nav.clientWidth - akt.offsetWidth) / 2;
  }
}
