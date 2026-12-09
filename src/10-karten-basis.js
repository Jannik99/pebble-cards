/* ───────────────────────── pebble-header-card ───────────────────────── */
texte({
  "header.morning": ["Good morning", "Guten Morgen"],
  "header.hello": ["Hello", "Hallo"],
  "header.evening": ["Good evening", "Guten Abend"],
  "header.night": ["Good night", "Gute Nacht"],
  "header.greeting_named": ["{greeting}, {name}", "{greeting}, {name}"],
  "header.free": ["Nothing planned for the next two days.", "Die nächsten zwei Tage sind frei."],
  "header.now": ["Now: {what}", "Gerade: {what}"],
  "header.today_all_day": ["Today, all day: {what}", "Heute ganztägig: {what}"],
  "header.today_at": ["Today at {time}: {what}", "Heute um {time}: {what}"],
  "header.tomorrow_all_day": ["Tomorrow, all day: {what}", "Morgen ganztägig: {what}"],
  "header.tomorrow_at": ["Tomorrow at {time}: {what}", "Morgen um {time}: {what}"],
  "header.day_all_day": ["{day}, all day: {what}", "{day} ganztägig: {what}"],
  "header.day_at": ["{day} at {time}: {what}", "{day} um {time}: {what}"],
});
class PebbleKopfKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { name: "calendars", selector: { entity: { domain: "calendar", multiple: true } } },
        { name: "greeting_name", selector: { text: {} } },
      ],
      computeLabel: label(),
    };
  }
  static getStubConfig(hass) {
    const w = Object.keys(hass.states).find((e) => e.startsWith("weather."));
    return { weather: w };
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  _entitaeten() {
    return [this.config.weather];
  }
  _verbinden() {
    this._uhr = setInterval(() => this._zeichne(), 20000);
    this._kal = setInterval(() => this._ladeTermine(), 5 * 60000);
  }
  _trennen() {
    clearInterval(this._uhr);
    clearInterval(this._kal);
  }
  _beiHass(hass, alt) {
    if (!alt) this._ladeTermine();
  }
  async _ladeTermine() {
    const nr = this._ladeNr || 0;
    const kal = this.config?.calendars || [];
    if (!this._hass || !kal.length) {
      this._naechster = null;
      return;
    }
    const von = new Date(),
      bis = new Date(Date.now() + 2 * 864e5);
    const alle = [];
    await Promise.all(
      kal.map(async (id) => {
        try {
          alle.push(...(await this._hass.callApi("GET", `calendars/${id}?start=${von.toISOString()}&end=${bis.toISOString()}`)));
        } catch (e) {
          /* Kalender nicht erreichbar */
        }
      }),
    );
    if (nr !== (this._ladeNr || 0)) return; // veraltet
    const start = (e) => new Date(e.start.dateTime || e.start.date + "T00:00:00");
    const ende = (e) => new Date(e.end.dateTime || e.end.date + "T00:00:00");
    const offen = alle.filter((e) => ende(e) > new Date()).sort((a, b) => start(a) - start(b));
    // Laufende Ganztags-/Mehrtagestermine (Urlaub) nicht vor den nächsten echten Termin stellen.
    this._naechster = offen.find((e) => e.start.dateTime) || offen[0] || null;
    this._zeichne();
  }
  _css() {
    return `
      .kopf { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 28px; padding: 4px 6px; }
      .zeit { font-size: 72px; font-weight: 600; letter-spacing: -2.5px; line-height: 0.95; white-space: nowrap; }
      .zeit small { font-size: 0.36em; letter-spacing: 0; margin-left: 0.15em; }
      .datum { font-size: 15px; font-weight: 500; color: var(--pb-text2); margin-top: 6px; }
      .gruss { font-size: 36px; font-weight: 700; letter-spacing: -0.8px; line-height: 1.05; }
      .naechst { font-size: 18px; margin-top: 6px; line-height: 1.3; }
      .naechst b { font-weight: 600; }
      .wetter { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-radius: 26px; background: var(--pb-karte); box-shadow: var(--pb-schatten); cursor: pointer; }
      .wetter ha-icon { --mdc-icon-size: 34px; color: var(--pb-text2); }
      .temp { font-size: 30px; font-weight: 600; line-height: 1; }
      @media (max-width: 600px) { .kopf { grid-template-columns: 1fr auto; } .mitte { grid-column: 1 / -1; order: 3; } .zeit { font-size: 52px; } .gruss { font-size: 28px; } }
    `;
  }
  _html() {
    const h = this._hass,
      c = this.config,
      jetzt = new Date();
    const uz = fmtUhrzeitTeile(jetzt);
    const zeit = esc(uz.zeit) + (uz.periode ? `<small>${esc(uz.periode)}</small>` : "");
    const datum = fmtDatum(jetzt, { weekday: "long", day: "numeric", month: "long" });
    const std = jetzt.getHours();
    const anrede = tr(
      std < 5 ? "header.night" : std < 11 ? "header.morning" : std < 17 ? "header.hello" : std < 22 ? "header.evening" : "header.night",
    );
    const gruss = c.greeting_name ? tr("header.greeting_named", { greeting: anrede, name: esc(c.greeting_name) }) : anrede;
    let naechst = "";
    const e = this._naechster;
    if (c.calendars?.length) {
      if (!e) naechst = tr("header.free");
      else {
        const s = new Date(e.start.dateTime || e.start.date + "T00:00:00");
        const ganz = !e.start.dateTime;
        const morgen = new Date();
        morgen.setDate(morgen.getDate() + 1);
        const what = `<b>${esc(e.summary)}</b>`;
        if (ganz && s <= jetzt) naechst = tr("header.today_all_day", { what });
        else if (s <= jetzt) naechst = tr("header.now", { what });
        else {
          // Ganze Sätze je Sprache (Wortstellung unterscheidet sich), nicht aus Teilen zusammensetzen.
          const tag = s.toDateString() === jetzt.toDateString() ? "today" : s.toDateString() === morgen.toDateString() ? "tomorrow" : "day";
          naechst = tr(`header.${tag}_${ganz ? "all_day" : "at"}`, {
            what,
            time: fmtUhrzeit(s),
            day: esc(fmtDatum(s, { weekday: "long" })),
          });
        }
      }
    }
    const w = h.states[c.weather];
    const wetter = w
      ? `<div class="wetter" id="wetter"><ha-icon icon="${wetterIcon(w.state)}"></ha-icon><div><div class="temp">${isFinite(w.attributes.temperature) ? Math.round(w.attributes.temperature) + "°" : "–"}</div><div class="klein">${esc(wetterText(w.state))}</div></div></div>`
      : "<div></div>";
    return `<div class="kopf"><div><div class="zeit">${zeit}</div><div class="datum">${esc(datum)}</div></div><div class="mitte"><div class="gruss">${gruss}</div>${naechst ? `<div class="naechst">${naechst}</div>` : ""}</div>${wetter}</div>`;
  }
  _binde() {
    const w = this.shadowRoot.getElementById("wetter");
    if (w) tippen(w, () => mehrInfo(this, this.config.weather));
  }
}
texte({
  "weather.state.clear-night": ["Clear", "klar"],
  "weather.state.cloudy": ["Cloudy", "bewölkt"],
  "weather.state.fog": ["Fog", "Nebel"],
  "weather.state.hail": ["Hail", "Hagel"],
  "weather.state.lightning": ["Thunderstorm", "Gewitter"],
  "weather.state.lightning-rainy": ["Thunderstorm", "Gewitter"],
  "weather.state.partlycloudy": ["Partly cloudy", "teils bewölkt"],
  "weather.state.pouring": ["Heavy rain", "Starkregen"],
  "weather.state.rainy": ["Rain", "Regen"],
  "weather.state.snowy": ["Snow", "Schnee"],
  "weather.state.snowy-rainy": ["Sleet", "Schneeregen"],
  "weather.state.sunny": ["Sunny", "sonnig"],
  "weather.state.windy": ["Windy", "windig"],
  "weather.state.windy-variant": ["Windy", "windig"],
  "weather.state.exceptional": ["Severe weather", "Unwetter"],
});
/** Wetterzustand (HA-Wert) → Symbol; der Text kommt aus texte() (weather.state.…). */
const WETTER = {
  "clear-night": "mdi:weather-night",
  cloudy: "mdi:weather-cloudy",
  fog: "mdi:weather-fog",
  hail: "mdi:weather-hail",
  lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring",
  rainy: "mdi:weather-rainy",
  snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy",
  sunny: "mdi:weather-sunny",
  windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
  exceptional: "mdi:alert-circle-outline",
};
const wetterText = (s) => (WETTER[s] ? tr("weather.state." + s) : s);
const wetterIcon = (s) => WETTER[s] || "mdi:weather-cloudy";

