/* ───────────────────────── pebble-sky-card (Himmel) ─────────────────────────
 * Große, bewegte Wetterkarte für Fernseher und große Bildschirme: Himmel nach Wetter und Tageszeit
 * (Sterne, Wolken, Regen, Schnee, Hagel, Nebel, Wind, Gewitter), Sonnen- bzw. Mondbogen mit Auf- und Untergang,
 * große Temperatur und eine Stundenkurve mit Regenbalken. Hell- und Dunkelmodus.
 * Die bewegte Szene wird nur neu aufgebaut, wenn sich das Wetterbild ändert; Texte und Kurve aktualisieren sich
 * getrennt davon, damit Animationen nicht springen.
 */
texte({
  "sky.sun_entity": ["Sun entity (for the arc)", "Sonnen-Entität (für den Bogen)"],
  "sky.hours": ["Hours in the forecast (6–24)", "Stunden in der Vorschau (6–24)"],
  "sky.show_arc": ["Show sun/moon arc", "Sonnen- bzw. Mondbogen zeigen"],
  "sky.show_forecast": ["Show hourly curve", "Stundenkurve zeigen"],
  "sky.show_details": ["Show wind and humidity", "Wind und Luftfeuchte zeigen"],
  "sky.animations": ["Animations", "Animationen"],
  "sky.appearance": ["Appearance", "Erscheinung"],
  "sky.appearance.auto": ["Like Home Assistant (light/dark mode)", "Wie Home Assistant (Hell-/Dunkelmodus)"],
  "sky.appearance.sun": ["By the sun (dark from sunset to sunrise)", "Nach Sonnenstand (dunkel von Sonnenunter- bis -aufgang)"],
  "sky.appearance.dark": ["Always dark", "Immer dunkel"],
  "sky.appearance.light": ["Always light", "Immer hell"],
  "sky.now": ["now", "jetzt"],
  "sky.temperature": ["Temperature", "Temperatur"],
  "sky.rain_per_hour": ["Precipitation per hour", "Niederschlag je Stunde"],
  "sky.rain_until": ["Rain until {hour}", "Regen bis {hour}"],
  "sky.snow_from": ["Snow from {hour}", "Schnee ab {hour}"],
  "sky.snow_until": ["Snow until {hour}", "Schnee bis {hour}"],
  "sky.frost": ["Frost", "Frost"],
  "sky.gusts": ["Strong wind", "starker Wind"],
  "sky.wind": ["Wind {v} km/h", "Wind {v} km/h"],
  "sky.humidity": ["Humidity {v} %", "Luftfeuchte {v} %"],
  "sky.feels": ["Feels like {v}°", "gefühlt {v}°"],
});

/** Wetterzustand → Bildart. */
const HIMMEL_ART = {
  sunny: "klar",
  "clear-night": "klar",
  partlycloudy: "teils",
  cloudy: "wolkig",
  fog: "nebel",
  rainy: "regen",
  pouring: "starkregen",
  snowy: "schnee",
  "snowy-rainy": "schneeregen",
  hail: "hagel",
  lightning: "gewitter",
  "lightning-rainy": "gewitterregen",
  windy: "wind",
  "windy-variant": "wind",
  exceptional: "sturm",
};
/** Himmelsfarbe je Gruppe: [dunkel-tag, dunkel-nacht, hell-tag, hell-nacht], jeweils oben → unten. */
const HIMMEL_FARBE = {
  klar: [
    ["#0f4fa8", "#3b8ad9", "#e9a967"],
    ["#070b22", "#161c4d", "#34265a"],
    ["#5fa8ec", "#9fd0f5", "#ffe2b0"],
    ["#22306e", "#3c4a8f", "#6a5d9b"],
  ],
  teils: [
    ["#1c5aa0", "#5a8fc7", "#c9a983"],
    ["#0b0f26", "#1b2146", "#2d2a4f"],
    ["#7aaee0", "#b4d3ef", "#ead9bf"],
    ["#2c3670", "#4a5590", "#6f6a96"],
  ],
  grau: [
    ["#26303e", "#44505f", "#5b6575"],
    ["#0d1016", "#1a1f2a", "#262c38"],
    ["#9aa6b4", "#c0c8d2", "#d9dee4"],
    ["#4a5263", "#646d7e", "#7d8696"],
  ],
  sturm: [
    ["#161a22", "#2c323e", "#434855"],
    ["#07080c", "#12151d", "#1c202b"],
    ["#6c7684", "#8f98a5", "#aab1bb"],
    ["#353b47", "#4e5562", "#666d7a"],
  ],
};
const himmelGruppe = (art) =>
  art === "klar" || art === "wind"
    ? "klar"
    : art === "teils"
      ? "teils"
      : ["gewitter", "gewitterregen", "hagel", "sturm", "starkregen"].includes(art)
        ? "sturm"
        : "grau";

