/* ───────────────────────── pebble-assistant-section ─────────────────────────
 * Container für den Assistenten-Bereich eines Dashboards. Oben eine Kopfzeile (Satz des Assistenten, Metazeile),
 * darunter die Live-Leiste „Jetzt“ (fest konfigurierte Karten mit HA-visibility, live ohne Modell) und das
 * Raster mit den Karten aus dem Plan des Assistenten (1–2× am Tag; Reihenfolge nach priority, Breite nach size).
 * Je Karte: „Warum?“, „Immer zeigen“, „Nicht mehr“ (Feedback an Better Assist).
 * Ohne gültigen Plan bleibt der letzte Stand (im Browser gemerkt) bzw. die Standardliste stehen.
 * Kennt Home Assistant die Befehle nicht (unknown_command, z. B. Better Assist ohne Bereichsplanung),
 * vergisst die Karte den gemerkten Plan und zeigt Live-Leiste und Standardliste mit einem Hinweis.
 * Die Karte ruft nie ein Modell auf: Sie liest nur den fertigen Plan.
 */
texte({
  "section.meta": ["Put together at {zeit}", "Zusammengestellt um {zeit}"],
  "section.next": ["next round {zeit}", "nächste Runde {zeit}"],
  "section.next_tomorrow": ["next round tomorrow {zeit}", "nächste Runde morgen {zeit}"],
  "section.why": ["Why?", "Warum?"],
  "section.why_prefix": ["Why here: {grund}", "Warum hier: {grund}"],
  "section.pin": ["Always show", "Immer zeigen"],
  "section.hide": ["Not anymore", "Nicht mehr"],
  "section.unpin": ["Don’t pin", "Nicht mehr festhalten"],
  "section.empty": ["Nothing right now.", "Gerade nichts."],
  "section.unavailable": ["Assistant planning is not available", "Planung durch den Assistenten nicht verfügbar"],
  "section.label.section_id": ["Section ID (in Better Assist)", "Bereichs-ID (in Better Assist)"],
  "section.label.runs": [
    'Planning times (for “next round”, e.g. ["06:00", "14:00"])',
    'Planungszeiten (für „nächste Runde“, z. B. ["06:00", "14:00"])',
  ],
  "section.label.title": ["Title (optional)", "Titel (optional)"],
  "section.label.icon": ["Icon", "Symbol"],
  "section.label.columns": ["Columns", "Spalten"],
  "section.label.show_header": ["Show headline and time", "Satz und Uhrzeit zeigen"],
  "section.label.feedback": ["Feedback buttons (Why? / Always / Not anymore)", "Rückmeldung (Warum? / Immer / Nicht mehr)"],
  "section.label.live": ["Live cards (“Now”, with visibility conditions)", "Live-Karten („Jetzt“, mit Sichtbarkeitsbedingungen)"],
  "section.label.default_cards": ["Default cards (when there is no plan)", "Standardkarten (wenn es keinen Plan gibt)"],
  "section.label.plan": ["Fixed plan (for testing)", "Fester Plan (zum Testen)"],
  "section.helper.live": [
    "List of card configurations. They appear in real time when their visibility conditions are met and always come before the assistant’s cards.",
    "Liste von Kartenkonfigurationen. Sie erscheinen in Echtzeit, sobald ihre Sichtbarkeitsbedingungen erfüllt sind, und stehen immer vor den Karten des Assistenten.",
  ],
  "section.helper.default_cards": [
    "List of {card, size} or plain card configurations.",
    "Liste aus {card, size} oder einfachen Kartenkonfigurationen.",
  ],
});