/* ───────────────────────── pebble-notice-card ───────────────────────── */
texte({
  "notice.entity": ["Entity for tap and progress (optional)", "Entität für „Tippen“ und Fortschritt (optional)"],
  "notice.emphasis": ["Emphasize (colored background)", "Hervorheben (farbiger Hintergrund)"],
  "notice.stub_title": ["Dishwasher done", "Spülmaschine fertig"],
  "notice.stub_subtitle": ["Unload it", "ausräumen"],
  "notice.need_title": ["Please enter a title", "Bitte einen Titel angeben"],
  "notice.graph": ["History in the background (sensor, optional)", "Verlauf im Hintergrund (Sensor, optional)"],
  "notice.graph_hours": ["History time span in hours", "Verlauf: Zeitraum in Stunden"],
});
class PebbleHinweisKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", required: true, selector: { text: {} } },
        { name: "subtitle", selector: { text: { multiline: false } } },
        { name: "icon", selector: { icon: {} } },
        { name: "color", selector: { select: { mode: "dropdown", options: farbOptionen() } } },
        { name: "emphasis", selector: { boolean: {} } },
        { name: "progress", selector: { text: {} } },
        { name: "entity", selector: { entity: {} } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "graph", selector: { entity: { domain: ["sensor", "input_number", "number"] } } },
            { name: "graph_hours", selector: { number: { min: 1, max: 168, mode: "box" } } },
          ],
        },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({
        entity: tr("notice.entity"),
        emphasis: tr("notice.emphasis"),
        graph: tr("notice.graph"),
        graph_hours: tr("notice.graph_hours"),
      }),
    };
  }
  static getStubConfig() {
    return { title: tr("notice.stub_title"), subtitle: tr("notice.stub_subtitle"), icon: "mdi:dishwasher", color: "gruen" };
  }
  static get datenSchluessel() {
    return [...super.datenSchluessel, "graph_hours"];
  }
  _pruefe(c) {
    if (!c.title) throw new Error(tr("notice.need_title"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity, this._fortschrittEntitaet()].filter(Boolean);
  }
  _fortschrittEntitaet() {
    const p = this.config?.progress;
    return p && /^[a-z_]+\.[a-z0-9_]+$/.test(p) ? p : null;
  }
  _beiHass(hass, alt) {
    const c = this.config;
    if (!c) return;
    if (c.graph && !alt) this._lade();
    this._vorlagen.setze(hass, "t", c.title);
    this._vorlagen.setze(hass, "u", c.subtitle);
    if (c.progress && !this._fortschrittEntitaet()) this._vorlagen.setze(hass, "p", c.progress);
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
    const c = this.config;
    if (!c?.graph || !this._hass) return;
    let d;
    try {
      d = (await verlauf(this._hass, [c.graph], c.graph_hours || 2))[c.graph];
    } catch (e) {
      d = [];
    }
    if (c !== this.config) return;
    this._daten = d;
    this._zeichne();
  }
  _css() {
    return `
      .h { display: flex; align-items: center; gap: 14px; padding: 13px 16px; cursor: pointer; min-height: 70px; position: relative; overflow: hidden; }
      .h > :not(.hg) { position: relative; }
      .hg { position: absolute; inset: auto 0 0 0; height: 60%; pointer-events: none; }
      .hg svg { display: block; width: 100%; height: 100%; }
      .sym { width: 44px; height: 44px; flex-shrink: 0; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
      .sym ha-icon { --mdc-icon-size: 22px; }
      .ring { width: 48px; height: 48px; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
      .ring > div { width: 38px; height: 38px; border-radius: 50%; background: var(--pb-karte-voll); display: flex; align-items: center; justify-content: center; }
      .ring ha-icon { --mdc-icon-size: 20px; }
      .t { font-size: 16px; font-weight: 600; line-height: 1.25; }
      .u { font-size: 13px; color: var(--pb-text2); margin-top: 1px; line-height: 1.3; }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel,
      f = c.color || "orange";
    const vorlage = (k, roh) => (String(roh || "").includes("{") ? this._vorlagen.hole(k) : roh || "");
    let p = null;
    if (c.progress) {
      const roh = this._fortschrittEntitaet() ? this._hass.states[c.progress]?.state : vorlage("p", c.progress);
      const n = alsZahl(roh);
      if (!isNaN(n)) p = Math.max(0, Math.min(100, n));
    }
    const icon = c.icon || "mdi:information-outline";
    const sym =
      p !== null
        ? `<div class="ring" style="background: conic-gradient(${fg(f, d)} 0 ${p}%, var(--pb-linie) ${p}% 100%)"><div><ha-icon icon="${esc(icon)}" style="color:${tx(f, d)}"></ha-icon></div></div>`
        : `<div class="sym" style="background:${c.emphasis ? fg(f, d) : bg(f, d)}"><ha-icon icon="${esc(icon)}" style="color:${c.emphasis ? "var(--pb-auf-farbe)" : fg(f, d)}"></ha-icon></div>`;
    const stil = c.emphasis ? `background:${bg(f, d)}; box-shadow: 0 8px 24px rgba(0,0,0,0.06)` : "";
    const farbText = c.emphasis ? `style="color:${tx(f, d)}"` : "";
    const hg = c.graph ? flaechenSvg(this._daten, fg(f, d), 44, 0.12, 0.35, 1.5) : "";
    return `<div class="karte h" id="k" style="${stil}">${hg ? `<div class="hg">${hg}</div>` : ""}${sym}<div><div class="t" ${farbText}>${esc(vorlage("t", c.title))}</div>${c.subtitle ? `<div class="u" ${farbText}>${esc(vorlage("u", c.subtitle))}</div>` : ""}</div></div>`;
  }
  _binde() {
    const k = this.shadowRoot.getElementById("k");
    const a = this.config.tap_action?.action ? this.config.tap_action : { action: this.config.entity ? "more-info" : "none" };
    if (a.action !== "none") tippen(k, () => aktion(this, this._hass, a, this.config.entity));
  }
}

/* ───────────────────────── pebble-agenda-card ───────────────────────── */
texte({
  "agenda.calendars": [
    "Calendars (colors in this order: orange, blue, green, purple, cyan …)",
    "Kalender (Farben in dieser Reihenfolge: Orange, Blau, Grün, Lila, Türkis …)",
  ],
  "agenda.stub_title": ["Today", "Heute"],
  "agenda.need_calendar": ["Please select at least one calendar", "Bitte mindestens einen Kalender wählen"],
  "agenda.all_day": ["All day", "ganzt."],
  "agenda.bring": ["Bring: {what}", "Mitnehmen: {what}"],
  "agenda.tomorrow": ["Tomorrow · {events}", "Morgen · {events}"],
  "agenda.tomorrow_free": ["nothing planned", "frei"],
  "agenda.none_today": ["No events today", "Heute keine Termine"],
  "agenda.loading": ["Loading …", "Lädt …"],
});
class PebbleTermineKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "calendars", required: true, selector: { entity: { domain: "calendar", multiple: true } } },
        { name: "show_tomorrow", selector: { boolean: {} } },
      ],
      computeLabel: label({ calendars: tr("agenda.calendars") }),
    };
  }
  static getStubConfig(hass) {
    return {
      title: tr("agenda.stub_title"),
      calendars: Object.keys(hass.states)
        .filter((e) => e.startsWith("calendar."))
        .slice(0, 3),
      show_tomorrow: true,
    };
  }
  _pruefe(c) {
    if (!c.calendars?.length) throw new Error(tr("agenda.need_calendar"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _verbinden() {
    this._t = setInterval(() => this._lade(), 5 * 60000);
    this._u = setInterval(() => this._zeichne(), 60000);
  }
  _trennen() {
    clearInterval(this._t);
    clearInterval(this._u);
  }
  _beiHass(hass, alt) {
    if (!alt) this._lade();
  }
  async _lade() {
    if (!this._hass || !this.config) return;
    const nr = this._ladeNr || 0;
    const von = new Date();
    von.setHours(0, 0, 0, 0);
    const bis = new Date(von);
    bis.setDate(bis.getDate() + 2);
    const alle = [];
    await Promise.all(
      this.config.calendars.map(async (id, i) => {
        try {
          const ev = await this._hass.callApi("GET", `calendars/${id}?start=${von.toISOString()}&end=${bis.toISOString()}`);
          ev.forEach((e) => alle.push({ ...e, _farbe: PALETTE[i % PALETTE.length] }));
        } catch (e) {
          /* Kalender nicht erreichbar */
        }
      }),
    );
    if (nr !== (this._ladeNr || 0)) return; // veraltet
    this._termine = alle;
    this._zeichne();
  }
  _css() {
    return `
      .k { padding: 12px 16px; }
      .z { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--pb-linie); }
      .z:first-child { border-top: 0; }
      .balken { width: 4px; align-self: stretch; min-height: 32px; border-radius: 2px; }
      .uhr { font-size: 14px; font-weight: 600; width: 48px; flex-shrink: 0; }
      .was { flex: 1; min-width: 0; }
      .was b { font-size: 14px; font-weight: 600; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .was span { font-size: 12px; color: var(--pb-text2); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .vorbei { opacity: 0.45; }
      .leer { font-size: 14px; color: var(--pb-text2); padding: 6px 0; }
      .morgen { font-size: 12px; color: var(--pb-text2); padding-top: 8px; border-top: 1px solid var(--pb-linie); margin-top: 2px; line-height: 1.4; }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel,
      jetzt = new Date();
    const heute = new Date();
    heute.setHours(0, 0, 0, 0);
    const morgen = new Date(heute);
    morgen.setDate(morgen.getDate() + 1);
    const uebermorgen = new Date(heute);
    uebermorgen.setDate(uebermorgen.getDate() + 2);
    const st = (e) => new Date(e.start.dateTime || e.start.date + "T00:00:00");
    const en = (e) => new Date(e.end.dateTime || e.end.date + "T00:00:00");
    const t = (this._termine || []).slice().sort((a, b) => st(a) - st(b));
    const h = t.filter((e) => st(e) < morgen && en(e) > heute);
    const m = t.filter((e) => st(e) >= morgen && st(e) < uebermorgen);
    const uhr = (e) => (e.start.dateTime ? fmtUhrzeit(st(e)) : tr("agenda.all_day"));
    const zeilen = h
      .map((e) => {
        const vorbei = e.start.dateTime && en(e) < jetzt;
        const ort = (e.location || "").split("\n")[0];
        // „mitnehmen:“ ist ein Schlüsselwort in der Terminbeschreibung (Daten), darum nicht übersetzt.
        const mit = (e.description || "").match(/mitnehmen:\s*([^\n]+)/i)?.[1];
        const unter = [ort, mit ? tr("agenda.bring", { what: mit }) : ""].filter(Boolean).join(" · ");
        return `<div class="z ${vorbei ? "vorbei" : ""}"><div class="balken" style="background:${fg(e._farbe, d)}"></div><div class="uhr">${uhr(e)}</div><div class="was"><b>${esc(e.summary)}</b>${unter ? `<span>${esc(unter)}</span>` : ""}</div></div>`;
      })
      .join("");
    const morgenZeile =
      c.show_tomorrow !== false
        ? `<div class="morgen">${tr("agenda.tomorrow", {
            events: m.length
              ? m
                  .slice(0, 3)
                  .map((e) => esc(uhr(e) + " " + e.summary))
                  .join(", ") + (m.length > 3 ? " …" : "")
              : tr("agenda.tomorrow_free"),
          })}</div>`
        : "";
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="karte k">${zeilen || `<div class="leer">${tr(this._termine ? "agenda.none_today" : "agenda.loading")}</div>`}${morgenZeile}</div>`;
  }
}

/* ───────────────────────── pebble-scenes-card (Segmentschalter) ───────────────────────── */
texte({
  "scenes.entities": ["Scenes (order = order of the buttons)", "Szenen (Reihenfolge = Reihenfolge der Knöpfe)"],
  "scenes.name": [
    "Room name without heading (removed from the scene names)",
    "Raumname ohne Überschrift (wird aus den Szenennamen entfernt)",
  ],
  "scenes.stub_title": ["Living room", "Wohnzimmer"],
  "scenes.need_scenes": ["Please select scenes", "Bitte Szenen wählen"],
});
class PebbleSzenenKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "name", selector: { text: {} } },
        {
          name: "entities",
          required: true,
          selector: { entity: { domain: ["switch", "scene", "script", "input_boolean"], multiple: true } },
        },
      ],
      computeLabel: label({ entities: tr("scenes.entities"), name: tr("scenes.name") }),
    };
  }
  static getStubConfig() {
    return { title: tr("scenes.stub_title"), entities: [] };
  }
  _pruefe(c) {
    if (!Array.isArray(c.entities)) throw new Error(tr("scenes.need_scenes"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities);
  }
  _kurz(id) {
    const eigen = entitaetsListe(this.config.entities).find((r) => r.entity === id)?.name;
    if (eigen) return eigen;
    let n = name(this._hass, id)
      .replace(/stateful scene/i, "")
      .trim();
    const t = (this.config.title || this.config.name || "").trim();
    if (t && n.toLowerCase().startsWith(t.toLowerCase())) n = n.slice(t.length).trim();
    return n || id;
  }
  _css() {
    return `
      .seg { display: grid; gap: 4px; padding: 4px; border-radius: 18px; background: var(--pb-flaeche); }
      .seg button { height: 40px; border-radius: 14px; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 6px; transition: background 0.2s; }
      .seg button.an { background: var(--pb-akzent-fuell); color: var(--pb-akzent-auf); font-weight: 600; box-shadow: 0 2px 6px color-mix(in srgb, var(--pb-akzent) 30%, transparent); }
      .titel { padding: 0 4px 6px; }
      :host { container-type: inline-size; }
      @container (max-width: 340px) { .seg button { font-size: 12px; padding: 0 3px; } }
    `;
  }
  _html() {
    const c = this.config,
      e = entitaetsIds(c.entities);
    // Gerade angetippte Szene sofort und eine Weile markiert lassen: Szenen-Schalter melden während der Lampen-Übergänge kurz „aus“.
    const g = this._gewaehlt && Date.now() < this._gewaehlt.bis ? this._gewaehlt.id : null;
    const knoepfe = e
      .map(
        (id, i) =>
          `<button data-i="${i}" class="${(g ? g === id : istAn(this._hass.states[id])) ? "an" : ""}">${esc(this._kurz(id))}</button>`,
      )
      .join("");
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="seg" style="grid-template-columns: repeat(${Math.max(e.length, 1)}, minmax(0, 1fr))">${knoepfe}</div>`;
  }
  _binde() {
    this.shadowRoot.querySelectorAll("button").forEach((b) => {
      const id = entitaetsIds(this.config.entities)[+b.dataset.i];
      tippen(
        b,
        () => {
          const dom = id.split(".")[0],
            st = this._hass.states[id];
          const ein = dom === "scene" || dom === "script" || !istAn(st);
          this._gewaehlt = ein ? { id, bis: Date.now() + 5000 } : null;
          clearTimeout(this._gewaehltT);
          this._gewaehltT = setTimeout(() => {
            this._html_alt = null;
            this._zeichne();
          }, 5100);
          this._html_alt = null;
          this._zeichne();
          if (dom === "scene") this._hass.callService("scene", "turn_on", { entity_id: id });
          else if (dom === "script") this._hass.callService("script", "turn_on", { entity_id: id });
          else this._hass.callService(dom, istAn(st) ? "turn_off" : "turn_on", { entity_id: id });
        },
        () => mehrInfo(this, id),
      );
    });
  }
}

/* ───────────────────────── pebble-light-card (Kachel) ───────────────────────── */
texte({
  "light.on": ["On", "an"],
  "light.off": ["Off", "aus"],
  "light.unavailable": ["Unavailable", "nicht verfügbar"],
  "light.percent": [(v) => prozent(v.n), (v) => prozent(v.n)],
  "light.need_entity": ["Please select an entity", "Bitte eine Entität wählen"],
});
class PebbleLichtKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: ["light", "switch", "fan", "input_boolean"] } } },
        { name: "name", selector: { text: {} } },
        { name: "area", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
      ],
      computeLabel: label(),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("light.")) };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("light.need_entity"));
  }
  getGridOptions() {
    return { columns: 6, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _css() {
    return `
      .l { height: 76px; display: flex; align-items: center; gap: 12px; padding: 0 14px; cursor: pointer; user-select: none; transition: background 0.2s; }
      .l.an { background: var(--pb-akzent-flaeche); box-shadow: 0 6px 16px color-mix(in srgb, var(--pb-akzent) 15%, transparent); }
      .kreis { width: 40px; height: 40px; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pb-flaeche); }
      .kreis ha-icon, .kreis ha-state-icon { --mdc-icon-size: 20px; color: var(--pb-text2); }
      .an .kreis { background: var(--pb-akzent); } .an .kreis ha-icon, .an .kreis ha-state-icon { color: var(--pb-auf-farbe); }
      .n { font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .s { font-size: 12px; color: var(--pb-text2); } .an .s { color: var(--pb-akzent-text); }
      .txt { min-width: 0; }
      .s { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      :host { container-type: inline-size; }
      @container (max-width: 220px) {
        .l { height: 96px; flex-direction: column; align-items: flex-start; justify-content: center; gap: 8px; padding: 12px 14px; }
        .kreis { width: 32px; height: 32px; } .kreis ha-icon, .kreis ha-state-icon { --mdc-icon-size: 18px; }
        .n { font-size: 14px; } .txt { width: 100%; }
      }
    `;
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity];
    const an = istAn(st);
    const hell = st?.attributes?.brightness
      ? tr("light.percent", { n: Math.round((st.attributes.brightness / 255) * 100) })
      : tr("light.on");
    const ok = istVerfuegbar(st);
    const status = !ok ? tr("light.unavailable") : an ? hell : tr("light.off");
    return `<div class="karte l ${an ? "an" : ""} ${ok ? "" : "nv"}" id="k" aria-pressed="${an}"><div class="kreis">${symbol(c.entity, c.icon)}</div><div class="txt"><div class="n">${esc(c.name || name(this._hass, c.entity))}</div><div class="s">${esc([c.area, status].filter(Boolean).join(" · "))}</div></div></div>`;
  }
  _binde() {
    tippen(
      this.shadowRoot.getElementById("k"),
      () => {
        if (istVerfuegbar(this._hass.states[this.config.entity]))
          this._hass.callService("homeassistant", "toggle", { entity_id: this.config.entity });
        else mehrInfo(this, this.config.entity);
      },
      () => mehrInfo(this, this.config.entity),
    );
  }
}

