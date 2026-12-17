/* ───────────────────────── pebble-chat-bar ─────────────────────────
 * Kompakte Eingabeleiste für beliebige Dashboards: eine Frage an eine Assist-Pipeline, darunter nur die
 * letzte Frage und Antwort, höchstens eine Karte, eine Rückfrage und eine Fußzeile (Aktivität, „Open in chat“).
 * Kein eigener Verlauf: Nachfragen laufen über die conversation_id im selben Gespräch weiter. Kein Vorlesen.
 * Funktioniert mit jedem Gesprächsagenten. Liefert der Agent Rückfragen (tool_result.confirm) oder eine
 * Aktivitäts-Schnittstelle (better_assist/activity), zeigt die Leiste sie zusätzlich – erkannt am Format,
 * nicht an Namen von Entitäten. Antwortet better_assist/ui und gehört der Agent zu Better Assist, läuft die
 * Frage über better_assist/chat/send: Better Assist legt sie dann selbst im Verlauf ab („Open in chat“).
 * Bausteine (Karten aus show-Einträgen, Text, Diktat) kommen aus der Chat-Karte (PebbleChatKarte.helfer).
 */
texte({
  "bar.placeholder": ["Ask anything…", "Frag etwas …"],
  "bar.send": ["Send", "Senden"],
  "bar.mic": ["Dictate", "Diktieren"],
  "bar.mic.stop": ["Stop dictation", "Diktat beenden"],
  "bar.mic.listening": ["Listening…", "Ich höre zu …"],
  "bar.mic.https": ["The microphone only works over HTTPS.", "Das Mikrofon geht nur über HTTPS."],
  "bar.mic.none": ["No microphone found.", "Kein Mikrofon gefunden."],
  "bar.mic.blocked": ["Microphone access is blocked.", "Der Zugriff aufs Mikrofon ist gesperrt."],
  "bar.mic.nothing": ["Nothing heard.", "Nichts gehört."],
  "bar.close": ["Close", "Schließen"],
  "bar.thinking": ["Thinking…", "Denke nach …"],
  "bar.running": ["Running {tool}…", "{tool} läuft …"],
  "bar.no_answer": ["No response received.", "Keine Antwort erhalten."],
  "bar.error": ["Something went wrong.", "Etwas ist schiefgelaufen."],
  "bar.open_chat": ["Open in chat", "Im Chat öffnen"],
  "bar.confirm.run": ["Run", "Ausführen"],
  "bar.confirm.cancel": ["Cancel", "Abbrechen"],
  "bar.confirm.done": ["Done", "Erledigt"],
  "bar.confirm.cancelled": ["Cancelled", "Abgebrochen"],
  "bar.confirm.expired": ["Expired", "Abgelaufen"],
  "bar.not_allowed": ["Not allowed", "Nicht erlaubt"],
  "bar.activity": [(v) => `${v.n} ${v.n === 1 ? "step" : "steps"}`, (v) => `${v.n} ${v.n === 1 ? "Schritt" : "Schritte"}`],
  "bar.activity.tokens": ["{n} tokens", "{n} Tokens"],
  "bar.activity.entities": [(v) => `${v.n} ${v.n === 1 ? "entity" : "entities"}`, (v) => `${v.n} ${v.n === 1 ? "Entität" : "Entitäten"}`],
  "bar.step.context": ["Context", "Kontext"],
  "bar.step.request": ["Model request", "Modellanfrage"],
  "bar.step.tool": ["Tool", "Werkzeug"],
  "bar.step.local": ["Handled locally", "Lokal erledigt"],
  "bar.step.confirm": ["Confirmation", "Rückfrage"],
  "bar.section.answer": ["Answer", "Antwort"],
  "bar.section.input": ["Input", "Eingabe"],
  "bar.section.footer": ["Footer", "Fußzeile"],
  "bar.label.pipeline": ["Assistant (pipeline)", "Assistent (Pipeline)"],
  "bar.label.agent_id": ["Conversation agent (instead of the pipeline)", "Gesprächsagent (statt der Pipeline)"],
  "bar.label.pebble_parts": ["Show cards in answers as Pebble cards", "Karten in Antworten als Pebble-Karten zeigen"],
  "bar.label.placeholder": ["Placeholder", "Platzhalter"],
  "bar.label.microphone": ["Microphone", "Mikrofon"],
  "bar.label.show_answer": ["Show answer", "Antwort zeigen"],
  "bar.label.collapse_after": ["Collapse after", "Einklappen nach"],
  "bar.label.max_height": ["Max. answer height", "Max. Höhe der Antwort"],
  "bar.label.activity": ["Activity", "Aktivität"],
  "bar.label.chat_link": ["“Open in chat” link", "Link „Im Chat öffnen“"],
  "bar.label.chat_path": ["Chat page", "Chat-Seite"],
  "bar.helper.collapse_after": ["0 keeps the answer open until you close it.", "0 lässt die Antwort offen, bis du sie schließt."],
  "bar.helper.chat_path": [
    "Path of the chat page, e.g. /better-assist or a dashboard view with the chat card. It gets the conversation as ?conversation=… (/better-assist) or ?conversation_id=…",
    "Pfad der Chat-Seite, z. B. /better-assist oder eine Dashboard-Ansicht mit der Chat-Karte. Sie bekommt das Gespräch als ?conversation=… (/better-assist) bzw. ?conversation_id=…",
  ],
  "bar.show.inline": ["Expand below the bar", "Unter der Leiste aufklappen"],
  "bar.show.popup": ["Pop-up", "Pop-up"],
  "bar.show.chat_page": ["Go to the chat page", "Zur Chat-Seite wechseln"],
  "bar.activity.off": ["Off", "Aus"],
  "bar.activity.collapsed": ["Collapsed", "Eingeklappt"],
  "bar.activity.expanded": ["Expanded", "Aufgeklappt"],
});