/** Kleiner fester Zufall, damit die Szene bei gleichem Wetter gleich aussieht. */
function zufall(saat) {
  let s = saat >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/** Mondphase 0..1 (0 Neumond, 0,5 Vollmond). */
function mondphase(d = new Date()) {
  const tage = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  return (((tage % 29.530588) + 29.530588) % 29.530588) / 29.530588;
}

const HIMMEL_CSS = `
  :host { container-type: inline-size; }
  .himmel { position: relative; overflow: hidden; padding: 0; min-height: 300px; color: var(--hk-text); background: linear-gradient(180deg, var(--hk-a) 0%, var(--hk-b) 58%, var(--hk-c) 100%); transition: background 1.5s; isolation: isolate; }
  .szene { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
  .info { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 10px; padding: 18px 22px 16px; }
  .titel { font-size: 13px; font-weight: 600; opacity: .8; }
  .bogen { position: relative; }
  .bogen svg { display: block; width: 100%; height: auto; overflow: visible; }
  /* Auf-/Untergangszeiten: gut lesbar auch vor Wolken (größer, kräftig, weicher Schatten). */
  .zeiten { display: flex; justify-content: space-between; font-size: 15px; font-weight: 600; letter-spacing: .02em; margin-top: -4px; text-shadow: 0 1px 8px var(--hk-schatten); }
  .info { text-shadow: 0 1px 10px var(--hk-schatten); }
  .jetzt { display: flex; align-items: flex-end; gap: 14px; }
  .temp { font-size: clamp(54px, 19cqi, 132px); font-weight: 200; line-height: .85; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
  .zustand { font-size: clamp(16px, 4.6cqi, 26px); font-weight: 500; }
  .hinweis { font-size: clamp(12px, 3cqi, 16px); opacity: .9; margin-top: 2px; }
  .details { font-size: 12px; opacity: .75; margin-top: 3px; }
  .kurve svg { display: block; width: 100%; height: auto; overflow: visible; }
  .legende { display: flex; gap: 16px; font-size: 11px; opacity: .75; }
  .legende i { display: inline-block; width: 12px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: 5px; }
  .legende i.r { height: 8px; width: 6px; }
  /* Szene */
  .stern { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; animation: hk-funkeln 3.2s ease-in-out infinite; }
  /* Wolke: drei weiche Ballen aus radialen Verläufen, leicht verwischt – keine harten Kreiskanten. */
  .wolke { position: absolute; height: 36px; animation: hk-ziehen linear infinite; filter: blur(3px);
    background:
      radial-gradient(closest-side at 28% 62%, var(--hk-wolke) 0%, var(--hk-wolke) 35%, transparent 100%),
      radial-gradient(closest-side at 52% 42%, var(--hk-wolke) 0%, var(--hk-wolke) 40%, transparent 100%),
      radial-gradient(closest-side at 74% 60%, var(--hk-wolke) 0%, var(--hk-wolke) 30%, transparent 100%),
      radial-gradient(closest-side at 50% 72%, var(--hk-wolke) 0%, transparent 100%); }
  .tropfen { position: absolute; top: -16px; width: 1.6px; height: 14px; border-radius: 1px; background: linear-gradient(transparent, var(--hk-regen)); animation: hk-fallen .85s linear infinite; }
  .flocke { position: absolute; top: -10px; width: 6px; height: 6px; border-radius: 50%; background: var(--hk-schnee); animation: hk-rieseln 7s linear infinite; }
  .korn { position: absolute; top: -10px; width: 4px; height: 4px; border-radius: 50%; background: var(--hk-schnee); animation: hk-fallen .55s linear infinite; }
  .nebel { position: absolute; left: -20%; width: 140%; height: 26%; background: linear-gradient(90deg, transparent, var(--hk-nebel), transparent); filter: blur(10px); animation: hk-wabern 22s ease-in-out infinite alternate; }
  .boe { position: absolute; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, var(--hk-wind), transparent); animation: hk-wehen 2.6s linear infinite; }
  /* Kein Vollbild-Blitz (OLED-Helligkeit, Strom): nur ein weicher Schein um den Einschlag, dunkel noch schwächer. */
  .blitz { position: absolute; inset: 0; opacity: 0; animation: hk-blitz 15s linear infinite;
    background: radial-gradient(circle at var(--bx, 50%) var(--by, 20%), rgba(255,246,200,var(--hk-schein, .22)) 0, transparent 38%); }
  .blitz-zacke { position: absolute; width: 60px; height: 140px; transform-origin: 50% 0; opacity: 0; animation: hk-blitz 15s linear infinite; }
  .koerper .glut { animation: hk-glut 5s ease-in-out infinite; }
  @keyframes hk-funkeln { 0%, 100% { opacity: .15; } 50% { opacity: 1; } }
  @keyframes hk-ziehen { from { transform: translateX(-30cqi); } to { transform: translateX(130cqi); } }
  @keyframes hk-fallen { to { transform: translate(-18px, 640px); } }
  @keyframes hk-rieseln { 0% { transform: translate(0, 0); } 25% { transform: translate(14px, 160px); } 50% { transform: translate(-8px, 320px); } 75% { transform: translate(12px, 480px); } 100% { transform: translate(0, 640px); } }
  @keyframes hk-wabern { from { transform: translateX(-10%); } to { transform: translateX(10%); } }
  @keyframes hk-wehen { from { transform: translateX(-40cqi); opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } to { transform: translateX(140cqi); opacity: 0; } }
  @keyframes hk-blitz { 0%, 96%, 97.2%, 98.4%, 100% { opacity: 0; } 96.6% { opacity: .9; } 97.8% { opacity: .6; } }
  @keyframes hk-glut { 0%, 100% { opacity: .55; } 50% { opacity: .9; } }
  .still * { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { .szene * { animation: none !important; } }
`;

class PebbleHimmelKarte extends PebbleWetterKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "weather" } } },
        { name: "title", selector: { text: {} } },
        { name: "sun_entity", selector: { entity: { domain: "sun" } } },
        { name: "hours", selector: { number: { min: 6, max: 24, mode: "box" } } },
        {
          name: "appearance",
          selector: {
            select: {
              mode: "dropdown",
              options: ["auto", "sun", "dark", "light"].map((value) => ({ value, label: tr("sky.appearance." + value) })),
            },
          },
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "show_arc", selector: { boolean: {} } },
            { name: "show_forecast", selector: { boolean: {} } },
            { name: "show_details", selector: { boolean: {} } },
            { name: "animations", selector: { boolean: {} } },
          ],
        },
      ],
      computeLabel: label({
        sun_entity: tr("sky.sun_entity"),
        hours: tr("sky.hours"),
        show_arc: tr("sky.show_arc"),
        show_forecast: tr("sky.show_forecast"),
        show_details: tr("sky.show_details"),
        animations: tr("sky.animations"),
        appearance: tr("sky.appearance"),
      }),
    };
  }
  /** Helle oder dunkle Variante. Fernseher-Browser melden oft „hell“, obwohl das Dashboard dunkel ist: dafür „sun“ oder „dark“. */
  _hell(nacht) {
    const a = this.config.appearance;
    return a === "light" ? true : a === "dark" ? false : a === "sun" ? !nacht : !this.dunkel;
  }
  static getStubConfig(hass) {
    return {
      entity: Object.keys(hass.states).find((e) => e.startsWith("weather.")),
      hours: 12,
      show_arc: true,
      show_forecast: true,
      animations: true,
    };
  }
  static get datenSchluessel() {
    return [...super.datenSchluessel, "sun_entity"];
  }
  getGridOptions() {
    return { columns: 12, rows: "auto", min_rows: 4 };
  }
  _entitaeten() {
    return [this.config.entity, this.config.sun_entity || "sun.sun"];
  }
  _verbinden() {
    super._verbinden();
    this._uhr = setInterval(() => this._aktualisieren(), 60000);
  }
  _trennen() {
    super._trennen();
    clearInterval(this._uhr);
  }
  _css() {
    return HIMMEL_CSS;
  }
  // Gerüst bleibt gleich; Szene und Inhalt füllt _aktualisieren() getrennt.
  _html() {
    return `<div class="karte himmel" id="k"><div class="szene"></div><div class="info"></div></div>`;
  }
  _zeichne() {
    super._zeichne();
    this._aktualisieren();
  }
  _binde() {
    this._szeneSchl = null;
    this._infoAlt = null;
  }

  /* ── Zustand ── */
  _lage() {
    const h = this._hass,
      c = this.config,
      w = h?.states[c.entity];
    const sonne = h?.states[c.sun_entity || "sun.sun"];
    const zustand = w?.state || "cloudy";
    const nacht = sonne ? sonne.state === "below_horizon" : zustand === "clear-night";
    const art = HIMMEL_ART[zustand] || "wolkig";
    return { w, sonne, zustand, nacht, art, gruppe: himmelGruppe(art), hell: this._hell(nacht) };
  }

  _aktualisieren() {
    const wurzel = this.shadowRoot?.querySelector(".himmel");
    if (!wurzel || !this._hass || !this.config) return;
    const l = this._lage();
    // Farben
    const f = HIMMEL_FARBE[l.gruppe][(l.hell ? 2 : 0) + (l.nacht ? 1 : 0)];
    const dunkleSchrift = l.hell && !l.nacht;
    const stil = {
      "--hk-a": f[0],
      "--hk-b": f[1],
      "--hk-c": f[2],
      "--hk-text": dunkleSchrift ? "#1C1C1E" : "#F5F5F7",
      "--hk-wolke": ["regen", "starkregen", "gewitter", "gewitterregen", "hagel", "sturm"].includes(l.art)
        ? l.hell
          ? "rgba(90,98,112,.55)"
          : "rgba(10,12,18,.45)"
        : l.hell && !l.nacht
          ? "rgba(255,255,255,.55)"
          : l.hell
            ? "rgba(255,255,255,.18)"
            : "rgba(255,255,255,.11)",
      "--hk-regen": l.hell && !l.nacht ? "#2a62b8" : "#9fc6ff",
      "--hk-schnee": l.hell && !l.nacht ? "#ffffff" : "rgba(255,255,255,.9)",
      "--hk-nebel": l.hell ? "rgba(255,255,255,.55)" : "rgba(200,210,225,.18)",
      "--hk-wind": l.hell && !l.nacht ? "rgba(40,60,90,.35)" : "rgba(255,255,255,.35)",
      "--hk-linie": dunkleSchrift ? "#D06A00" : "#FFB340",
      "--hk-schatten": dunkleSchrift ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.5)",
      "--hk-schein": l.hell && !l.nacht ? ".35" : ".18",
      "--hk-balken": dunkleSchrift ? "#1F6FD1" : "#64A8FF",
    };
    for (const [k, v] of Object.entries(stil)) wurzel.style.setProperty(k, v);
    // Szene nur bei neuem Wetterbild
    const animiert = this.config.animations !== false;
    const schl = `${l.art}|${l.nacht}|${l.hell}|${animiert}`;
    const szene = wurzel.querySelector(".szene");
    if (schl !== this._szeneSchl) {
      this._szeneSchl = schl;
      szene.className = "szene" + (animiert ? "" : " still");
      szene.innerHTML = this._szene(l);
      // Blitz bei jedem Durchlauf an neuer Stelle, Größe und Richtung (kein Einbrennen auf OLED).
      const zacke = szene.querySelector(".blitz-zacke"),
        schein = szene.querySelector(".blitz");
      if (zacke) {
        const versetzen = () => {
          const g = 0.7 + Math.random() * 0.6;
          // Immer vom oberen Kartenrand aus (Drehpunkt oben); variiert werden nur Ort, Länge, Spiegelung und leichte Neigung.
          const x = 4 + Math.random() * 82;
          zacke.style.left = x.toFixed(1) + "%";
          zacke.style.top = "-6px";
          schein?.style.setProperty("--bx", (x + 3).toFixed(1) + "%");
          schein?.style.setProperty("--by", "8%");
          // Abstand zum nächsten Blitz 10–20 s (gesetzt zu Beginn eines Durchlaufs, daher ohne Sprung).
          const dauer = (10 + Math.random() * 10).toFixed(1) + "s";
          zacke.style.animationDuration = dauer;
          if (schein) schein.style.animationDuration = dauer;
          zacke.style.transform = `scale(${(Math.random() < 0.5 ? -1 : 1) * g}, ${g}) rotate(${(Math.random() * 14 - 7).toFixed(0)}deg)`;
        };
        versetzen();
        zacke.addEventListener("animationiteration", versetzen);
      }
    }
    // Inhalt
    const info = this._info(l);
    if (info !== this._infoAlt) {
      this._infoAlt = info;
      wurzel.querySelector(".info").innerHTML = svgFarben(info);
    }
  }

  /* ── bewegte Szene ── */
  _szene(l) {
    const z = zufall(l.art.length * 97 + (l.nacht ? 7 : 3));
    const teile = [];
    const pos = (x, y) => `left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%`;
    const verz = (max) => `animation-delay:${(-z() * max).toFixed(2)}s`;
    // Sterne: nachts bei klarem oder teils bewölktem Himmel
    if (l.nacht && ["klar", "teils", "wind"].includes(l.art)) {
      const n = l.art === "teils" ? 26 : 48;
      for (let i = 0; i < n; i++)
        teile.push(`<i class="stern" style="${pos(z(), z() * 0.55)};${verz(3.2)};${z() > 0.8 ? "width:3px;height:3px" : ""}"></i>`);
    }
    // Nebel
    if (l.art === "nebel")
      for (let i = 0; i < 4; i++)
        teile.push(`<i class="nebel" style="top:${18 + i * 20}%;animation-duration:${18 + i * 6}s;${verz(20)}"></i>`);
    // Wolken
    const wolken =
      {
        teils: 3,
        wolkig: 6,
        nebel: 2,
        regen: 5,
        starkregen: 6,
        schnee: 5,
        schneeregen: 5,
        hagel: 6,
        gewitter: 6,
        gewitterregen: 6,
        sturm: 7,
        wind: 2,
      }[l.art] || 0;
    for (let i = 0; i < wolken; i++) {
      const b = 90 + z() * 150,
        dauer = (l.art === "sturm" || l.art === "wind" ? 26 : 60) + z() * 50;
      teile.push(
        `<i class="wolke" style="top:${(-10 + z() * 24).toFixed(1)}%;left:0;width:${b.toFixed(0)}px;height:${(b * 0.55).toFixed(0)}px;animation-duration:${dauer.toFixed(0)}s;${verz(dauer)};opacity:${(0.6 + z() * 0.4).toFixed(2)}"></i>`,
      );
    }
    // Niederschlag
    const regen = { regen: 46, starkregen: 110, schneeregen: 28, gewitterregen: 80, sturm: 60 }[l.art] || 0;
    for (let i = 0; i < regen; i++)
      teile.push(
        `<i class="tropfen" style="left:${(z() * 105).toFixed(1)}%;animation-duration:${(0.6 + z() * 0.45).toFixed(2)}s;${verz(1)};opacity:${(0.45 + z() * 0.5).toFixed(2)}"></i>`,
      );
    const schnee = { schnee: 60, schneeregen: 26 }[l.art] || 0;
    for (let i = 0; i < schnee; i++) {
      const g = 3 + z() * 5;
      teile.push(
        `<i class="flocke" style="left:${(z() * 100).toFixed(1)}%;width:${g.toFixed(1)}px;height:${g.toFixed(1)}px;animation-duration:${(6 + z() * 6).toFixed(1)}s;${verz(10)};opacity:${(0.5 + z() * 0.5).toFixed(2)}"></i>`,
      );
    }
    if (l.art === "hagel")
      for (let i = 0; i < 50; i++)
        teile.push(
          `<i class="korn" style="left:${(z() * 105).toFixed(1)}%;animation-duration:${(0.45 + z() * 0.25).toFixed(2)}s;${verz(1)}"></i>`,
        );
    // Wind
    if (["wind", "sturm"].includes(l.art))
      for (let i = 0; i < 9; i++)
        teile.push(
          `<i class="boe" style="top:${(15 + z() * 70).toFixed(1)}%;left:0;width:${(80 + z() * 160).toFixed(0)}px;animation-duration:${(1.8 + z() * 1.6).toFixed(2)}s;${verz(3)}"></i>`,
        );
    // Gewitter
    if (["gewitter", "gewitterregen", "sturm"].includes(l.art)) {
      const x = 20 + z() * 55;
      teile.push(
        `<i class="blitz"></i><svg class="blitz-zacke" style="left:${x.toFixed(0)}%;top:4%" viewBox="0 0 60 140"><path d="M34 0 L12 70 L28 70 L18 140 L50 52 L33 52 L46 0 Z" fill="#fff6c8"/></svg>`,
      );
    }
    return teile.join("");
  }

  /* ── Texte, Bogen, Kurve ── */
  _info(l) {
    const c = this.config,
      w = l.w;
    if (!w) return `<div class="titel">${esc(tr("weather.need_entity"))}</div>`;
    const a = w.attributes || {};
    const einheit = a.temperature_unit || "°C";
    const temp = alsZahl(a.temperature);
    const teile = [];
    if (c.title) teile.push(`<div class="titel">${esc(c.title)}</div>`);
    if (c.show_arc !== false && l.sonne) teile.push(this._bogen(l));
    // Vorhersage
    const n = Math.min(24, Math.max(6, Number(c.hours) || 12));
    const f = (this._vorhersage || []).filter((x) => new Date(x.datetime).getTime() > Date.now() - 3600e3).slice(0, n);
    // Hinweise aus der Vorhersage
    const hinweise = [];
    const nass = (x) => (x.precipitation || 0) > 0.1 || (x.precipitation_probability || 0) >= 60;
    const schneeig = (x) => /snow/.test(x.condition || "");
    if (f.length) {
      if (nass(f[0]) || ["regen", "starkregen", "gewitterregen", "schneeregen"].includes(l.art)) {
        const trocken = f.find((x) => !nass(x));
        if (trocken)
          hinweise.push(
            tr(["schnee", "schneeregen"].includes(l.art) ? "sky.snow_until" : "sky.rain_until", { hour: fmtStunde(trocken.datetime) }),
          );
      } else {
        const erst = f.find(nass);
        if (erst) hinweise.push(tr(schneeig(erst) ? "sky.snow_from" : "weather.rain_from", { hour: fmtStunde(erst.datetime) }));
      }
      if (Math.min(...f.map((x) => x.temperature ?? 99)) <= 0) hinweise.push(tr("sky.frost"));
      if (Math.max(...f.map((x) => x.wind_gust_speed ?? x.wind_speed ?? 0)) >= 50) hinweise.push(tr("sky.gusts"));
    }
    const details = [];
    if (c.show_details) {
      if (a.apparent_temperature != null) details.push(tr("sky.feels", { v: Math.round(a.apparent_temperature) }));
      if (a.wind_speed != null) details.push(tr("sky.wind", { v: Math.round(a.wind_speed) }));
      if (a.humidity != null) details.push(tr("sky.humidity", { v: Math.round(a.humidity) }));
    }
    teile.push(
      `<div class="jetzt"><div class="temp">${isNaN(temp) ? "–" : Math.round(temp)}°</div><div style="padding-bottom:6px"><div class="zustand">${esc(wetterText(l.zustand))}</div>${hinweise.length ? `<div class="hinweis">${esc(hinweise.join(" · "))}</div>` : ""}${details.length ? `<div class="details">${esc(details.join(" · "))}</div>` : ""}</div></div>`,
    );
    if (c.show_forecast !== false && f.length > 1) teile.push(this._kurve(f, einheit));
    return teile.join("");
  }

  _bogen(l) {
    const a = l.sonne.attributes || {};
    const auf = Date.parse(a.next_rising),
      unter = Date.parse(a.next_setting);
    if (isNaN(auf) || isNaN(unter)) return "";
    const jetzt = Date.now();
    // Tag: vom letzten Aufgang zum nächsten Untergang; Nacht: vom letzten Untergang zum nächsten Aufgang.
    const start = l.nacht ? unter - 864e5 : auf - 864e5,
      ende = l.nacht ? auf : unter;
    const t = Math.max(0, Math.min(1, (jetzt - start) / (ende - start || 1)));
    const P0 = [40, 150],
      P1 = [500, -70],
      P2 = [960, 150];
    const x = (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t ** 2 * P2[0];
    const y = (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t ** 2 * P2[1];
    const verdeckt = [
      "wolkig",
      "regen",
      "starkregen",
      "schnee",
      "schneeregen",
      "hagel",
      "gewitter",
      "gewitterregen",
      "sturm",
      "nebel",
    ].includes(l.art);
    const deck = verdeckt ? 0.35 : 1;
    let koerper;
    if (!l.nacht) {
      koerper = `<g class="koerper" opacity="${deck}"><circle class="glut" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="90" fill="url(#hk-glut)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="36" fill="url(#hk-sonne)"/></g>`;
    } else {
      const p = mondphase(),
        k = (1 - Math.cos(2 * Math.PI * p)) / 2,
        r = 30;
      const versatz = (p < 0.5 ? -1 : 1) * 2 * r * k;
      koerper = `<g class="koerper" opacity="${deck}"><mask id="hk-maske"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#fff"/><circle cx="${(x + versatz).toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="${r}" fill="#000"/></mask><circle class="glut" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="72" fill="url(#hk-mondglut)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#EDEAE0" mask="url(#hk-maske)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="#EDEAE0" stroke-opacity=".18"/></g>`;
    }
    const zeit = (ms) => esc(fmtUhrzeit(ms, this._hass));
    const links = l.nacht ? `↓ ${zeit(unter - 864e5)}` : `↑ ${zeit(auf - 864e5)}`;
    const rechts = l.nacht ? `↑ ${zeit(auf)}` : `↓ ${zeit(unter)}`;
    return `<div class="bogen"><svg viewBox="0 -80 1000 240" preserveAspectRatio="xMidYMid meet"><defs>
      <radialGradient id="hk-sonne"><stop offset="0" stop-color="#fff7d6"/><stop offset=".6" stop-color="#ffcf4a"/><stop offset="1" stop-color="#ff9f0a"/></radialGradient>
      <radialGradient id="hk-glut"><stop offset="0" stop-color="#ffc24a" stop-opacity=".7"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
      <radialGradient id="hk-mondglut"><stop offset="0" stop-color="#edeae0" stop-opacity=".35"/><stop offset="1" stop-color="#edeae0" stop-opacity="0"/></radialGradient></defs>
      <path d="M40,150 Q500,-70 960,150" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2" stroke-dasharray="6 9"/>
      <line x1="20" y1="150" x2="980" y2="150" stroke="currentColor" stroke-opacity=".18" stroke-width="2"/>
      ${koerper}</svg><div class="zeiten"><span>${links}</span><span>${rechts}</span></div></div>`;
  }

  _kurve(f, einheit) {
    const B = 1000,
      OBEN = 22,
      KURVE = 70,
      BALKEN_O = 104,
      BALKEN_U = 150,
      n = f.length;
    const xs = f.map((_, i) => 14 + (i * (B - 28)) / (n - 1));
    const temps = f.map((x) => alsZahl(x.temperature));
    const [tmin, tmax] = minMax(temps.filter((v) => !isNaN(v)));
    const spanne = tmax - tmin || 1;
    const ys = temps.map((v) => OBEN + KURVE - ((v - tmin) / spanne) * (KURVE - 14));
    const pkt = xs.map((x, i) => [x, ys[i]]);
    const pfad = glattePfad(pkt);
    const maxR = Math.max(1, ...f.map((x) => x.precipitation || 0));
    const bw = Math.min(46, (B - 28) / n - 10);
    const balken = f
      .map((x, i) => {
        const r = x.precipitation || 0,
          w = x.precipitation_probability;
        const h = r > 0 ? Math.max(6, (r / maxR) * (BALKEN_U - BALKEN_O)) : w >= 60 ? 4 : 0;
        return h
          ? `<rect x="${(xs[i] - bw / 2).toFixed(1)}" y="${(BALKEN_U - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="var(--hk-balken)" opacity="${r > 0 ? 0.85 : 0.35}"/>`
          : "";
      })
      .join("");
    const iMin = temps.indexOf(tmin),
      iMax = temps.indexOf(tmax);
    const beschr = (i, oben) =>
      `<text x="${xs[i].toFixed(1)}" y="${(ys[i] + (oben ? -14 : 26)).toFixed(1)}" text-anchor="middle" font-size="22" font-weight="600" fill="currentColor">${Math.round(temps[i])}°</text>`;
    const schritt = n > 12 ? 4 : 3;
    const stunden = f
      .map((x, i) =>
        i % schritt === 0 && i > 0
          ? `<text x="${xs[i].toFixed(1)}" y="184" text-anchor="middle" font-size="20" fill="currentColor" fill-opacity=".75">${esc(fmtStunde(x.datetime))}</text>`
          : "",
      )
      .join("");
    return `<div class="kurve"><svg viewBox="0 0 ${B} 192"><defs><linearGradient id="hk-flaeche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--hk-linie)" stop-opacity=".45"/><stop offset="1" stop-color="var(--hk-linie)" stop-opacity="0"/></linearGradient></defs>
      ${balken}
      <path d="${pfad} L${xs[n - 1].toFixed(1)},${BALKEN_U} L${xs[0].toFixed(1)},${BALKEN_U} Z" fill="url(#hk-flaeche)" opacity=".6"/>
      <path d="${pfad}" fill="none" stroke="var(--hk-linie)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${xs[0].toFixed(1)}" cy="${ys[0].toFixed(1)}" r="9" fill="var(--hk-linie)"><animate attributeName="r" values="7;12;7" dur="2.4s" repeatCount="indefinite"/></circle>
      <text x="${xs[0].toFixed(1)}" y="184" font-size="20" fill="currentColor" font-weight="600">${esc(tr("sky.now"))}</text>
      ${iMax !== 0 ? beschr(iMax, true) : ""}${iMin !== iMax && iMin !== 0 ? beschr(iMin, false) : ""}
      ${stunden}</svg>
      <div class="legende"><span><i style="background:var(--hk-linie)"></i>${esc(tr("sky.temperature"))}</span><span><i class="r" style="background:var(--hk-balken)"></i>${esc(tr("sky.rain_per_hour"))}</span></div></div>`;
  }
}
