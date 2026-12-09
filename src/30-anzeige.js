/* ───────────────────────── Anzeige: Titel, Kapseln, Bild, Wert, Diagramm, Ring ───────────────────────── */

/* pebble-title-card – Abschnittsüberschrift mit optionalem Link rechts */
texte({
  "title.small": ["Small (section)", "Klein (Abschnitt)"],
  "title.large": ["Large (page title)", "Groß (Seitentitel)"],
  "title.size": ["Size", "Größe"],
  "title.link_text": ["Link text on the right (optional)", "Link-Text rechts (optional)"],
  "title.tap_action": ["Link action", "Aktion des Links"],
  "title.stub": ["Living room", "Wohnzimmer"],
  "title.need_title": ["Please enter a title", "Bitte einen Titel angeben"],
});
class PebbleTitelKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", required: true, selector: { text: {} } },
        { name: "subtitle", selector: { text: {} } },
        {
          name: "size",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "klein", label: tr("title.small") },
                { value: "gross", label: tr("title.large") },
              ],
            },
          },
        },
        { name: "link_text", selector: { text: {} } },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({ size: tr("title.size"), link_text: tr("title.link_text"), tap_action: tr("title.tap_action") }),
    };
  }
  static getStubConfig() {
    return { title: tr("title.stub"), size: "klein" };
  }
  _pruefe(c) {
    if (!c.title) throw new Error(tr("title.need_title"));
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  _beiHass(hass) {
    this._vorlagen.setze(hass, "u", this.config?.subtitle);
  }
  _css() {
    return `
      .t { display: flex; align-items: baseline; gap: 12px; padding: 8px 8px 2px; }
      .klein .h { font-size: 13px; font-weight: 600; color: var(--pb-text2); }
      .gross .h { font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
      .u { font-size: 13px; color: var(--pb-text2); }
      .gross .u { font-size: 15px; }
      .l { margin-left: auto; font-size: 13px; font-weight: 600; color: var(--pb-akzent-text); cursor: pointer; }
      .wrap { display: flex; flex-direction: column; }
    `;
  }
  _html() {
    const c = this.config,
      u = String(c.subtitle || "").includes("{") ? this._vorlagen.hole("u") : c.subtitle;
    return `<div class="${c.size === "gross" ? "gross" : "klein"}"><div class="t"><span class="h">${esc(c.title)}</span>${u && c.size !== "gross" ? `<span class="u">${esc(u)}</span>` : ""}${c.link_text && c.tap_action?.action ? `<span class="l" id="l" role="link">${esc(c.link_text)} ›</span>` : ""}</div>${u && c.size === "gross" ? `<div class="u" style="padding:0 8px">${esc(u)}</div>` : ""}</div>`;
  }
  _binde() {
    const l = this.shadowRoot.getElementById("l");
    if (l) tippen(l, () => aktion(this, this._hass, this.config.tap_action));
  }
}

/* pebble-pills-card – Reihe von Statuskapseln */
texte({
  "pills.show_name": ["Show names (otherwise state only)", "Namen zeigen (sonst nur Zustand)"],
  "pills.need_entities": ["Please select entities", "Bitte Entitäten wählen"],
});
class PebbleKapselnKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entities", required: true, selector: { entity: { multiple: true } } },
        { name: "show_name", selector: { boolean: {} } },
      ],
      computeLabel: label({ show_name: tr("pills.show_name") }),
    };
  }
  static getStubConfig() {
    return { entities: [], show_name: true };
  }
  _pruefe(c) {
    if (!Array.isArray(c.entities)) throw new Error(tr("pills.need_entities"));
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities);
  }
  _css() {
    return (
      BEDIEN_CSS +
      `
      :host { container-type: inline-size; }
      .reihe { display: flex; flex-wrap: wrap; gap: 8px; padding: 2px 2px 10px; }
      @container (max-width: 600px) {
        .reihe { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; margin: 0 -8px; padding: 2px 8px 12px; }
        .reihe::-webkit-scrollbar { display: none; }
      }`
    );
  }
  _html() {
    const h = this._hass;
    const k = entitaetsListe(this.config.entities)
      .map((r, i) => {
        const id = r.entity,
          st = h.states[id];
        if (!st) return "";
        const an = istAn(st);
        const wert = zustandText(h, st);
        return `<span class="kapsel ${an ? "an" : ""}" data-i="${i}">${symbol(id, r.icon)}${this.config.show_name !== false ? esc(r.name || geraetName(h, id)) + " · " : ""}${esc(wert)}</span>`;
      })
      .join("");
    return `<div class="reihe ha-scrollbar">${k}</div>`;
  }
  _binde() {
    this.shadowRoot
      .querySelectorAll("[data-i]")
      .forEach((el) => tippen(el, () => mehrInfo(this, entitaetsIds(this.config.entities)[+el.dataset.i])));
  }
}

