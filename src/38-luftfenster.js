/* ───────────────────────── pebble-air-window-card ─────────────────────────
 * Luftfenster: ein runder Blick in den Raum, der die Luft sichtbar macht.
 * CO₂ legt Dunst über das Bild (stärkster Effekt), Feinstaub schwebt als Teilchen,
 * hohe Feuchte beschlägt das Glas (niedrige zeigt feine Trockenrisse), die Temperatur färbt das Licht
 * von kühl-blau über klar bis warm-bernstein. In der Mitte der Index 0–100, der Rand trägt die Ampelfarbe.
 * Darunter die Werte, CO₂ groß zuerst. Fehlt ein Sensor, entfällt nur sein Effekt.
 * Grenzen je Wert: Zahl oder Entität (input_number), Voreinstellung nach Geräteklasse (WF_ARTEN).
 * Animation läuft nur, solange die Karte sichtbar ist, gedrosselt auf ~20 Bilder/s; „Bewegung reduzieren“ = Standbild.
 */
// [Geräteklasse, Konfigurationsschlüssel, Textschlüssel des Namens]
const LF_WERTE = [
  ["carbon_dioxide", "co2", "airwindow.co2"],
  ["temperature", "temperature", "airwindow.temperature"],
  ["humidity", "humidity", "airwindow.humidity"],
  ["pm25", "pm25", "airwindow.pm25"],
];

texte({
  "airwindow.co2": ["CO₂", "CO₂"],
  "airwindow.temperature": ["Temperature", "Temperatur"],
  "airwindow.humidity": ["Humidity", "Luftfeuchte"],
  "airwindow.pm25": ["PM2.5", "Feinstaub"],
  "airwindow.pm25_title": ["Particulate matter PM2.5", "Feinstaub PM2,5"],
  "airwindow.label.name": ["Name (e.g. room)", "Name (z. B. Raum)"],
  "airwindow.label.entity": ["Sensor", "Sensor"],
  "airwindow.label.min": ["Green from", "Grün ab"],
  "airwindow.label.max": ["Green up to", "Grün bis"],
  "airwindow.label.tolerance": ["Yellow ±", "Gelb ±"],
  "airwindow.label.air_quality": ["Device air quality (optional)", "Luftqualität des Geräts (optional)"],
  "airwindow.label.adjust_action": ["Action for “Adjust” (empty = no button)", "Aktion für „Anpassen“ (leer = kein Knopf)"],
  "airwindow.helper.limit": ["Number or entity; empty = matching the sensor", "Zahl oder Entität; leer = passend zum Sensor"],
  "airwindow.error.no_sensor": [
    "Please select at least one sensor (CO₂, temperature, humidity or particulate matter)",
    "Bitte mindestens einen Sensor wählen (CO₂, Temperatur, Feuchte oder Feinstaub)",
  ],
  // Urteil je Messwert und Zone (-2 … 2); CO₂ und Feinstaub kennen kein „zu niedrig“.
  "airwindow.zone.temperature.-2": ["too cold", "zu kalt"],
  "airwindow.zone.temperature.-1": ["a bit cool", "etwas kühl"],
  "airwindow.zone.temperature.1": ["a bit warm", "etwas warm"],
  "airwindow.zone.temperature.2": ["too warm", "zu warm"],
  "airwindow.zone.humidity.-2": ["too dry", "zu trocken"],
  "airwindow.zone.humidity.-1": ["a bit dry", "etwas trocken"],
  "airwindow.zone.humidity.1": ["a bit humid", "etwas feucht"],
  "airwindow.zone.humidity.2": ["too humid", "zu feucht"],
  "airwindow.zone.co2.1": ["a bit stuffy", "etwas stickig"],
  "airwindow.zone.co2.2": ["too stuffy", "zu stickig"],
  "airwindow.zone.pm25.1": ["a bit dusty", "etwas staubig"],
  "airwindow.zone.pm25.2": ["too dusty", "zu staubig"],
  "airwindow.and": [" and ", " und "],
  "airwindow.no_values": ["No readings", "Keine Messwerte"],
  "airwindow.no_values_tip": ["The sensors aren’t reporting any values right now.", "Die Sensoren liefern gerade keine Werte."],
  "airwindow.fresh": ["Clear, fresh air", "Klare, frische Luft"],
  "airwindow.pleasant": ["Comfortable", "Angenehm"],
  "airwindow.all_good": ["Everything is in the green.", "Alles im grünen Bereich."],
  "airwindow.tip.mold": ["Risk of mold – air the room and heat a little", "Schimmelgefahr – lüften und etwas heizen"],
  "airwindow.tip.ventilate_now": ["air the room now", "jetzt lüften"],
  "airwindow.tip.ventilate_soon": ["air the room soon", "bald lüften"],
  "airwindow.tip.ventilate_short": ["air the room briefly", "kurz lüften"],
  "airwindow.tip.purifier": ["keep windows closed, air purifier on", "Fenster eher zu, Luftreiniger an"],
  "airwindow.tip.heat_down": ["turn the heating down", "Heizung runter"],
  "airwindow.tip.heat_up": ["turn the heating up a little", "Heizung etwas hoch"],
  "airwindow.tip.very_dry": ["the air is very dry", "die Luft ist sehr trocken"],
  "airwindow.sensor_badge": ["Sensor: {state}", "Sensor: {state}"],
  "airwindow.adjust": ["Adjust", "Anpassen"],
  "airwindow.aria": ["Air window, air score {index} out of 100", "Luftfenster, Luftgüte {index} von 100"],
  "airwindow.unknown": ["unknown", "unbekannt"],
  "airwindow.air_quality": ["Air score", "Luftgüte"],
});
/** Luftqualität des Geräts (good, fair …) als [Text, Farbe]; WF_QUALITAET liefert den Text schon übersetzt. */
const lfQualitaet = (zustand) => WF_QUALITAET[zustand] || [zustand, "grau"];