/* ───────────────────────── pebble-room-card ───────────────────────── */
texte({
  "room.layout_tile": ["Tile (tap toggles all lights)", "Kachel (Tippen schaltet alle Lichter)"],
  "room.layout_row": ["Lamp row (each lamp separately, header leads on)", "Lampenreihe (jede Lampe einzeln, Kopfzeile führt weiter)"],
  "room.names": ["Short lamp names for the lamp row (optional)", "Kurze Lampennamen für die Lampenreihe (optional)"],
  "room.tap_action": [
    "Tap action (tile: empty = all lights on/off; lamp row: header)",
    "Aktion beim Tippen (Kachel: leer = alle Lichter an/aus; Lampenreihe: Kopfzeile)",
  ],
  "room.subtitle": [
    "Addition to the status, e.g. temperature (templates with {{ }} allowed)",
    "Zusatz zum Status, z. B. Temperatur (Vorlagen mit {{ }} möglich)",
  ],
  "room.stub_name": ["Living room", "Wohnzimmer"],
  "room.need_name": ["Please enter a room name", "Bitte einen Raumnamen angeben"],
  "room.n_on": ["{n} on", "{n} an"],
  "room.lights_on": [(v) => (v.n === 1 ? "1 light on" : `${v.n} lights on`), (v) => (v.n === 1 ? "1 Licht an" : `${v.n} Lichter an`)],
});
class PebbleRaumKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "name", required: true, selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "lights", selector: { entity: { domain: ["light", "switch"], multiple: true } } },
        { name: "names", selector: namenListe() },
        { name: "scenes", selector: { entity: { domain: ["switch", "scene"], multiple: true } } },
        {
          name: "layout",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "kachel", label: tr("room.layout_tile") },
                { value: "reihe", label: tr("room.layout_row") },
              ],
            },
          },
        },
        { name: "subtitle", selector: { text: {} } },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({ names: tr("room.names"), tap_action: tr("room.tap_action"), subtitle: tr("room.subtitle") }),
    };
  }
  static getStubConfig(hass) {
    return {
      name: tr("room.stub_name"),
      icon: "mdi:sofa-outline",
      lights: Object.keys(hass.states)
        .filter((e) => e.startsWith("light."))
        .slice(0, 3),
    };
  }
  _pruefe(c) {
    if (!c.name) throw new Error(tr("room.need_name"));
  }
  getGridOptions() {
    return { columns: 6, rows: "auto" };
  }
  _entitaeten() {
    return [...this._lichter(), ...(this.config.scenes || [])];
  }
  /** Lichter als Liste von IDs; Einträge dürfen auch { entity, name } sein (kurzer Name für die Lampenreihe). */
  _lichter() {
    return (this.config.lights || []).map((l) => (typeof l === "object" ? l?.entity : l)).filter(Boolean);
  }
  _eigenerName(id) {
    return lampenName(this.config, id);
  }
  _beiHass(hass) {
    if (this.config) this._vorlagen.setze(hass, "u", this.config.subtitle);
  }
  /** Lampenname ohne Raumnamen: „Deckenlampe Schlafzimmer“ → „Deckenlampe“, im Bad „Badezimmer Licht“ → „Licht“. */
  _kurz(id) {
    if (this._eigenerName(id)) return this._eigenerName(id);
    const raum = (this.config.name || "").trim();
    let n = name(this._hass, id);
    if (raum)
      n = n
        .replace(new RegExp(`\\b${raum.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\S*`, "i"), "")
        .replace(/\s+/g, " ")
        .trim();
    return n || name(this._hass, id);
  }
  _css() {
    return `
      .rr { padding: 4px 10px 10px; transition: background 0.3s; height: 100%; }
      .rr.an { background: var(--pb-akzent-flaeche); }
      .kopf { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 6px; cursor: pointer; }
      .kopf .n { font-size: 17px; font-weight: 600; letter-spacing: -0.2px; white-space: nowrap; }
      .kopf .s { font-size: 13px; color: var(--pb-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
      .kopf .pf { margin-left: auto; --mdc-icon-size: 20px; color: var(--pb-text3); flex: none; }
      .reihe { display: grid; grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); gap: 2px 2px; }
      .lb { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 2px 0 4px; min-width: 0; border-radius: 14px; }
      .orb { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pb-flaeche); color: var(--pb-text3); transition: background 0.2s, box-shadow 0.2s; }
      .orb ha-state-icon, .orb ha-icon { --mdc-icon-size: 20px; }
      .lb.an .orb { color: var(--pb-auf-farbe); background: var(--pb-akzent); }
      .ln { font-size: 11px; font-weight: 500; color: var(--pb-text2); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.1px; }
      .lp { font-size: 10.5px; color: var(--pb-text3); margin-top: -3px; font-variant-numeric: tabular-nums; }
      .lb.an .ln { color: var(--pb-akzent-text); font-weight: 600; }
      :host { container-type: inline-size; }
      @container (max-width: 210px) {
        .rr { padding: 2px 10px 10px; }
        .kopf { flex-wrap: wrap; gap: 0 6px; padding: 8px 2px 6px; min-height: 0; }
        .kopf .n { font-size: 15px; } .kopf .s { flex-basis: 100%; font-size: 12px; white-space: normal; } .kopf .pf { display: none; }
        .reihe { display: flex; gap: 6px; flex-wrap: wrap; }
        .lb { padding: 0; } .ln, .lp { display: none; } .orb { width: 40px; height: 40px; }
      }
      .r { min-height: 92px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; cursor: pointer; user-select: none; transition: background 0.2s; }
      .r.an { background: var(--pb-akzent-flaeche); box-shadow: 0 8px 22px color-mix(in srgb, var(--pb-akzent) 18%, transparent); }
      .oben { display: flex; align-items: center; justify-content: space-between; }
      .oben ha-icon { --mdc-icon-size: 24px; color: var(--pb-text2); }
      .an .oben ha-icon { color: var(--pb-akzent); }
      .punkt { width: 10px; height: 10px; border-radius: 50%; background: var(--pb-linie); }
      .an .punkt { background: var(--pb-akzent); box-shadow: 0 0 10px var(--pb-akzent); }
      .n { font-size: 16px; font-weight: 600; }
      .s { font-size: 12px; color: var(--pb-text2); } .an .s { color: var(--pb-akzent-text); }
    `;
  }
  _htmlReihe() {
    const c = this.config,
      h = this._hass,
      lichter = this._lichter();
    const an = lichter.filter((id) => istAn(h.states[id]));
    const zusatz = String(c.subtitle || "").includes("{") ? this._vorlagen.hole("u") : c.subtitle || "";
    const status = [lichter.length ? (an.length ? tr("room.n_on", { n: an.length }) : tr("light.off")) : "", zusatz]
      .filter(Boolean)
      .join(" · ");
    const weiter = c.tap_action?.action && c.tap_action.action !== "none";
    const lampen = lichter
      .map((id, i) => {
        const st = h.states[id],
          a = istAn(st),
          ok = istVerfuegbar(st);
        const hell = a
          ? st.attributes?.brightness
            ? tr("light.percent", { n: Math.round((st.attributes.brightness / 255) * 100) })
            : tr("light.on")
          : ok
            ? tr("light.off")
            : "–";
        const n = this._kurz(id);
        return `<button class="lb ${a ? "an" : ""} ${ok ? "" : "nv"}" data-l="${i}" aria-pressed="${a}" aria-label="${esc(n)}, ${esc(hell)}"><span class="orb"><ha-state-icon data-sid="${esc(id)}"></ha-state-icon></span><span class="ln">${esc(n)}</span><span class="lp">${esc(hell)}</span></button>`;
      })
      .join("");
    return `<div class="karte rr ${an.length ? "an" : ""}"><div class="kopf" id="kopf"><span class="n">${esc(c.name)}</span><span class="s">${esc(status)}</span>${weiter ? '<ha-icon class="pf" icon="mdi:chevron-right"></ha-icon>' : ""}</div>${lichter.length ? `<div class="reihe" style="grid-template-columns: repeat(${Math.max(4, lichter.length)}, minmax(0, 1fr))">${lampen}</div>` : ""}</div>`;
  }
  _bindeReihe() {
    const c = this.config,
      r = this.shadowRoot;
    const kopf = r.getElementById("kopf");
    const lichter = this._lichter();
    if (c.tap_action?.action && c.tap_action.action !== "none")
      tippen(
        kopf,
        () => aktion(this, this._hass, c.tap_action),
        () => lichter[0] && mehrInfo(this, lichter[0]),
      );
    r.querySelectorAll("[data-l]").forEach((b) => {
      const id = lichter[+b.dataset.l];
      tippen(
        b,
        () => {
          if (!istVerfuegbar(this._hass.states[id])) return mehrInfo(this, id);
          b.classList.toggle("an");
          this._spaeterNeuZeichnen();
          this._hass.callService("homeassistant", "toggle", { entity_id: id });
        },
        () => mehrInfo(this, id),
      );
    });
  }
  _html() {
    if (this.config.layout === "reihe") return this._htmlReihe();
    const c = this.config,
      h = this._hass;
    const an = this._lichter().filter((id) => istAn(h.states[id]));
    const szene = (c.scenes || []).find((id) => istAn(h.states[id]));
    let szName = szene
      ? name(h, szene)
          .replace(/stateful scene/i, "")
          .trim()
      : "";
    if (szName.toLowerCase().startsWith(c.name.toLowerCase())) szName = szName.slice(c.name.length).trim();
    const status = an.length ? [tr("room.lights_on", { n: an.length }), szName].filter(Boolean).join(" · ") : tr("light.off");
    return `<div class="karte r ${an.length ? "an" : ""}" id="k"><div class="oben"><ha-icon icon="${esc(c.icon || "mdi:home-outline")}"></ha-icon><span class="punkt"></span></div><div><div class="n">${esc(c.name)}</div><div class="s">${esc(status)}</div></div></div>`;
  }
  _binde() {
    if (this.config.layout === "reihe") return this._bindeReihe();
    tippen(
      this.shadowRoot.getElementById("k"),
      () => {
        const c = this.config;
        if (c.tap_action && c.tap_action.action) return aktion(this, this._hass, c.tap_action);
        const lichter = this._lichter();
        const irgendeinAn = lichter.some((id) => istAn(this._hass.states[id]));
        if (lichter.length) this._hass.callService("homeassistant", irgendeinAn ? "turn_off" : "turn_on", { entity_id: lichter });
      },
      () => this._lichter()[0] && mehrInfo(this, this._lichter()[0]),
    );
  }
}

