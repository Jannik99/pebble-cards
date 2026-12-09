/* ───────────────────────── pebble-alarm-clock-card ─────────────────────────
 * Wecker mit Wochenplan: nächste Weckzeit groß, Knopf „Morgen überspringen“ (einmalig), Wochenleiste zum
 * Antippen (Tag an/aus) und aufklappbare Zeiten je Tag mit „Mo–Fr gleich“. Regeln als Schalter darunter.
 * Erwartet Helfer nach einem Namensschema (Namen per Optionen änderbar, siehe Editor).
 */
// Kürzel sind Teil der Entitätsnamen (input_boolean.wecken_mo …) und bleiben deutsch; angezeigt wird alarm.day.* / alarm.day_long.*.
const WECK_TAGE = ["mo", "di", "mi", "do", "fr", "sa", "so"];

texte({
  "alarm.day.mo": ["Mon", "Mo"],
  "alarm.day.di": ["Tue", "Di"],
  "alarm.day.mi": ["Wed", "Mi"],
  "alarm.day.do": ["Thu", "Do"],
  "alarm.day.fr": ["Fri", "Fr"],
  "alarm.day.sa": ["Sat", "Sa"],
  "alarm.day.so": ["Sun", "So"],
  "alarm.day_long.mo": ["Monday", "Montag"],
  "alarm.day_long.di": ["Tuesday", "Dienstag"],
  "alarm.day_long.mi": ["Wednesday", "Mittwoch"],
  "alarm.day_long.do": ["Thursday", "Donnerstag"],
  "alarm.day_long.fr": ["Friday", "Freitag"],
  "alarm.day_long.sa": ["Saturday", "Samstag"],
  "alarm.day_long.so": ["Sunday", "Sonntag"],
  "alarm.label.next": ["“Next alarm” sensor (timestamp)", "Sensor „nächster Wecker“ (Zeitstempel)"],
  "alarm.label.skip": ["“Skip on” helper (date)", "Helfer „überspringen am“ (Datum)"],
  "alarm.label.day_prefix": ["Prefix day on/off (…_mo to …_so)", "Präfix Tag an/aus (…_mo bis …_so)"],
  "alarm.label.time_prefix": ["Prefix time (…_mo to …_so)", "Präfix Uhrzeit (…_mo bis …_so)"],
  "alarm.label.switches": ["Rules below (switches)", "Regeln darunter (Schalter)"],
  "alarm.label.expanded": ["Show times expanded", "Zeiten aufgeklappt zeigen"],
  "alarm.default_title": ["Alarm clock", "Wecker"],
  "alarm.today": ["Today", "Heute"],
  "alarm.tomorrow": ["Tomorrow", "Morgen"],
  // Mitten im Satz („Skip tomorrow“); im Deutschen wie am Satzanfang.
  "alarm.today_mid": ["today", "Heute"],
  "alarm.tomorrow_mid": ["tomorrow", "Morgen"],
  "alarm.in": [(v) => `in ${v.std ? `${v.std} h ` : ""}${v.min} min`, (v) => `in ${v.std ? `${v.std} Std. ` : ""}${v.min} Min.`],
  "alarm.off": ["Off", "Aus"],
  "alarm.none": ["No alarm in the next few days", "Kein Wecker in den nächsten Tagen"],
  "alarm.skipped": ["{day} skipped", "{day} übersprungen"],
  "alarm.wake_anyway": ["Wake me anyway", "Doch wecken"],
  "alarm.skip": ["Skip {day}", "{day} überspringen"],
  "alarm.day_state": ["{day} {state}", "{day} {state}"],
  "alarm.on": ["on", "an"],
  "alarm.day_off": ["off", "aus"],
  "alarm.time_aria": ["Alarm time {day}", "Weckzeit {day}"],
  "alarm.weekdays_like_monday": ["Mon–Fri like Monday", "Mo–Fr wie Montag"],
  "alarm.weekdays_only": ["Mon–Fri only", "Nur Mo–Fr"],
  "alarm.every_day": ["Every day", "Jeden Tag"],
  "alarm.less": ["Less", "Weniger"],
  "alarm.change_times": ["Change times", "Zeiten ändern"],
});

