/* ───────────────────────── Weitere Basiskarten: Entitäten, Rollo, Personen, Navigation ───────────────────────── */

texte({
  "entities.label.short_names": ["Short names (omit device name)", "Kurze Namen (Gerätename weglassen)"],
  "entities.default_title": ["Sensors", "Sensoren"],
  "entities.error.none": ["Please select at least one entity", "Bitte mindestens eine Entität wählen"],
  "cover.error.none": ["Please select a cover", "Bitte ein Rollo wählen"],
  "cover.open": ["Open", "Öffnen"],
  "cover.stop": ["Stop", "Stopp"],
  "cover.close": ["Close", "Schließen"],
  "cover.position": ["Position", "Position"],
  "people.label.entities": ["People", "Personen"],
  "people.error.none": ["Please select at least one person", "Bitte mindestens eine Person wählen"],
  "nav.page": ["Page", "Seite"],
  "nav.label.items": ["Items", "Einträge"],
  "nav.label.fixed_bottom": [
    "Pin to bottom (phone: bar sticks to the bottom edge)",
    "Unten festhalten (Handy: Leiste klebt am unteren Rand)",
  ],
  "nav.default_name": ["Home", "Start"],
  "nav.error.none": ["Please add at least one item with a page", "Bitte mindestens einen Eintrag mit Seite angeben"],
});