/* ───────────────────────── pebble-button-card ───────────────────────── */
texte({
  "button.style_normal": ["Normal (orange when active)", "Normal (orange, wenn aktiv)"],
  "button.style_dark": ["Dark (main action)", "Dunkel (Hauptaktion)"],
  "button.style_orange": ["Orange", "Orange"],
  "button.layout_vertical": ["Icon above text", "Symbol über Text"],
  "button.layout_horizontal": ["Icon next to text", "Symbol neben Text"],
  "button.layout_round": ["Round button, text below", "Runder Knopf, Text darunter"],
  "button.entity": ["Entity (shows “active”, default action: toggle)", "Entität (zeigt „aktiv“, Standard-Aktion: umschalten)"],
  "button.stub_name": ["All off", "Alles aus"],
  "button.need_name": ["Please enter a name", "Bitte einen Namen angeben"],
});
class PebbleKnopfKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "name", required: true, selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "entity", selector: { entity: {} } },
        {
          name: "style",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "normal", label: tr("button.style_normal") },
                { value: "dunkel", label: tr("button.style_dark") },
                { value: "orange", label: tr("button.style_orange") },
              ],
            },
          },
        },
        {
          name: "layout",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "senkrecht", label: tr("button.layout_vertical") },
                { value: "waagerecht", label: tr("button.layout_horizontal") },
                { value: "rund", label: tr("button.layout_round") },
              ],
            },
          },
        },
        { name: "tap_action", selector: { ui_action: {} } },
        { name: "hold_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({ entity: tr("button.entity") }),
    };
  }
  static getStubConfig() {
    return { name: tr("button.stub_name"), icon: "mdi:power", style: "dunkel" };
  }
  _pruefe(c) {
    if (!c.name) throw new Error(tr("button.need_name"));
  }
  getGridOptions() {
    return { columns: 3, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity].filter(Boolean);
  }
  _css() {
    return `
      .b { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; font-weight: 600; user-select: none; transition: background 0.2s, transform 0.1s; }
      .b:active { transform: scale(0.97); }
      .senkrecht { height: 76px; flex-direction: column; gap: 5px; font-weight: 500; font-size: 13px; }
      .waagerecht { height: 56px; }
      .b ha-icon { --mdc-icon-size: 22px; }
      .dunkel { background: var(--pb-dunkelknopf); color: var(--pb-dunkelknopf-text); box-shadow: none; }
      .orange, .aktiv { background: var(--pb-akzent-fuell); color: var(--pb-akzent-auf); box-shadow: 0 6px 18px color-mix(in srgb, var(--pb-akzent) 30%, transparent); }
      .n { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; padding: 0 4px; }
      .rb { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--pb-text2); user-select: none; }
      .rb .kreis { width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: background 0.2s, box-shadow 0.2s, transform 0.1s; }
      .rb:active .kreis { transform: scale(0.95); }
      .rb .kreis ha-icon { --mdc-icon-size: 24px; color: var(--pb-text2); }
      .rb.an { color: var(--pb-akzent-text); }
      .rb.an .kreis { background: var(--pb-akzent); }
      .rb.an .kreis ha-icon { color: var(--pb-auf-farbe); }
      .rb.dunkel .kreis { background: var(--pb-dunkelknopf); box-shadow: none; } .rb.dunkel .kreis ha-icon { color: var(--pb-dunkelknopf-text); }
    `;
  }
  _html() {
    const c = this.config,
      st = c.entity ? this._hass.states[c.entity] : null;
    const aktiv = (c.style || "normal") === "normal" && istAn(st);
    if (c.layout === "rund") {
      const stilR = c.style === "dunkel" ? "dunkel" : c.style === "orange" || aktiv ? "an" : "";
      return `<button class="rb ${stilR}" id="k" aria-pressed="${aktiv}"><span class="karte kreis"><ha-icon icon="${esc(c.icon || st?.attributes?.icon || "mdi:gesture-tap")}"></ha-icon></span><span class="n">${esc(c.name)}</span></button>`;
    }
    const stil = ["dunkel", "orange"].includes(c.style) ? c.style : "";
    const klasse = ["karte", "b", c.layout === "waagerecht" ? "waagerecht" : "senkrecht", stil, aktiv ? "aktiv" : ""].join(" ");
    return `<button class="${klasse}" id="k"><ha-icon icon="${esc(c.icon || st?.attributes?.icon || "mdi:gesture-tap")}"></ha-icon><span class="n">${esc(c.name)}</span></button>`;
  }
  _binde() {
    const c = this.config;
    const standard = c.entity ? { action: "toggle" } : { action: "none" };
    tippen(
      this.shadowRoot.getElementById("k"),
      () => aktion(this, this._hass, c.tap_action?.action ? c.tap_action : standard, c.entity),
      () => aktion(this, this._hass, c.hold_action?.action ? c.hold_action : { action: "more-info" }, c.entity),
    );
  }
}