const PebbleAssistentBereich = (() => {
  const { hassGeben } = PebbleChatKarte.helfer;
  // Schnittstelle „Assistenten-Bereich“ v1 von Better Assist.
  const WS = { get: "better_assist/dashboard/get", abo: "better_assist/dashboard/subscribe", feedback: "better_assist/dashboard/feedback" };
  const GROESSE = { S: 1, M: 2, L: 3, XL: 4 };
  const TAGE = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  /** "HH:MM[:SS]" → Minuten seit Mitternacht (oder null). */
  function minuten(t) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(t ?? ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  // ---------- Sichtbarkeit wie in HA (visibility) ----------

  function zahlAus(x, hass) {
    if (typeof x === "string" && hass.states[x]) return parseFloat(hass.states[x].state);
    return Number(x);
  }

  /** Eine Bedingung nach HA-Standard (state, numeric_state, time, screen, user, and, or, not). */
  function bedingungOk(c, hass) {
    if (!c || typeof c !== "object") return true;
    const art = c.condition ?? (c.entity ? "state" : null);
    switch (art) {
      case "state": {
        const s = hass.states[c.entity]?.state;
        if (c.state !== undefined) return [].concat(c.state).map(String).includes(s);
        if (c.state_not !== undefined) return ![].concat(c.state_not).map(String).includes(s);
        return true;
      }
      case "numeric_state": {
        const v = parseFloat(hass.states[c.entity]?.state);
        if (isNaN(v)) return false;
        if (c.above !== undefined && !(v > zahlAus(c.above, hass))) return false;
        if (c.below !== undefined && !(v < zahlAus(c.below, hass))) return false;
        return true;
      }
      case "time": {
        const jetzt = new Date();
        const n = jetzt.getHours() * 60 + jetzt.getMinutes();
        if (Array.isArray(c.weekdays) && !c.weekdays.includes(TAGE[jetzt.getDay()])) return false;
        const ab = minuten(c.after),
          bis = minuten(c.before);
        if (ab !== null && bis !== null && ab > bis) return n >= ab || n < bis; // über Mitternacht
        if (ab !== null && n < ab) return false;
        if (bis !== null && n >= bis) return false;
        return true;
      }
      case "screen":
        return !c.media_query || window.matchMedia(c.media_query).matches;
      case "user":
        return !Array.isArray(c.users) || c.users.includes(hass.user?.id);
      case "and":
        return (c.conditions ?? []).every((x) => bedingungOk(x, hass));
      case "or":
        return (c.conditions ?? []).some((x) => bedingungOk(x, hass));
      case "not":
        return !(c.conditions ?? []).every((x) => bedingungOk(x, hass));
      default:
        return true;
    }
  }
  const sichtbar = (vis, hass) => !Array.isArray(vis) || vis.every((c) => bedingungOk(c, hass));

  // ---------- Plan ----------

  /**
   * Plan prüfen (Better Assist v1): { section_id, headline, cards: [{id, card, size S|M|L|XL, columns 1–4, priority 1–5,
   * reason, visibility?, pinned?}], updated, last_run, feedback: {pinned, hidden} }.
   * Kleinere priority zuerst. Ungültig oder noch kein Plan (updated null, keine Karten) → null: Der letzte Stand bleibt.
   */
  function planPruefen(p) {
    for (const k of ["event", "plan"]) if (p && typeof p === "object" && p[k] && typeof p[k] === "object" && !Array.isArray(p[k])) p = p[k];
    if (!p || typeof p !== "object" || !Array.isArray(p.cards)) return null;
    if (!p.cards.length && !p.updated && !p.headline) return null;
    const breite = (c) => Number(c.columns) || GROESSE[String(c.size).toUpperCase()] || Number(c.size) || 2;
    const fb = p.feedback && typeof p.feedback === "object" ? p.feedback : {};
    const cards = p.cards
      .filter((c) => c && c.card && typeof c.card === "object" && typeof c.card.type === "string")
      .slice(0, 16)
      .map((c, i) => ({
        id: String(c.id ?? i),
        card: c.card,
        size: Math.min(4, Math.max(1, Math.round(breite(c)))),
        priority: Number.isFinite(Number(c.priority)) ? Number(c.priority) : 100 + i,
        reason: typeof c.reason === "string" ? c.reason.slice(0, 300) : "",
        visibility: Array.isArray(c.visibility) ? c.visibility : Array.isArray(c.card.visibility) ? c.card.visibility : null,
        pinned: c.pinned === true || (Array.isArray(fb.pinned) && fb.pinned.includes(c.id)),
      }))
      .sort((a, b) => a.priority - b.priority);
    if (!cards.length && typeof p.headline !== "string") return null;
    return {
      headline: typeof p.headline === "string" ? p.headline.slice(0, 400) : "",
      created: p.updated ?? p.created ?? null,
      next: p.next_run ?? null,
      cards,
    };
  }

  /** Standardkarten aus der Konfiguration: {card, size} oder eine Kartenkonfiguration. */
  function standardPlan(liste) {
    if (!Array.isArray(liste) || !liste.length) return null;
    const p = planPruefen({ cards: liste.map((x, i) => (x?.card ? { id: "d" + i, ...x } : { id: "d" + i, card: x, size: 4 })) });
    if (p) p.standard = true; // keine Rückmeldung: Die Liste stammt nicht vom Assistenten
    return p;
  }

  /** Satz des Assistenten: **fett** (orange), *kursiv*; sonst reiner Text. */
  const satzHtml = (t) =>
    esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<i>$2</i>");

  class AssistentBereich extends HTMLElement {
    static getConfigForm() {
      return {
        schema: [
          {
            type: "grid",
            name: "",
            schema: [
              { name: "section_id", selector: { text: {} } },
              { name: "title", selector: { text: {} } },
              { name: "icon", selector: { icon: {} } },
              { name: "columns", selector: { number: { min: 1, max: 6, mode: "box" } } },
            ],
          },
          { name: "runs", selector: { object: {} } },
          { name: "show_header", selector: { boolean: {} } },
          { name: "feedback", selector: { boolean: {} } },
          { name: "live", selector: { object: {} } },
          { name: "default_cards", selector: { object: {} } },
          { name: "plan", selector: { object: {} } },
        ],
        computeLabel: (s) => (TEXTE.en["section.label." + s.name] !== undefined ? tr("section.label." + s.name) : s.name),
        computeHelper: (s) => (TEXTE.en["section.helper." + s.name] !== undefined ? tr("section.helper." + s.name) : undefined),
      };
    }
    static getStubConfig() {
      return { section_id: "wand", show_header: true, feedback: true, live: [], default_cards: [] };
    }
    getGridOptions() {
      return { columns: "full", rows: "auto" };
    }
    getCardSize() {
      return 6;
    }

    setConfig(config) {
      if (config.live !== undefined && !Array.isArray(config.live)) throw new Error("live: list of cards");
      if (config.default_cards !== undefined && !Array.isArray(config.default_cards)) throw new Error("default_cards: list");
      const alterBereich = this._config?.section_id;
      this._config = { columns: 4, show_header: true, feedback: true, icon: "mdi:robot-happy-outline", ...config };
      this._config.section_id = String(config.section_id ?? config.area ?? "wand");
      if (alterBereich !== undefined && alterBereich !== this._config.section_id) {
        this._aboEnde?.();
        this._aboEnde = null;
        this._geladen = false;
        this._plan = null;
      }
      if (this._config.plan) this._plan = planPruefen(this._config.plan);
      else if (!this._plan) this._plan = this._ausSpeicher();
      this._sig = null;
      if (this._root) this._zeichne();
    }

    set hass(hass) {
      this._hass = hass;
      merkeHass(hass);
      this.toggleAttribute("dunkel", !!hass.themes?.darkMode);
      if (!this._root) this._init();
      if (!this._geladen && !this._config.plan) this._laden();
      this._zeichne();
      for (const { el } of this._els.values()) if (el && el.hass !== hass) hassGeben(el, hass);
    }

    connectedCallback() {
      if (this._root) {
        this._sig = null;
        this._zeichne();
      }
      // Zeitbedingungen und „nächste Runde“ auch ohne Zustandsänderung aktuell halten.
      clearInterval(this._takt);
      this._takt = setInterval(() => {
        this._sig = null;
        this._zeichne();
      }, 60000);
    }
    disconnectedCallback() {
      clearInterval(this._takt);
      this._aboEnde?.();
      this._aboEnde = null;
      this._geladen = false;
    }

    _init() {
      this._root = this.attachShadow({ mode: "open" });
      this._els = new Map(); // Schlüssel → { el }
      this._aus = new Set(); // „Nicht mehr“ im aktuellen Plan
      this._fest = new Set(); // „Immer zeigen“
      this._root.innerHTML = `<style>${STIL}</style><div class="bereich"><div class="kopf"></div><div class="live"></div><div class="raster"></div><div class="leer"></div></div>`;
      this._root.addEventListener("click", (e) => this._klick(e));
      this._root.addEventListener("contextmenu", (e) => {
        const k = e.target.closest(".tk");
        if (k && this._config.feedback) {
          e.preventDefault();
          k.classList.toggle("fb-auf");
        }
      });
      // Langes Tippen öffnet die Rückmeldung (Touch ohne Hover).
      this._root.addEventListener("pointerdown", (e) => {
        const k = e.target.closest(".tk");
        if (!k || e.pointerType === "mouse" || !this._config.feedback) return;
        clearTimeout(this._druck);
        this._druck = setTimeout(() => k.classList.add("fb-auf"), 550);
      });
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) this._root.addEventListener(ev, () => clearTimeout(this._druck));
      this._ro = new ResizeObserver(() => {
        const s = this._spalten();
        if (s !== this._spaltenAlt) {
          this._spaltenAlt = s;
          this._sig = null;
          this._zeichne();
        }
      });
      this._ro.observe(this);
    }

    _spalten() {
      const w = this.clientWidth || 600;
      const c = Math.min(6, Math.max(1, Math.round(Number(this._config.columns) || 4)));
      return w < 520 ? Math.min(2, c) : c;
    }

    // ---------- Plan laden, abonnieren, merken ----------

    _speicherSchl() {
      return "pebble-plan:" + this._config.section_id;
    }
    _ausSpeicher() {
      try {
        return planPruefen(JSON.parse(localStorage.getItem(this._speicherSchl()) || "null"));
      } catch {
        return null;
      }
    }

    async _laden() {
      this._geladen = true;
      const section_id = this._config.section_id;
      try {
        const r = await this._hass.callWS({ type: WS.get, section_id });
        this._quelleWeg = false;
        this._planSetzen(r);
      } catch (e) {
        if (e?.code === "unknown_command") return this._ohneQuelle();
        /* sonst (Verbindung, kein Plan): letzter Stand bzw. Standardliste */
      }
      try {
        // Das Abo schickt sofort den aktuellen Plan, danach jeden neuen gültigen Plan und jede Rückmeldung.
        this._aboEnde = await this._hass.connection.subscribeMessage((m) => this._planSetzen(m), { type: WS.abo, section_id });
      } catch {
        this._aboEnde = null;
      }
    }

    /** Better Assist bietet keine Bereichsplanung (mehr): alten Plan vergessen, nicht abonnieren. */
    _ohneQuelle() {
      this._quelleWeg = true;
      this._plan = null;
      this._aus.clear();
      this._fest.clear();
      try {
        localStorage.removeItem(this._speicherSchl());
      } catch {}
      this._sig = null;
      this._zeichne();
    }

    _planSetzen(roh) {
      const inhalt = roh?.event ?? roh?.plan ?? roh;
      if (inhalt?.enabled === false) {
        // Bereich in Better Assist ausgeschaltet: kein alter Plan, nur die Standardliste.
        this._plan = null;
        try {
          localStorage.removeItem(this._speicherSchl());
        } catch {}
        this._sig = null;
        return this._zeichne();
      }
      const p = planPruefen(roh);
      if (!p) return; // ungültig oder noch keiner: letzter Stand bleibt
      this._plan = p;
      this._aus.clear();
      this._fest = new Set(p.cards.filter((c) => c.pinned).map((c) => c.id));
      try {
        localStorage.setItem(this._speicherSchl(), JSON.stringify(inhalt));
      } catch {}
      this._sig = null;
      this._zeichne();
    }

    // ---------- Zeichnen ----------

    /** Karten neu ordnen, nur wenn sich Plan, Sichtbarkeit oder Spalten geändert haben; sonst nur hass weiterreichen. */
    _zeichne() {
      if (!this._root || !this._hass || !this._config) return;
      const hass = this._hass;
      const live = (this._config.live ?? [])
        .map((card, i) => ({ key: "l" + i + ":" + JSON.stringify(card), card }))
        .filter((x) => x.card && sichtbar(x.card.visibility, hass));
      const plan = this._plan ?? standardPlan(this._config.default_cards);
      const geplant = (plan?.cards ?? [])
        .filter((c) => sichtbar(c.visibility, hass))
        .map((c) => ({ ...c, key: "t" + c.id + ":" + JSON.stringify(c.card) }));
      const spalten = this._spalten();
      const sig = JSON.stringify([
        live.map((x) => x.key),
        geplant.map((x) => x.key),
        plan?.headline,
        plan?.created,
        plan?.next,
        spalten,
        !!this._quelleWeg,
        [...this._aus],
        [...this._fest],
      ]);
      if (sig === this._sig) return;
      this._sig = sig;
      this._kopf(plan);
      this._liste(this._root.querySelector(".live"), live, (x) => `<div class="lw" data-k="${esc(x.key)}"></div>`);
      const raster = this._root.querySelector(".raster");
      raster.style.setProperty("--sp", spalten);
      this._liste(raster, geplant, (x) => {
        const span = Math.min(spalten, x.size);
        const zustand = this._aus.has(x.id) ? " aus" : this._fest.has(x.id) ? " fest" : "";
        const schmal = span < 2 ? " schmal" : "";
        const fb =
          this._config.feedback && !plan.standard
            ? `<div class="fb${schmal}">${x.reason ? `<button data-act="why" title="${esc(tr("section.why"))}"><ha-icon icon="mdi:help-circle-outline"></ha-icon><span>${esc(tr("section.why"))}</span></button>` : ""}${this._fest.has(x.id) ? `<button data-act="unpin" title="${esc(tr("section.unpin"))}"><ha-icon icon="mdi:pin-off-outline"></ha-icon><span>${esc(tr("section.unpin"))}</span></button>` : `<button data-act="pin" title="${esc(tr("section.pin"))}"><ha-icon icon="mdi:pin-outline"></ha-icon><span>${esc(tr("section.pin"))}</span></button>`}<button data-act="hide" title="${esc(tr("section.hide"))}"><ha-icon icon="mdi:close"></ha-icon><span>${esc(tr("section.hide"))}</span></button></div>`
            : "";
        const tip = x.reason ? `<div class="tip">${esc(tr("section.why_prefix", { grund: x.reason }))}</div>` : "";
        return `<div class="tk${zustand}" style="grid-column:span ${span}" data-k="${esc(x.key)}" data-id="${esc(x.id)}">${fb}${tip}<div class="platz"></div></div>`;
      });
      this._root.querySelector(".leer").textContent = !live.length && !geplant.length && !plan?.headline ? tr("section.empty") : "";
      // Nicht mehr gebrauchte Karten vergessen.
      const da = new Set([...live, ...geplant].map((x) => x.key));
      for (const k of [...this._els.keys()]) if (!da.has(k)) this._els.delete(k);
    }

    _kopf(plan) {
      const kopf = this._root.querySelector(".kopf");
      const c = this._config;
      const zeit = (t) => {
        const d = t ? new Date(t) : null;
        return d && !isNaN(d) ? d : null;
      };
      const erstellt = zeit(plan?.created),
        naechste = zeit(plan?.next) ?? this._naechsteRunde();
      let meta = "";
      if (this._quelleWeg && !this._config.plan) meta = tr("section.unavailable");
      else if (erstellt) {
        meta = tr("section.meta", { zeit: fmtUhrzeit(erstellt, this._hass) });
        if (naechste) {
          const morgen = naechste.toDateString() !== new Date().toDateString();
          meta += " · " + tr(morgen ? "section.next_tomorrow" : "section.next", { zeit: fmtUhrzeit(naechste, this._hass) });
        }
      }
      const satz = c.show_header !== false && plan?.headline ? plan.headline : "";
      if (!satz && !c.title && !(c.show_header !== false && meta)) {
        kopf.innerHTML = "";
        kopf.hidden = true;
        return;
      }
      kopf.hidden = false;
      kopf.innerHTML = `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}${satz || meta ? `<div class="satz"><div class="bot"><ha-icon icon="${esc(c.icon)}"></ha-icon></div><div>${satz ? `<p>${satzHtml(satz)}</p>` : ""}${c.show_header !== false && meta ? `<div class="meta">${esc(meta)}</div>` : ""}</div></div>` : ""}`;
    }

    /** Nächste Runde aus `runs` (z. B. ["06:00", "14:00"]), falls der Plan keine Zeit mitbringt. */
    _naechsteRunde() {
      const runs = []
        .concat(this._config.runs ?? [])
        .map(minuten)
        .filter((m) => m !== null)
        .sort((a, b) => a - b);
      if (!runs.length) return null;
      const jetzt = new Date();
      const n = jetzt.getHours() * 60 + jetzt.getMinutes();
      const heute = runs.find((m) => m > n);
      const d = new Date(jetzt);
      if (heute === undefined) d.setDate(d.getDate() + 1);
      const m = heute ?? runs[0];
      d.setHours(Math.floor(m / 60), m % 60, 0, 0);
      return d;
    }

    /** Plätze zeichnen und die (zwischengespeicherten) Karten-Elemente einhängen. */
    async _liste(ziel, eintraege, platzHtml) {
      ziel.innerHTML = eintraege.map(platzHtml).join("");
      ziel.hidden = !eintraege.length;
      if (!eintraege.length) return;
      this._helfer = this._helfer || (await window.loadCardHelpers());
      for (const x of eintraege) {
        const platz = ziel.querySelector(`[data-k="${CSS.escape(x.key)}"]`);
        if (!platz) continue;
        let eintrag = this._els.get(x.key);
        if (!eintrag) {
          const { visibility, ...cfg } = x.card;
          eintrag = { el: this._helfer.createCardElement(cfg) };
          this._els.set(x.key, eintrag);
          hassGeben(eintrag.el, this._hass);
        }
        (platz.querySelector(".platz") || platz).appendChild(eintrag.el);
      }
    }

    // ---------- Rückmeldung ----------

    _klick(e) {
      const b = e.target.closest("[data-act]");
      const k = e.target.closest(".tk");
      if (!b || !k) return;
      e.stopPropagation();
      const id = k.dataset.id;
      const act = b.dataset.act;
      if (act === "why") return k.classList.toggle("zeigt-warum");
      if (["pin", "unpin", "hide"].includes(act)) this._rueckmelden(id, act, k);
    }

    async _rueckmelden(id, aktion, k) {
      if (aktion === "hide") {
        this._aus.add(id);
        this._fest.delete(id);
      } else if (aktion === "pin") {
        this._fest.add(id);
        this._aus.delete(id);
      } else this._fest.delete(id);
      k.classList.remove("fb-auf");
      this._sig = null;
      this._zeichne();
      try {
        // Antwort = aktualisierter Plan (eine ausgeblendete Karte fehlt darin schon).
        const r = await this._hass.callWS({ type: WS.feedback, section_id: this._config.section_id, card_id: id, action: aktion });
        this._planSetzen(r);
      } catch (e) {
        if (e?.code === "unknown_command") this._ohneQuelle();
        /* sonst (oder unknown_card) bleibt es lokal bis zum nächsten Plan */
      }
    }
  }

  const STIL = `
${TOKEN_CSS}
:host{display:block;font-family:var(--pb-font);color:var(--pb-text);-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
.bereich{display:flex;flex-direction:column;gap:12px}
[hidden]{display:none!important}
.titel{font-size:13px;font-weight:600;color:var(--pb-text2);padding:4px 8px 0}
.satz{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:var(--pb-radius);background:linear-gradient(135deg,color-mix(in srgb,var(--pb-akzent) 18%,transparent),color-mix(in srgb,var(--pb-akzent) 5%,transparent));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--pb-akzent) 25%,transparent)}
.bot{width:38px;height:38px;border-radius:50%;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);display:grid;place-items:center;flex:none}
.bot ha-icon{--mdc-icon-size:21px}
.satz p{margin:0;font-size:17px;line-height:1.4}
.satz p b{color:var(--pb-akzent-text);font-weight:600}
.meta{color:var(--pb-text2);font-size:12px;margin-top:6px}
.live{display:flex;flex-direction:column;gap:8px}
.raster{display:grid;grid-template-columns:repeat(var(--sp,4),minmax(0,1fr));gap:12px}
.tk{position:relative;min-width:0;transition:opacity .2s}
.tk.aus{opacity:.35}
.fb{position:absolute;top:8px;right:8px;z-index:2;display:flex;gap:4px;opacity:0;pointer-events:none;transition:opacity .15s}
.tk:hover .fb,.tk.fb-auf .fb{opacity:1;pointer-events:auto}
.fb button{display:inline-flex;align-items:center;gap:3px;border:0;cursor:pointer;font:500 11px var(--pb-font);background:rgba(0,0,0,.62);color:#fff;border-radius:7px;padding:4px 7px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fb button ha-icon{--mdc-icon-size:13px}
.fb button span{white-space:nowrap}
.fb.schmal button span{display:none}
.tk.fest::after{content:"";position:absolute;top:10px;left:10px;width:8px;height:8px;border-radius:50%;background:var(--pb-akzent);z-index:2}
.tip{display:none;position:absolute;left:8px;right:8px;bottom:calc(100% + 6px);z-index:3;padding:8px 10px;border-radius:10px;background:var(--pb-karte-voll,var(--pb-karte));box-shadow:var(--pb-schatten);font-size:12.5px;line-height:1.35;color:var(--pb-text)}
.tk.zeigt-warum .tip{display:block}
.leer{font-size:13px;color:var(--pb-text2);padding:4px 8px}
.leer:empty{display:none}
`;

  return AssistentBereich;
})();
