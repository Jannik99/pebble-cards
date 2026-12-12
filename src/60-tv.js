/* ───────────────────────── TV-Modus: Steuerkreuz-Navigation, Nachtmodus, Hintergrund ─────────────────────────
 * pebble-tv-card ist im Dashboard unsichtbar (nur im Bearbeiten-Modus als Kasten zu sehen). Solange die Ansicht mit
 * dieser Karte offen ist, schaltet sie auf dem Fernseher den TV-Modus ein:
 *   • Pfeiltasten springen von Element zu Element (räumliche Navigation durch alle Shadow-DOMs); die Auswahl zeigt
 *     der Fokusrahmen des Elements (:focus-visible, Breite über --pebble-focus-width). OK löst aus, Zurück schließt
 *     Dialoge bzw. springt zur ersten Ansicht.
 *   • Pixelverschiebung gegen Einbrennen (OLED): die Ansicht wandert alle drei Minuten um wenige Pixel.
 *   • ←/→ am Rand wechselt die Ansicht (optional), Vergrößerung (zoom) und ausgeblendete Kopf-/Seitenleiste für Abstand.
 *   • Nachtmodus: im gewählten Zeitraum schwarzer Bildschirm mit gedimmter Uhr; jede Taste weckt für zwei Minuten.
 *   • Bewegter Hintergrund: zwei langsam wandernde Farbflächen, Farben nach Tageszeit.
 * Wirkt nur auf TV-Geräten (webOS, Tizen, Android TV …) oder überall, je nach Einstellung.
 * Adresse ?tv=1 erzwingt den TV-Modus in diesem Tab, ?tv=0 schaltet ihn ab (gilt bis zum Schließen des Tabs).
 * Tasten: Pfeile 37–40, OK 13, Zurück 461 (webOS) bzw. 10009 (Tizen); am Rechner Escape als Zurück.
 * Rote Taste (403) in der Pebble-TV-App: zurück zu deren Einstellungen. Ebenso OK, wenn die App-Kachel erneut
 * geöffnet wurde (Hinweis 5 s, für Fernbedienungen ohne Farbtasten).
 * Hinweis: Im eingebauten Browser von webOS-Fernsehern kommen keine Tasten bei der Seite an (dort steuert die
 * Fernbedienung einen Zeiger). Die Navigation braucht eine App, die HA lädt, z. B. extras/webos-app.
 */

texte({
  "picker.tv": ["TV mode", "TV-Modus"],
  "picker.tv.desc": [
    "Invisible: remote-control navigation, night mode and animated background for TVs",
    "Unsichtbar: Steuerkreuz-Navigation, Nachtmodus und bewegter Hintergrund für Fernseher",
  ],
  "tv.label.active_on": ["Active on", "Wirkt auf"],
  "tv.active_on.tv": ["TV devices only (webOS, Tizen, Android TV)", "Nur Fernsehern (webOS, Tizen, Android TV)"],
  "tv.active_on.all": ["All devices", "Allen Geräten"],
  "tv.label.navigation": ["Remote-control navigation (arrow keys, OK, Back)", "Steuerkreuz-Navigation (Pfeile, OK, Zurück)"],
  "tv.label.navigable": ["Selectable with the remote", "Mit der Fernbedienung anwählbar"],
  "tv.navigable.all": ["Everything (cards, buttons, links)", "Alles (Karten, Knöpfe, Verweise)"],
  "tv.navigable.buttons": ["Only button cards", "Nur Knopf-Karten"],
  "tv.label.switch_views": ["←/→ at the edge switches views", "←/→ am Rand wechselt die Ansicht"],
  "tv.label.zoom": ["Zoom (1 = normal)", "Vergrößerung (1 = normal)"],
  "tv.label.column_width": [
    "Max. column width in px (sections view, empty = HA default 500)",
    "Spaltenbreite höchstens, in px (Abschnitte-Ansicht, leer = HA-Standard 500)",
  ],
  "tv.label.hide_toolbar": ["Hide header and sidebar", "Kopfleiste und Seitenleiste ausblenden"],
  "tv.label.ambient": ["Animated background", "Bewegter Hintergrund"],
  "tv.label.pixel_shift": ["Pixel shift against burn-in (OLED)", "Pixelverschiebung gegen Einbrennen (OLED)"],
  "tv.label.night_mode": ["Night mode (dark screen with dimmed clock)", "Nachtmodus (dunkler Bildschirm mit gedimmter Uhr)"],
  "tv.label.night_start": ["Night from", "Nacht ab"],
  "tv.label.night_end": ["Night until", "Nacht bis"],
  "tv.edit.title": ["TV mode", "TV-Modus"],
  "tv.edit.on": ["active on this device", "auf diesem Gerät aktiv"],
  "tv.edit.off": ["not active on this device", "auf diesem Gerät nicht aktiv"],
  "tv.edit.hint": [
    "Invisible in the dashboard. ?tv=1 in the address forces TV mode, ?tv=0 turns it off. ?raum=<view path> makes that view the home of this screen (Back leads there).",
    "Im Dashboard unsichtbar. ?tv=1 in der Adresse erzwingt den TV-Modus, ?tv=0 schaltet ihn ab. ?raum=<Ansichtspfad> macht diese Ansicht zur Heimat des Bildschirms („Zurück“ führt dorthin).",
  ],
  "tv.night.wake": ["Press any key", "Beliebige Taste drücken"],
});