/* ───────────────────────── pebble-media-card ───────────────────────── */
texte({
  "media.show_volume": ["Show volume slider", "Lautstärke-Regler zeigen"],
  "media.need_player": ["Please select a media player", "Bitte einen Mediaplayer wählen"],
  "media.not_found": ["Not found", "nicht gefunden"],
  "media.off": ["Off", "aus"],
  "media.volume": ["Volume", "Lautstärke"],
  "media.pause": ["Pause", "Pause"],
  "media.turn_on": ["Turn on", "Einschalten"],
  "media.play": ["Play", "Abspielen"],
  "media.next": ["Next track", "Nächster Titel"],
});
class PebbleMedienKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "media_player" } } },
        { name: "name", selector: { text: {} } },
        { name: "show_volume", selector: { boolean: {} } },
      ],
      computeLabel: label({ show_volume: tr("media.show_volume") }),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("media_player.")) };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("media.need_player"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _css() {
    return (
      `
      .m { display: flex; align-items: center; gap: 14px; padding: 12px 14px; min-height: 76px; }
      .nv { opacity: 0.5; }
      .cover { width: 52px; height: 52px; flex-shrink: 0; border-radius: 12px; background: var(--pb-flaeche) center/cover no-repeat; display: flex; align-items: center; justify-content: center; cursor: pointer; }
      .cover ha-icon { --mdc-icon-size: 24px; color: var(--pb-text2); }
      .info { flex: 1; min-width: 0; cursor: pointer; }
      .t { font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .s { font-size: 12px; color: var(--pb-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .rund { width: 44px; height: 44px; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pb-flaeche); }
      .rund ha-icon { --mdc-icon-size: 22px; }
      .haupt { background: var(--pb-dunkelknopf); color: var(--pb-dunkelknopf-text); }
      .laut { padding: 0 14px 14px; margin-top: -4px; }
      .laut .schieber { height: 40px; border-radius: 14px; }
      :host { --pb-fuell: color-mix(in srgb, var(--pb-c-grau) 32%, transparent); }
    ` + BEDIEN_CSS
    );
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      a = st?.attributes || {};
    const spielt = st?.state === "playing";
    const aus = !istVerfuegbar(st) || ["off", "standby"].includes(st.state);
    const raum = c.name || name(this._hass, c.entity);
    const titel = !aus && a.media_title ? a.media_title : raum;
    const unter = !st
      ? tr("media.not_found")
      : aus && istVerfuegbar(st)
        ? tr("media.off")
        : a.media_title
          ? [a.media_artist, raum].filter(Boolean).join(" · ")
          : zustandText(this._hass, st);
    const bild = sichereUrl(a.entity_picture) ? `style="background-image:${esc(cssUrl(a.entity_picture))}"` : "";
    const vol = Math.round((a.volume_level || 0) * 100);
    const laut =
      c.show_volume && !aus
        ? `<div class="laut"><div class="schieber" id="vol" aria-label="${esc(tr("media.volume"))}" aria-valuenow="${vol}"><div class="fuell" style="width:${vol}%"></div><div class="inhalt"><ha-icon icon="mdi:volume-high"></ha-icon><span class="sn"></span><span class="sw">${esc(tr("light.percent", { n: vol }))}</span></div></div></div>`
        : "";
    const knopf = istVerfuegbar(st)
      ? `<button class="rund haupt" id="pp" aria-label="${esc(tr(spielt ? "media.pause" : aus ? "media.turn_on" : "media.play"))}"><ha-icon icon="${spielt ? "mdi:pause" : aus ? "mdi:power" : "mdi:play"}"></ha-icon></button>`
      : "";
    return `<div class="karte ${istVerfuegbar(st) ? "" : "nv"}"><div class="m"><div class="cover" id="info1" ${bild}>${bild ? "" : '<ha-icon icon="mdi:music"></ha-icon>'}</div><div class="info" id="info2"><div class="t">${esc(titel)}</div><div class="s">${esc(unter)}</div></div>${aus ? "" : `<button class="rund" id="weiter" aria-label="${esc(tr("media.next"))}"><ha-icon icon="mdi:skip-next"></ha-icon></button>`}${knopf}</div>${laut}</div>`;
  }
  _binde() {
    const id = this.config.entity,
      st = this._hass.states[id],
      r = this.shadowRoot;
    const aus = !istVerfuegbar(st) || ["off", "standby"].includes(st.state);
    r.getElementById("pp")?.addEventListener("click", () =>
      this._hass.callService("media_player", aus ? "turn_on" : "media_play_pause", { entity_id: id }),
    );
    r.getElementById("weiter")?.addEventListener("click", () =>
      this._hass.callService("media_player", "media_next_track", { entity_id: id }),
    );
    ["info1", "info2"].forEach((k) => r.getElementById(k)?.addEventListener("click", () => mehrInfo(this, id)));
    const vol = r.getElementById("vol");
    if (vol)
      schieberBinden(
        this,
        vol,
        false,
        (v) => this._hass.callService("media_player", "volume_set", { entity_id: id, volume_level: v / 100 }),
        (v) => tr("light.percent", { n: v }),
      );
  }
}

