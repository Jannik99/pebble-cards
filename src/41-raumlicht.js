/* ───────────────────────── pebble-room-light-card ─────────────────────────
 * Ein Raum, ein großer Regler: links eine Lichtsäule (dimmt alle eingeschalteten dimmbaren Lampen des Raums,
 * bei „alles aus“ schaltet Ziehen alle dimmbaren ein), rechts die Lampen als leuchtende Kugeln.
 * Kugel tippen = Lampe umschalten, halten = HA-Details (Helligkeit, Farbe).
 */
texte({
  "roomlight.label.names": ["Short lamp names (optional)", "Kurze Lampennamen (optional)"],
  "roomlight.label.name": ["Room name (removed from the lamp names)", "Raumname (wird aus den Lampennamen entfernt)"],
  "roomlight.label.height": ["Column height", "Höhe der Säule"],
  "roomlight.error.none": ["Please select lights", "Bitte Lampen wählen"],
  "roomlight.unavailable": ["unavailable", "nicht verfügbar"],
  "roomlight.on": ["on", "an"],
  "roomlight.off": ["off", "aus"],
  "roomlight.aria": ["Brightness of the whole room", "Helligkeit im ganzen Raum"],
  "roomlight.whole_room": ["whole room", "ganzer Raum"],
});

class PebbleRaumlichtKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "lights", required: true, selector: { entity: { domain: ["light", "switch"], multiple: true } } },
        { name: "names", selector: namenListe() },
        { name: "name", selector: { text: {} } },
        { name: "height", selector: { number: { min: 200, max: 480, step: 10, mode: "box", unit_of_measurement: "px" } } },
      ],
      computeLabel: label({ names: tr("roomlight.label.names"), name: tr("roomlight.label.name"), height: tr("roomlight.label.height") }),
    };
  }
  static getStubConfig(hass) {
    return {
      lights: Object.keys(hass.states)
        .filter((e) => e.startsWith("light."))
        .slice(0, 4),
    };
  }
  _pruefe(c) {
    if (!Array.isArray(c.lights) || !c.lights.length) throw new Error(tr("roomlight.error.none"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  _entitaeten() {
    return this._lichter();
  }
  /** Einträge dürfen IDs oder { entity, name } sein. */
  _lichter() {
    return (this.config.lights || []).map((l) => (typeof l === "object" ? l?.entity : l)).filter(Boolean);
  }
  _dimmbar(st) {
    if (!st || !st.entity_id.startsWith("light.")) return false;
    const modi = st.attributes?.supported_color_modes || [];
    return modi.some((m) => m !== "onoff");
  }
  _wert() {
    // Nach dem Loslassen den Zielwert halten, bis die Lampen nachgezogen haben (sonst springt die Säule durch Zwischenwerte).
    if (this._halte && Date.now() < this._halte.bis) return this._halte.v;
    const h = this._hass,
      an = this._lichter()
        .map((id) => h.states[id])
        .filter((st) => istAn(st));
    if (!an.length) return 0;
    const werte = an.map((st) => (this._dimmbar(st) && st.attributes?.brightness ? (st.attributes.brightness / 255) * 100 : 100));
    return Math.round(werte.reduce((a, b) => a + b, 0) / werte.length);
  }
  _kurz(id) {
    const eigen = lampenName(this.config, id);
    if (eigen) return eigen;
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
    return (
      BEDIEN_CSS +
      `
      .buehne { display: flex; gap: 16px; align-items: stretch; }
      .schieber.saeule { touch-action: none; }
      .saeule { width: 132px; flex: none; height: var(--hoehe, 300px); border-radius: 40px; box-shadow: var(--pb-schatten); background: var(--pb-flaeche); }
      .saeule .fuell { border-radius: 0; height: 100% !important; transform-origin: 50% 100%; transform: scaleY(var(--anteil, 0)); transition: transform 0.25s ease-out; will-change: transform; }
      .saeule .inhalt { justify-content: flex-end !important; align-items: center !important; padding: 0 0 22px !important; gap: 0 !important; }
      .saeule .inhalt > :first-child { margin-bottom: 0 !important; }
      .saeule .sw { font-size: 30px !important; font-weight: 700 !important; letter-spacing: -0.5px; }
      .saeule .sn { font-size: 12px !important; font-weight: 600; opacity: 0.75; }
      .saeule .griff { position: absolute; left: 50%; top: 14px; width: 36px; height: 5px; margin-left: -18px; border-radius: 3px; background: var(--pb-text3); opacity: 0.5; }
      .saeule.hell .inhalt { color: var(--pb-akzent-auf); }
      .lampen { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 4px; }
      .lmp { display: flex; align-items: center; gap: 12px; min-height: 52px; width: 100%; text-align: left; border-radius: 26px; }
      .orb { width: 46px; height: 46px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--pb-flaeche); color: var(--pb-text3); transition: background 0.2s, box-shadow 0.2s; }
      .orb ha-state-icon { --mdc-icon-size: 21px; }
      .lmp.an .orb { color: var(--pb-auf-farbe); background: var(--pb-akzent); }
      .ln { display: block; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .lp { display: block; font-size: 12px; color: var(--pb-text2); }
      .lmp.an .lp { color: var(--pb-akzent-text); }
      .txt { min-width: 0; }
    `
    );
  }
  _html() {
    const c = this.config,
      h = this._hass,
      v = this._wert();
    const lampen = this._lichter()
      .map((id, i) => {
        const st = h.states[id],
          a = istAn(st),
          ok = istVerfuegbar(st);
        const hell = !ok
          ? tr("roomlight.unavailable")
          : a
            ? st.attributes?.brightness
              ? prozent(Math.round((st.attributes.brightness / 255) * 100))
              : tr("roomlight.on")
            : tr("roomlight.off");
        return `<button class="lmp ${a ? "an" : ""} ${ok ? "" : "nv"}" data-l="${i}" aria-pressed="${a}"><span class="orb"><ha-state-icon data-sid="${esc(id)}"></ha-state-icon></span><span class="txt"><span class="ln">${esc(this._kurz(id))}</span><span class="lp">${esc(hell)}</span></span></button>`;
      })
      .join("");
    const hoehe = Math.max(200, Math.min(480, Number(c.height) || 300));
    return `<div class="buehne" style="--hoehe:${hoehe}px"><div class="schieber senkrecht saeule ${v >= 25 ? "hell" : ""}" id="s" style="--anteil:${v / 100}" aria-label="${esc(tr("roomlight.aria"))}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><div class="fuell" style="height:${v}%"></div><span class="griff"></span><div class="inhalt"><span class="sw">${prozent(v)}</span><span class="sn">${esc(tr("roomlight.whole_room"))}</span></div></div><div class="lampen">${lampen}</div></div>`;
  }
  _binde() {
    const r = this.shadowRoot,
      lichter = this._lichter();
    schieberBinden(
      this,
      r.getElementById("s"),
      true,
      (v) => {
        const h = this._hass;
        this._halte = { v, bis: Date.now() + 4000 };
        clearTimeout(this._halteT);
        this._halteT = setTimeout(() => {
          this._html_alt = null;
          this._zeichne();
        }, 4100);
        if (v <= 0) return h.callService("homeassistant", "turn_off", { entity_id: lichter });
        const dimmbar = lichter.filter((id) => this._dimmbar(h.states[id]));
        const anDimmbar = dimmbar.filter((id) => istAn(h.states[id]));
        const ziel = anDimmbar.length ? anDimmbar : dimmbar;
        if (ziel.length) h.callService("light", "turn_on", { entity_id: ziel, brightness_pct: v });
        else h.callService("homeassistant", "turn_on", { entity_id: lichter });
      },
      undefined,
      { relativ: true },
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
}