/* pebble-entities-card – Zeilen mit Symbol, Name und Zustand für beliebige Entitäten */
class PebbleEntitaetenKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entities", required: true, selector: { entity: { multiple: true } } },
        { name: "short_names", selector: { boolean: {} } },
      ],
      computeLabel: label({ short_names: tr("entities.label.short_names") }),
    };
  }
  static getStubConfig(hass) {
    return {
      title: tr("entities.default_title"),
      entities: Object.keys(hass.states)
        .filter((e) => e.startsWith("sensor."))
        .slice(0, 4),
    };
  }
  _pruefe(c) {
    if (!entitaetsListe(c.entities).length) throw new Error(tr("entities.error.none"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities);
  }
  _anzeigeName(id) {
    const voll = name(this._hass, id);
    if (!this.config.short_names) return voll;
    const g = geraetName(this._hass, id);
    return g && g !== voll && voll.startsWith(g) ? voll.slice(g.length).trim() || voll : voll;
  }
  _css() {
    return `
      .k { padding: 4px 16px; }
      .z { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid var(--pb-linie); }
      .z:first-child { border-top: 0; }
      .z ha-icon, .z ha-state-icon { --mdc-icon-size: 20px; color: var(--pb-text2); width: 24px; justify-content: center; }
      .n { flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .w { font-size: 15px; font-weight: 600; color: var(--pb-text2); font-variant-numeric: tabular-nums; white-space: nowrap; }
    `;
  }
  _html() {
    const h = this._hass,
      c = this.config;
    const z = entitaetsListe(c.entities)
      .map((r, i) => {
        const id = r.entity,
          st = h.states[id];
        return `<div class="z ${istVerfuegbar(st) ? "" : "nv"}" data-i="${i}">${symbol(id, r.icon)}<span class="n">${esc(r.name || this._anzeigeName(id))}</span><span class="w">${esc(st ? zustandText(h, st) : "–")}</span></div>`;
      })
      .join("");
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="karte k">${z}</div>`;
  }
  _binde() {
    this.shadowRoot
      .querySelectorAll("[data-i]")
      .forEach((el) => tippen(el, () => mehrInfo(this, entitaetsIds(this.config.entities)[+el.dataset.i])));
  }
}

/* pebble-cover-card – Rollo/Markise/Garagentor: Auf, Stopp, Zu und Position */
class PebbleRolloKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "cover" } } },
        { name: "name", selector: { text: {} } },
      ],
      computeLabel: label(),
    };
  }
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((e) => e.startsWith("cover.")) || "" };
  }
  _pruefe(c) {
    if (!c.entity) throw new Error(tr("cover.error.none"));
  }
  getGridOptions() {
    return { columns: 6, rows: "auto" };
  }
  _entitaeten() {
    return [this.config.entity];
  }
  _css() {
    return (
      BEDIEN_CSS +
      `
      .k { padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
      .oben { display: flex; align-items: center; gap: 10px; }
      .oben ha-state-icon, .oben ha-icon { --mdc-icon-size: 22px; color: var(--pb-text2); }
      .n { flex: 1; font-size: 15px; font-weight: 600; }
      .s { font-size: 13px; color: var(--pb-text2); }
      .knoepfe { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; padding: 4px; border-radius: var(--pb-r-m); background: var(--pb-flaeche); }
      .knoepfe button { height: 40px; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
      .knoepfe button:active { background: var(--pb-karte); }
      .knoepfe ha-icon { --mdc-icon-size: 22px; }
      .schieber { height: 44px; border-radius: 14px; }
      :host { --pb-fuell: color-mix(in srgb, var(--pb-c-grau) 32%, transparent); }
    `
    );
  }
  _html() {
    const c = this.config,
      st = this._hass.states[c.entity],
      a = st?.attributes || {};
    const ok = istVerfuegbar(st),
      sf = a.supported_features ?? 0;
    const posZahl = Number(a.current_position),
      pos = isFinite(posZahl) ? Math.round(posZahl) : null;
    const kannPos = sf & 4 && pos != null;
    const knopf = (id, txt, icon) => `<button id="${id}" aria-label="${esc(tr(txt))}"><ha-icon icon="${icon}"></ha-icon></button>`;
    const knoepfe = [
      sf & 1 ? knopf("auf", "cover.open", "mdi:arrow-up") : "",
      sf & 8 ? knopf("stopp", "cover.stop", "mdi:stop") : "",
      sf & 2 ? knopf("zu", "cover.close", "mdi:arrow-down") : "",
    ].filter(Boolean);
    return `<div class="karte k ${ok ? "" : "nv"}">
      <div class="oben">${symbol(c.entity)}<span class="n">${esc(c.name || name(this._hass, c.entity))}</span><span class="s">${esc(st ? zustandText(this._hass, st) : "–")}${kannPos ? ` · ${prozent(pos)}` : ""}</span></div>
      ${ok && knoepfe.length ? `<div class="knoepfe" style="grid-template-columns: repeat(${knoepfe.length}, minmax(0, 1fr))">${knoepfe.join("")}</div>` : ""}
      ${ok && kannPos ? `<div class="schieber" id="pos" aria-label="${esc(tr("cover.position"))}" aria-valuenow="${pos}"><div class="fuell" style="width:${pos}%"></div><div class="inhalt"><span class="sn">${esc(tr("cover.position"))}</span><span class="sw">${prozent(pos)}</span></div></div>` : ""}
    </div>`;
  }
  _binde() {
    const id = this.config.entity,
      r = this.shadowRoot,
      s = this._hass;
    const dienst = (d) => () => s.callService("cover", d, { entity_id: id });
    [
      ["auf", "open_cover"],
      ["stopp", "stop_cover"],
      ["zu", "close_cover"],
    ].forEach(([k, d]) => {
      const el = r.getElementById(k);
      if (el) tippen(el, dienst(d));
    });
    const p = r.getElementById("pos");
    if (p) schieberBinden(this, p, false, (v) => s.callService("cover", "set_cover_position", { entity_id: id, position: v }));
    const o = r.querySelector(".oben");
    if (o) tippen(o, () => mehrInfo(this, id));
  }
}

/* pebble-people-card – Personen mit Bild und Ort */
class PebblePersonenKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entities", required: true, selector: { entity: { domain: ["person", "device_tracker"], multiple: true } } },
      ],
      computeLabel: label({ entities: tr("people.label.entities") }),
    };
  }
  static getStubConfig(hass) {
    return { entities: Object.keys(hass.states).filter((e) => e.startsWith("person.")) };
  }
  _pruefe(c) {
    if (!entitaetsListe(c.entities).length) throw new Error(tr("people.error.none"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return entitaetsIds(this.config.entities);
  }
  _css() {
    return `
      .reihe { display: flex; flex-wrap: wrap; gap: 18px; padding: 14px 16px; }
      .p { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px; }
      .bild { position: relative; width: 56px; height: 56px; border-radius: 50%; background: var(--pb-flaeche) center/cover no-repeat; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 600; color: var(--pb-text2); }
      .punkt { position: absolute; right: -1px; bottom: -1px; width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid var(--pb-karte-voll); background: var(--pb-text3); }
      .daheim .punkt { background: var(--pb-gruen); }
      .n { font-size: 13px; font-weight: 600; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
      .o { font-size: 11px; color: var(--pb-text2); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    `;
  }
  _html() {
    const h = this._hass,
      c = this.config;
    const p = entitaetsListe(c.entities)
      .map((r, i) => {
        const id = r.entity,
          st = h.states[id],
          a = st?.attributes || {};
        const n = r.name || name(h, id),
          daheim = st?.state === "home";
        const bild = sichereUrl(a.entity_picture);
        const initialen = n
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();
        return `<div class="p ${daheim ? "daheim" : ""} ${istVerfuegbar(st) ? "" : "nv"}" data-i="${i}"><div class="bild" ${bild ? `style="background-image:${esc(cssUrl(bild))}"` : ""}>${bild ? "" : esc(initialen)}<span class="punkt"></span></div><div class="n">${esc(n.split(" ")[0])}</div><div class="o">${esc(st ? zustandText(h, st) : "–")}</div></div>`;
      })
      .join("");
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="karte reihe">${p}</div>`;
  }
  _binde() {
    this.shadowRoot
      .querySelectorAll("[data-i]")
      .forEach((el) => tippen(el, () => mehrInfo(this, entitaetsIds(this.config.entities)[+el.dataset.i])));
  }
}

/* pebble-navigation-card – Leiste mit Seiten-Knöpfen (z. B. fürs Wand-iPad), aktive Seite hervorgehoben */
class PebbleNavigationKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        {
          name: "items",
          required: true,
          selector: objektListe(
            {
              name: { label: tr("label.name"), selector: { text: {} } },
              icon: { label: tr("label.icon"), selector: { icon: {} } },
              path: { label: tr("nav.page"), required: true, selector: { navigation: {} } },
            },
            "name",
            "path",
          ),
        },
        { name: "fixed_bottom", selector: { boolean: {} } },
      ],
      computeLabel: label({ items: tr("nav.label.items"), fixed_bottom: tr("nav.label.fixed_bottom") }),
    };
  }
  static getStubConfig() {
    return { items: [{ name: tr("nav.default_name"), icon: "mdi:home-outline", path: "/lovelace/0" }] };
  }
  _pruefe(c) {
    if (!Array.isArray(c.items) || !c.items.some((i) => i && typeof i === "object")) throw new Error(tr("nav.error.none"));
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  _verbinden() {
    this._ort = () => {
      this._html_alt = null;
      this._zeichne();
    };
    window.addEventListener("location-changed", this._ort);
    window.addEventListener("popstate", this._ort);
  }
  _trennen() {
    window.removeEventListener("location-changed", this._ort);
    window.removeEventListener("popstate", this._ort);
  }
  _css() {
    return `
      .leiste { display: flex; gap: 4px; padding: 5px; border-radius: 22px; width: fit-content; max-width: 100%; margin: 0 auto; overflow-x: auto; scrollbar-width: none; }
      .leiste::-webkit-scrollbar { display: none; }
      .e { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 17px; font-size: 14px; font-weight: 600; color: var(--pb-text2); white-space: nowrap; }
      .e ha-icon { --mdc-icon-size: 20px; }
      .e.aktiv { background: var(--pb-akzent-flaeche); color: var(--pb-akzent-text); }
      .e.aktiv ha-icon { color: var(--pb-akzent); }
      :host([fest]) { height: 84px; }
      :host([fest]) .leiste { position: fixed; z-index: 6; left: 50%; transform: translateX(-50%); bottom: calc(12px + env(safe-area-inset-bottom, 0px)); width: min(560px, calc(100vw - 24px)); height: 68px; border-radius: 34px; padding: 6px; gap: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); background: var(--pb-nav, var(--pb-karte)); backdrop-filter: blur(30px) saturate(180%); -webkit-backdrop-filter: blur(30px) saturate(180%); }
      :host([fest]) { --pb-nav: color-mix(in srgb, var(--pb-karte-voll) 82%, transparent); }
      :host([fest]) .e { flex-direction: column; justify-content: center; gap: 2px; height: 56px; border-radius: 28px; padding: 0 6px; font-size: 11px; }
      :host([fest]) .e ha-icon { --mdc-icon-size: 22px; }
    `;
  }
  _html() {
    const norm = (p) =>
      String(p || "")
        .split("?")[0]
        .replace(/\/+$/, "");
    this.toggleAttribute("fest", !!this.config.fixed_bottom);
    const pfad = norm(location.pathname);
    const e = this.config.items
      .map((it, i) => {
        if (!it || typeof it !== "object") return "";
        const aktiv = pfad === norm(it.path);
        return `<button class="e ${aktiv ? "aktiv" : ""}" data-i="${i}" ${aktiv ? 'aria-current="page"' : ""}>${it.icon ? `<ha-icon icon="${esc(it.icon)}"></ha-icon>` : ""}${esc(it.name || "")}</button>`;
      })
      .join("");
    return `<nav class="karte leiste ha-scrollbar">${e}</nav>`;
  }
  _binde() {
    this.shadowRoot.querySelectorAll("[data-i]").forEach((el) =>
      tippen(el, () => {
        const p = this.config.items[+el.dataset.i]?.path;
        if (p) aktion(this, this._hass, { action: "navigate", navigation_path: p });
      }),
    );
  }
}