/* ───────────────────────── pebble-todo-card ───────────────────────── */
texte({
  "todo.layout_list": ["List", "Liste"],
  "todo.layout_row": ["Quick row (preview and plus)", "Schnellzeile (Vorschau und Plus)"],
  "todo.input": ["Input field for adding items", "Eingabefeld zum Hinzufügen"],
  "todo.show_completed": ["Show completed (with “Add back”)", "Erledigte zeigen (mit „Wieder drauf“)"],
  "todo.tap_action": ["Tap action on the quick row", "Aktion beim Tippen auf die Schnellzeile"],
  "todo.need_list": ["Please select a list", "Bitte eine Liste wählen"],
  "todo.placeholder": ["What’s missing?", "Was fehlt?"],
  "todo.new_item": ["New item", "Neuer Eintrag"],
  "todo.add": ["Add", "Hinzufügen"],
  "todo.unreachable": ["List not reachable", "Liste nicht erreichbar"],
  "todo.all_done": ["All done", "Alles erledigt"],
  "todo.loading": ["Loading …", "Lädt …"],
  "todo.close_input": ["Close input", "Eingabe schließen"],
  "todo.add_something": ["Add something", "Etwas hinzufügen"],
  "todo.completed": ["Completed", "Erledigt"],
  "todo.add_back": ["Add back", "Wieder drauf"],
  "todo.n_open": ["{n} open", "{n} offen"],
  "todo.show_clear": ["Show “Clear completed”", "„Erledigte entfernen“ zeigen"],
  "todo.clear": ["Clear", "Entfernen"],
  "todo.n_completed": ["{n} completed", "{n} erledigt"],
  "todo.clear_question": [
    (v) => (v.n === 1 ? "Remove 1 completed item?" : `Remove ${v.n} completed items?`),
    (v) => (v.n === 1 ? "1 erledigten Eintrag entfernen?" : `${v.n} erledigte Einträge entfernen?`),
  ],
  "todo.remove": ["Remove", "Entfernen"],
  "todo.cancel": ["Cancel", "Abbrechen"],
});
class PebbleListeKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "todo" } } },
        { name: "title", selector: { text: {} } },
        { name: "max_items", selector: { number: { min: 1, max: 50, mode: "box" } } },
        {
          name: "layout",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "liste", label: tr("todo.layout_list") },
                { value: "zeile", label: tr("todo.layout_row") },
              ],
            },
          },
        },
        { name: "input", selector: { boolean: {} } },
        { name: "show_completed", selector: { boolean: {} } },
        { name: "show_clear", selector: { boolean: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "tap_action", selector: { ui_action: {} } },
      ],
      computeLabel: label({
        input: tr("todo.input"),
        show_completed: tr("todo.show_completed"),
        show_clear: tr("todo.show_clear"),
        tap_action: tr("todo.tap_action"),
      }),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("todo.")), max_items: 5, show_clear: true };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("todo.need_list"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _beiHass(hass, alt) {
    if (!alt) this._abonnieren();
  }
  _zuruecksetzen() {
    this._eintraege = null;
    this._fehler = false;
  }
  _trennen() {
    this._aus?.then((f) => f()).catch(() => {});
    this._aus = null;
  }
  _abonnieren() {
    if (!this._hass || !this.config || this._aus) return;
    const p = (this._aus = this._hass.connection.subscribeMessage(
      (m) => {
        this._fehler = false;
        this._eintraege = (m.items || []).filter((i) => i.status === "needs_action");
        this._erledigt = (m.items || []).filter((i) => i.status === "completed");
        this._zeichne();
      },
      { type: "todo/item/subscribe", entity_id: this.config.entity },
    ));
    p.catch(() => {
      if (this._aus !== p) return;
      this._aus = null;
      this._fehler = true;
      this._eintraege = [];
      this._zeichne();
    });
  }
  _css() {
    return `
      .k { padding: 12px 16px; }
      .kopfz { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 4px; }
      .kopfz b { font-size: 13px; font-weight: 600; color: var(--pb-text2); }
      .e { display: flex; align-items: center; gap: 10px; padding: 7px 0; font-size: 15px; cursor: pointer; }
      .box { width: 22px; height: 22px; flex-shrink: 0; border-radius: 50%; border: 2px solid var(--pb-text3); transition: background 0.2s; }
      .erledigt { opacity: 0.4; } .erledigt .box { background: var(--pb-gruen); border-color: var(--pb-gruen); }
      .leer { font-size: 14px; color: var(--pb-text2); padding: 6px 0; }
      .gross .e { min-height: 56px; gap: 14px; font-size: 17px; padding: 6px 0; border-bottom: 1px solid var(--pb-linie); }
      .gross .e:last-child { border-bottom: 0; }
      .gross .box { width: 26px; height: 26px; margin: 0 4px; }
      .d { font-size: 13px; color: var(--pb-text2); }
      .ein { display: flex; align-items: center; gap: 8px; min-height: 56px; padding: 0 6px 0 16px; margin-bottom: 12px; }
      .ein ha-icon { --mdc-icon-size: 22px; color: var(--pb-blau); flex: none; }
      .ein input { flex: 1; min-width: 0; height: 44px; border: 0; background: none; outline: none; font: inherit; font-size: 17px; color: var(--pb-text); }
      .ein input::placeholder { color: var(--pb-text3); }
      .rund { width: 44px; height: 44px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pb-blau); color: var(--pb-auf-farbe); }
      .rund ha-icon { color: var(--pb-auf-farbe); }
      .abschn { font-size: 13px; font-weight: 600; color: var(--pb-text2); padding: 16px 8px 8px; }
      .fertig .e { opacity: 1; color: var(--pb-text3); cursor: default; }
      .fertig .e > span:not(.box) { text-decoration: line-through; }
      .fertig .box { background: var(--pb-gruen); border-color: var(--pb-gruen); }
      .zurueck { margin-left: auto; min-height: 36px; padding: 0 12px; border-radius: 18px; background: var(--pb-flaeche); color: var(--pb-blau); font-size: 13px; font-weight: 600; text-decoration: none; flex: none; }
      .zl { display: flex; align-items: center; gap: 14px; padding: 12px 12px 12px 14px; }
      .zl .korb { width: 44px; height: 44px; flex: none; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: var(--pb-auf-farbe); background: var(--pb-blau); }
      .zl .korb ha-icon { --mdc-icon-size: 22px; }
      .zl .txt { flex: 1; min-width: 0; cursor: pointer; }
      .zl b { font-size: 16px; font-weight: 600; }
      .zl .v { font-size: 13px; color: var(--pb-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .zlein { margin: 0 12px 12px; border-radius: 22px; background: var(--pb-flaeche); min-height: 48px; }
      .abschn.mit { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 10px; padding-bottom: 4px; }
      .leeren { min-height: 32px; padding: 0 4px; font-size: 13px; font-weight: 600; color: var(--pb-blau); }
      .fussz { display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding-top: 6px; margin-top: 2px; border-top: 1px solid var(--pb-linie); font-size: 13px; color: var(--pb-text3); }
      .frage { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px 8px; font-size: 13px; font-weight: 400; color: var(--pb-text2); }
      .frage .weg { min-height: 32px; padding: 0 14px; border-radius: 16px; background: var(--pb-rot); color: var(--pb-auf-farbe); font-weight: 600; }
      .frage .fk { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
      .frage .abbr { min-height: 32px; padding: 0 6px; color: var(--pb-text2); }
    `;
  }
  _eingabe(platzhalter = tr("todo.placeholder")) {
    return `<form class="ein" id="form"><ha-icon icon="mdi:plus"></ha-icon><input id="neu" type="text" enterkeyhint="done" autocomplete="off" placeholder="${esc(platzhalter)}" aria-label="${esc(tr("todo.new_item"))}"><button class="rund" type="submit" aria-label="${esc(tr("todo.add"))}"><ha-icon icon="mdi:arrow-up"></ha-icon></button></form>`;
  }
  _htmlZeile() {
    const c = this.config,
      e = this._eintraege;
    const titel = c.title || name(this._hass, c.entity);
    const vorschau = this._fehler
      ? tr("todo.unreachable")
      : e
        ? e.length
          ? e.map((i) => i.summary).join(", ")
          : tr("todo.all_done")
        : tr("todo.loading");
    const ein = this._offen ? this._eingabe().replace('class="ein"', 'class="ein zlein"') : "";
    return `<div class="karte"><div class="zl"><div class="korb"><ha-icon icon="${esc(c.icon || "mdi:cart-outline")}"></ha-icon></div><div class="txt" id="ziel"><b>${esc(titel)}${e && e.length ? " · " + e.length : ""}</b><div class="v">${esc(vorschau)}</div></div><button class="rund" id="plus" aria-label="${esc(tr(this._offen ? "todo.close_input" : "todo.add_something"))}" aria-expanded="${!!this._offen}"><ha-icon icon="${this._offen ? "mdi:close" : "mdi:plus"}"></ha-icon></button></div>${ein}</div>`;
  }
  _html() {
    const c = this.config,
      e = this._eintraege;
    if (c.layout === "zeile") return this._htmlZeile();
    const max = c.max_items || 5,
      gross = c.input || c.show_completed;
    const titel = c.title || name(this._hass, c.entity);
    const zeile = (i, n) =>
      `<div class="e" data-n="${n}"><span class="box"></span><span>${esc(i.summary)}${gross && i.description ? `<div class="d">${esc(i.description)}</div>` : ""}</span></div>`;
    const leer = (k) => `<div class="leer">${esc(tr(k))}</div>`;
    const liste = this._fehler
      ? leer("todo.unreachable")
      : e
        ? e.length
          ? e.slice(0, max).map(zeile).join("")
          : leer("todo.all_done")
        : leer("todo.loading");
    // „Erledigte entfernen“: nur wenn die Liste Löschen kann (REMOVE_TODO_ITEM = 2) und etwas erledigt ist.
    const nErl = this._erledigt?.length || 0;
    const kannLeeren = c.show_clear !== false && nErl > 0 && !!((this._hass?.states?.[c.entity]?.attributes?.supported_features ?? 0) & 2);
    if (!kannLeeren) this._leerenFrage = false;
    const leeren = !kannLeeren
      ? ""
      : this._leerenFrage
        ? `<span class="frage"><span>${esc(tr("todo.clear_question", { n: nErl }))}</span><span class="fk"><button class="abbr" id="leeren-nein">${esc(tr("todo.cancel"))}</button><button class="weg" id="leeren-ja">${esc(tr("todo.remove"))}</button></span></span>`
        : `<button class="leeren" id="leeren">${esc(tr("todo.clear"))}</button>`;
    const fuss =
      kannLeeren && !c.show_completed
        ? `<div class="fussz">${this._leerenFrage ? "" : `<span>${esc(tr("todo.n_completed", { n: nErl }))} ·</span>`}${leeren}</div>`
        : "";
    const fertig =
      c.show_completed && this._erledigt?.length
        ? `<div class="abschn${kannLeeren ? " mit" : ""}"><span>${esc(tr("todo.completed"))}</span>${leeren}</div><div class="karte k gross fertig">${this._erledigt
            .slice(0, 8)
            .map(
              (i, n) =>
                `<div class="e"><span class="box"></span><span>${esc(i.summary)}</span><button class="zurueck" data-z="${n}">${esc(tr("todo.add_back"))}</button></div>`,
            )
            .join("")}</div>`
        : "";
    return `${c.input ? `<div class="karte">${this._eingabe()}</div>`.replace('class="ein"', 'class="ein" style="margin:0"') : ""}${c.input ? '<div style="height:12px"></div>' : ""}<div class="karte k ${gross ? "gross" : ""}"><div class="kopfz"><b>${esc(titel)}</b><span class="klein">${e ? esc(tr("todo.n_open", { n: e.length })) : ""}</span></div>${liste}${fuss}</div>${fertig}`;
  }
  _binde() {
    const r = this.shadowRoot,
      c = this.config;
    const form = r.getElementById("form");
    if (form)
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const feld = r.getElementById("neu"),
          text = feld.value.trim();
        if (!text) return;
        feld.value = "";
        this._hass.callService("todo", "add_item", { item: text }, { entity_id: c.entity });
      });
    r.querySelectorAll("[data-z]").forEach((b) =>
      b.addEventListener("click", () => {
        const i = this._erledigt[+b.dataset.z];
        b.disabled = true;
        this._spaeterNeuZeichnen();
        this._hass.callService("todo", "update_item", { item: i.uid || i.summary, status: "needs_action" }, { entity_id: c.entity });
      }),
    );
    const neu = () => {
      this._html_alt = null;
      this._zeichne();
    };
    r.getElementById("leeren")?.addEventListener("click", () => {
      this._leerenFrage = true;
      neu();
    });
    r.getElementById("leeren-nein")?.addEventListener("click", () => {
      this._leerenFrage = false;
      neu();
    });
    r.getElementById("leeren-ja")?.addEventListener("click", (ev) => {
      ev.currentTarget.disabled = true;
      this._hass.callService("todo", "remove_completed_items", {}, { entity_id: c.entity }).finally(() => {
        this._leerenFrage = false;
        neu();
      });
    });
    const plus = r.getElementById("plus");
    if (plus) {
      tippen(plus, () => {
        this._offen = !this._offen;
        this._html_alt = null;
        this._zeichne();
        if (this._offen) r.getElementById("neu")?.focus();
      });
      const ziel = r.getElementById("ziel");
      if (c.tap_action?.action && c.tap_action.action !== "none") tippen(ziel, () => aktion(this, this._hass, c.tap_action));
      else tippen(ziel, () => mehrInfo(this, c.entity));
    }
    r.querySelectorAll(".e[data-n]").forEach((z) =>
      tippen(z, () => {
        const i = this._eintraege[+z.dataset.n];
        z.classList.add("erledigt");
        this._spaeterNeuZeichnen();
        this._hass.callService("todo", "update_item", { item: i.uid || i.summary, status: "completed" }, { entity_id: this.config.entity });
      }),
    );
  }
}