const TV_TASTEN = { 37: "links", 38: "hoch", 39: "rechts", 40: "runter", 461: "zurueck", 10009: "zurueck", 27: "zurueck" };
/** Fernseher am User-Agent erkennen (webOS meldet sich als „Web0S“). */
const istTvGeraet = () =>
  /Web0S|webOS|NetCast|SMART-TV|SmartTV|Tizen|HbbTV|BRAVIA|AFT\w|Android TV|GoogleTV|CrKey/i.test(navigator.userAgent || "");
/** ?tv=1 / ?tv=0 aus der Adresse übernehmen und für den Tab merken; Rückgabe: true, false oder null (keine Vorgabe). */
function tvVorgabe() {
  try {
    const p = new URLSearchParams(location.search);
    if (p.has("tv")) sessionStorage.setItem("pebble-tv", p.get("tv") === "0" ? "0" : "1");
    const w = sessionStorage.getItem("pebble-tv");
    return w === null ? null : w === "1";
  } catch (_) {
    return null;
  }
}

/** ?raum=… aus der Adresse (von der webOS-App) für den Tab merken: Pfad der Heimat-Ansicht dieses Bildschirms. */
function tvRaum() {
  try {
    const p = new URLSearchParams(location.search);
    if (p.has("raum")) sessionStorage.setItem("pebble-tv-raum", p.get("raum") || "");
    return sessionStorage.getItem("pebble-tv-raum") || "";
  } catch (_) {
    return "";
  }
}

/** Erstes Element mit diesem Tag in Dokument und allen Shadow-DOMs (Breitensuche, begrenzt). */
function tiefSuchen(start, pruefe, max = 4000) {
  const schlange = [start];
  let n = 0;
  while (schlange.length && n++ < max) {
    const k = schlange.shift();
    if (k !== start && k.nodeType === 1 && pruefe(k)) return k;
    if (k.shadowRoot) schlange.push(k.shadowRoot);
    for (const c of k.children || []) schlange.push(c);
  }
  return null;
}
/** Aktives Element über Shadow-Grenzen hinweg. */
function tiefAktiv() {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}
/** Eltern über Shadow-Grenzen (composed). */
const elternVon = (el) => el.parentElement || el.parentNode?.host || (el.assignedSlot ?? null);
function liegtIn(el, vorfahr) {
  for (let k = el; k; k = elternVon(k)) if (k === vorfahr) return true;
  return false;
}

