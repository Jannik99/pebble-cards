/* ───────────────────────── Steuerung: Schalter, Schieber, Klima ───────────────────────── */

/* pebble-toggles-card – Liste mit iOS-Kippschaltern */
texte({
  "toggles.entities": ["Entities (one row per entity)", "Entitäten (eine Zeile je Entität)"],
  "toggles.stub_title": ["Switches", "Schalter"],
  "toggles.need_entity": ["Please select at least one entity", "Bitte mindestens eine Entität wählen"],
  "toggles.unavailable": ["Unavailable", "nicht verfügbar"],
  "toggles.on": ["On", "an"],
  "toggles.off": ["Off", "aus"],
});
class PebbleSchalterKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "entities",
          required: true,
          selector: {
            entity: { domain: ["light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier"], multiple: true },
          },
        },
      ],
      computeLabel: label({ entities: tr("toggles.entities") }),
    };
  }
  static getStubConfig(hass) {
    return {
      title: tr("toggles.stub_title"),
      entities: Object.keys(hass.states)
        .filter((e) => e.startsWith("switch."))
        .slice(0, 3),
    };
  }
  _pruefe(c) {
    if (!entitaetsListe(c.entities).length) throw new Error(tr("toggles.need_entity"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities);
  }
  _css() {
    return (
      BEDIEN_CSS +
      `
      .k { padding: 6px 16px; }
      .z { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--pb-linie); }
      .z:first-child { border-top: 0; }
      .sym { width: 34px; height: 34px; flex-shrink: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: var(--pb-flaeche); }
      .sym ha-icon, .sym ha-state-icon { --mdc-icon-size: 18px; color: var(--pb-text2); }
      .z.an .sym { background: var(--pb-akzent); } .z.an .sym ha-icon, .z.an .sym ha-state-icon { color: var(--pb-auf-farbe); }
      .txt { flex: 1; min-width: 0; cursor: pointer; }
      .n { font-size: 15px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .s { font-size: 12px; color: var(--pb-text2); }
    `
    );
  }
  _html() {
    const h = this._hass,
      c = this.config;
    const zeilen = entitaetsListe(c.entities)
      .map((r, i) => {
        const id = r.entity,
          st = h.states[id],
          an = istAn(st),
          n = r.name || name(h, id);
        const ok = istVerfuegbar(st);
        const status = !ok
          ? tr("toggles.unavailable")
          : an
            ? st.attributes.brightness
              ? tr("light.percent", { n: Math.round(st.attributes.brightness / 2.55) })
              : tr("toggles.on")
            : tr("toggles.off");
        return `<div class="z ${an ? "an" : ""} ${ok ? "" : "nv"}"><div class="sym">${symbol(id, r.icon)}</div><div class="txt" data-i="${i}"><div class="n">${esc(n)}</div><div class="s">${esc(status)}</div></div>${ok ? `<div class="schalter ${an ? "an" : ""}" data-s="${i}" role="switch" tabindex="0" aria-checked="${an}" aria-label="${esc(n)}"></div>` : ""}</div>`;
      })
      .join("");
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="karte k">${zeilen}</div>`;
  }
  _binde() {
    const r = this.shadowRoot,
      ids = entitaetsIds(this.config.entities);
    r.querySelectorAll("[data-s]").forEach((el) =>
      tippen(el, () => this._hass.callService("homeassistant", "toggle", { entity_id: ids[+el.dataset.s] })),
    );
    r.querySelectorAll("[data-i]").forEach((el) => tippen(el, () => mehrInfo(this, ids[+el.dataset.i])));
  }
}

/* pebble-slider-card – Schieberegler für Licht, Rollo, Lautstärke, Lüfter, Zahlen */
texte({
  "slider.horizontal": ["Horizontal", "Waagerecht"],
  "slider.vertical": ["Vertical (like Control Center)", "Senkrecht (wie Kontrollzentrum)"],
  "slider.need_entity": ["Please select an entity", "Bitte eine Entität wählen"],
});
class PebbleSchieberKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        {
          name: "entity",
          required: true,
          selector: { entity: { domain: ["light", "cover", "media_player", "fan", "input_number", "number"] } },
        },
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "color", selector: { select: { mode: "dropdown", options: farbOptionen() } } },
        {
          name: "layout",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "waagerecht", label: tr("slider.horizontal") },
                { value: "senkrecht", label: tr("slider.vertical") },
              ],
            },
          },
        },
      ],
      computeLabel: label(),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("light.")) || "", layout: "waagerecht" };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("slider.need_entity"));
  }
  getGridOptions() {
    return this.config?.layout === "senkrecht" ? { columns: 3, rows: 4 } : { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _wert() {
    const id = this.config.entity,
      st = this._hass.states[id],
      a = st?.attributes || {};
    const dom = id.split(".")[0];
    if (!istVerfuegbar(st)) return 0;
    if (dom === "light") return st.state === "on" ? Math.round((a.brightness ?? 255) / 2.55) : 0;
    if (dom === "cover") {
      const p = Number(a.current_position);
      return isFinite(p) ? Math.round(p) : st.state === "open" ? 100 : 0;
    }
    if (dom === "media_player") return Math.round((a.volume_level ?? 0) * 100);
    if (dom === "fan") return st.state === "on" ? (a.percentage ?? 100) : 0;
    const min = a.min ?? 0,
      max = a.max ?? 100;
    const n = alsZahl(st.state);
    return isNaN(n) ? 0 : Math.max(0, Math.min(100, Math.round(((n - min) / (max - min || 1)) * 100)));
  }
  _setze(v) {
    const id = this.config.entity,
      dom = id.split(".")[0],
      a = this._hass.states[id]?.attributes || {},
      s = this._hass;
    if (dom === "light")
      return v === 0
        ? s.callService("light", "turn_off", { entity_id: id })
        : s.callService("light", "turn_on", { entity_id: id, brightness_pct: v });
    if (dom === "cover") {
      if ((a.supported_features ?? 0) & 4) return s.callService("cover", "set_cover_position", { entity_id: id, position: v });
      return s.callService("cover", v >= 50 ? "open_cover" : "close_cover", { entity_id: id });
    }
    if (dom === "media_player") return s.callService("media_player", "volume_set", { entity_id: id, volume_level: v / 100 });
    if (dom === "fan")
      return v === 0
        ? s.callService("fan", "turn_off", { entity_id: id })
        : s.callService("fan", "set_percentage", { entity_id: id, percentage: v });
    return s.callService(dom, "set_value", { entity_id: id, value: this._zahl(v) });
  }
  /** input_number/number: Reglerposition 0–100 → echter Wert, auf Schrittweite gerundet */
  _zahl(v) {
    const a = this._hass.states[this.config.entity]?.attributes || {};
    const min = a.min ?? 0,
      max = a.max ?? 100,
      step = a.step ?? 1;
    const stellen = (String(step).split(".")[1] || "").length;
    return Math.max(min, Math.min(max, Number((Math.round((min + (v / 100) * (max - min)) / step) * step).toFixed(stellen))));
  }
  /** Anzeige rechts: Prozent, bei Zahl-Entitäten der echte Wert mit Einheit */
  _text(v, echt) {
    const id = this.config.entity;
    if (!["input_number", "number"].includes(id.split(".")[0])) return prozent(v);
    const a = this._hass.states[id]?.attributes || {},
      step = a.step ?? 1;
    const stellen = (String(step).split(".")[1] || "").length;
    const zahl = echt !== undefined && !isNaN(echt) ? echt : this._zahl(v);
    const z = zahlFormat(zahl, { minimumFractionDigits: stellen, maximumFractionDigits: stellen }, this._hass);
    return a.unit_of_measurement ? `${z} ${a.unit_of_measurement}` : z;
  }
  _css() {
    const f = this.config.color || "orange";
    return (
      BEDIEN_CSS +
      `
      :host { --pb-fuell: ${f === "orange" ? "var(--pb-akzent-fuell)" : fg(f)}; }
      .senkrecht { height: 100%; min-height: 180px; border-radius: 26px; }
      .wrap.senk { height: 100%; }
      .schieber .inhalt ha-icon, .schieber .sn, .schieber .sw { color: var(--pb-text); }
    `
    );
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      v = this._wert();
    const senk = c.layout === "senkrecht";
    const icon = c.icon || (c.entity.startsWith("media_player.") ? "mdi:volume-high" : null);
    const stil = senk ? `height:${v}%` : `width:${v}%`;
    const ok = istVerfuegbar(st);
    return `<div class="wrap ${senk ? "senk" : ""} ${ok ? "" : "nv"}"><div class="schieber karte ${senk ? "senkrecht" : ""}" id="s" style="box-shadow: var(--pb-schatten)" aria-label="${esc(c.name || name(this._hass, c.entity))}" aria-valuenow="${v}"><div class="fuell" style="${stil}"></div><div class="inhalt">${symbol(c.entity, icon)}<span class="sn">${esc(c.name || name(this._hass, c.entity))}</span><span class="sw">${ok ? esc(this._text(v, alsZahl(st.state))) : "–"}</span></div></div></div>`;
  }
  _binde() {
    const el = this.shadowRoot.getElementById("s");
    if (!istVerfuegbar(this._hass.states[this.config.entity])) return;
    schieberBinden(
      this,
      el,
      this.config.layout === "senkrecht",
      (v) => this._setze(v),
      (v) => this._text(v),
    );
  }
}

/* pebble-climate-card – Thermostat */
texte({
  "climate.need_entity": ["Please select a thermostat", "Bitte ein Thermostat wählen"],
  "climate.unavailable": ["Unavailable", "nicht verfügbar"],
  "climate.mode.heat": ["Heat", "Heizen"],
  "climate.mode.cool": ["Cool", "Kühlen"],
  "climate.mode.auto": ["Auto", "Auto"],
  "climate.mode.heat_cool": ["Heat/Cool", "Heizen/Kühlen"],
  "climate.mode.off": ["Off", "Aus"],
  "climate.mode.dry": ["Dry", "Trocknen"],
  "climate.mode.fan_only": ["Fan", "Lüfter"],
  "climate.indoor": ["Indoor {temp}°", "innen {temp}°"],
  "climate.colder": ["Colder", "Kälter"],
  "climate.warmer": ["Warmer", "Wärmer"],
  "climate.off": ["Off", "Aus"],
});
class PebbleKlimaKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "climate" } } },
        { name: "name", selector: { text: {} } },
      ],
      computeLabel: label(),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("climate.")) };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("climate.need_entity"));
  }
  getGridOptions() {
    return { columns: 6, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _trennen() {
    clearTimeout(this._klimaTimer);
    this._ziel = null;
  }
  _css() {
    return `
      .k { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
      .oben { display: flex; justify-content: space-between; align-items: baseline; }
      .n { font-size: 15px; font-weight: 600; }
      .ist { font-size: 13px; color: var(--pb-text2); }
      .mitte { display: flex; align-items: center; justify-content: space-between; }
      .soll { font-size: 40px; font-weight: 600; letter-spacing: -1px; font-variant-numeric: tabular-nums; }
      .soll small { font-size: 20px; font-weight: 500; color: var(--pb-text2); }
      .pm { width: 44px; height: 44px; border-radius: 50%; background: var(--pb-flaeche); display: flex; align-items: center; justify-content: center; }
      .pm ha-icon { --mdc-icon-size: 22px; }
      .heizt .soll { color: var(--pb-akzent); } .kuehlt .soll { color: var(--pb-blau); }
      .modi { display: grid; gap: 4px; padding: 4px; border-radius: 16px; background: var(--pb-flaeche); }
      .modi button { height: 34px; border-radius: 12px; font-size: 12px; font-weight: 500; }
      .modi button.an { background: var(--pb-karte); box-shadow: 0 1px 3px rgba(0,0,0,0.12); font-weight: 600; }
    `;
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      a = st?.attributes || {};
    if (!istVerfuegbar(st))
      return `<div class="karte k nv"><div class="oben"><span class="n">${esc(c.name || name(this._hass, c.entity))}</span><span class="ist">${tr("climate.unavailable")}</span></div></div>`;
    const ziel = this._ziel ?? a.temperature ?? a.target_temp_low;
    const bereich = a.temperature == null && a.target_temp_low != null;
    const aktion = a.hvac_action || "";
    const MODI = ["heat", "cool", "auto", "heat_cool", "off", "dry", "fan_only"];
    const modi = (a.hvac_modes || []).filter((m) => MODI.includes(m));
    return `<div class="karte k ${aktion === "heating" ? "heizt" : aktion === "cooling" ? "kuehlt" : ""}">
      <div class="oben"><span class="n">${esc(c.name || a.friendly_name)}</span><span class="ist">${esc(tr("climate.indoor", { temp: zahl(a.current_temperature) }))}</span></div>
      <div class="mitte">${bereich ? "<span></span>" : `<button class="pm" id="minus" aria-label="${tr("climate.colder")}"><ha-icon icon="mdi:minus"></ha-icon></button>`}<div class="soll">${st.state === "off" ? tr("climate.off") : bereich ? `${zahl(a.target_temp_low)}–${zahl(a.target_temp_high)}<small>°</small>` : zahl(ziel) + "<small>°</small>"}</div>${bereich ? "<span></span>" : `<button class="pm" id="plus" aria-label="${tr("climate.warmer")}"><ha-icon icon="mdi:plus"></ha-icon></button>`}</div>
      ${modi.length ? `<div class="modi" style="grid-template-columns: repeat(${modi.length}, minmax(0,1fr))">${modi.map((m) => `<button data-m="${m}" class="${st.state === m ? "an" : ""}">${tr("climate.mode." + m)}</button>`).join("")}</div>` : ""}
    </div>`;
  }
  _binde() {
    const c = this.config,
      r = this.shadowRoot,
      a = this._hass.states[c.entity]?.attributes || {};
    const schritt = a.target_temp_step || 0.5;
    const setze = (d) => {
      this._ziel = Math.max(
        a.min_temp ?? 5,
        Math.min(a.max_temp ?? 35, Math.round(((this._ziel ?? a.temperature ?? 20) + d) / schritt) * schritt),
      );
      const soll = this.shadowRoot.querySelector(".soll");
      if (soll) soll.innerHTML = `${zahl(this._ziel)}<small>°</small>`;
      clearTimeout(this._klimaTimer);
      this._klimaTimer = setTimeout(() => {
        this._hass.callService("climate", "set_temperature", { entity_id: c.entity, temperature: this._ziel });
        this._ziel = null;
      }, 600);
    };
    r.getElementById("minus")?.addEventListener("click", () => setze(-schritt));
    r.getElementById("plus")?.addEventListener("click", () => setze(schritt));
    r.querySelectorAll("[data-m]").forEach((b) =>
      b.addEventListener("click", () =>
        this._hass.callService("climate", "set_hvac_mode", { entity_id: c.entity, hvac_mode: b.dataset.m }),
      ),
    );
  }
}