/* ───────────────────────── pebble-weather-card (Stundenstreifen) ───────────────────────── */
texte({
  "weather.hours": ["Number of hourly values (4–12)", "Anzahl Stundenwerte (4–12)"],
  "weather.need_entity": ["Please select a weather entity", "Bitte eine Wetter-Entität wählen"],
  "weather.next_hours": ["Next hours", "Nächste Stunden"],
  "weather.no_forecast": ["No forecast available", "Keine Vorhersage verfügbar"],
  "weather.loading": ["Loading …", "Lädt …"],
  "weather.rain_from": ["Rain from {hour}", "Regen ab {hour}"],
  "weather.dry": ["Dry", "trocken"],
});
/** Volle Stunde in der HA-Locale: „15 Uhr“, „3 PM“, „15“ (en-GB). */
const fmtStunde = (d) => {
  try {
    return new Date(d).toLocaleTimeString(sprachLocale(), { hour: "numeric", hour12: zwoelfStunden() });
  } catch (_) {
    return String(new Date(d).getHours());
  }
};
class PebbleWetterKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "weather" } } },
        { name: "title", selector: { text: {} } },
        { name: "hours", selector: { number: { min: 4, max: 12, mode: "box" } } },
      ],
      computeLabel: label({ hours: tr("weather.hours") }),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("weather.")), hours: 6 };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("weather.need_entity"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _beiHass(hass, alt) {
    if (!alt) this._abonnieren();
  }
  _verbinden() {
    if (this._hass && !this._aus) this._abonnieren();
  }
  _zuruecksetzen() {
    this._art = null;
    this._fehler = false;
    this._vorhersage = null;
  }
  _trennen() {
    this._aus?.then((f) => f()).catch(() => {});
    this._aus = null;
  }
  _abonnieren() {
    if (!this._hass || !this.config || this._aus) return;
    const arten = ["hourly", "twice_daily", "daily"];
    const art = this._art || arten[0];
    const p = (this._aus = this._hass.connection.subscribeMessage(
      (m) => {
        this._vorhersage = m.forecast || [];
        this._zeichne();
      },
      { type: "weather/subscribe_forecast", entity_id: this.config.entity, forecast_type: art },
    ));
    p.catch(() => {
      if (this._aus !== p) return; // veraltet (Karte getrennt oder neu konfiguriert)
      this._aus = null;
      const naechste = arten[arten.indexOf(art) + 1];
      if (naechste) {
        this._art = naechste;
        this._abonnieren();
      } else {
        this._vorhersage = [];
        this._fehler = true;
        this._zeichne();
      }
    });
  }
  _css() {
    return `
      .k { padding: 12px 16px; }
      .kopfz { display: flex; justify-content: space-between; font-size: 13px; padding-bottom: 6px; }
      .kopfz b { font-weight: 600; color: var(--pb-text2); }
      .kopfz span { color: var(--pb-c-blau-text); font-weight: 500; }
      .reihe { display: grid; gap: 6px; align-items: end; }
      .sp { display: flex; flex-direction: column; align-items: center; gap: 4px; }
      .bar { width: 14px; border-radius: 3px; background: var(--pb-c-blau); min-height: 2px; }
      .h { font-size: 11px; color: var(--pb-text2); }
      .t { font-size: 12px; font-weight: 600; }
    `;
  }
  _html() {
    const c = this.config,
      n = c.hours || 6;
    const f = (this._vorhersage || []).slice(0, n);
    if (!f.length)
      return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || tr("weather.next_hours"))}</b></div><div class="klein">${esc(tr(this._fehler ? "weather.no_forecast" : "weather.loading"))}</div></div>`;
    const max = Math.max(1, ...f.map((x) => x.precipitation || 0));
    const regen = f.find((x) => (x.precipitation || 0) > 0.1 || (x.precipitation_probability || 0) >= 60);
    const hinweis = esc(regen ? tr("weather.rain_from", { hour: fmtStunde(regen.datetime) }) : tr("weather.dry"));
    const zwoelf = zwoelfStunden();
    const spalten = f
      .map((x) => {
        const hoehe = Math.round(((x.precipitation || 0) / max) * 34) + 2;
        return `<div class="sp"><div class="t">${Math.round(x.temperature)}°</div><div class="bar" style="height:${hoehe}px; opacity:${(x.precipitation || 0) > 0 ? 1 : 0.3}"></div><div class="h">${zwoelf ? esc(fmtStunde(x.datetime)) : new Date(x.datetime).getHours()}</div></div>`;
      })
      .join("");
    return `<div class="karte k"><div class="kopfz"><b>${esc(c.title || tr("weather.next_hours"))}</b><span>${hinweis}</span></div><div class="reihe" style="grid-template-columns: repeat(${f.length}, minmax(0,1fr)); height: 70px">${spalten}</div></div>`;
  }
}