const TV_CSS = `
  .pb-tv-nacht { position: fixed; inset: 0; z-index: 2147483001; background: #000; color: #8E8E93; display: flex; flex-direction: column;
    align-items: center; justify-content: center; font-family: -apple-system, system-ui, sans-serif; opacity: 0; pointer-events: none; transition: opacity 1.2s; cursor: none; }
  .pb-tv-nacht.an { opacity: 1; pointer-events: auto; }
  .pb-tv-nacht .uhr { font-size: 18vh; font-weight: 200; letter-spacing: -0.02em; opacity: .55; font-variant-numeric: tabular-nums; }
  .pb-tv-nacht .datum { font-size: 3.4vh; opacity: .4; margin-top: 1vh; }
  .pb-tv-nacht .tipp { font-size: 2.2vh; opacity: .25; margin-top: 6vh; }
`;
const AMBIENT_CSS = `
  .pb-tv-amb { position: fixed; left: -80px; top: -80px; width: calc(100% + 160px); height: calc(100% + 160px); max-width: none !important; max-height: none !important; z-index: 0; pointer-events: none; overflow: hidden; background: #0B0C10; }
  .pb-tv-amb i { position: absolute; border-radius: 50%; will-change: transform; }
  .pb-tv-amb i:nth-child(1) { width: 75vw; height: 75vw; left: -18vw; top: -32vw; opacity: .75; animation: pb-tv-a 18s ease-in-out infinite; }
  .pb-tv-amb i:nth-child(2) { width: 70vw; height: 70vw; right: -16vw; bottom: -34vw; opacity: .7; animation: pb-tv-b 24s ease-in-out infinite; }
  .pb-tv-amb i:nth-child(3) { width: 48vw; height: 48vw; left: 28vw; top: 12vw; opacity: .4; animation: pb-tv-kreisen 26s linear infinite, pb-tv-atmen 9s ease-in-out infinite alternate; }
  @keyframes pb-tv-a { 0%, 100% { transform: translate(0, 0) scale(1); } 25% { transform: translate(20vw, 7vw) scale(1.18); } 50% { transform: translate(12vw, 20vw) scale(.92); } 75% { transform: translate(-6vw, 11vw) scale(1.1); } }
  @keyframes pb-tv-b { 0%, 100% { transform: translate(0, 0) scale(1); } 30% { transform: translate(-22vw, -8vw) scale(1.12); } 60% { transform: translate(-10vw, -22vw) scale(.95); } 80% { transform: translate(6vw, -10vw) scale(1.15); } }
  @keyframes pb-tv-kreisen { 0% { transform: rotate(0deg) translateX(18vw) rotate(0deg); } 100% { transform: rotate(360deg) translateX(18vw) rotate(-360deg); } }
  @keyframes pb-tv-atmen { from { opacity: .2; } to { opacity: .55; } }
  @media (prefers-reduced-motion: reduce) { .pb-tv-amb i { animation: none; } }
`;
/** Farben je Tageszeit (Morgen, Tag, Abend, Nacht): zwei große Flächen und eine kleine dritte. Nachts gedämpft. */
function ambientFarben(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 10) return ["#B0552A", "#2F4F9A", "#C98A2E"];
  if (h >= 10 && h < 17) return ["#1F6AA5", "#1F7A68", "#4F7FC9"];
  if (h >= 17 && h < 22) return ["#4B3FB0", "#B5502A", "#8A3F8F"];
  return ["#262C66", "#47225A", "#1F4A6B"];
}
const blob = (farbe) => `radial-gradient(closest-side, ${farbe} 0%, transparent 100%)`;