/* pebble-picture-card – Bild aus URL, Kamera oder Bild-Entität */
texte({
  "picture.entity": ["Camera or image entity", "Kamera- oder Bild-Entität"],
  "picture.image": ["…or image URL (e.g. /local/photo.jpg)", "…oder Bild-Adresse (z. B. /local/foto.jpg)"],
  "picture.caption": ["Caption (optional, templates allowed)", "Beschriftung (optional, Vorlagen möglich)"],
  "picture.caption_below": ["Caption below the image instead of on it", "Beschriftung unter dem Bild statt darüber"],
  "picture.aspect": ["Aspect ratio", "Seitenverhältnis"],
  "picture.need_source": ["Please enter an entity or image URL", "Bitte Entität oder Bild-Adresse angeben"],
});
class PebbleBildKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", selector: { entity: { domain: ["camera", "image", "person", "media_player"] } } },
        { name: "image", selector: { text: {} } },
        { name: "caption", selector: { text: {} } },
        { name: "caption_below", selector: { boolean: {} } },
        {
          name: "aspect",
          selector: { select: { mode: "dropdown", options: ["16:9", "4:3", "3:2", "1:1", "3:4"].map((v) => ({ value: v, label: v })) } },
        },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({
        entity: tr("picture.entity"),
        image: tr("picture.image"),
        caption: tr("picture.caption"),
        caption_below: tr("picture.caption_below"),
        aspect: tr("picture.aspect"),
      }),
    };
  }
  static getStubConfig() {
    return { image: "/local/bild.jpg", aspect: "16:9" };
  }
  _pruefe(c) {
    if (!c.entity && !c.image) throw new Error(tr("picture.need_source"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity].filter(Boolean);
  }
  _beiHass(hass) {
    this._vorlagen.setze(hass, "c", this.config?.caption);
  }
  _verbinden() {
    this._t = setInterval(() => {
      if (this.config?.entity?.startsWith("camera.")) {
        this._stempel = Date.now();
        this._zeichne();
      }
    }, 10000);
  }
  _trennen() {
    clearInterval(this._t);
  }
  _css() {
    return `
      .b { position: relative; overflow: hidden; cursor: pointer; background: var(--pb-flaeche) center/cover no-repeat; }
      .cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 16px 12px; background: linear-gradient(transparent, rgba(0,0,0,0.55)); color: #fff; font-size: 15px; font-weight: 600; }
      .leer { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--pb-text3); }
      .rahmen { overflow: hidden; cursor: pointer; }
      .rahmen .b { border-radius: 0; box-shadow: none; }
      .unter { padding: 12px 16px 14px; font-size: 15px; font-weight: 600; }
    `;
  }
  _html() {
    const c = this.config,
      st = c.entity ? this._hass.states[c.entity] : null;
    let url = sichereUrl(c.image || st?.attributes?.entity_picture || "");
    if (url && c.entity?.startsWith("camera.")) url += (url.includes("?") ? "&" : "?") + "t=" + (this._stempel || 0);
    const [w, h] = (c.aspect || "16:9").split(":").map(Number);
    const cap = String(c.caption || "").includes("{") ? this._vorlagen.hole("c") : c.caption;
    const bild = `<div class="${c.caption_below ? "" : "karte "}b" id="b" role="img" aria-label="${esc(cap || name(this._hass, c.entity || ""))}" style="aspect-ratio:${w || 16}/${h || 9}; ${url ? `background-image:${esc(cssUrl(url))}` : ""}">${url ? "" : '<div class="leer"><ha-icon icon="mdi:image-off-outline"></ha-icon></div>'}${cap && !c.caption_below ? `<div class="cap">${esc(cap)}</div>` : ""}</div>`;
    return c.caption_below ? `<div class="karte rahmen">${bild}${cap ? `<div class="unter">${esc(cap)}</div>` : ""}</div>` : bild;
  }
  _binde() {
    tippen(this.shadowRoot.getElementById("b"), () =>
      aktion(
        this,
        this._hass,
        this.config.tap_action?.action ? this.config.tap_action : { action: this.config.entity ? "more-info" : "none" },
        this.config.entity,
      ),
    );
  }
}