const PebbleChatLeiste = (() => {
  const {
    showEintrag,
    kartenConfig,
    hassGeben,
    fmt,
    esc,
    toPcm16,
    baChatSenden,
    quellenSaeubern,
    quellenHtml,
    zugriffHtml,
    zugriffWas,
    zugriffEntscheiden,
    optionenAusKarten,
    optionenOffen,
    optionenHtml,
    teileSaeubern,
    teileHtml,
    teilConfig,
    teilFehlt,
    teilErsatz,
    baEvents,
    vorschlaegeAusKarten,
    vorschlagHtml,
    vorschlagDienst,
    QZ_CSS,
  } = PebbleChatKarte.helfer;
  const ANZEIGEN = ["inline", "popup", "chat_page"];
  const AKTIVITAET = ["off", "collapsed", "expanded"];
  const SCHRITT_ICON = {
    context: "mdi:text-box-search-outline",
    request: "mdi:creation-outline",
    tool: "mdi:wrench-outline",
    local: "mdi:home-lightning-bolt-outline",
    confirm: "mdi:hand-back-right-outline",
    access: "mdi:key-variant",
    check: "mdi:alert-circle-outline",
  };
  const dauer = (ms) => (ms >= 1000 ? zahlFormat(ms / 1000, { maximumFractionDigits: 1 }) + " s" : Math.round(ms) + " ms");

  class ChatLeiste extends HTMLElement {
    static getConfigForm() {
      const auswahl = (name, werte, gruppe) => ({
        name,
        selector: { select: { mode: "dropdown", options: werte.map((value) => ({ value, label: tr(`bar.${gruppe}.${value}`) })) } },
      });
      const bereich = (title, icon, ...schema) => ({ type: "expandable", name: "", flatten: true, title, icon, schema });
      return {
        schema: [
          { name: "pipeline", selector: { assist_pipeline: {} } },
          bereich(
            tr("bar.section.input"),
            "mdi:form-textbox",
            { name: "agent_id", selector: { conversation_agent: {} } },
            { name: "placeholder", selector: { text: {} } },
            { name: "microphone", selector: { boolean: {} } },
          ),
          bereich(
            tr("bar.section.answer"),
            "mdi:message-reply-text-outline",
            auswahl("show_answer", ANZEIGEN, "show"),
            { name: "pebble_parts", selector: { boolean: {} } },
            {
              type: "grid",
              name: "",
              schema: [
                { name: "collapse_after", selector: { number: { min: 0, max: 600, step: 5, mode: "box", unit_of_measurement: "s" } } },
                { name: "max_height", selector: { number: { min: 120, max: 1200, step: 20, mode: "box", unit_of_measurement: "px" } } },
              ],
            },
          ),
          bereich(
            tr("bar.section.footer"),
            "mdi:dock-bottom",
            auswahl("activity", AKTIVITAET, "activity"),
            { name: "chat_link", selector: { boolean: {} } },
            { name: "chat_path", selector: { text: {} } },
          ),
        ],
        computeLabel: (s) => (TEXTE.en["bar.label." + s.name] !== undefined ? tr("bar.label." + s.name) : s.name),
        computeHelper: (s) => (TEXTE.en["bar.helper." + s.name] !== undefined ? tr("bar.helper." + s.name) : undefined),
      };
    }
    static getStubConfig() {
      return { microphone: true, show_answer: "inline", activity: "collapsed" };
    }
    getGridOptions() {
      return { columns: "full", rows: "auto" };
    }
    getCardSize() {
      return this._offen ? 5 : 1;
    }

    setConfig(config) {
      if (config.chat_path && !String(config.chat_path).startsWith("/")) throw new Error(tr("bar.helper.chat_path"));
      const altePipeline = this._config?.pipeline;
      this._config = {
        microphone: true,
        show_answer: "inline",
        collapse_after: 0,
        max_height: 360,
        activity: "collapsed",
        chat_link: false,
        ...config,
      };
      if (!ANZEIGEN.includes(this._config.show_answer)) this._config.show_answer = "inline";
      if (!AKTIVITAET.includes(this._config.activity)) this._config.activity = "collapsed";
      if (altePipeline !== this._config.pipeline || this._altAgent !== this._config.agent_id) {
        this._pipe = null;
        this._cid = null;
        this._hid = null;
      }
      this._altAgent = this._config.agent_id;
      if (this._root) {
        this._texteSetzen();
        this._zeichne();
      }
    }

    set hass(hass) {
      this._hass = hass;
      merkeHass(hass);
      this.toggleAttribute("dunkel", !!hass.themes?.darkMode);
      const sprache = JSON.stringify([hass.language, hass.locale]);
      if (!this._root) this._init();
      else if (this._sprache !== sprache) {
        this._texteSetzen();
        this._zeichne();
      }
      this._sprache = sprache;
      if (this._karteEl) hassGeben(this._karteEl, hass);
      if (!this._baUiVersucht) this._baUiLaden();
    }

    /** Schnittstelle von Better Assist erfragen (einmal); fehlt sie, bleibt es bei Pipeline bzw. conversation/process. */
    async _baUiLaden() {
      this._baUiVersucht = true;
      try {
        this._baUi = await this._hass.callWS({ type: "better_assist/ui" });
      } catch {
        this._baUi = null;
      }
    }

    /** Gesprächsagent: aus der Konfiguration, sonst der Agent der Pipeline, wenn er zu Better Assist gehört. */
    async _agent() {
      if (this._config.agent_id) return this._config.agent_id;
      const agenten = (this._baUi?.agents ?? []).map((a) => a.agent_id);
      if (!agenten.length) return null;
      const p = await this._pipeline();
      return (this._agentGemerkt = agenten.includes(p?.conversation_engine) ? p.conversation_engine : null);
    }

    connectedCallback() {
      if (this._root) this._zeichne();
    }
    disconnectedCallback() {
      this._stopRec(false);
      clearTimeout(this._zuTimer);
      clearTimeout(this._ablaufTimer);
      this._dialog()?.close?.();
    }

    // ---------- Aufbau ----------

    _init() {
      this._root = this.attachShadow({ mode: "open" });
      const form = (wo) => `<form class="eingabe" data-wo="${wo}">
      <input type="text" name="text" autocomplete="off" enterkeyhint="send">
      <button type="button" class="rund geist" data-act="mic"><ha-icon icon="mdi:microphone"></ha-icon></button>
      <button type="submit" class="rund" data-act="send"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
    </form>`;
      this._root.innerHTML = `<style>${CSS}</style>
      <div class="karte leiste">${form("leiste")}<div class="hinweis" hidden></div><div class="platz"></div></div>
      <dialog class="pop"><div class="popkopf">${form("pop")}</div><div class="hinweis" hidden></div><div class="platz"></div></dialog>`;
      this._root.addEventListener("submit", (e) => {
        e.preventDefault();
        const t = e.target.elements.text;
        this._senden(t.value);
        t.value = "";
      });
      this._root.addEventListener("click", (e) => this._klick(e));
      this._root.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this._offen && this._config.show_answer === "inline") this._zu();
      });
      // Wer mit der Antwort arbeitet, dem klappt sie nicht unter den Fingern zu.
      for (const ev of ["pointerdown", "focusin"]) this._root.addEventListener(ev, () => this._zuPlanen());
      const d = this._dialog();
      d.addEventListener("close", () => {
        if (this._offen && this._config.show_answer === "popup") {
          this._offen = false;
          this._zeichne();
        }
      });
      d.addEventListener("click", (e) => {
        if (e.target === d) d.close();
      }); // Klick auf den Hintergrund
      this._texteSetzen();
      this._zeichne();
    }

    _dialog() {
      return this._root?.querySelector("dialog");
    }

    _texteSetzen() {
      if (!this._root) return;
      const ph = this._config.placeholder || tr("bar.placeholder");
      // Nur bei Änderung setzen: neu gesetzt springt auf iOS sonst der Cursor im Feld.
      for (const i of this._root.querySelectorAll("input[name=text]")) {
        const p = this._rec ? tr("bar.mic.listening") : ph;
        if (i.placeholder !== p) i.placeholder = p;
        if (i.getAttribute("aria-label") !== ph) i.setAttribute("aria-label", ph);
      }
      for (const b of this._root.querySelectorAll("[data-act=send]")) b.setAttribute("aria-label", tr("bar.send"));
      for (const b of this._root.querySelectorAll("[data-act=mic]")) {
        b.hidden = this._config.microphone === false;
        b.setAttribute("aria-label", this._rec ? tr("bar.mic.stop") : tr("bar.mic"));
        b.classList.toggle("rec", !!this._rec);
        b.innerHTML = `<ha-icon icon="mdi:${this._rec ? "stop" : "microphone"}"></ha-icon>`;
      }
    }

    // ---------- Zeichnen ----------

    /** Der Antwortbereich hängt je nach Einstellung unter der Leiste oder im Pop-up. */
    _zeichne() {
      if (!this._root) return;
      this.style.setProperty("--bar-max-h", Math.max(120, Number(this._config.max_height) || 360) + "px");
      const pop = this._config.show_answer === "popup";
      const [unten, imPop] = this._root.querySelectorAll(".platz");
      const ziel = pop ? imPop : unten;
      (pop ? unten : imPop).innerHTML = "";
      const offen = !!(this._offen && this._a);
      this._root.querySelector(".leiste").classList.toggle("offen", offen && !pop);
      for (const b of this._root.querySelectorAll("[data-act=send]")) b.disabled = !!this._busy;
      if (!offen) {
        ziel.innerHTML = "";
        if (pop && this._dialog().open) this._dialog().close();
        return;
      }
      const a = this._a;
      const status = this._busy
        ? `<div class="status"><span class="punkte"><i></i><i></i><i></i></span>${esc(a.status || tr("bar.thinking"))}</div>`
        : "";
      // Geordnete Teile: Text und Karten im Wechsel; sonst der Text wie bisher.
      const text = a.teile?.length
        ? `<div class="text teile">${teileHtml(a.teile, "p")}</div>`
        : a.text.trim()
          ? `<div class="text">${fmt(a.text)}</div>`
          : "";
      const chips = (a.chips ?? [])
        .map(
          (c) =>
            `<span class="chip ${c.ok ? "ok" : "nein"}"><ha-icon icon="mdi:${c.ok ? "check" : "close-circle-outline"}"></ha-icon>${esc(c.text)}</span>`,
        )
        .join("");
      ziel.innerHTML = `<div class="antwort">
      <div class="kopf"><div class="frage">${esc(a.frage)}</div><button class="rund klein geist" data-act="zu" aria-label="${esc(tr("bar.close"))}"><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="inhalt">${a.sys ? `<div class="sys">${esc(a.sys)}</div>` : ""}${text}${status}${(a.events ?? []).map((t) => `<div class="sys">${esc(t)}</div>`).join("")}${quellenHtml(a.quellen, !!this._qOffen, "q")}${chips ? `<div class="chips">${chips}</div>` : ""}<div class="karten-platz"></div>${a.zugriff ? zugriffHtml(a.zugriff, "z", { admin: a.zugriff.admin ?? !!this._hass?.user?.is_admin, bot: this._botName(), hass: this._hass }) : ""}${(a.vorschlaege ?? []).map((p, j) => vorschlagHtml(p, String(j), { busy: !!p.busy, hass: this._hass })).join("")}${this._rueckfrageHtml(a.rueckfrage)}${optionenOffen(a.optionen) && !this._busy ? optionenHtml(a.optionen, "o", { bot: this._botName() }) : ""}</div>
      ${this._fussHtml(a)}
    </div>`;
      this._karteEinhaengen(ziel.querySelector(".karten-platz"));
      this._teileEinhaengen(ziel);
      if (pop && !this._dialog().open) this._dialog().showModal();
    }

    _rueckfrageHtml(r) {
      if (!r) return "";
      const ziele = (r.actions ?? [])
        .map((x) => x?.name || this._hass?.states?.[x?.entity_id]?.attributes?.friendly_name || x?.entity_id)
        .filter(Boolean);
      const unten =
        r.status === "pending"
          ? `<div class="rk"><button class="primaer" data-act="ja" ${r.busy ? "disabled" : ""}>${esc(tr("bar.confirm.run"))}</button><button class="dezent" data-act="nein" ${r.busy ? "disabled" : ""}>${esc(tr("bar.confirm.cancel"))}</button></div>`
          : `<div class="rs ${r.status}">${esc(tr({ approved: "bar.confirm.done", rejected: "bar.confirm.cancelled", expired: "bar.confirm.expired" }[r.status] || "bar.confirm.expired"))}</div>`;
      return `<div class="rueckfrage"><b>${esc(r.title || "")}</b>${ziele.length ? `<small>${esc(ziele.join(", "))}</small>` : ""}${unten}</div>`;
    }

    _fussHtml(a) {
      const modus = this._config.activity;
      const s = a.aktivitaet;
      const zeigen = modus !== "off" && !this._busy && s && (s.schritte.length || s.dauer);
      const link = this._config.chat_link && this._config.chat_path && (this._hid || this._cid);
      if (!zeigen && !link) return "";
      let akt = "";
      if (zeigen) {
        const teile = [
          s.schritte.length ? tr("bar.activity", { n: s.schritte.length }) : "",
          s.dauer ? dauer(s.dauer) : "",
          s.tokens ? tr("bar.activity.tokens", { n: zahlFormat(s.tokens) }) : "",
        ]
          .filter(Boolean)
          .join(" · ");
        const auf = this._aktivOffen ?? modus === "expanded";
        const liste =
          auf && s.schritte.length
            ? `<ol class="schritte">${s.schritte.map((x) => `<li class="${x.error ? "fehler" : ""}"><ha-icon icon="${SCHRITT_ICON[x.kind] || "mdi:circle-small"}"></ha-icon><span>${esc(x.title)}${x.info ? `<small>${esc(x.info)}</small>` : ""}</span>${x.ms ? `<em>${dauer(x.ms)}</em>` : ""}</li>`).join("")}</ol>`
            : "";
        akt = `<button class="akt" data-act="aktivitaet" aria-expanded="${auf}" ${s.schritte.length ? "" : "disabled"}><ha-icon icon="mdi:chevron-${auf ? "down" : "right"}"></ha-icon>${esc(teile)}</button>${liste}`;
      }
      const href = link ? this._chatUrl() : "";
      return `<div class="fuss"><div class="fz">${akt ? `<div class="aktwrap">${akt}</div>` : "<span></span>"}${link ? `<a href="${esc(href)}" data-act="chat">${esc(tr("bar.open_chat"))}<ha-icon icon="mdi:arrow-top-right"></ha-icon></a>` : ""}</div></div>`;
    }

    /** Karten aus den Teilen einhängen (je Antwort einmal angelegt). */
    async _teileEinhaengen(ziel) {
      const a = this._a;
      const plaetze = [...ziel.querySelectorAll(".hacard.teil")];
      if (!plaetze.length || !a?.teile) return;
      a.teilEls = a.teilEls || {};
      const helpers = await window.loadCardHelpers();
      for (const platz of plaetze) {
        const n = Number(platz.dataset.key.split(":t")[1]);
        let el = a.teilEls[n];
        if (!el) {
          const t = a.teile[n];
          if (!t?.konfig) continue;
          const cfg = teilConfig(t, !!this._config.pebble_parts, this._hass, this, platz.clientWidth);
          el = helpers.createCardElement(cfg);
          if (!customElements.get(el.localName)) {
            await Promise.race([customElements.whenDefined(el.localName), new Promise((r) => setTimeout(r, 5000))]);
            if (customElements.get(el.localName)) el = helpers.createCardElement(cfg);
          }
          if (this._a !== a) return;
          if (teilFehlt(el)) el = teilErsatz(t); // nicht zeichenbar: Klartext der Karte
          el = a.teilEls[n] ?? el;
          a.teilEls[n] = el;
          hassGeben(el, this._hass);
        }
        if (platz.isConnected) platz.appendChild(el);
      }
    }

    async _karteEinhaengen(platz) {
      const k = this._a?.karte;
      if (!platz || !k) return;
      const cfg = kartenConfig(k, this._hass, this);
      if (!cfg) return;
      const schl = JSON.stringify(cfg);
      if (this._karteSchl !== schl) {
        this._karteSchl = schl;
        const helpers = await window.loadCardHelpers();
        let el = helpers.createCardElement(cfg);
        // Nachgeladene HA-Karten (statistics-graph, weather-forecast …) erst nach dem Laden neu anlegen.
        if (!customElements.get(el.localName)) {
          await Promise.race([customElements.whenDefined(el.localName), new Promise((r) => setTimeout(r, 5000))]);
          if (customElements.get(el.localName)) el = helpers.createCardElement(cfg);
        }
        if (this._karteSchl !== schl) return; // inzwischen eine neue Antwort
        this._karteEl = el;
        hassGeben(el, this._hass);
      }
      if (platz.isConnected && this._karteEl) platz.appendChild(this._karteEl);
    }

    // ---------- Bedienung ----------

    _klick(e) {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act === "mic") return this._diktat(b.closest("form"));
      if (act === "zu") return this._zu();
      if (act === "ja" || act === "nein") return this._bestaetigen(act === "ja");
      if (act === "opt") return this._option(Number(String(b.dataset.id).split(":")[1]));
      if (act === "quellen") {
        this._qOffen = !this._qOffen;
        return this._zeichne();
      }
      if (act.startsWith("zug-")) return this._zugriff(act.slice(4));
      if (act === "aktivitaet") {
        this._aktivOffen = !(this._aktivOffen ?? this._config.activity === "expanded");
        return this._zeichne();
      }
      if (act === "chat") {
        e.preventDefault();
        return this._oeffnen(this._chatUrl());
      }
      if (act === "link") {
        e.preventDefault();
        return this._oeffnen(b.dataset.id);
      }
      if (act === "vs") {
        e.preventDefault();
        return this._vorschlag(Number(b.dataset.id), b.dataset.v);
      }
    }

    /** Knopf einer Vorschlagskarte (decide, draft, undo); die Karte zeigt danach den neuen Stand. */
    async _vorschlag(j, v) {
      const a = this._a;
      const p = a?.vorschlaege?.[j];
      if (!p || p.busy) return;
      const url = (q) => (typeof q.draft?.url === "string" && q.draft.url.startsWith("/") ? q.draft.url : null);
      if (v === "open") return url(p) && this._oeffnen(url(p));
      if (v === "undo" && !confirm(PebbleChatKarte.helfer.tr("chat.confirm.undo"))) return;
      p.busy = true;
      this._zeichne();
      try {
        const neu = await vorschlagDienst(this._hass, p, v);
        a.vorschlaege[j] = neu;
        if (v === "draft-view" && url(neu)) this._oeffnen(url(neu));
      } catch (e) {
        delete p.busy;
        (a.chips = a.chips || []).push({ ok: false, text: e?.message || String(e) });
      }
      this._zeichne();
    }

    _zu() {
      this._offen = false;
      clearTimeout(this._zuTimer);
      this._zeichne();
    }

    /** Auto-Einklappen nach der eingestellten Zeit – nicht während einer Antwort oder einer offenen Rückfrage. */
    _zuPlanen() {
      clearTimeout(this._zuTimer);
      const s = Number(this._config.collapse_after) || 0;
      if (
        !s ||
        !this._offen ||
        this._busy ||
        this._rec ||
        this._a?.rueckfrage?.status === "pending" ||
        (this._a?.zugriff && !this._a.zugriff.status) ||
        optionenOffen(this._a?.optionen) ||
        (this._a?.vorschlaege ?? []).some((p) => !p.status || p.status === "pending")
      )
        return;
      this._zuTimer = setTimeout(() => this._zu(), s * 1000);
    }

    _chatUrl() {
      const p = this._config.chat_path;
      // Die Chat-Seite von Better Assist erwartet ?conversation=, die Chat-Karte versteht beides.
      const name = /^\/better-assist(?:[/?#]|$)/.test(p) ? "conversation" : "conversation_id";
      const id = this._hid || this._cid; // die Chat-Seite sucht das Gespräch im Verlauf
      return id ? `${p}${p.includes("?") ? "&" : "?"}${name}=${encodeURIComponent(id)}` : p;
    }

    /** HA-Seite öffnen wie ein Klick in der Seitenleiste (ohne Neuladen). */
    _oeffnen(pfad) {
      if (!pfad?.startsWith("/")) return;
      this._dialog()?.close?.();
      history.pushState(null, "", pfad);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }

    _hinweis(text) {
      for (const h of this._root.querySelectorAll(".hinweis")) {
        h.textContent = text;
        h.hidden = false;
      }
      clearTimeout(this._hinweisTimer);
      this._hinweisTimer = setTimeout(() => {
        for (const h of this._root.querySelectorAll(".hinweis")) h.hidden = true;
      }, 5000);
    }

    async _pipeline() {
      if (!this._pipe)
        this._pipe = await this._hass.callWS({
          type: "assist_pipeline/pipeline/get",
          ...(this._config.pipeline ? { pipeline_id: this._config.pipeline } : {}),
        });
      return this._pipe;
    }

    // ---------- Frage und Antwort ----------

    /**
     * Antwortoption – immer über better_assist/choices/choose. reply: Antwort aus answer;
     * action/proposal: graue Zeile („Gewählt: …“), Ergebnisse und Rückfrage.
     */
    _option(n) {
      const a = this._a;
      const o = a?.optionen;
      const c = o?.liste?.[n];
      if (!c || !optionenOffen(o) || this._busy) return;
      o.gewaehlt = c.id;
      o.status = "chosen";
      const waehlen = () => this._hass.callWS({ type: "better_assist/choices/choose", choice_id: o.cid, option_id: c.id });
      if (c.kind === "reply") {
        return this._senden(c.label, {
          vorab: async () => {
            const r = await waehlen();
            return r?.answer && typeof r.answer === "object" ? r.answer : { text: "" };
          },
        });
      }
      const zeile = PebbleChatKarte.helfer.tr("chat.choice.chosen", { label: c.label });
      return this._senden(c.label, {
        sys: zeile,
        vorab: async () => {
          const r = await waehlen();
          if (typeof r?.text === "string" && r.text && this._a) this._a.sys = r.text;
          if (r?.error && this._a) this._a.chips.push({ ok: false, text: String(r.error) });
          return { text: "", done: r?.done ?? [], denied: r?.denied ?? [], ...(r?.confirm ? { confirm: r.confirm } : {}) };
        },
      });
    }

    /** Name des Assistenten für „… möchte lesen“: Name des Agenten bei Better Assist. */
    _botName() {
      const id = this._config?.agent_id || this._agentGemerkt;
      const agenten = this._baUi?.agents ?? [];
      return String(agenten.find((x) => x.agent_id === id)?.name || (agenten.length === 1 ? agenten[0].name : "")).replace(
        /^Better Assist\s+/i,
        "",
      );
    }

    /**
     * Zugriffsanfrage beantworten. Mit request_id über access/decide: Die Antwort kommt gleich mit (answer) –
     * graue Zeile plus Antwort. Ältere Karten: access/set und dieselbe Frage noch einmal.
     */
    async _zugriff(wahl) {
      const a = this._a;
      const k = a?.zugriff;
      const status = { ja: "allowed", immer: "always", nein: "denied", admin: "asked" }[wahl];
      if (!status || !k || (k.status && k.status !== "pending") || k.busy || this._busy) return;
      const zeile = PebbleChatKarte.helfer.tr(status === "always" ? "chat.access.allowed_always" : "chat.access.allowed_once", {
        was: zugriffWas(k, this._hass),
      });
      if (k.rid && (status === "allowed" || status === "always")) {
        return this._senden(a.frage, {
          sys: zeile,
          vorab: async () => {
            const res = await zugriffEntscheiden(this._hass, k, wahl);
            return res?.answer && typeof res.answer === "object" ? res.answer : { text: "" };
          },
        });
      }
      k.busy = true;
      this._zeichne();
      try {
        await zugriffEntscheiden(this._hass, k, wahl);
        k.status = status;
      } catch (e) {
        a.chips.push({ ok: false, text: e?.message || String(e) });
      }
      k.busy = false;
      if (!k.rid && (k.status === "allowed" || k.status === "always")) return this._senden(a.frage, { sys: zeile });
      this._zeichne();
      this._zuPlanen();
    }

    async _senden(roh, { sys = "", vorab = null } = {}) {
      const text = String(roh ?? "").trim();
      if (!text || this._busy || !this._hass) return;
      clearTimeout(this._zuTimer);
      clearTimeout(this._ablaufTimer);
      const a = (this._a = {
        frage: text,
        text: "",
        chips: [],
        status: "",
        karte: null,
        rueckfrage: null,
        aktivitaet: null,
        quellen: [],
        zugriff: null,
        sys,
      });
      const schritte = [];
      const geschaltet = [];
      const gezeigt = { gelesen: [], verlaeufe: [], extra: [] };
      const start = performance.now();
      this._karteSchl = null;
      this._karteEl = null;
      this._aktivOffen = undefined;
      this._qOffen = false;
      this._busy = true;
      this._offen = true;
      this._zeichne();
      let raf = 0;
      const neuZeichnen = () => {
        if (!raf)
          raf = requestAnimationFrame(() => {
            raf = 0;
            this._zeichne();
          });
      };
      let aktivitaet = null;
      try {
        const agent = await this._agent().catch(() => null);
        const sprache = this._hass.locale?.language || this._hass.language;
        if ((agent && this._baUi) || vorab) {
          // Eigene ID (kein ULID): HA übernimmt sie, und Verlauf und Gespräch behalten dieselbe ID.
          if (!this._hid) this._hid = "g-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
          // Gespräch: neueste conversation_id von HA; Verlauf: history_id.
          // vorab: Antwort aus access/decide statt chat/send.
          let r = vorab
            ? await vorab()
            : await baChatSenden(this._hass, {
                type: "better_assist/chat/send",
                text,
                agent_id: agent,
                conversation_id: this._cid || this._hid,
                history_id: this._hid,
                ...(sprache ? { language: sprache } : {}),
              });
          if (r.conversation_id) this._cid = r.conversation_id;
          // Älterer Stand ohne history_id speichert unter der conversation_id.
          this._hid = r.history_id || r.conversation_id || this._hid;
          a.text = r.text || "";
          a.quellen = quellenSaeubern(r.sources ?? r.activity?.sources);
          const teile = teileSaeubern(r.parts, r.cards);
          if (teile) {
            // Werte-Karten stehen in den Teilen; übrig bleiben Interaktionen (Zugriff, Optionen).
            r = {
              ...r,
              cards: (r.cards ?? []).filter((k) => ["access", "access_request", "remember", "choices", "proposal"].includes(k?.kind)),
            };
            a.teile = teile.liste;
            a.text = r.text || teile.text;
          }
          a.optionen = optionenAusKarten(r.cards);
          a.vorschlaege = vorschlaegeAusKarten(r.cards);
          a.events = baEvents(r.events);
          // Antwort von Better Assist (chat/send): dessen Karten sind geprüft.
          this._delta(
            a,
            { role: "tool_result", tool_name: "show", tool_result: { show: r.cards ?? [] } },
            geschaltet,
            gezeigt,
            schritte,
            true,
          );
          this._delta(
            a,
            {
              role: "tool_result",
              tool_name: "control",
              tool_result: { done: r.done ?? [], denied: r.denied ?? [], ...(r.confirm ? { confirm: r.confirm } : {}) },
            },
            geschaltet,
            gezeigt,
            schritte,
          );
          aktivitaet = r.activity && typeof r.activity === "object" ? r.activity : null;
        } else if (agent) {
          const r = await this._hass.callWS({
            type: "conversation/process",
            text,
            agent_id: agent,
            ...(sprache ? { language: sprache } : {}),
            ...(this._cid ? { conversation_id: this._cid } : {}),
          });
          if (r.conversation_id) this._cid = r.conversation_id;
          a.text = r.response?.speech?.plain?.speech || "";
          for (const z of r.response?.data?.success ?? []) if (z.type === "entity" && z.id) geschaltet.push(z.id);
        } else {
          const p = await this._pipeline().catch(() => null);
          await new Promise((fertig, fehler) => {
            let unsub = null,
              vorbei = false;
            const ende = (e) => {
              if (vorbei) return;
              vorbei = true;
              unsub?.();
              e ? fehler(e) : fertig();
            };
            this._hass.connection
              .subscribeMessage(
                (ev) => {
                  const d = ev.data || {};
                  if (ev.type === "intent-progress" && d.chat_log_delta) {
                    this._delta(a, d.chat_log_delta, geschaltet, gezeigt, schritte);
                    neuZeichnen();
                  } else if (ev.type === "intent-end") {
                    const o = d.intent_output || {};
                    if (o.conversation_id) this._cid = o.conversation_id;
                    const sp = o.response?.speech?.plain?.speech;
                    if (sp && !a.text.trim()) a.text = sp;
                    for (const z of o.response?.data?.success ?? []) if (z.type === "entity" && z.id) geschaltet.push(z.id);
                  } else if (ev.type === "error") ende(new Error(d.message || d.code || tr("bar.error")));
                  else if (ev.type === "run-end") ende();
                },
                {
                  type: "assist_pipeline/run",
                  start_stage: "intent",
                  end_stage: "intent",
                  input: { text },
                  ...(p?.id ? { pipeline: p.id } : {}),
                  ...(this._cid ? { conversation_id: this._cid } : {}),
                },
              )
              .then((u) => {
                unsub = u;
                if (vorbei) u();
              }, ende);
          });
        }
      } catch (e) {
        a.chips.push({ ok: false, text: e?.message || String(e) });
        if (vorab) a.sys = ""; // Entscheidung fehlgeschlagen: keine „Erlaubt“-Zeile
      }
      if (this._a !== a) return; // inzwischen eine neue Frage
      a.karte = this._eineKarte(geschaltet, gezeigt);
      if (!a.text.trim() && !a.karte && !a.chips.length && !a.rueckfrage && !a.zugriff && !a.sys) a.text = tr("bar.no_answer");
      a.aktivitaet = { schritte, dauer: performance.now() - start, tokens: 0 };
      a.status = "";
      this._busy = false;
      this._zeichne();
      if (this._config.activity !== "off") {
        if (aktivitaet) this._aktivitaetUebernehmen(a, aktivitaet);
        else this._aktivitaetLaden(a, start);
      }
      if (a.rueckfrage) this._ablaufPlanen(a.rueckfrage);
      if (this._config.show_answer === "chat_page" && this._config.chat_path && !a.rueckfrage && !a.zugriff)
        return this._oeffnen(this._chatUrl());
      this._zuPlanen();
    }

    /**
     * Ein chat_log_delta auswerten wie die Chat-Karte: Text, Werkzeugaufrufe (für Status und Aktivität),
     * Ergebnisse (show, done, denied) und eine Rückfrage (confirm).
     */
    _delta(a, d, geschaltet, gezeigt, schritte, vertraut = false) {
      if (typeof d.content === "string") a.text += d.content;
      for (const t of d.tool_calls ?? []) {
        const name = t?.tool_name || t?.name;
        if (!name) continue;
        a.status = tr("bar.running", { tool: name });
        schritte.push({ kind: "tool", title: name });
      }
      if (d.role !== "tool_result") return;
      const r = d.tool_result ?? d.result ?? {};
      const daten = r.data ?? r;
      const werkzeug = d.tool_name || "";
      a.status = tr("bar.thinking");
      const treffer = (daten.entities ?? []).filter((x) => x?.entity_id && !x.error);
      if (werkzeug === "get_state" && (!daten.query || treffer.length <= 4)) gezeigt.gelesen.push(...treffer.map((x) => x.entity_id));
      if (werkzeug === "history" && daten.entity_id && !daten.error)
        gezeigt.verlaeufe.push({ typ: "verlauf", entity_ids: [daten.entity_id], stunden: daten.hours || 24 });
      const gesperrt = new Set(daten.skipped ?? []);
      for (const k of (daten.show ?? []).slice(0, 4)) {
        const z = showEintrag(k, gesperrt, vertraut);
        if (z?.karte.typ === "freigabe") {
          a.zugriff = a.zugriff || z.karte;
          continue;
        } // Zugriffsanfrage: eigene Karte unter der Antwort
        if (!z || z.karte.typ === "merken") continue; // „Merken?“ gibt es nur in der Chat-Karte
        if (z.wohin === "gelesen") gezeigt.gelesen.push(...z.karte.entity_ids);
        else gezeigt[z.wohin].push(z.karte);
      }
      for (const x of daten.done ?? []) if (x?.entity_id) geschaltet.push(x.entity_id);
      for (const x of daten.success ?? []) if (x?.type === "entity" && x.id) geschaltet.push(x.id);
      this._abgelehnt(a, daten.denied);
      const c = daten.confirm;
      if (c && typeof c === "object" && c.id && c.status === "pending") {
        a.rueckfrage = {
          id: c.id,
          title: c.title,
          actions: Array.isArray(c.actions) ? c.actions : [],
          status: "pending",
          bis: Date.now() + (Number(c.seconds) || 60) * 1000,
        };
      }
      const fehler = typeof r.error === "string" ? r.error : r.error ? daten.error_text || daten.error : "";
      if (fehler && werkzeug !== "show") a.chips.push({ ok: false, text: String(fehler) });
    }

    _abgelehnt(a, liste) {
      for (const x of liste ?? []) {
        const wer = x?.name || this._hass.states[x?.entity_id]?.attributes?.friendly_name || x?.entity_id || "";
        a.chips.push({ ok: false, text: [wer, x?.reason || tr("bar.not_allowed")].filter(Boolean).join(": ") });
      }
    }

    /** Höchstens eine Karte: geschaltete Geräte, sonst die erste gewünschte Karte, sonst ein Verlauf, sonst gelesene Werte. */
    _eineKarte(geschaltet, gezeigt) {
      const da = (id) => !!this._hass.states[id];
      const ids = [...new Set(geschaltet)].filter(da).slice(0, 4);
      if (ids.length) return { typ: "kachel", entity_ids: ids };
      for (const k of [...gezeigt.extra, ...gezeigt.verlaeufe]) {
        const e = k.entity_ids.filter(da);
        if (e.length || k.typ === "eigene") return { ...k, entity_ids: e };
      }
      const gelesen = [...new Set(gezeigt.gelesen)].filter(da);
      if (gelesen.length)
        return gelesen.length > 4 ? { typ: "liste", entity_ids: gelesen.slice(0, 12) } : { typ: "kachel", entity_ids: gelesen };
      return null;
    }

    // ---------- Rückfrage ----------

    _ablaufPlanen(r) {
      clearTimeout(this._ablaufTimer);
      this._ablaufTimer = setTimeout(
        () => {
          if (r.status !== "pending") return;
          r.status = "expired";
          this._zeichne();
          this._zuPlanen();
        },
        Math.max(0, r.bis - Date.now()),
      );
    }

    async _bestaetigen(ja) {
      const a = this._a;
      const r = a?.rueckfrage;
      if (!r || r.status !== "pending" || r.busy) return;
      r.busy = true;
      this._zeichne();
      try {
        const res = await this._hass.callWS({
          type: "call_service",
          domain: "better_assist",
          service: "confirm",
          service_data: { confirmation_id: r.id, approve: ja },
          return_response: true,
        });
        const o = res?.response ?? {};
        r.status = o.confirmation?.status && o.confirmation.status !== "pending" ? o.confirmation.status : ja ? "approved" : "rejected";
        const ids = (o.done ?? [])
          .map((x) => x?.entity_id)
          .filter((id) => id && this._hass.states[id])
          .slice(0, 4);
        if (ids.length) {
          a.karte = { typ: "kachel", entity_ids: ids };
          this._karteSchl = null;
        }
        this._abgelehnt(a, o.denied);
      } catch (e) {
        a.chips.push({ ok: false, text: e?.message || String(e) });
        if (Date.now() > r.bis) r.status = "expired";
      }
      r.busy = false;
      clearTimeout(this._ablaufTimer);
      this._zeichne();
      this._zuPlanen();
    }

    // ---------- Aktivität ----------

    /**
     * Bietet der Agent eine Aktivitäts-Schnittstelle (better_assist/activity), ersetzt ihr Eintrag zu diesem
     * Durchlauf die eigene Messung. Gibt es sie nicht, bleibt es bei Werkzeugaufrufen und Gesamtdauer.
     */
    async _aktivitaetLaden(a, start) {
      if (!(this._hid || this._cid) || this._keineAktivitaet) return;
      try {
        const r = await this._hass.callWS({ type: "better_assist/activity", conversation_id: this._hid || this._cid, limit: 1 });
        const rec = (r?.records ?? []).at(-1);
        if (!rec || this._a !== a) return;
        // Nur ein Eintrag aus diesem Durchlauf (nicht der vorige, falls dieser nicht gespeichert wurde).
        const t = Date.parse(rec.time);
        if (Number.isFinite(t) && t < Date.now() - (performance.now() - start) - 5000) return;
        this._aktivitaetUebernehmen(a, rec);
      } catch (e) {
        if (/unknown/i.test(e?.code || "") || /unknown command/i.test(e?.message || "")) this._keineAktivitaet = true;
      }
    }

    /** Aktivitäts-Eintrag (Format Version 1) in Schritte, Dauer und Tokens übersetzen. */
    _aktivitaetUebernehmen(a, rec) {
      {
        const schritte = (rec.steps ?? []).map((s) => {
          const info =
            s.kind === "context" && Number(s.entities)
              ? tr("bar.activity.entities", { n: s.entities })
              : Array.isArray(s.entities) && s.entities.length
                ? s.entities
                    .slice(0, 4)
                    .map((id) => this._hass.states[id]?.attributes?.friendly_name || id)
                    .join(", ")
                : s.error
                  ? String(s.error)
                  : s.detail
                    ? String(s.detail)
                    : "";
          return {
            kind: s.kind,
            title: s.title || s.tool || tr("bar.step." + s.kind),
            info,
            ms: Number(s.duration_ms) || 0,
            error: !!s.error,
          };
        });
        const c = rec.cost || {};
        a.aktivitaet = {
          schritte,
          dauer: Number(rec.duration_ms) || a.aktivitaet?.dauer || 0,
          tokens: (Number(c.tokens_in) || 0) + (Number(c.tokens_out) || 0),
        };
        this._zeichne();
      }
    }

    // ---------- Diktat (nur Spracherkennung, kein Vorlesen) ----------

    async _diktat(form) {
      if (this._rec) return this._stopRec(true);
      if (this._busy) return;
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return this._hinweis(tr("bar.mic.https"));
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (e) {
        return this._hinweis(tr(e?.name === "NotFoundError" ? "bar.mic.none" : "bar.mic.blocked"));
      }
      const p = await this._pipeline().catch(() => null);
      const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const rec = (this._rec = { stream, ctx, proc, handler: null, queue: [], unsub: null, done: false });
      this._texteSetzen();
      const send = (pcm) => {
        if (rec.handler === null) return rec.queue.push(pcm);
        const buf = new Uint8Array(pcm.byteLength + 1);
        buf[0] = rec.handler;
        buf.set(new Uint8Array(pcm.buffer), 1);
        this._hass.connection.socket.send(buf);
      };
      proc.onaudioprocess = (e) => {
        if (!rec.done) send(toPcm16(e.inputBuffer.getChannelData(0), ctx.sampleRate));
      };
      src.connect(proc);
      proc.connect(ctx.destination);
      const stopTimer = setTimeout(() => this._stopRec(true), 30_000);
      try {
        rec.unsub = await this._hass.connection.subscribeMessage(
          (ev) => {
            if (ev.type === "run-start") {
              rec.handler = ev.data.runner_data.stt_binary_handler_id;
              rec.queue.splice(0).forEach(send);
            } else if (ev.type === "stt-vad-end" || ev.type === "stt-end") this._stopRec(false);
            if (ev.type === "stt-end") {
              clearTimeout(stopTimer);
              rec.unsub?.();
              const text = ev.data?.stt_output?.text?.trim();
              if (!text) return this._hinweis(tr("bar.mic.nothing"));
              if (form) form.elements.text.value = "";
              this._senden(text);
            } else if (ev.type === "error") {
              clearTimeout(stopTimer);
              this._stopRec(false);
              rec.unsub?.();
              this._hinweis(ev.data?.code === "stt-no-text-recognized" ? tr("bar.mic.nothing") : ev.data?.message || tr("bar.error"));
            }
          },
          {
            type: "assist_pipeline/run",
            start_stage: "stt",
            end_stage: "stt",
            input: { sample_rate: ctx.sampleRate },
            ...(p?.id ? { pipeline: p.id } : {}),
          },
        );
      } catch (e) {
        clearTimeout(stopTimer);
        this._stopRec(false);
        this._hinweis(e?.message || String(e));
      }
    }

    /** Aufnahme beenden; mit flush=true HA das Ende der Aufnahme melden. */
    _stopRec(flush = true) {
      const rec = this._rec;
      if (!rec || rec.done) return;
      rec.done = true;
      if (flush && rec.handler !== null) this._hass.connection.socket.send(new Uint8Array([rec.handler]));
      rec.proc.disconnect();
      rec.stream.getTracks().forEach((t) => t.stop());
      rec.ctx.close().catch(() => {});
      this._rec = null;
      this._texteSetzen();
    }
  }

  const CSS = `
${TOKEN_CSS}
${QZ_CSS}
.sys{font-size:12.5px;color:var(--pb-text3);text-align:center;padding:2px 0 4px}
.zugang{box-shadow:none;background:var(--pb-flaeche)}.zugang .zb2{background:var(--pb-karte)}
:host{display:block;font-family:var(--pb-font);color:var(--pb-text);-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
[hidden]{display:none!important}
ha-icon{--mdc-icon-size:20px;display:inline-flex}
/* HA setzt user-select:none auf der Dashboard-Ebene; Frage, Antwort und Karte sollen markierbar sein. */
.antwort{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
button{-webkit-user-select:none;user-select:none}
.karte{background:var(--pb-karte);border-radius:var(--pb-radius);box-shadow:var(--pb-schatten),inset 0 0 0 var(--pb-rahmen-breite) var(--pb-rahmen-farbe);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe)}
.leiste{padding:6px}
.eingabe{display:flex;gap:6px;align-items:center}
.eingabe input{flex:1;min-width:0;height:44px;border:0;border-radius:22px;padding:0 16px;font:16px var(--pb-font);color:var(--pb-text);background:var(--pb-flaeche);outline:none}
.eingabe input:focus-visible{box-shadow:inset 0 0 0 1.5px var(--pb-akzent)}
.eingabe input::placeholder{color:var(--pb-text3)}
.rund{width:44px;height:44px;border-radius:50%;border:0;padding:0;flex:none;display:grid;place-items:center;cursor:pointer;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf)}
.rund.geist{background:none;color:var(--pb-text2)}
.rund.geist:hover{background:var(--pb-flaeche)}
.rund.klein{width:32px;height:32px}.rund.klein ha-icon{--mdc-icon-size:18px}
.rund:disabled{opacity:.4;cursor:default}
.rund.rec{background:var(--pb-rot);color:var(--pb-auf-farbe);animation:puls 1.2s infinite}
@keyframes puls{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--pb-rot) 45%,transparent)}70%{box-shadow:0 0 0 10px transparent}100%{box-shadow:0 0 0 0 transparent}}
.hinweis{font-size:13px;color:var(--pb-text2);padding:6px 12px 2px}
.antwort{padding:4px 8px 6px}
.leiste.offen .antwort{border-top:1px solid var(--pb-linie);margin-top:6px}
.kopf{display:flex;align-items:center;gap:8px;padding:6px 0 2px}
.frage{flex:1;min-width:0;font-size:13px;color:var(--pb-text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inhalt{max-height:var(--bar-max-h,360px);overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:2px 0 4px;overscroll-behavior:contain}
.teile .teil{margin:8px 0;--ha-card-box-shadow:none}.teile .tt+.tt{margin-top:8px}
.text{font-size:15px;line-height:1.45;overflow-wrap:anywhere}
.text a{color:var(--pb-akzent-text);text-decoration:underline;text-underline-offset:2px}
.text ul,.text ol{margin:4px 0;padding-left:20px}.text li{margin:2px 0}
.text code{background:var(--pb-flaeche);padding:1px 5px;border-radius:6px;font-size:.92em}
.text .tab{display:flex;flex-direction:column;gap:4px;margin:4px 0}.text .tz{display:flex;flex-wrap:wrap;gap:4px 10px}.text .tz span{color:var(--pb-text2)}
.status{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--pb-text2)}
.punkte{display:inline-flex;gap:3px}.punkte i{width:5px;height:5px;border-radius:50%;background:currentColor;animation:punkt 1.2s infinite ease-in-out}
.punkte i:nth-child(2){animation-delay:.15s}.punkte i:nth-child(3){animation-delay:.3s}
@keyframes punkt{0%,80%,100%{opacity:.25}40%{opacity:1}}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 12px 0 9px;border-radius:999px;background:var(--pb-flaeche);font-size:12.5px;font-weight:600}
.chip ha-icon{--mdc-icon-size:16px}.chip.ok ha-icon{color:var(--pb-gruen)}.chip.nein ha-icon{color:var(--pb-rot)}
.karten-platz:empty{display:none}
.rueckfrage{display:flex;flex-direction:column;gap:4px;padding:12px;border-radius:var(--pb-r-m);background:var(--pb-flaeche)}
.rueckfrage b{font-size:14px;font-weight:600}.rueckfrage small{font-size:12.5px;color:var(--pb-text2)}
.rk{display:flex;gap:8px;align-items:center;margin-top:6px}
.primaer{border:0;border-radius:999px;min-height:36px;padding:0 18px;font:600 14px var(--pb-font);background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);cursor:pointer}
.dezent{border:0;background:none;min-height:36px;padding:0 10px;font:500 14px var(--pb-font);color:var(--pb-text2);cursor:pointer}
.primaer:disabled,.dezent:disabled{opacity:.5;cursor:default}
.rs{font-size:13px;font-weight:600;color:var(--pb-text2);margin-top:4px}.rs.approved{color:var(--pb-gruen)}.rs.rejected,.rs.expired{color:var(--pb-text3)}
.fuss{border-top:1px solid var(--pb-linie);margin-top:6px;padding-top:4px}
.fz{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.aktwrap{min-width:0;flex:1}
.akt{border:0;background:none;padding:4px 0;font:12.5px var(--pb-font);color:var(--pb-text3);display:inline-flex;align-items:center;gap:2px;cursor:pointer}
.akt:disabled{cursor:default}.akt ha-icon{--mdc-icon-size:16px}.akt:disabled ha-icon{display:none}
.schritte{list-style:none;margin:2px 0 4px;padding:0;display:flex;flex-direction:column;gap:2px}
.schritte li{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:var(--pb-text2);padding:3px 0}
.schritte li ha-icon{--mdc-icon-size:15px;color:var(--pb-text3);margin-top:1px}
.schritte li span{flex:1;min-width:0;overflow-wrap:anywhere}.schritte small{display:block;color:var(--pb-text3)}
.schritte em{font-style:normal;color:var(--pb-text3);font-variant-numeric:tabular-nums}
.schritte li.fehler,.schritte li.fehler ha-icon{color:var(--pb-rot)}
.fz a{flex:none;display:inline-flex;align-items:center;gap:2px;padding:4px 0;font-size:12.5px;font-weight:600;color:var(--pb-akzent-text);text-decoration:none}
.fz a ha-icon{--mdc-icon-size:15px}
dialog.pop{width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 48px);border:0;border-radius:var(--pb-radius);padding:8px;background:var(--pb-karte-voll);color:var(--pb-text);font-family:var(--pb-font);box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:auto}
dialog.pop::backdrop{background:rgba(0,0,0,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
`;

  return ChatLeiste;
})();