/** Steuert den TV-Modus für das ganze Fenster (es gibt nur einen). */
const TvModus = {
  karte: null,
  cfg: {},
  nacht: null,
  sichtbar: false,
  aktuell: null,
  wachBis: 0,
  _timer: null,
  _stile: [],
  an(karte, cfg) {
    const neu = this.karte !== karte || JSON.stringify(this.cfg) !== JSON.stringify(cfg);
    this.karte = karte;
    this.cfg = cfg;
    if (!this._taste) {
      this._taste = (e) => this._beiTaste(e);
      window.addEventListener("keydown", this._taste, true);
      // Zeiger (Magic Remote, Maus) benutzt: Rahmen ausblenden, bis wieder eine Pfeiltaste kommt.
      this._zeiger = () => {
        this.sichtbar = false;
      };
      window.addEventListener("pointermove", this._zeiger, { passive: true });
      document.addEventListener("cursorStateChange", (e) => {
        if (e.detail?.visibility) this._zeiger();
      });
      // App läuft schon und wird erneut gestartet (z. B. aus HA mit {"seite":"nachrichten"} oder {"pfad":"/…"}).
      document.addEventListener("webOSRelaunch", () => {
        let p = {};
        try {
          p = JSON.parse(window.PalmSystem?.launchParams || "{}") || {};
        } catch (_) {}
        this._wecken();
        if (p.einstellungen && this._appEinstellungen()) return;
        // Ohne Parameter (App-Kachel erneut geöffnet): kurz anbieten, mit OK in die App-Einstellungen zu gehen.
        if (!Object.keys(p).length) {
          this._einstellungenAnbieten();
          return;
        }
        const dash = location.pathname.split("/").filter(Boolean)[0];
        if (typeof p.pfad === "string" && p.pfad.startsWith("/")) this._gehe(p.pfad);
        else if (typeof p.seite === "string" && dash) this._gehe(`/${dash}/${encodeURIComponent(p.seite)}`);
      });
    }
    if (!this.nacht) {
      const st = document.createElement("style");
      st.textContent = TV_CSS;
      document.head.appendChild(st);
      this.nacht = document.createElement("div");
      this.nacht.className = "pb-tv-nacht";
      this.nacht.innerHTML = `<div class="uhr"></div><div class="datum"></div><div class="tipp"></div>`;
      this.nacht.addEventListener("click", () => this._wecken());
      document.body.appendChild(this.nacht);
    }
    if (neu) this._oberflaeche();
    clearInterval(this._timer);
    this._timer = setInterval(() => this._takt(), 30000);
    this._takt();
    if (cfg.navigation !== false)
      setTimeout(() => {
        if (this.karte === karte && !this.aktuell) this._start();
      }, 900);
  },
  aus(karte) {
    if (karte && this.karte !== karte) return;
    // Kurz warten: Beim Wechsel zwischen zwei Ansichten mit TV-Karte meldet sich die neue gleich wieder an.
    clearTimeout(this._ausT);
    this._ausT = setTimeout(() => {
      if (this.karte && this.karte.isConnected) return;
      this.karte = null;
      this.aktuell = null;
      clearInterval(this._timer);
      if (this._taste) {
        window.removeEventListener("keydown", this._taste, true);
        window.removeEventListener("pointermove", this._zeiger);
        this._taste = null;
      }
      this.sichtbar = false;
      this.nacht?.classList.remove("an");
      this._stileEntfernen();
    }, 400);
  },

  /* ── Oberfläche: Vergrößerung, Leisten, Hintergrund ── */
  _wurzel() {
    return tiefSuchen(document.body, (k) => k.tagName === "HUI-ROOT");
  },
  _ansicht() {
    return this._wurzel()?.shadowRoot?.querySelector("#view") || null;
  },
  _stileEntfernen() {
    for (const [el, eigenschaft, alt] of this._stile) {
      if (eigenschaft === "knoten") el.remove();
      else el.style[eigenschaft] = alt;
    }
    this._stile = [];
  },
  _stilSetzen(el, eigenschaft, wert) {
    if (!el) return;
    this._stile.push([el, eigenschaft, el.style[eigenschaft]]);
    el.style[eigenschaft] = wert;
  },
  _knoten(eltern, el) {
    if (!eltern) return;
    eltern.appendChild(el);
    this._stile.push([el, "knoten"]);
  },
  _oberflaeche() {
    this._stileEntfernen();
    const c = this.cfg,
      root = this._wurzel(),
      ansicht = this._ansicht();
    if (!root || !ansicht) {
      setTimeout(() => this.karte && this._oberflaeche(), 500);
      return;
    }
    // Vergrößerung für die ganze Seite: HA rechnet Spalten dann mit der verkleinerten Breite (z. B. 1920 / 1,5 = 1280 px).
    const z = Number(c.zoom);
    if (z && z !== 1) this._stilSetzen(document.documentElement, "zoom", String(Math.min(Math.max(z, 0.5), 3)));
    // Schmalere Spalten in der Abschnitte-Ansicht (HA-Variable), damit Karten am großen Bild nicht halb so breit wie der Schirm werden.
    const sw = Number(c.column_width);
    if (sw > 0) {
      const st = document.createElement("style");
      st.textContent = `#view { --ha-view-sections-column-max-width: ${sw}px; --ha-view-sections-column-min-width: ${Math.min(320, sw)}px; }`;
      this._knoten(root.shadowRoot, st);
    }
    // Seitenhintergrund wie das Theme, damit beim Verschieben (Pixelverschiebung) kein heller Rand aufblitzt.
    // Das Theme der Ansicht gilt nur in der Ansicht; auf <html> wäre die Variable das helle Standard-Theme → Farbe auslesen.
    const grund = getComputedStyle(ansicht).getPropertyValue("--primary-background-color").trim() || "#000";
    for (const el of [document.documentElement, document.body, root]) this._stilSetzen(el, "background", grund);
    // Keine Bildlaufleiste (am TV ein weißer Streifen): Mit Vergrößerung rechnet HA 100vh größer als das Bild.
    // Per Skript (Fokus → scrollIntoView) lässt sich trotzdem rollen.
    this._stilSetzen(document.documentElement, "overflow", "hidden");
    this._stilSetzen(document.body, "overflow", "hidden");
    if (c.hide_toolbar) {
      const st = document.createElement("style");
      st.textContent = `.header, .toolbar, ha-top-app-bar-fixed, app-header { display: none !important; } #view { padding-top: 0 !important; min-height: 100vh !important; }`;
      this._knoten(root.shadowRoot, st);
      // Seitenleiste über HAs eigene Einstellung ausblenden („dockedSidebar“, gilt für diesen Browser); beim Verlassen zurück.
      let vorher = null;
      try {
        vorher = JSON.parse(localStorage.getItem("dockedSidebar") || "null");
      } catch (_) {}
      if (vorher !== "always_hidden") {
        feuern(document.querySelector("home-assistant") || root, "hass-dock-sidebar", { dock: "always_hidden" });
        this._stile.push([
          { remove: () => feuern(document.querySelector("home-assistant") || root, "hass-dock-sidebar", { dock: vorher || "docked" }) },
          "knoten",
        ]);
      }
    }
    if (c.ambient) {
      const st = document.createElement("style");
      st.textContent =
        AMBIENT_CSS + `#view > hui-view, #view > hui-masonry-view, #view > hui-sections-view { position: relative; z-index: 1; }`;
      this._knoten(root.shadowRoot, st);
      const amb = document.createElement("div");
      amb.className = "pb-tv-amb";
      amb.innerHTML = "<i></i><i></i><i></i>";
      this._amb = amb;
      this._ambientFarben();
      // Über dem Ansichtshintergrund (hui-view-background), unter den Karten.
      const bgEl = ansicht.querySelector("hui-view-background");
      if (bgEl) bgEl.after(amb);
      else ansicht.prepend(amb);
      this._stile.push([amb, "knoten"]);
    } else this._amb = null;
  },
  _ambientFarben() {
    if (!this._amb) return;
    const farben = ambientFarben();
    [...this._amb.children].forEach((i, n) => {
      i.style.background = blob(farben[n] || farben[0]);
    });
  },

  /* ── Takt: Nachtmodus, Hintergrundfarben, Pixelverschiebung ── */
  _takt() {
    this._ambientFarben();
    this._verschieben();
    const c = this.cfg,
      n = this.nacht;
    if (!n) return;
    const istNacht =
      !!c.night_mode && imZeitraum(new Date(), c.night_start || "23:00", c.night_end || "06:00") && Date.now() > this.wachBis;
    if (istNacht) {
      const h = aktHass(),
        d = new Date();
      n.querySelector(".uhr").textContent = fmtUhrzeit(d, h);
      n.querySelector(".datum").textContent = fmtDatum(d, { weekday: "long", day: "numeric", month: "long" }, h);
      n.querySelector(".tipp").textContent = tr("tv.night.wake");
      // Uhr langsam verschieben, damit nichts einbrennt (OLED).
      n.style.paddingTop = `${(d.getMinutes() % 10) * 2}vh`;
    }
    n.classList.toggle("an", istNacht);
  },
  /** Pixelverschiebung: alle drei Minuten ein anderer Versatz (höchstens 10 px) auf einer Bahn um die Mitte. */
  _verschieben() {
    const ansicht = this._ansicht();
    if (!ansicht) return;
    if (this.cfg.pixel_shift === false) {
      ansicht.style.transform = "";
      return;
    }
    const schritt = Math.floor(Date.now() / 180000) % 8,
      w = (schritt / 8) * 2 * Math.PI;
    if (!this._stile.some(([el, e]) => el === ansicht && e === "transform")) this._stilSetzen(ansicht, "transform", "");
    ansicht.style.transition = "transform 4s ease-in-out";
    ansicht.style.transform = `translate(${Math.round(Math.cos(w) * 10)}px, ${Math.round(Math.sin(w) * 8)}px)`;
  },
  _wecken() {
    this.wachBis = Date.now() + 120000;
    this._takt();
  },

  /* ── Navigation ── */
  _dialog() {
    // Offene HA-Dialoge (Mehr-Infos u. a.) liegen in home-assistant → shadowRoot.
    const ha = document.querySelector("home-assistant");
    const kandidaten = [...(ha?.shadowRoot?.children || [])].filter((k) => /DIALOG/.test(k.tagName));
    for (const d of kandidaten) {
      const r = d.getBoundingClientRect();
      const inner = d.shadowRoot && tiefSuchen(d.shadowRoot, (k) => k.hasAttribute?.("open") || k.open === true, 300);
      if ((r.width && r.height) || inner) return d;
    }
    return null;
  },
  _kandidaten() {
    const dialog = this._dialog();
    const start = dialog || this._ansicht() || document.body;
    const vh = window.innerHeight,
      vw = window.innerWidth;
    const liste = [];
    const besuche = (k) => {
      if (k.nodeType !== 1 && k.nodeType !== 11) return;
      if (k.nodeType === 1) {
        if (k.classList?.contains("pb-tv-amb") || k.tagName === "HA-SIDEBAR" || k.tagName === "PEBBLE-TV-CARD") return;
        if (k.hidden || k.getAttribute?.("aria-hidden") === "true" || k.inert) return;
        const fokusbar = k.tabIndex >= 0 && !k.disabled && k.getAttribute("tabindex") !== "-1" && !/^(SLOT|STYLE)$/.test(k.tagName);
        if (fokusbar && (k.getAttribute("tabindex") !== null || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(k.tagName))) {
          const r = k.getBoundingClientRect();
          if (r.width > 6 && r.height > 6 && r.right > 0 && r.left < vw && r.bottom > -vh * 3 && r.top < vh * 4) {
            const s = getComputedStyle(k);
            if (s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05) liste.push({ el: k, r });
          }
        }
      }
      if (k.shadowRoot) besuche(k.shadowRoot);
      for (const c of k.children || []) besuche(c);
    };
    besuche(start);
    // „Nur Knöpfe“: außerhalb von Dialogen nur Elemente in Knopf-Karten anspringen.
    if (!dialog && this.cfg.navigable === "buttons") {
      const KNOEPFE = /^(PEBBLE-BUTTON-CARD|GLAS-KNOPF-CARD|HUI-BUTTON-CARD|HUI-TILE-CARD)$/;
      const inKnopf = (el) => {
        for (let k = el; k; k = elternVon(k)) if (KNOEPFE.test(k.tagName || "")) return true;
        return false;
      };
      for (let i = liste.length - 1; i >= 0; i--) if (!inKnopf(liste[i].el)) liste.splice(i, 1);
    }
    // Äußere Elemente weglassen, wenn innen weitere auswählbare liegen (z. B. Karte mit Knöpfen).
    return liste.filter((a) => !liste.some((b) => b !== a && liegtIn(b.el, a.el)));
  },
  _start() {
    const k = this._kandidaten();
    if (!k.length) return;
    k.sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
    this._fokus(k[0].el);
  },
  _fokus(el) {
    this.aktuell = el;
    this.sichtbar = true;
    try {
      el.focus({ preventScroll: true });
    } catch (_) {}
    const r = el.getBoundingClientRect();
    if (r.top < 40 || r.bottom > window.innerHeight - 40) el.scrollIntoView({ block: "center", behavior: "smooth" });
  },
  _bewege(richtung) {
    const k = this._kandidaten();
    if (!k.length) return false;
    let von = this.aktuell && this.aktuell.isConnected ? this.aktuell.getBoundingClientRect() : null;
    if (!von || !this.sichtbar) {
      if (this.aktuell && this.aktuell.isConnected && k.some((x) => x.el === this.aktuell)) {
        this._fokus(this.aktuell);
        return true;
      }
      this._start();
      return true;
    }
    const cx = von.left + von.width / 2,
      cy = von.top + von.height / 2;
    let best = null,
      bestWert = Infinity;
    for (const { el, r } of k) {
      if (el === this.aktuell) continue;
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      let haupt, quer, ueberlapp;
      if (richtung === "rechts") {
        haupt = r.left - von.right;
        quer = Math.abs(y - cy);
        ueberlapp = r.bottom > von.top && r.top < von.bottom;
        if (x <= cx + 1) continue;
      }
      if (richtung === "links") {
        haupt = von.left - r.right;
        quer = Math.abs(y - cy);
        ueberlapp = r.bottom > von.top && r.top < von.bottom;
        if (x >= cx - 1) continue;
      }
      if (richtung === "runter") {
        haupt = r.top - von.bottom;
        quer = Math.abs(x - cx);
        ueberlapp = r.right > von.left && r.left < von.right;
        if (y <= cy + 1) continue;
      }
      if (richtung === "hoch") {
        haupt = von.top - r.bottom;
        quer = Math.abs(x - cx);
        ueberlapp = r.right > von.left && r.left < von.right;
        if (y >= cy - 1) continue;
      }
      const wert = Math.max(haupt, 0) + quer * (ueberlapp ? 0.3 : 2);
      if (wert < bestWert) {
        bestWert = wert;
        best = el;
      }
    }
    if (best) {
      this._fokus(best);
      return true;
    }
    return false;
  },
  _ansichtWechseln(schritt) {
    const root = this._wurzel();
    const views = root?.lovelace?.config?.views;
    if (!views || views.length < 2) return false;
    const teile = location.pathname.split("/").filter(Boolean);
    const jetzt = teile[1] ?? "";
    let i = views.findIndex((v, n) => (v.path ? v.path === jetzt : String(n) === jetzt));
    if (i < 0) i = 0;
    const ziel = i + schritt;
    if (ziel < 0 || ziel >= views.length) return false;
    this._gehe(`/${teile[0]}/${views[ziel].path || ziel}`);
    return true;
  },
  _gehe(pfad) {
    history.pushState(null, "", pfad + location.search);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    this.aktuell = null;
    this.sichtbar = false;
    setTimeout(() => this._start(), 700);
  },
  _zurueck() {
    if (this._dialog()) {
      history.back();
      setTimeout(() => {
        this.aktuell = null;
        this._bewege("runter");
      }, 500);
      return true;
    }
    const teile = location.pathname.split("/").filter(Boolean);
    const views = this._wurzel()?.lovelace?.config?.views || [];
    // Heimat: die Raum-Ansicht aus ?raum=…, sonst die erste Ansicht.
    const raum = tvRaum();
    const erste = raum && views.some((v) => v.path === raum) ? raum : views[0]?.path || "0";
    if (teile[1] && teile[1] !== erste) {
      this._gehe(`/${teile[0]}/${erste}`);
      return true;
    }
    // In der ersten Ansicht: App verlassen (webOS) – im Browser nichts tun.
    try {
      if (window.PalmSystem?.platformBack) {
        window.PalmSystem.platformBack();
        return true;
      }
    } catch (_) {}
    return false;
  },
  /** Pebble-TV-App: Ihre Startseite öffnet das Dashboard mit location.assign und liegt daher am Anfang der
   * Verlaufsliste. Dorthin zurückspringen; die Startseite zeigt dann ihre Einstellungen statt weiterzuleiten. */
  /** Hinweis „OK: Einstellungen“ für 5 s; OK in dieser Zeit öffnet die Einstellungen der Pebble-TV-App. */
  _einstellungenAnbieten() {
    if (!window.PalmSystem || history.length < 2) return;
    if (!this._hinweis) {
      this._hinweis = document.createElement("div");
      this._hinweis.style.cssText =
        "position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);z-index:10000;padding:18px 36px;border-radius:18px;" +
        "background:rgba(28,28,30,.92);color:#F5F5F7;font:500 30px system-ui,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.5)";
      this._hinweis.textContent = "Pebble TV – OK drücken für Einstellungen";
      document.body.appendChild(this._hinweis);
    }
    this._hinweis.hidden = false;
    this._hinweisBis = Date.now() + 5000;
    clearTimeout(this._hinweisT);
    this._hinweisT = setTimeout(() => {
      if (this._hinweis) this._hinweis.hidden = true;
    }, 5000);
  },
  _appEinstellungen() {
    if (!window.PalmSystem || history.length < 2) return false;
    history.go(-(history.length - 1));
    return true;
  },
  _beiTaste(e) {
    if (!this.karte) return;
    if (this.nacht?.classList.contains("an")) {
      e.preventDefault();
      e.stopPropagation();
      this._wecken();
      return;
    }
    // Rote Taste (webOS 403) oder OK während des Hinweises nach erneutem App-Start: zurück zu den App-Einstellungen.
    const hinweis = e.keyCode === 13 && this._hinweisBis > Date.now();
    if ((e.keyCode === 403 || hinweis) && this._appEinstellungen()) {
      this._hinweisBis = 0;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (this.cfg.navigation === false) return;
    const t = TV_TASTEN[e.keyCode];
    if (!t) return;
    const ziel = tiefAktiv();
    // In Eingabefeldern bleiben Pfeile und Escape beim Feld.
    if (ziel && (/^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName) || ziel.isContentEditable) && t !== "zurueck") return;
    if (t === "zurueck" && e.keyCode === 27 && !this._dialog()) return;
    let erledigt;
    if (t === "zurueck") erledigt = this._zurueck();
    else {
      erledigt = this._bewege(t);
      if (!erledigt && this.cfg.switch_views !== false && (t === "links" || t === "rechts"))
        erledigt = this._ansichtWechseln(t === "rechts" ? 1 : -1);
      if (!erledigt) erledigt = true; // am Rand nichts tun, aber auch nicht scrollen lassen
    }
    if (erledigt) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
};
/** Liegt die Uhrzeit von d im Zeitraum „HH:MM“–„HH:MM“ (auch über Mitternacht)? */
function imZeitraum(d, von, bis) {
  const m = (s) => {
    const [h, mi] = String(s).split(":").map(Number);
    return (h || 0) * 60 + (mi || 0);
  };
  const jetzt = d.getHours() * 60 + d.getMinutes(),
    a = m(von),
    b = m(bis);
  return a <= b ? jetzt >= a && jetzt < b : jetzt >= a || jetzt < b;
}

/* pebble-tv-card – unsichtbare Karte, die den TV-Modus für ihr Dashboard einschaltet */
class PebbleTvKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        {
          name: "active_on",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "tv", label: tr("tv.active_on.tv") },
                { value: "all", label: tr("tv.active_on.all") },
              ],
            },
          },
        },
        { name: "navigation", selector: { boolean: {} } },
        {
          name: "navigable",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "all", label: tr("tv.navigable.all") },
                { value: "buttons", label: tr("tv.navigable.buttons") },
              ],
            },
          },
        },
        { name: "switch_views", selector: { boolean: {} } },
        { name: "zoom", selector: { number: { min: 0.5, max: 3, step: 0.05, mode: "box" } } },
        { name: "column_width", selector: { number: { min: 200, max: 1000, step: 10, mode: "box" } } },
        { name: "hide_toolbar", selector: { boolean: {} } },
        { name: "ambient", selector: { boolean: {} } },
        { name: "pixel_shift", selector: { boolean: {} } },
        { name: "night_mode", selector: { boolean: {} } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "night_start", selector: { time: {} } },
            { name: "night_end", selector: { time: {} } },
          ],
        },
      ],
      computeLabel: label(
        Object.fromEntries(
          [
            "active_on",
            "navigation",
            "navigable",
            "switch_views",
            "zoom",
            "hide_toolbar",
            "ambient",
            "pixel_shift",
            "night_mode",
            "night_start",
            "night_end",
          ].map((k) => [k, tr("tv.label." + k)]),
        ),
      ),
    };
  }
  static getStubConfig() {
    return {
      active_on: "tv",
      navigation: true,
      switch_views: true,
      zoom: 1.5,
      hide_toolbar: true,
      ambient: true,
      pixel_shift: true,
      night_mode: false,
      night_start: "23:00",
      night_end: "06:00",
    };
  }
  getGridOptions() {
    return { columns: "full", rows: "auto" };
  }
  getCardSize() {
    return 0;
  }
  _bearbeiten() {
    return !!(
      this.editMode ||
      this.preview ||
      /[?&]edit=1/.test(location.search) ||
      this.closest?.("hui-card-preview, hui-dialog-edit-card")
    );
  }
  _aktiv() {
    const v = tvVorgabe();
    tvRaum();
    if (v !== null) return v;
    return (this.config?.active_on || "tv") === "all" || istTvGeraet();
  }
  _cfg() {
    const c = this.config || {};
    return {
      navigation: c.navigation !== false,
      navigable: c.navigable === "buttons" ? "buttons" : "all",
      switch_views: c.switch_views !== false,
      zoom: c.zoom ?? 1,
      column_width: Number(c.column_width) || 0,
      hide_toolbar: !!c.hide_toolbar,
      ambient: !!c.ambient,
      pixel_shift: c.pixel_shift !== false,
      night_mode: !!c.night_mode,
      night_start: String(c.night_start || "23:00").slice(0, 5),
      night_end: String(c.night_end || "06:00").slice(0, 5),
    };
  }
  connectedCallback() {
    super.connectedCallback();
    this._schalten();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    TvModus.aus(this);
  }
  setConfig(c) {
    super.setConfig(c);
    this._schalten();
  }
  set hass(h) {
    super.hass = h;
    if (!this._geschaltet) this._schalten();
  }
  get hass() {
    return this._hass;
  }
  _schalten() {
    if (!this.isConnected || !this.config) return;
    this._geschaltet = true;
    const sichtbar = this._bearbeiten();
    this.style.display = sichtbar ? "" : "none";
    if (!sichtbar && this._aktiv()) TvModus.an(this, this._cfg());
    else TvModus.aus(this);
  }
  _css() {
    return `.k { padding: 14px 18px; display: flex; gap: 14px; align-items: center; }
      .k ha-icon { --mdc-icon-size: 26px; color: var(--pb-akzent); }
      .t { font-size: 15px; font-weight: 600; } .s { font-size: 13px; color: var(--pb-text2); margin-top: 2px; }`;
  }
  _html() {
    if (!this._bearbeiten()) return "";
    return `<div class="karte k"><ha-icon icon="mdi:television-play"></ha-icon><div><div class="t">${esc(tr("tv.edit.title"))} · ${esc(tr(this._aktiv() ? "tv.edit.on" : "tv.edit.off"))}</div><div class="s">${esc(tr("tv.edit.hint"))}</div></div></div>`;
  }
}