class PebbleLuftfensterKarte extends PebbleKarte {
  static get datenSchluessel() {
    return [...super.datenSchluessel, "co2", "temperature", "humidity", "pm25", "air_quality"];
  }
  static getConfigForm() {
    const wert = (k, titel) => ({
      type: "expandable",
      name: k,
      title: titel,
      expanded: false,
      schema: [
        { name: "entity", selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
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
        wert("co2", tr("airwindow.co2")),
        wert("temperature", tr("airwindow.temperature")),
        wert("humidity", tr("airwindow.humidity")),
        wert("pm25", tr("airwindow.pm25_title")),
        { name: "air_quality", selector: { entity: { domain: ["sensor", "air_quality"] } } },
        { name: "adjust_action", selector: { ui_action: {} } },
      ],
      computeLabel: label(
        Object.fromEntries(
          ["name", "entity", "min", "max", "tolerance", "air_quality", "adjust_action"].map((k) => [k, tr("airwindow.label." + k)]),
        ),
      ),
      computeHelper: (s) => (["min", "max", "tolerance"].includes(s.name) ? tr("airwindow.helper.limit") : undefined),
    };
  }
  static getStubConfig(hass) {
    const finde = (dc) => Object.keys(hass.states).find((e) => e.startsWith("sensor.") && hass.states[e].attributes.device_class === dc);
    const c = {};
    for (const [dc, k] of LF_WERTE) {
      const id = finde(dc);
      if (id) c[k] = id;
    }
    return c;
  }
  _pruefe(c) {
    if (!LF_WERTE.some(([, k]) => this._roh(c, k).entity)) throw new Error(tr("airwindow.error.no_sensor"));
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  getCardSize() {
    return 7;
  }
  _roh(c, k) {
    const v = c?.[k];
    return typeof v === "string" ? { entity: v } : { ...(v || {}) };
  }
  _istId(v) {
    return typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim());
  }
  _entitaeten() {
    const ids = [];
    for (const [, k] of LF_WERTE) {
      const r = this._roh(this.config, k);
      ids.push(
        r.entity,
        ...["min", "max", "tolerance"]
          .map((f) => r[f])
          .filter((v) => this._istId(v))
          .map((v) => v.trim()),
      );
    }
    if (this.config.air_quality) ids.push(this.config.air_quality);
    return ids.filter(Boolean);
  }
  /** Ein Messwert mit Grenzen, Zone und Punkten (0–100). */
  _wert(dc, k, name) {
    const r = this._roh(this.config, k);
    if (!r.entity || !this._hass.states[r.entity]) return null;
    const st = this._hass.states[r.entity],
      art = WF_ARTEN[dc] || WF_ALLGEMEIN;
    const zahlOder = (v, std) => {
      const n = this._istId(v) ? alsZahl(this._hass.states[v.trim()]?.state) : alsZahl(typeof v === "string" ? v.replace(",", ".") : v);
      return isNaN(n) ? std : n;
    };
    const A = {
      k,
      dc,
      entity: r.entity,
      name,
      low: art.low,
      high: art.high,
      lowSoft: art.lowSoft || art.low,
      decimals: art.decimals,
      min: zahlOder(r.min, art.min),
      max: zahlOder(r.max, art.max),
      tol: Math.max(0, zahlOder(r.tolerance, art.tolerance)),
      unit: st.attributes.unit_of_measurement || "",
      wert: istVerfuegbar(st) ? alsZahl(st.state) : NaN,
      nurOben: WF_NUR_OBEN.includes(dc),
    };
    if (isNaN(A.wert)) {
      A.zone = null;
      A.punkte = null;
      return A;
    }
    let z = A.wert < A.min - A.tol ? -2 : A.wert < A.min ? -1 : A.wert <= A.max ? 0 : A.wert <= A.max + A.tol ? 1 : 2;
    if (A.nurOben && z < 0) z = 0;
    A.zone = z;
    const t = A.tol || Math.max((A.max - A.min) * 0.25, 1),
      lo = A.nurOben ? -Infinity : A.min;
    const ab = A.wert < lo ? lo - A.wert : A.wert > A.max ? A.wert - A.max : 0;
    A.punkte = ab === 0 ? 100 : ab <= t ? 100 - 50 * (ab / t) : Math.max(0, 50 - 50 * ((ab - t) / t));
    return A;
  }
  _werte() {
    return LF_WERTE.map(([dc, k, n]) => this._wert(dc, k, tr(n))).filter(Boolean);
  }
  /** Gesamturteil: Index (schlechtester Wert 60 %, Mittel 40 %), Schwere, Urteil, Tipp. */
  _urteil(W) {
    const g = W.filter((A) => A.punkte !== null),
      by = Object.fromEntries(W.map((A) => [A.k, A]));
    if (!g.length) return { index: null, schwere: -1, urteil: tr("airwindow.no_values"), tipp: tr("airwindow.no_values_tip") };
    const minP = Math.min(...g.map((A) => A.punkte)),
      mittel = g.reduce((s, A) => s + A.punkte, 0) / g.length;
    const schwere = Math.max(...g.map((A) => Math.abs(A.zone)));
    // Eigene Textschlüssel je Messwert und Zone (statt „zu “ + Randwort), damit jede Sprache ganze Wendungen hat.
    const wort = (A) => (A.zone ? tr(`airwindow.zone.${A.k}.${A.zone}`) : "");
    const rang = { co2: 0, temperature: 1, humidity: 2, pm25: 3 };
    const teile = g
      .filter((A) => A.zone)
      .sort((a, b) => Math.abs(b.zone) - Math.abs(a.zone) || rang[a.k] - rang[b.k])
      .slice(0, 2)
      .map(wort);
    const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const T = by.temperature,
      H = by.humidity,
      C = by.co2,
      P = by.pm25,
      tipp = [];
    if (T?.zone <= -1 && H?.zone >= 1) tipp.push(tr("airwindow.tip.mold"));
    else {
      if (C?.zone >= 1) tipp.push(tr(C.zone === 2 ? "airwindow.tip.ventilate_now" : "airwindow.tip.ventilate_soon"));
      else if (H?.zone >= 1) tipp.push(tr("airwindow.tip.ventilate_short"));
      if (P?.zone >= 1) tipp.push(tr("airwindow.tip.purifier"));
      if (T?.zone === 2) tipp.push(tr("airwindow.tip.heat_down"));
      if (T?.zone === -2) tipp.push(tr("airwindow.tip.heat_up"));
      if (H?.zone === -2) tipp.push(tr("airwindow.tip.very_dry"));
    }
    return {
      index: Math.round(0.6 * minP + 0.4 * mittel),
      schwere,
      urteil: teile.length ? gross(teile.join(tr("airwindow.and"))) : C && C.wert < 800 ? tr("airwindow.fresh") : tr("airwindow.pleasant"),
      tipp: tipp.length ? gross(tipp.join(", ")) + "." : tr("airwindow.all_good"),
    };
  }
  _css() {
    return `
      :host { container-type: inline-size; }
      .k { padding: 18px 18px 14px; display: flex; flex-direction: column; }
      .raum { font-size: 13px; color: var(--pb-text2); font-weight: 500; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .marke { font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
      .urteil { font-size: 26px; font-weight: 600; letter-spacing: -0.3px; margin-top: 2px; line-height: 1.15; }
      .satz { font-size: 14px; color: var(--pb-text2); margin-top: 3px; line-height: 1.35; }
      .bild { position: relative; width: min(100%, 340px); aspect-ratio: 1; margin: 14px auto 6px; cursor: pointer; }
      canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
      .werte { display: grid; grid-template-columns: minmax(0,1.5fr) repeat(3, minmax(0,1fr)); gap: 6px; margin-top: 10px; }
      .w { background: var(--pb-flaeche); border-radius: 14px; padding: 7px 8px; text-align: center; cursor: pointer; min-width: 0; }
      .w small { display: block; font-size: 12px; color: var(--pb-text3); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .w b { font-variant-numeric: tabular-nums; font-size: 15px; white-space: nowrap; }
      .w.co2 b { font-size: 20px; }
      .w em { font-style: normal; font-size: 11.5px; color: var(--pb-text2); margin-left: 2px; }
      .punkt { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 5px; vertical-align: 2px; }
      .anp { display: flex; align-items: center; justify-content: center; gap: 5px; margin-top: 8px; padding: 8px; border-radius: 14px; font-size: 13px; font-weight: 600; color: var(--pb-text2); background: var(--pb-flaeche); cursor: pointer; }
      .anp ha-icon { --mdc-icon-size: 18px; }
      @container (max-width: 380px) { .werte { grid-template-columns: 1fr 1fr; } .urteil { font-size: 22px; } }
    `;
  }
  _html() {
    const c = this.config,
      d = this.dunkel,
      W = this._werte(),
      U = this._urteil(W);
    this._stand = { W, U };
    const stufe = (z) => (z === null ? "grau" : z === 0 ? "gruen" : Math.abs(z) === 1 ? "orange" : "rot");
    const gesamt = U.schwere < 0 ? "grau" : stufe(U.schwere);
    let marke = "";
    const aq = c.air_quality && this._hass.states[c.air_quality];
    if (istVerfuegbar(aq)) {
      const [txt, f] = lfQualitaet(aq.state);
      marke = `<span class="marke" style="background:${bg(f, d)};color:${tx(f, d)}">${esc(tr("airwindow.sensor_badge", { state: txt }))}</span>`;
    }
    const werte = W.map(
      (A) =>
        `<div class="w${A.k === "co2" ? " co2" : ""}" data-e="${esc(A.entity)}" role="button" tabindex="0"><small>${esc(A.name)}</small><b><i class="punkt" style="background:${fg(stufe(A.zone), d)}"></i>${zahl(A.wert, A.decimals)}</b><em>${esc(A.unit)}</em></div>`,
    ).join("");
    const anp =
      c.adjust_action?.action && c.adjust_action.action !== "none"
        ? `<div class="anp" id="anp" role="button" tabindex="0"><ha-icon icon="mdi:tune-variant"></ha-icon>${esc(tr("airwindow.adjust"))}</div>`
        : "";
    return `<div class="karte k">
      <div class="raum">${c.name ? esc(c.name) : ""}${marke}</div>
      <div class="urteil" style="color:${tx(gesamt, d)}">${esc(U.urteil)}</div>
      <div class="satz">${esc(U.tipp)}</div>
      <div class="bild" id="bild" role="img" aria-label="${esc(tr("airwindow.aria", { index: U.index ?? tr("airwindow.unknown") }))}"><canvas id="cv"></canvas></div>
      <div class="werte">${werte}</div>${anp}</div>`;
  }
  _binde() {
    const s = this.shadowRoot,
      c = this.config;
    s.querySelectorAll(".w[data-e]").forEach((el) => tippen(el, () => mehrInfo(this, el.dataset.e)));
    const hatAnp = c.adjust_action?.action && c.adjust_action.action !== "none";
    tippen(s.getElementById("bild"), () =>
      hatAnp ? aktion(this, this._hass, c.adjust_action) : mehrInfo(this, this._stand?.W[0]?.entity),
    );
    const a = s.getElementById("anp");
    if (a) tippen(a, () => aktion(this, this._hass, c.adjust_action));
    this._male(performance.now());
    this._schleife();
  }
  /* ── Animation ── */
  _verbinden() {
    if (!this._teilchen) {
      let saat = 7;
      const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
      this._teilchen = Array.from({ length: 150 }, () => ({
        x: zufall(),
        y: zufall(),
        r: 0.6 + zufall() * 1.6,
        v: 0.2 + zufall() * 0.8,
        ph: zufall() * 6.28,
      }));
      this._tropfen = Array.from({ length: 70 }, () => ({
        a: zufall() * 6.28,
        d: 0.62 + zufall() * 0.36,
        r: 1.2 + zufall() * 3.2,
        s: zufall(),
      }));
    }
    this._ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._sichtbar = true;
    this._io?.disconnect();
    if (!this._wach) {
      this._wach = () => this._schleife();
      document.addEventListener("visibilitychange", this._wach);
    }
    if ("IntersectionObserver" in window) {
      this._io = new IntersectionObserver((e) => {
        this._sichtbar = e[0]?.isIntersecting;
        if (this._sichtbar) this._schleife();
      });
      this._io.observe(this);
    }
    this._schleife();
  }
  _trennen() {
    cancelAnimationFrame(this._raf);
    this._raf = null;
    this._io?.disconnect();
    this._io = null;
    if (this._wach) {
      document.removeEventListener("visibilitychange", this._wach);
      this._wach = null;
    }
  }
  _schleife() {
    if (this._raf || this._ruhig) return;
    let zuletzt = 0;
    const lauf = (t) => {
      this._raf = null;
      if (!this.isConnected || !this._sichtbar || document.hidden) return; // pausiert; IntersectionObserver weckt wieder
      if (t - zuletzt > 50) {
        zuletzt = t;
        this._male(t);
      }
      this._raf = requestAnimationFrame(lauf);
    };
    this._raf = requestAnimationFrame(lauf);
  }
  _male(zeit) {
    const cv = this.shadowRoot?.getElementById("cv");
    if (!cv || !this._stand) return;
    const S = cv.clientWidth;
    if (!S) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr);
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    const { W, U } = this._stand,
      by = Object.fromEntries(W.map((A) => [A.k, A])),
      d = this.dunkel;
    const T = by.temperature?.wert,
      H = by.humidity?.wert,
      C = by.co2?.wert,
      P = by.pm25?.wert;
    const R = S / 2 - 6,
      cx = S / 2,
      cy = S / 2,
      tt = this._ruhig ? 0 : zeit / 1000;
    const mix = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
    // Licht aus der Temperatur, relativ zum Wohlfühlbereich des Sensors
    const KALT = [120, 170, 255],
      GUT = [190, 225, 235],
      WARM = [255, 176, 100];
    let licht = GUT;
    if (!isNaN(T)) {
      const A = by.temperature,
        span = Math.max(A.tol * 2, 2);
      licht =
        T < A.min ? mix(KALT, GUT, Math.max(0, 1 - (A.min - T) / span)) : T > A.max ? mix(GUT, WARM, Math.min(1, (T - A.max) / span)) : GUT;
    }
    const hell = d ? 0.55 : 1;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, 6.283);
    g.clip();
    const grad = g.createRadialGradient(cx, cy * 0.7, R * 0.1, cx, cy, R);
    grad.addColorStop(
      0,
      `rgb(${mix(licht, [255, 255, 255], 0.55)
        .map((x) => x * hell)
        .join(",")})`,
    );
    grad.addColorStop(1, `rgb(${licht.map((x) => x * hell * 0.85).join(",")})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    // Horizont als ruhiger Bezug, den der Dunst verdeckt
    g.fillStyle = d ? "rgba(10,20,25,.55)" : "rgba(40,90,80,.28)";
    g.beginPath();
    g.moveTo(0, S * 0.72);
    for (let x = 0; x <= S; x += 8) g.lineTo(x, S * 0.72 - Math.sin((x / S) * 5 + 1) * S * 0.05 - Math.sin((x / S) * 11) * S * 0.015);
    g.lineTo(S, S);
    g.lineTo(0, S);
    g.fill();
    // Feinstaub: schwebende Teilchen (Anzahl nach Grenze skaliert)
    if (!isNaN(P)) {
      const A = by.pm25,
        n = Math.min(150, Math.round((P / Math.max(A.max, 1)) * 40));
      g.fillStyle = d ? "rgba(220,210,190,.7)" : "rgba(90,70,50,.55)";
      for (let i = 0; i < n; i++) {
        const q = this._teilchen[i],
          x = ((q.x + Math.sin(tt * 0.2 * q.v + q.ph) * 0.03 + tt * 0.004 * q.v) % 1) * S,
          y = ((((q.y - tt * 0.006 * q.v) % 1) + 1) % 1) * S;
        g.beginPath();
        g.arc(x, y, q.r, 0, 6.283);
        g.fill();
      }
    }
    // CO₂: Dunst von unten, atmet langsam (ab 65 % der Grenze sichtbar)
    if (!isNaN(C)) {
      const A = by.co2,
        start = A.max * 0.65,
        voll = A.max + A.tol * 2;
      const dunst = Math.max(0, Math.min(0.82, ((C - start) / (voll - start)) * 0.82)),
        at = this._ruhig ? 0 : Math.sin(tt * 0.9) * 0.04;
      if (dunst > 0) {
        const dg = g.createLinearGradient(0, S, 0, 0),
          dc = d ? "120,120,128" : "235,235,232";
        dg.addColorStop(0, `rgba(${dc},${Math.min(0.95, dunst + 0.15 + at)})`);
        dg.addColorStop(0.55, `rgba(${dc},${Math.max(0, dunst * 0.85 + at)})`);
        dg.addColorStop(1, `rgba(${dc},${dunst * 0.45})`);
        g.fillStyle = dg;
        g.fillRect(0, 0, S, S);
      }
    }
    // Feuchte: Beschlag und Tropfen (über der Grenze), feine Trockenrisse (darunter)
    if (!isNaN(H)) {
      const A = by.humidity;
      if (H > A.max - 2) {
        const st = Math.min(1, (H - (A.max - 2)) / (A.tol * 3 || 15)),
          vg = g.createRadialGradient(cx, cy, R * 0.45, cx, cy, R);
        vg.addColorStop(0, "rgba(255,255,255,0)");
        vg.addColorStop(1, `rgba(255,255,255,${0.55 * st})`);
        g.fillStyle = vg;
        g.fillRect(0, 0, S, S);
        g.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * st})`;
        for (const q of this._tropfen)
          if (q.s < st) {
            g.beginPath();
            g.arc(cx + Math.cos(q.a) * q.d * R, cy + Math.sin(q.a) * q.d * R, (q.r * S) / 330, 0, 6.283);
            g.fill();
          }
      }
      if (H < A.min) {
        const st = Math.min(1, (A.min - H) / (A.tol * 3 || 15));
        g.strokeStyle = `rgba(${d ? "255,230,200" : "150,100,50"},${0.4 * st})`;
        g.lineWidth = 1;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283 + 0.3;
          let x = cx + Math.cos(a) * R,
            y = cy + Math.sin(a) * R;
          g.beginPath();
          g.moveTo(x, y);
          for (let j = 0; j < 4; j++) {
            const w = a + (j % 2 ? 0.5 : -0.5);
            x -= Math.cos(w) * R * 0.07;
            y -= Math.sin(w) * R * 0.07;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      }
    }
    g.restore();
    // Rand in Ampelfarbe, Index in der Mitte
    const stufe = U.schwere < 0 ? "grau" : U.schwere === 0 ? "gruen" : U.schwere === 1 ? "orange" : "rot";
    // Canvas versteht kein var(): Theme-Farben einmal je Theme/Modus auflösen.
    if (this._farben?.themes !== this._hass?.themes || this._farben?.d !== d) {
      const w = (n) => this._cssWert(n);
      this._farben = {
        themes: this._hass?.themes,
        d,
        text: w("text"),
        text2: w("text2"),
        karte: w("karte-voll"),
        ...Object.fromEntries(PALETTE.map((f) => [f, w(`c-${f}`)])),
      };
    }
    const F = this._farben;
    g.lineWidth = 5;
    g.strokeStyle = F[stufe];
    g.beginPath();
    g.arc(cx, cy, R + 1, 0, 6.283);
    g.stroke();
    g.globalAlpha = d ? 0.72 : 0.8;
    g.fillStyle = F.karte;
    g.beginPath();
    g.arc(cx, cy * 0.9, R * 0.26, 0, 6.283);
    g.fill();
    g.globalAlpha = 1;
    g.textAlign = "center";
    g.fillStyle = F.text;
    g.font = `600 ${Math.round(R * 0.22)}px -apple-system, system-ui, sans-serif`;
    g.fillText(U.index ?? "–", cx, cy * 0.9 + R * 0.075);
    g.fillStyle = F.text2;
    g.font = `500 ${Math.max(10, Math.round(R * 0.07))}px -apple-system, system-ui, sans-serif`;
    g.fillText(tr("airwindow.air_quality"), cx, cy * 0.9 + R * 0.17);
  }
}