/* pebble-value-card – große Kennzahl mit optionalem Verlaufsstreifen */
texte({
  "value.graph": ["Show history", "Verlauf zeigen"],
  "value.hours": ["Time span in hours", "Zeitraum in Stunden"],
  "value.need_entity": ["Please select an entity", "Bitte eine Entität wählen"],
});
class PebbleWertKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: {} } },
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "color", selector: { select: { mode: "dropdown", options: farbOptionen() } } },
        { name: "graph", selector: { boolean: {} } },
        { name: "hours", selector: { number: { min: 1, max: 168, mode: "box" } } },
      ],
      computeLabel: label({ graph: tr("value.graph"), hours: tr("value.hours") }),
    };
  }
  static getStubConfig(hass) {
    return {
      entity: Object.keys(hass.states).find((e) => hass.states[e].attributes.unit_of_measurement),
      graph: true,
      hours: 24,
      color: "blau",
    };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("value.need_entity"));
  }
  getGridOptions() {
    return { columns: 6, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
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
    if (!this.config?.graph || !this._hass) return;
    const nr = this._ladeNr || 0;
    let d;
    try {
      d = (await verlauf(this._hass, [this.config.entity], this.config.hours || 24))[this.config.entity];
    } catch (e) {
      d = [];
    }
    if (nr !== (this._ladeNr || 0)) return;
    this._daten = d;
    this._zeichne();
  }
  _css() {
    return `
      .k { padding: 14px 16px 12px; cursor: pointer; overflow: hidden; }
      .oben { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--pb-text2); }
      .oben ha-icon, .oben ha-state-icon { --mdc-icon-size: 18px; }
      .w { font-size: 34px; font-weight: 600; letter-spacing: -0.8px; margin-top: 4px; font-variant-numeric: tabular-nums; }
      .w small { font-size: 16px; font-weight: 500; color: var(--pb-text2); margin-left: 3px; letter-spacing: 0; }
      svg { display: block; width: 100%; height: 44px; margin-top: 6px; overflow: visible; }
    `;
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      d = this.dunkel,
      f = c.color || "blau";
    const num = istVerfuegbar(st) ? alsZahl(st.state) : NaN;
    const wert = isNaN(num)
      ? esc(st ? zustandText(this._hass, st) : "–")
      : `${zahl(num)}<small>${esc(st.attributes.unit_of_measurement || "")}</small>`;
    const graph = c.graph ? flaechenSvg(this._daten, fg(f, d)) : "";
    return `<div class="karte k" id="k"><div class="oben"><span style="color:${fg(f, d)};display:inline-flex">${symbol(c.entity, c.icon)}</span>${esc(c.name || name(this._hass, c.entity))}</div><div class="w">${wert}</div>${graph}</div>`;
  }
  _binde() {
    tippen(this.shadowRoot.getElementById("k"), () => mehrInfo(this, this.config.entity));
  }
}