class PebbleWeckerKarte extends PebbleKarte {
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "next", selector: { entity: { domain: "sensor" } } },
        { name: "skip", selector: { entity: { domain: "input_datetime" } } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "day_prefix", selector: { text: {} } },
            { name: "time_prefix", selector: { text: {} } },
          ],
        },
        { name: "switches", selector: { entity: { domain: ["input_boolean", "automation", "switch"], multiple: true } } },
        { name: "expanded", selector: { boolean: {} } },
      ],
      computeLabel: label(
        Object.fromEntries(["next", "skip", "day_prefix", "time_prefix", "switches", "expanded"].map((k) => [k, tr("alarm.label." + k)])),
      ),
    };
  }
  static getStubConfig() {
    return { title: tr("alarm.default_title"), switches: ["input_boolean.wecklicht_aktiv", "input_boolean.wecker_feiertage_frei"] };
  }
  getGridOptions() {
    return { columns: 12, rows: "auto" };
  }
  get _c() {
    const c = this.config;
    return {
      next: c.next || "sensor.wecker_naechster",
      skip: c.skip || "input_datetime.wecker_ueberspringen",
      tag: c.day_prefix || "input_boolean.wecken_",
      zeit: c.time_prefix || "input_datetime.weckzeit_",
      schalter: c.switches || [],
    };
  }
  _entitaeten() {
    const k = this._c;
    return [k.next, k.skip, ...k.schalter, ...WECK_TAGE.flatMap((t) => [k.tag + t, k.zeit + t])];
  }
  _verbinden() {
    this._uhr = setInterval(() => {
      if (this.shadowRoot.activeElement?.tagName === "INPUT") return;
      this._html_alt = null;
      this._zeichne();
    }, 60000);
  }
  _trennen() {
    clearInterval(this._uhr);
  }
  _css() {
    return (
      BEDIEN_CSS +
      `
      .k { padding: 18px 18px 14px; }
      .kopf { display: flex; align-items: center; gap: 14px; }
      .sym { width: 48px; height: 48px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; background: var(--pb-akzent-fuell); color: var(--pb-akzent-auf); }
      .sym.aus { background: var(--pb-flaeche); color: var(--pb-text3); }
      .sym ha-icon { --mdc-icon-size: 26px; }
      .wann { flex: 1; min-width: 0; }
      .zeit { font-size: 34px; font-weight: 650; letter-spacing: -1px; line-height: 1.05; font-variant-numeric: tabular-nums; }
      .zeit small { font-size: 17px; font-weight: 600; letter-spacing: 0; color: var(--pb-text2); margin-left: 6px; }
      .unter { font-size: 13px; color: var(--pb-text2); margin-top: 3px; }
      .unter b { color: var(--pb-akzent-text); font-weight: 600; }
      .skip { flex-shrink: 0; border-radius: 999px; padding: 10px 14px; min-height: 40px; font-size: 14px; font-weight: 600; background: var(--pb-flaeche); color: var(--pb-text); display: inline-flex; align-items: center; gap: 6px; }
      .skip ha-icon { --mdc-icon-size: 18px; }
      .skip.aktiv { background: var(--pb-akzent-flaeche); color: var(--pb-akzent-text); }
      .woche { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-top: 16px; }
      .tag { border-radius: 14px; padding: 8px 0 7px; text-align: center; background: var(--pb-flaeche); color: var(--pb-text2); }
      .tag b { display: block; font-size: 13px; font-weight: 650; }
      .tag span { display: block; font-size: 11.5px; margin-top: 2px; font-variant-numeric: tabular-nums; }
      .tag.an { background: var(--pb-akzent-fuell); color: var(--pb-akzent-auf); }
      .tag.skip-tag { background: var(--pb-akzent-flaeche); color: var(--pb-akzent-text); text-decoration: line-through; }
      .tag.naechst { box-shadow: inset 0 0 0 2px var(--pb-akzent); }
      .mehr { display: flex; align-items: center; justify-content: center; gap: 4px; margin: 10px auto 0; font-size: 13px; font-weight: 600; color: var(--pb-text2); padding: 6px 10px; border-radius: 10px; }
      .mehr ha-icon { --mdc-icon-size: 18px; transition: transform .2s; }
      .mehr.offen ha-icon { transform: rotate(180deg); }
      .liste { margin-top: 6px; }
      .z { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid var(--pb-linie); }
      .z .n { flex: 1; font-size: 15px; font-weight: 500; }
      .z.aus .n, .z.aus input { color: var(--pb-text3); }
      input[type=time] { font: 600 16px var(--pb-font); color: var(--pb-text); background: var(--pb-flaeche); border: 0; border-radius: 10px; padding: 7px 10px; min-height: 36px; font-variant-numeric: tabular-nums; color-scheme: light dark; }
      .regeln { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
      .chip { border-radius: 999px; padding: 8px 12px; font-size: 13px; font-weight: 600; background: var(--pb-flaeche); color: var(--pb-text); display: inline-flex; align-items: center; gap: 6px; }
      .chip ha-icon { --mdc-icon-size: 16px; color: var(--pb-akzent); }
      .schalterzeile { display: flex; align-items: center; gap: 12px; padding: 10px 0 2px; border-top: 1px solid var(--pb-linie); margin-top: 12px; }
      .schalterzeile + .schalterzeile { margin-top: 0; }
      .schalterzeile .n { flex: 1; font-size: 15px; }
      @media (max-width: 480px) { .kopf { flex-wrap: wrap; } .skip { order: 3; width: 100%; justify-content: center; margin-top: 4px; } .zeit { font-size: 30px; } .tag span { font-size: 10.5px; } .woche { gap: 4px; } }
    `
    );
  }
  /** Tage ab heute mit Plan: [{key, datum (YYYY-MM-DD), an, zeit}] */
  _plan() {
    const h = this._hass,
      k = this._c;
    return WECK_TAGE.map((t, i) => {
      const zeit = h.states[k.zeit + t]?.state || "";
      return {
        t,
        kurz: tr("alarm.day." + t),
        lang: tr("alarm.day_long." + t),
        i,
        an: h.states[k.tag + t]?.state === "on",
        zeit: /^\d\d:\d\d/.test(zeit) ? zeit.slice(0, 5) : "–:–",
      };
    });
  }
  _html() {
    const h = this._hass,
      k = this._c,
      c = this.config;
    const plan = this._plan();
    const n = h.states[k.next];
    const naechst = n && !["unknown", "unavailable", "None", ""].includes(n.state) ? new Date(n.state) : null;
    const skip = h.states[k.skip]?.state || "";
    const heute = new Date();
    heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const tagName = (d, mitte = false) => {
      const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - heute) / 864e5);
      return diff === 0
        ? tr(mitte ? "alarm.today_mid" : "alarm.today")
        : diff === 1
          ? tr(mitte ? "alarm.tomorrow_mid" : "alarm.tomorrow")
          : tr("alarm.day_long." + WECK_TAGE[(new Date(d).getDay() + 6) % 7]);
    };
    const skipAktiv = /^\d{4}-\d\d-\d\d$/.test(skip) && skip >= iso(heute);
    const skipDatum = skipAktiv ? new Date(skip + "T00:00:00") : null;
    // Hauptzeile
    let zeit, unter;
    if (naechst) {
      const rest = Math.max(0, Math.round((naechst - Date.now()) / 60000));
      const std = Math.floor(rest / 60),
        min = rest % 60;
      zeit = `${esc(fmtUhrzeit(naechst))}<small>${esc(tagName(naechst))}</small>`;
      unter = esc(tr("alarm.in", { std, min }));
    } else {
      zeit = esc(tr("alarm.off"));
      unter = esc(tr("alarm.none"));
    }
    if (skipAktiv) unter += ` · <b>${esc(tr("alarm.skipped", { day: tagName(skipDatum) }))}</b>`;
    // Knopf
    const zielTag = skipAktiv ? null : naechst;
    const knopf = skipAktiv
      ? `<button class="skip aktiv" id="skip"><ha-icon icon="mdi:alarm-check"></ha-icon><span>${esc(tr("alarm.wake_anyway"))}</span></button>`
      : zielTag
        ? `<button class="skip" id="skip"><ha-icon icon="mdi:alarm-off"></ha-icon><span>${esc(tr("alarm.skip", { day: tagName(zielTag, true) }))}</span></button>`
        : "";
    // Woche (Mo–So), nächster Tag markiert
    const naechstIdx = naechst ? (naechst.getDay() + 6) % 7 : -1;
    const skipIdx = skipAktiv && (skipDatum - heute) / 864e5 < 7 ? (skipDatum.getDay() + 6) % 7 : -1;
    const woche = plan
      .map(
        (p) =>
          `<div class="tag ${p.an ? "an" : ""} ${p.i === skipIdx && p.an ? "skip-tag" : ""} ${p.i === naechstIdx ? "naechst" : ""}" data-tag="${p.t}" role="switch" aria-checked="${p.an}" aria-label="${esc(tr("alarm.day_state", { day: p.lang, state: tr(p.an ? "alarm.on" : "alarm.day_off") }))}"><b>${esc(p.kurz)}</b><span>${p.an ? p.zeit : esc(tr("alarm.day_off"))}</span></div>`,
      )
      .join("");
    const offen = this._offen ?? !!c.expanded;
    const liste = offen
      ? `<div class="liste">${plan.map((p) => `<div class="z ${p.an ? "" : "aus"}"><div class="n">${esc(p.lang)}</div><input type="time" data-zeit="${p.t}" value="${p.zeit.includes("–") ? "" : p.zeit}" aria-label="${esc(tr("alarm.time_aria", { day: p.lang }))}"><div class="schalter ${p.an ? "an" : ""}" data-tag="${p.t}" role="switch" tabindex="0" aria-checked="${p.an}" aria-label="${esc(p.lang)}"></div></div>`).join("")}
      <div class="regeln"><button class="chip" id="werktage"><ha-icon icon="mdi:content-copy"></ha-icon>${esc(tr("alarm.weekdays_like_monday"))}</button><button class="chip" id="nurwerktage"><ha-icon icon="mdi:briefcase-outline"></ha-icon>${esc(tr("alarm.weekdays_only"))}</button><button class="chip" id="alle"><ha-icon icon="mdi:calendar-week"></ha-icon>${esc(tr("alarm.every_day"))}</button></div></div>`
      : "";
    const schalter = k.schalter
      .map((id, i) => {
        const st = h.states[id];
        if (!st) return "";
        const an = istAn(st);
        return `<div class="schalterzeile"><div class="n">${esc(name(h, id))}</div><div class="schalter ${an ? "an" : ""}" data-s="${i}" role="switch" tabindex="0" aria-checked="${an}" aria-label="${esc(name(h, id))}"></div></div>`;
      })
      .join("");
    return `${c.title ? `<div class="titel">${esc(c.title)}</div>` : ""}<div class="karte k">
      <div class="kopf"><div class="sym ${naechst ? "" : "aus"}"><ha-icon icon="mdi:${naechst ? "alarm" : "alarm-off"}"></ha-icon></div><div class="wann"><div class="zeit">${zeit}</div><div class="unter">${unter}</div></div>${knopf}</div>
      <div class="woche">${woche}</div>
      <button class="mehr ${offen ? "offen" : ""}" id="mehr">${esc(tr(offen ? "alarm.less" : "alarm.change_times"))}<ha-icon icon="mdi:chevron-down"></ha-icon></button>
      ${liste}${schalter}</div>`;
  }
  _binde() {
    const r = this.shadowRoot,
      k = this._c,
      h = this._hass;
    const dienst = (d, s, data) => h.callService(d, s, data);
    r.querySelectorAll("[data-tag]").forEach((el) =>
      tippen(el, () => dienst("input_boolean", "toggle", { entity_id: k.tag + el.dataset.tag })),
    );
    r.querySelectorAll("[data-s]").forEach((el) =>
      tippen(el, () => dienst("homeassistant", "toggle", { entity_id: k.schalter[+el.dataset.s] })),
    );
    r.querySelectorAll("input[data-zeit]").forEach((el) =>
      el.addEventListener("change", () => {
        if (/^\d\d:\d\d$/.test(el.value))
          dienst("input_datetime", "set_datetime", { entity_id: k.zeit + el.dataset.zeit, time: el.value + ":00" });
      }),
    );
    const skip = r.getElementById("skip");
    if (skip)
      tippen(skip, () => {
        const st = h.states[k.skip]?.state || "";
        const heute = new Date();
        const iso = `${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, "0")}-${String(heute.getDate()).padStart(2, "0")}`;
        if (/^\d{4}-\d\d-\d\d$/.test(st) && st >= iso)
          return dienst("input_datetime", "set_datetime", { entity_id: k.skip, date: "2000-01-01" });
        const n = h.states[k.next]?.state;
        const d = n && !isNaN(Date.parse(n)) ? new Date(n) : null;
        if (d)
          dienst("input_datetime", "set_datetime", {
            entity_id: k.skip,
            date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
          });
      });
    tippen(r.getElementById("mehr"), () => {
      this._offen = !(this._offen ?? !!this.config.expanded);
      this._html_alt = null;
      this._zeichne();
    });
    const setze = (tage, an) => tage.forEach((t) => dienst("input_boolean", an ? "turn_on" : "turn_off", { entity_id: k.tag + t }));
    const wt = ["mo", "di", "mi", "do", "fr"],
      we = ["sa", "so"];
    const w = r.getElementById("werktage");
    if (w)
      tippen(w, () => {
        const z = h.states[k.zeit + "mo"]?.state;
        if (z) ["di", "mi", "do", "fr"].forEach((t) => dienst("input_datetime", "set_datetime", { entity_id: k.zeit + t, time: z }));
      });
    const nw = r.getElementById("nurwerktage");
    if (nw)
      tippen(nw, () => {
        setze(wt, true);
        setze(we, false);
      });
    const alle = r.getElementById("alle");
    if (alle) tippen(alle, () => setze([...wt, ...we], true));
  }
}