/* pebble-chart-card – Linien- oder Balkendiagramm für 1–4 Sensoren */
texte({
  "chart.line": ["Line", "Linie"],
  "chart.bar": ["Bars (hourly average)", "Balken (Stundenmittel)"],
  "chart.entities": ["Sensors (up to 4, colors in order)", "Sensoren (bis 4, Farben in Reihenfolge)"],
  "chart.hours": ["Time span in hours", "Zeitraum in Stunden"],
  "chart.chart": ["Chart type", "Diagrammart"],
  "chart.stub_title": ["History", "Verlauf"],
  "chart.need_sensor": ["Please select at least one sensor", "Bitte mindestens einen Sensor wählen"],
  "chart.loading": ["Loading …", "Lädt …"],
  "chart.no_data": ["No data", "Keine Daten"],
  "chart.hour": [(v) => (v.h12 ? v.kurz : `${v.h}:00`), (v) => `${v.h} Uhr`],
});
class PebbleDiagrammKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entities", required: true, selector: { entity: { multiple: true } } },
        { name: "hours", selector: { number: { min: 1, max: 168, mode: "box" } } },
        {
          name: "chart",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "linie", label: tr("chart.line") },
                { value: "balken", label: tr("chart.bar") },
              ],
            },
          },
        },
      ],
      computeLabel: label({ entities: tr("chart.entities"), hours: tr("chart.hours"), chart: tr("chart.chart") }),
    };
  }
  static getStubConfig(hass) {
    return {
      title: tr("chart.stub_title"),
      entities: Object.keys(hass.states)
        .filter((e) => e.startsWith("sensor.") && isFinite(Number(hass.states[e].state)) && hass.states[e].attributes.unit_of_measurement)
        .slice(0, 2),
      hours: 24,
      chart: "linie",
    };
  }
  _pruefe(c) {
    if (!entitaetsListe(c.entities).length) throw new Error(tr("chart.need_sensor"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities).slice(0, 4);
  }
  _beiHass(hass, alt) {
    if (!alt) this._lade();
  }
  _verbinden() {
    this._t = setInterval(() => this._lade(), 5 * 60000);
  }
  _trennen() {
    clearInterval(this._t);
  }
  async _lade() {
    if (!this._hass || !this.config) return;
    const nr = this._ladeNr || 0;
    const stunden = this.config.hours || 24;
    let d;
    try {
      d = await verlauf(
        this._hass,
        entitaetsIds(this.config.entities).slice(0, 4),
        stunden,
        this.config.chart === "balken" ? Math.max(120, Math.ceil(stunden) * 4) : 120,
      );
    } catch (e) {
      d = {};
    }
    if (nr !== (this._ladeNr || 0)) return;
    this._daten = d;
    this._zeichne();
  }
  _css() {
    return `
      .k { padding: 14px 16px 10px; }
      .kopfz { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; padding-bottom: 8px; }
      .kopfz b { font-size: 13px; font-weight: 600; color: var(--pb-text2); margin-right: auto; }
      .leg { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--pb-text2); }
      .leg i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
      .leg span { color: var(--pb-text); font-weight: 600; font-variant-numeric: tabular-nums; }
      svg { display: block; width: 100%; height: 150px; overflow: visible; }
      .achse { font-size: 10px; fill: var(--pb-text3); font-family: var(--pb-font); }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel,
      h = this._hass;
    const liste = entitaetsListe(c.entities).slice(0, 4),
      ids = liste.map((r) => r.entity),
      daten = this._daten;
    const leg = ids
      .map((id, i) => {
        const st = h.states[id];
        return `<span class="leg"><i style="background:${fg(PALETTE[(i + 1) % PALETTE.length], d)}"></i>${esc(liste[i].name || name(h, id))} <span>${st ? esc(zustandText(h, st)) : "–"}</span></span>`;
      })
      .join("");
    if (!daten)
      return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || "")}</b>${leg}</div><div class="klein">${tr("chart.loading")}</div></div>`;
    const W = 600,
      H = 150,
      unten = 132,
      oben = 6;
    const t1 = Date.now(),
      t0 = t1 - (c.hours || 24) * 3600e3;
    const alle = ids.flatMap((id) => (daten[id] || []).map((p) => p[1]));
    if (!alle.length)
      return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || "")}</b>${leg}</div><div class="klein">${tr("chart.no_data")}</div></div>`;
    let [min, max] = minMax(alle);
    if (c.chart === "balken") min = Math.min(0, min);
    const spanne = max - min || 1;
    const y = (v) => unten - ((v - min) / spanne) * (unten - oben);
    const x = (t) => ((t - t0) / (t1 - t0)) * W;
    let inhalt = "";
    ids.forEach((id, i) => {
      const farbeHex = fg(PALETTE[(i + 1) % PALETTE.length], d);
      const p = (daten[id] || []).filter(([t]) => t >= t0 - 3600e3);
      if (!p.length) return;
      if (c.chart === "balken") {
        const std = Math.ceil(c.hours || 24);
        const bw = (W / std) * (0.7 / ids.length);
        for (let s = 0; s < std; s++) {
          const a = t0 + s * 3600e3,
            b = a + 3600e3;
          const werte = p.filter(([t]) => t >= a && t < b).map((q) => q[1]);
          const v = werte.length ? werte.reduce((m, n) => m + n, 0) / werte.length : null;
          if (v === null) continue;
          const bx = x(a) + (W / std) * 0.15 + i * bw;
          inhalt += `<rect x="${bx.toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(unten - y(v)).toFixed(1)}" rx="2" fill="${farbeHex}"/>`;
        }
      } else {
        let pkt = p.map(([t, v]) => [Math.max(0, x(t)), y(v)]);
        pkt.push([W, pkt[pkt.length - 1][1]]);
        if (daten[id].roh) pkt = stufen(pkt);
        const pfad = glattePfad(pkt);
        if (i === 0) inhalt += `<path d="${pfad} L${W},${unten} L0,${unten} Z" fill="${farbeHex}" opacity="0.10"/>`;
        inhalt += `<path d="${pfad}" fill="none" stroke="${farbeHex}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
      }
    });
    const gitter = [0, 0.5, 1]
      .map(
        (f) =>
          `<line x1="0" x2="${W}" y1="${(oben + f * (unten - oben)).toFixed(1)}" y2="${(oben + f * (unten - oben)).toFixed(1)}" stroke="currentColor" stroke-opacity="0.08"/>`,
      )
      .join("");
    const h12 = zwoelfStunden(h);
    const ticks = [0, 0.25, 0.5, 0.75, 1]
      .map((f) => {
        const t = new Date(t0 + f * (t1 - t0));
        const lbl = esc(
          (c.hours || 24) > 48
            ? fmtDatum(t, { weekday: "short" }, h)
            : tr("chart.hour", {
                h: t.getHours(),
                h12,
                kurz: h12 ? t.toLocaleTimeString(sprachLocale(h), { hour: "numeric", hour12: true }) : "",
              }),
        );
        return `<text class="achse" x="${(f * W).toFixed(0)}" y="${H - 2}" text-anchor="${f === 0 ? "start" : f === 1 ? "end" : "middle"}">${lbl}</text>`;
      })
      .join("");
    const yl = `<text class="achse" x="${W}" y="${oben + 10}" text-anchor="end">${zahl(max)}</text><text class="achse" x="${W}" y="${unten - 3}" text-anchor="end">${zahl(min)}</text>`;
    return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || "")}</b>${leg}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="color:var(--pb-text)">${gitter}${inhalt}${ticks}${yl}</svg></div>`;
  }
}

/* pebble-gauge-card – Ringanzeige (Gauge) mit Warn- und Kritisch-Schwelle */
texte({
  "gauge.min": ["Minimum", "Minimum"],
  "gauge.max": ["Maximum", "Maximum"],
  "gauge.warning": ["Orange from here (optional)", "Ab hier orange (optional)"],
  "gauge.critical": ["Red from here (optional)", "Ab hier rot (optional)"],
  "gauge.need_entity": ["Please select an entity", "Bitte eine Entität wählen"],
});
class PebbleRingKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: {} } },
        { name: "name", selector: { text: {} } },
        { name: "min", selector: { number: { mode: "box" } } },
        { name: "max", selector: { number: { mode: "box" } } },
        { name: "color", selector: { select: { mode: "dropdown", options: farbOptionen() } } },
        { name: "warning", selector: { number: { mode: "box" } } },
        { name: "critical", selector: { number: { mode: "box" } } },
      ],
      computeLabel: label({ min: tr("gauge.min"), max: tr("gauge.max"), warning: tr("gauge.warning"), critical: tr("gauge.critical") }),
    };
  }
  static getStubConfig(hass) {
    return {
      entity: Object.keys(hass.states).find((e) => hass.states[e].attributes.unit_of_measurement === "%") || "",
      min: 0,
      max: 100,
      color: "gruen",
    };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("gauge.need_entity"));
  }
  getGridOptions() {
    return { columns: 4, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _css() {
    return `
      .k { padding: 14px 12px; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; }
      .ring { position: relative; width: 96px; height: 96px; }
      .ring svg { width: 96px; height: 96px; transform: rotate(135deg); }
      .mitte { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .v { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .e { font-size: 11px; color: var(--pb-text2); }
      .n { font-size: 13px; font-weight: 600; text-align: center; color: var(--pb-text2); }
    `;
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      d = this.dunkel;
    const v = istVerfuegbar(st) ? alsZahl(st.state) : NaN,
      min = c.min ?? 0,
      max = c.max ?? 100;
    const p = isNaN(v) ? 0 : Math.max(0, Math.min(1, (v - min) / (max - min || 1)));
    let f = c.color || "gruen";
    if (!isNaN(v) && c.critical != null && v >= c.critical) f = "rot";
    else if (!isNaN(v) && c.warning != null && v >= c.warning) f = "orange";
    const R = 40,
      U = 2 * Math.PI * R,
      bogen = U * 0.75;
    return `<div class="karte k" id="k"><div class="ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${R}" fill="none" stroke="var(--pb-linie)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${bogen} ${U}"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="${fg(f, d)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(bogen * p).toFixed(1)} ${U}"/></svg><div class="mitte"><span class="v">${zahl(v, 0)}</span><span class="e">${esc(st?.attributes?.unit_of_measurement || "")}</span></div></div><div class="n">${esc(c.name || name(this._hass, c.entity))}</div></div>`;
  }
  _binde() {
    tippen(this.shadowRoot.getElementById("k"), () => mehrInfo(this, this.config.entity));
  }
}

/* pebble-news-card – Zusammenfassung und Schlagzeilen aus einem Sensor mit Attributen */
texte({
  "news.summary_attribute": ["Attribute with the summary (default: summary)", "Attribut mit Zusammenfassung (Standard: summary)"],
  "news.items_attribute": [
    "Attribute with a list [{text, link, source}] (default: items)",
    "Attribut mit Liste [{text, link, source}] (Standard: items)",
  ],
  "news.max_items": ["Max. headlines", "Max. Schlagzeilen"],
  "news.tap_action": ["Action for “All news”", "Aktion für „Alle Meldungen“"],
  "news.title": ["News", "Nachrichten"],
  "news.all": ["All news", "Alle Meldungen"],
  "news.need_sensor": ["Please select a sensor", "Bitte einen Sensor wählen"],
});
class PebbleNachrichtenKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "sensor" } } },
        { name: "title", selector: { text: {} } },
        { name: "summary_attribute", selector: { text: {} } },
        { name: "items_attribute", selector: { text: {} } },
        { name: "max_items", selector: { number: { min: 0, max: 10, mode: "box" } } },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({
        summary_attribute: tr("news.summary_attribute"),
        items_attribute: tr("news.items_attribute"),
        max_items: tr("news.max_items"),
        tap_action: tr("news.tap_action"),
      }),
    };
  }
  static getStubConfig(hass) {
    return {
      entity: Object.keys(hass.states).find((e) => Array.isArray(hass.states[e].attributes.items)) || "",
      title: tr("news.title"),
      max_items: 3,
    };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("news.need_sensor"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _css() {
    return `
      .k { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
      .kopfz { display: flex; justify-content: space-between; align-items: baseline; }
      .kopfz b { font-size: 13px; font-weight: 600; color: var(--pb-text2); }
      .kopfz span { font-size: 13px; font-weight: 600; color: var(--pb-akzent-text); cursor: pointer; }
      .sum { font-size: 15px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
      .liste { display: flex; flex-direction: column; border-top: 1px solid var(--pb-linie); }
      a { display: block; padding: 9px 0; border-bottom: 1px solid var(--pb-linie); color: inherit; text-decoration: none; font-size: 14px; font-weight: 500; line-height: 1.35; }
      a:last-child { border-bottom: 0; }
      a small { display: block; font-size: 11px; color: var(--pb-text3); font-weight: 500; text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 2px; }
    `;
  }
  _html() {
    const c = this.config,
      a = this._hass.states[c.entity]?.attributes || {};
    const sum = a[c.summary_attribute || "summary"];
    const roh = a[c.items_attribute || "items"];
    const items = (Array.isArray(roh) ? roh : []).filter((i) => i && typeof i === "object").slice(0, c.max_items ?? 3);
    const liste = items
      .map((i) => {
        const u = sichereUrl(i.link);
        const inhalt = `${i.source ? `<small>${esc(i.source)}</small>` : ""}${esc(i.text || i.title || "")}`;
        return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${inhalt}</a>` : `<a>${inhalt}</a>`;
      })
      .join("");
    return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || tr("news.title"))}</b>${c.tap_action?.action ? `<span id="alle">${tr("news.all")} ›</span>` : ""}</div>${sum ? `<div class="sum">${esc(sum)}</div>` : ""}${liste ? `<div class="liste">${liste}</div>` : ""}</div>`;
  }
  _binde() {
    const el = this.shadowRoot.getElementById("alle");
    if (el) tippen(el, () => aktion(this, this._hass, this.config.tap_action));
  }
}
