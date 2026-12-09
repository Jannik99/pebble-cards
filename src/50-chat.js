/* ───────────────────────── pebble-chat-card ─────────────────────────
 * Chat mit einem Assistenten. Zwei Gegenstellen:
 * 1. Assistent (Standard): eine Assist-Pipeline mit beliebigem Gesprächsagenten (z. B. Better Assist).
 *    Text über assist_pipeline/run (Stufe intent), Antwort und Aktionen kommen als chat_log_delta.
 *    Der Verlauf liegt im Browser (localStorage), HA führt das Gespräch über die conversation_id.
 * 2. Eigenes Skript (Erweitert, z. B. Lumo-Gate): bekommt {daten:{gespraech, aktion, …}} und antwortet per
 *    response_variable (Format: siehe zuhause/lumo-werkstatt/lumo_werkstatt.yaml). Nur hier gibt es
 *    Admin-Modus, Protokoll, Verbrauch und Bilder – soweit das Skript sie liefert.
 * Kein Polling. Eigener Gültigkeitsbereich, weil die Karte eigene Helfer mitbringt.
 */
const PebbleChatKarte = (() => {
  const STANDARD_SKRIPT = "script.lumo_werkstatt";
  /** Gesprächs-Schlüssel je Skript; für das Standardskript der alte Name, damit laufende Gespräche bleiben. */
  const gidKey = (skript) => (skript === STANDARD_SKRIPT ? "lumo-werkstatt-gespraech" : "glas-chat-gespraech:" + skript);
  const ICONS = ["thermometer", "chart-line", "lightbulb-group-outline", "weather-partly-cloudy"];
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const zeit = (t) => fmtUhrzeit(t);
  const tag = (t) => fmtDatum(t, { day: "2-digit", month: "2-digit" });
  const neueId = () => "g-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  /** Standardvorschläge im leeren Chat (zur Laufzeit übersetzt). */
  const VORSCHLAEGE = () => [1, 2, 3, 4].map((i) => tr("chat.suggest." + i));
  /** Vorgabenamen: früher „Assistent“ als Vorgabe gespeichert – beide gelten als „kein eigener Name“. */
  const VORGABE_NAMEN = ["Assistent", "Assistant"];

  texte({
    "chat.default_name": ["Assistant", "Assistent"],
    "chat.suggest.1": ["How warm is it inside?", "Wie warm ist es drinnen?"],
    "chat.suggest.2": ["Show me today’s temperature history", "Zeig mir den Temperaturverlauf von heute"],
    "chat.suggest.3": ["Which lights are on right now?", "Welche Lichter sind gerade an?"],
    "chat.suggest.4": ["What will the weather be like tomorrow?", "Wie wird das Wetter morgen?"],
    // Editor
    "chat.section.later": ["“For later” tab", "Reiter „Für später“"],
    "chat.section.display": ["Appearance", "Darstellung"],
    "chat.section.advanced": ["Advanced: custom backend", "Erweitert: eigene Gegenstelle"],
    "chat.size.klein": ["Small", "Klein"],
    "chat.size.normal": ["Normal", "Normal"],
    "chat.size.gross": ["Large", "Groß"],
    "chat.density.normal": ["Normal", "Normal"],
    "chat.density.kompakt": ["Compact", "Kompakt"],
    "chat.label.pipeline": ["Assistant (Assist pipeline)", "Assistent (Assist-Pipeline)"],
    "chat.label.agent_id": ["Conversation agent (instead of the pipeline)", "Gesprächsagent (statt der Pipeline)"],
    "chat.label.pebble_parts": ["Show cards in answers as Pebble cards", "Karten in Antworten als Pebble-Karten zeigen"],
    "chat.helper.pebble_parts": [
      "Tile, glance, history, weather and calendar from the assistant appear as matching Pebble cards.",
      "Kachel, Übersicht, Verlauf, Wetter und Kalender vom Assistenten erscheinen als passende Pebble-Karten.",
    ],
    "chat.helper.agent_id": [
      "Optional. Text goes straight to this agent; voice still uses the pipeline. Better Assist's chat page sets it itself.",
      "Optional. Text geht direkt an diesen Agenten, Sprache weiter über die Pipeline. Die Chat-Seite von Better Assist setzt ihn selbst.",
    ],
    "chat.copy": ["Copy", "Kopieren"],
    "chat.copied": ["Copied", "Kopiert"],
    "chat.copy_failed": ["Could not copy", "Kopieren ging nicht"],
    "chat.q.run": ["Run", "Ausführen"],
    "chat.q.cancel": ["Cancel", "Abbrechen"],
    "chat.q.approved": ["Done", "Erledigt"],
    "chat.q.rejected": ["Cancelled", "Abgebrochen"],
    "chat.q.expired": ["Expired", "Abgelaufen"],
    "chat.remember": ["Remember?", "Merken?"],
    "chat.remembered": ["Remembered", "Gemerkt"],
    "chat.undo_last": ["Undo", "Rückgängig"],
    "chat.draft.when": ["When", "Wenn"],
    "chat.draft.only_if": ["Only if", "Nur falls"],
    "chat.draft.then": ["Then", "Dann"],
    "chat.draft.activate": ["Activate", "Aktivieren"],
    "chat.draft.view": ["View", "Ansehen"],
    "chat.draft.discard": ["Discard", "Verwerfen"],
    "chat.draft.activated": ["Activated", "Aktiviert"],
    "chat.draft.viewed": ["Saved as draft", "Als Entwurf gespeichert"],
    "chat.draft.discarded": ["Discarded", "Verworfen"],
    "chat.draft.adapted": ["changed in the editor", "im Editor geändert"],
    "chat.label.name": ["Name", "Name"],
    "chat.label.subtitle": ["Subtitle", "Untertitel"],
    "chat.label.icon": ["Icon", "Symbol"],
    "chat.label.user_name": ["Name in the greeting", "Name in der Begrüßung"],
    "chat.label.todo": ["To-do list", "Aufgabenliste"],
    "chat.label.todo_title": ["Tab name", "Name des Reiters"],
    "chat.label.schrift": ["Font size", "Schriftgröße"],
    "chat.label.dichte": ["Spacing", "Abstände"],
    "chat.label.suggestions": ["Suggestions in an empty chat", "Vorschläge im leeren Chat"],
    "chat.label.script": ["Script instead of assistant", "Skript statt Assistent"],
    "chat.helper.pipeline": [
      "Text and voice go through this pipeline and its conversation agent (e.g. Better Assist). Empty = preferred pipeline.",
      "Text und Sprache laufen über diese Pipeline und ihren Gesprächsagenten (z. B. Better Assist). Leer = bevorzugte Pipeline.",
    ],
    "chat.helper.subtitle": ["Empty = pipeline name", "Leer = Name der Pipeline"],
    "chat.helper.user_name": ["Empty = first name of the signed-in user", "Leer = Vorname der angemeldeten Person"],
    "chat.helper.todo": [
      "Empty = no tab. Goes well with “Save for later” in Better Assist.",
      "Leer = kein Reiter. Passt zu „Für später merken“ in Better Assist.",
    ],
    "chat.helper.todo_title": ["Empty = “For later”", "Leer = „Für später“"],
    "chat.helper.suggestions": ["Empty = default suggestions", "Leer = Standardvorschläge"],
    "chat.helper.script": [
      "Only for custom backends such as the Lumo gate. If a script is set, the pipeline is only used for voice. Admin mode, log and images are only available if the script provides them.",
      "Nur für eigene Gegenstellen wie das Lumo-Gate. Ist ein Skript gesetzt, wird die Pipeline nur für Sprache genutzt. Admin-Modus, Protokoll und Bilder gibt es nur, wenn das Skript sie liefert.",
    ],
    "chat.error.script": ["script must be a script entity (script.…)", "script muss eine Skript-Entität sein (script.…)"],
    // Kopfleiste, Gesprächsmodus, Eingabe
    "chat.tab.chat": ["Chat", "Chat"],
    "chat.later": ["For later", "Für später"],
    "chat.log": ["Log", "Protokoll"],
    "chat.admin": ["Admin mode", "Admin-Modus"],
    "chat.admin.title": ["Admin mode (30 min, changes only with your OK)", "Admin-Modus (30 min, Änderungen nur mit deinem Ja)"],
    "chat.talk": ["Start conversation", "Gespräch starten"],
    "chat.talk.title": ["Conversation: speak, hear the answer, keep talking", "Gespräch: sprechen, Antwort hören, weitersprechen"],
    "chat.new": ["New topic", "Neues Thema"],
    "chat.deep": ["Thorough", "Gründlich"],
    "chat.deep_on": [
      "Thorough mode on: a larger model thinks first (slower)",
      "Gründlich an: ein größeres Modell denkt erst nach (langsamer)",
    ],
    "chat.deep_off": ["Thorough mode off", "Gründlich aus"],
    "chat.orb": ["Interrupt and speak", "Unterbrechen und sprechen"],
    "chat.call.sub": ["Just speak. Tap the circle to interrupt.", "Sprich einfach. Tippen auf den Kreis unterbricht."],
    "chat.end_call": ["End", "Beenden"],
    "chat.voice": ["Voice message", "Sprachnachricht"],
    "chat.voice.title": ["Voice message (the answer is read aloud)", "Sprachnachricht (Antwort wird vorgelesen)"],
    "chat.send": ["Send", "Senden"],
    "chat.placeholder": ["Ask {name}…", "Frag {name} …"],
    "chat.phase.hoeren": ["Listening…", "Ich höre zu …"],
    "chat.phase.hoeren.sub": ["Just speak. A pause ends your sentence.", "Sprich einfach. Eine Pause beendet deinen Satz."],
    "chat.phase.denken": ["{name} is thinking…", "{name} denkt nach …"],
    "chat.phase.denken.sub": ["Cards and answers appear in the chat above.", "Karten und Antworten erscheinen oben im Chat."],
    "chat.phase.sprechen": ["{name} is speaking…", "{name} spricht …"],
    "chat.phase.sprechen.sub": ["Tap the circle to interrupt and speak.", "Tippen auf den Kreis unterbricht und hört dir zu."],
    "chat.mic.stop": ["Stop recording", "Aufnahme beenden"],
    "chat.mic.speak": ["Speak", "Sprechen"],
    "chat.typing": ["typing…", "schreibt …"],
    "chat.admin.sub": ["Admin · {min} min left · changes need your OK", "Admin · noch {min} min · Änderungen mit deinem Ja"],
    // Rückfragen, Hinweise, Fehler
    "chat.confirm.new": ["Start a new topic?", "Neues Thema beginnen?"],
    "chat.confirm.new_admin": [" This ends admin mode.", " Der Admin-Modus endet damit."],
    "chat.confirm.undo": ["Undo this change?", "Diese Änderung rückgängig machen?"],
    "chat.admin.what": ["automations, scripts and scenes", "Automationen, Skripte und Szenen"],
    "chat.admin.what_script": [
      "automations, scripts, scenes, helpers, dashboards and entities",
      "Automationen, Skripte, Szenen, Helfer, Dashboards und Entitäten",
    ],
    "chat.admin.confirm": [
      "Turn on admin mode for 30 minutes?\n\n{name} can then change {what} – each change only after your OK.",
      "Admin-Modus für 30 Minuten einschalten?\n\n{name} darf dann {what} ändern – jede Änderung erst nach deinem Ja.",
    ],
    "chat.error": ["Error", "Fehler"],
    "chat.failed": ["failed", "fehlgeschlagen"],
    "chat.no_answer": ["No response received.", "Keine Antwort erhalten."],
    "chat.not_allowed": ["not allowed", "nicht erlaubt"],
    "chat.approval_hint": [
      "Please tap the approval – then you can keep talking.",
      "Bitte die Freigabe antippen – danach kannst du weitersprechen.",
    ],
    "chat.tts.http": ["Speech service not responding ({status})", "Sprachdienst antwortet nicht ({status})"],
    "chat.tts.blocked": [
      "Reading aloud is blocked: tap the page once, then it will work.",
      "Vorlesen blockiert: einmal auf die Seite tippen, dann klappt es.",
    ],
    "chat.tts.failed": ["Reading aloud isn’t working right now: {error}", "Vorlesen klappt gerade nicht: {error}"],
    "chat.mic.https": [
      "The microphone only works over a secure connection (HTTPS).",
      "Das Mikrofon geht nur über eine sichere Verbindung (HTTPS).",
    ],
    "chat.mic.https_link": ["Open chat over HTTPS", "Chat über HTTPS öffnen"],
    "chat.mic.none": ["No microphone found.", "Kein Mikrofon gefunden."],
    "chat.mic.blocked": [
      "Microphone is blocked. On iOS: Settings → Home Assistant → Microphone on; in the browser: site settings → allow microphone.",
      "Mikrofon ist gesperrt. In iOS: Einstellungen → Home Assistant → Mikrofon an; im Browser: Website-Einstellungen → Mikrofon erlauben.",
    ],
    "chat.stt.error": ["Speech recognition: {error}", "Spracherkennung: {error}"],
    "chat.stt.unavailable": ["Speech recognition unavailable: {error}", "Spracherkennung nicht verfügbar: {error}"],
    "chat.stt.nothing": ["I didn’t catch that.", "Ich habe nichts verstanden."],
    "chat.stt.ended": [
      "Conversation ended – I haven’t heard anything for a while.",
      "Gespräch beendet – ich habe eine Weile nichts gehört.",
    ],
    // Chat-Ansicht
    "chat.today": ["Today", "Heute"],
    "chat.yesterday": ["Yesterday", "Gestern"],
    "chat.images": [(v) => (v.n === 1 ? "1 image" : `${v.n} images`), (v) => `${v.n} Bild${v.n > 1 ? "er" : ""}`],
    "chat.invite": ["Ask me something or give me a task.", "Frag mich etwas oder gib mir einen Auftrag."],
    "chat.invite_admin": [
      " With the shield above (admin) I can also change automations and more – always only after your OK.",
      " Mit dem Schild oben (Admin) kann ich auch Automationen & Co. ändern – immer erst nach deinem Ja.",
    ],
    "chat.greeting": [
      (v) => `Hi${v.vorname ? " " + v.vorname : ""}${v.bot ? `, I’m ${v.bot}.` : "!"}`,
      (v) => `Hallo${v.vorname ? " " + v.vorname : ""}${v.bot ? `, ich bin ${v.bot}.` : "!"}`,
    ],
    "chat.details": ["Open details", "Details öffnen"],
    "chat.undo": ["Undo", "Rückgängig"],
    "chat.later_hint": [
      "Things that can’t be done right away, or that you want to put off, end up here.",
      "Hier landet, was nicht sofort erledigt werden kann oder was du zurückstellen willst.",
    ],
    // Protokoll
    "chat.loading": ["Loading…", "Lade …"],
    "chat.log_needs_gate": ["The log needs a newer Lumo gate.", "Das Protokoll braucht ein neueres Lumo-Gate."],
    "chat.questions": [(v) => `${v.n} ${v.n === 1 ? "question" : "questions"}`, (v) => `${v.n} ${v.n === 1 ? "Frage" : "Fragen"}`],
    "chat.changed": ["Changed", "Geändert"],
    "chat.switched_today": ["Switched today", "Geschaltet heute"],
    "chat.nothing_changed": ["{name} hasn’t changed anything yet.", "{name} hat noch nichts geändert."],
    // Diagramm-Titel
    "chat.values": ["Values", "Werte"],
    "chat.history": ["History", "Verlauf"],
    "chat.events": ["Events", "Termine"],
    // Better Assist: Freigaben und Protokoll
    "chat.applied": ["Applied", "Übernommen"],
    "chat.rejected": ["Rejected", "Abgelehnt"],
    "chat.undone": ["Undone", "Rückgängig gemacht"],
    "chat.ba.action.create": ["New", "Neu"],
    "chat.ba.action.update": ["Change", "Ändern"],
    "chat.ba.action.delete": ["Delete", "Löschen"],
    "chat.ba.action.restart": ["Restart", "Neustart"],
    "chat.ba.kind.automation": ["Automation", "Automation"],
    "chat.ba.kind.script": ["Script", "Skript"],
    "chat.ba.kind.scene": ["Scene", "Szene"],
    "chat.ba.new": ["new", "neu"],
    "chat.ba.undo_window": ["undo within 24 h", "24 h rückgängig"],
    "chat.ba.via.service": ["via action", "per Dienst"],
    "chat.ba.via.repairs": ["via repairs", "über Reparaturen"],
    "chat.ba.via.chat": ["in chat", "im Chat"],
    "chat.ba.via.auto": ["automatically", "automatisch"],
    "chat.ba.event.applied": ["Applied", "Übernommen"],
    "chat.ba.event.rejected": ["Rejected", "Abgelehnt"],
    "chat.ba.event.undone": ["Undone", "Rückgängig gemacht"],
    "chat.ba.event.proposed": ["Proposal", "Vorschlag"],
    "chat.ba.event.failed": ["Failed", "Fehlgeschlagen"],
    "chat.ba.event.denied": ["Not allowed", "Nicht erlaubt"],
    "chat.ba.admin_on": ["Admin mode turned on", "Admin-Modus eingeschaltet"],
    "chat.ba.admin_off": ["Admin mode turned off", "Admin-Modus ausgeschaltet"],
    "chat.ba.admin_other": ["Admin mode: {state}", "Admin-Modus: {state}"],
    "chat.ba.verb.create": ["Create {kind} “{name}”", "{kind} „{name}“ anlegen"],
    "chat.ba.verb.update": ["Change {kind} “{name}”", "{kind} „{name}“ ändern"],
    "chat.ba.verb.delete": ["Delete {kind} “{name}”", "{kind} „{name}“ löschen"],
    "chat.ba.verb.restart": ["Restart {kind} “{name}”", "{kind} „{name}“ neu starten"],
    "chat.prop.question": ["Allow action?", "Aktion erlauben?"],
    "chat.vs.title": ["Proposal", "Vorschlag"],
    "chat.vs.pending": ["Waiting for your decision", "Wartet auf deine Entscheidung"],
    "chat.vs.applied": ["Applied", "Übernommen"],
    "chat.vs.rejected": ["Rejected", "Abgelehnt"],
    "chat.vs.undone": ["Undone", "Rückgängig gemacht"],
    "chat.vs.failed": ["Failed", "Fehlgeschlagen"],
    "chat.vs.expired": ["Expired", "Abgelaufen"],
    "chat.vs.undo_until": ["Undo possible until {zeit}", "Rückgängig möglich bis {zeit}"],
    "chat.vs.approve": ["Approve", "Bestätigen"],
    "chat.vs.reject": ["Reject", "Ablehnen"],
    "chat.vs.undo": ["Undo", "Rückgängig"],
    "chat.vs.open": ["Open in the editor", "Im Editor öffnen"],
    "chat.prop.lines": [(v) => (v.n === 1 ? "1 line" : `${v.n} lines`), (v) => `${v.n} Zeilen`],
    "chat.prop.backup": ["backed up beforehand", "vorher gesichert"],
    "chat.prop.diff": ["View change", "Änderung ansehen"],
    "chat.prop.yes": ["Yes, allow", "Ja, erlauben"],
    "chat.prop.no": ["No", "Nein"],
    "chat.ba.admin_timeout": ["Admin mode turned off (time is up)", "Admin-Modus ausgeschaltet (Zeit abgelaufen)"],
    "chat.ba.access_log": ["Access for {name}: {level} ({scope})", "Freigabe für {name}: {level} ({scope})"],
    // Freigabe einzelner Entitäten (Better Assist)
    "chat.access.full": ["Shareable", "Teilbar"],
    "chat.access.coarse": ["Coarse only", "Nur grob"],
    "chat.access.display": ["Display only", "Nur anzeigen"],
    "chat.access.never": ["Never", "Nie"],
    "chat.access.level": ["Access level", "Freigabestufe"],
    "chat.access.current": ["Now", "Jetzt"],
    "chat.access.once": ["Only this time", "Nur dieses Mal"],
    "chat.access.permanent": ["Change permanently", "Dauerhaft ändern"],
    "chat.access.ask_admin": [
      "Not shared with the assistant. Ask an admin to share it.",
      "Für den Assistenten nicht freigegeben. Frag einen Admin.",
    ],
    "chat.access.confirm_once": [
      "Allow “{name}” as “{level}” for the next 10 minutes?",
      "„{name}“ für die nächsten 10 Minuten als „{level}“ freigeben?",
    ],
    "chat.access.confirm_permanent": ["Permanently set “{name}” to “{level}”?", "„{name}“ dauerhaft auf „{level}“ setzen?"],
    "chat.access.done_once": ["{name}: {level} for 10 minutes", "{name}: {level} für 10 Minuten"],
    "chat.access.done_permanent": ["{name}: now {level}", "{name}: jetzt {level}"],
    "chat.access.no_label": [
      "This level cannot be set permanently for this entity. Use “Only this time”.",
      "Diese Stufe lässt sich für diese Entität nicht dauerhaft setzen. Nimm „Nur dieses Mal“.",
    ],
    "chat.access.scope_once": ["this time", "dieses Mal"],
    "chat.access.scope_permanent": ["permanent", "dauerhaft"],
    "chat.access.wants": ["{bot} wants to read", "{bot} möchte lesen"],
    "chat.access.wants_anon": ["The assistant wants to read", "Der Assistent möchte lesen"],
    "chat.access.allow": ["Allow", "Erlauben"],
    "chat.access.always": ["Always share", "Immer teilen"],
    "chat.access.always_hint": [
      "“Always share” changes the label – applies to everyone.",
      "„Immer teilen“ ändert das Label – gilt für alle.",
    ],
    "chat.access.undo": ["Undo", "Rückgängig"],
    "chat.access.undone": ["undone", "rückgängig gemacht"],
    "chat.access.no": ["No", "Nein"],
    "chat.access.no_access": ["I don’t have access to that", "Darauf habe ich keinen Zugriff"],
    "chat.access.ask": ["Ask an admin", "Admin fragen"],
    "chat.access.allowed_once": ["Allowed for this chat · reading {was}", "Für diesen Chat erlaubt · liest {was}"],
    "chat.access.allowed_always": ["Always shared · reading {was}", "Immer geteilt · liest {was}"],
    "chat.access.denied": ["Not shared", "Nicht freigegeben"],
    "chat.access.asked": ["An admin was asked", "Ein Admin wurde gefragt"],
    "chat.access.ask_title": ["Assistant access", "Zugriff für den Assistenten"],
    "chat.access.ask_message": ["{user} asks to share with the assistant: {was}", "{user} bittet um Freigabe für den Assistenten: {was}"],
    "chat.sources": ["Sources", "Quellen"],
    "chat.choice.action": ["Applies now", "Wirkt sofort"],
    "chat.choice.proposal": ["Proposal now", "Sofort als Vorschlag"],
    "chat.choice.reply": ["{bot} replies", "{bot} antwortet"],
    "chat.choice.reply_anon": ["Gets a reply", "Mit Antwort"],
    "chat.choice.other": ["Something else …", "Etwas anderes …"],
    "chat.choice.chosen": ["Chosen: {label}", "Gewählt: {label}"],
    "chat.choice.send": ["Send", "Senden"],
    "chat.automation.open": ["Open in editor", "Im Editor öffnen"],
    "chat.sources.more": [(v) => `${v.n} more`, (v) => `${v.n} weitere`],
  });
  const MAX_VERLAUF = 80;
  const STANDARD_ICON = "mdi:robot-happy-outline";
  /** Pipeline-Namen ohne vorangestellte Symbole („⚡ Better Assist“ → „Better Assist“). */
  const ohneSymbol = (n) =>
    String(n || "")
      .replace(/^[^\p{L}\p{N}]+/u, "")
      .trim();

  class ChatKarte extends HTMLElement {
    static getConfigForm() {
      const gitter = (...schema) => ({ type: "grid", name: "", schema });
      const bereich = (title, icon, ...schema) => ({ type: "expandable", name: "", flatten: true, title, icon, schema });
      return {
        schema: [
          { name: "pipeline", selector: { assist_pipeline: {} } },
          gitter(
            { name: "name", selector: { text: {} } },
            { name: "subtitle", selector: { text: {} } },
            { name: "icon", selector: { icon: {} } },
            { name: "user_name", selector: { text: {} } },
          ),
          bereich(
            tr("chat.section.later"),
            "mdi:bookmark-outline",
            gitter({ name: "todo", selector: { entity: { domain: "todo" } } }, { name: "todo_title", selector: { text: {} } }),
          ),
          bereich(
            tr("chat.section.display"),
            "mdi:format-size",
            gitter(
              {
                name: "schrift",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: ["klein", "normal", "gross"].map((value) => ({ value, label: tr("chat.size." + value) })),
                  },
                },
              },
              {
                name: "dichte",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: ["normal", "kompakt"].map((value) => ({ value, label: tr("chat.density." + value) })),
                  },
                },
              },
            ),
            { name: "suggestions", selector: { text: { multiple: true } } },
          ),
          bereich(
            tr("chat.section.advanced"),
            "mdi:script-text-outline",
            { name: "agent_id", selector: { conversation_agent: {} } },
            { name: "pebble_parts", selector: { boolean: {} } },
            { name: "script", selector: { entity: { domain: "script" } } },
          ),
        ],
        computeLabel: (s) => (TEXTE.en["chat.label." + s.name] !== undefined ? tr("chat.label." + s.name) : s.name),
        computeHelper: (s) => (TEXTE.en["chat.helper." + s.name] !== undefined ? tr("chat.helper." + s.name) : undefined),
      };
    }
    static getStubConfig() {
      return { name: tr("chat.default_name"), icon: STANDARD_ICON, schrift: "normal", dichte: "normal" };
    }
    getGridOptions() {
      return { columns: "full", rows: "auto" };
    }
    setConfig(config) {
      if (config.script && !/^script\.[a-z0-9_]+$/.test(config.script)) throw new Error(tr("chat.error.script"));
      const alt = this._config && `${this._config.script || ""}|${this._config.pipeline || ""}`;
      // Kein Vorgabename hier: ohne eigenen Namen zeigt _n den übersetzten Vorgabenamen.
      this._config = { icon: STANDARD_ICON, schrift: "normal", dichte: "normal", ...config };
      if (this._root) {
        if (alt !== `${this._config.script || ""}|${this._config.pipeline || ""}`) {
          this._pipe = null;
          this._ladePipeline();
          this._ladeGespraech();
        }
        this._applyOptions();
      }
    }
    /** Eigener Name, sonst der übersetzte Vorgabename (auch für den alten gespeicherten Vorgabewert „Assistent“). */
    get _eigenerName() {
      const n = this._config?.name;
      return n && !VORGABE_NAMEN.includes(n) ? n : "";
    }
    get _n() {
      return this._eigenerName || tr("chat.default_name");
    }
    /** Skript-Gegenstelle (z. B. Lumo-Gate) oder null = Assistent über die Pipeline. */
    get _skript() {
      return this._config?.script || null;
    }
    /**
     * Better Assist bringt Admin-Modus, Freigaben und Protokoll mit. Erkannt an seiner Schnittstelle
     * (better_assist/ui antwortet), bei älteren Ständen an seinem Admin-Schalter.
     */
    get _ba() {
      return !this._skript && (!!this._baUi || !!this._hass?.states?.[BA_SCHALTER]);
    }
    /** Älterer Stand von Better Assist mit Admin-Schalter-Entität. */
    get _baSchalter() {
      return !!this._hass?.states?.[BA_SCHALTER];
    }
    get _speicherKey() {
      return "pebble-chat:" + (this._config.pipeline || "bevorzugt");
    }
    getCardSize() {
      return 12;
    }

    set hass(hass) {
      this._hass = hass;
      merkeHass(hass);
      const sprache = JSON.stringify([hass.language, hass.locale]);
      const neueSprache = this._sprache !== undefined && this._sprache !== sprache;
      this._sprache = sprache;
      if (!this._root) this._init();
      else if (neueSprache) this._neueSprache();
      if (!this._rund) this._rundung();
      this.toggleAttribute("dunkel", !!hass.themes?.darkMode);
      if (this._todoCard) this._todoCard.hass = hass;
      for (const el of this._haCards.values()) hassGeben(el, hass);
      if (!this._skript) {
        this._baHass(hass);
        if (!this._baUiVersucht) this._baUiLaden();
      }
    }

    _init() {
      this._root = this.attachShadow({ mode: "open" });
      this._haCards = new Map();
      this._tab = "chat";
      this._state = null;
      this._busy = false;
      this._root.innerHTML = `<style>${CSS}</style>
<div class="wrap">
  <header>
    <div class="avatar"><ha-icon id="avatar"></ha-icon></div>
    <div class="who"><div class="title" id="name"></div><div class="sub" id="sub"></div></div>
    <div class="acts">
      <button class="icon on" data-tab="chat" id="tabchat"><ha-icon icon="mdi:chat-outline"></ha-icon></button>
      <button class="icon" data-tab="claude" id="tabclaude"><ha-icon icon="mdi:bookmark-outline"></ha-icon></button>
      <button class="icon" data-tab="log" id="tablog"><ha-icon icon="mdi:history"></ha-icon></button>
      <button class="icon" id="admin" aria-pressed="false"><ha-icon icon="mdi:shield-outline"></ha-icon></button>
      <button class="icon" id="talk"><ha-icon icon="mdi:phone"></ha-icon></button>
      <button class="icon" id="new"><ha-icon icon="mdi:square-edit-outline"></ha-icon></button>
    </div>
  </header>
  <main id="main"></main>
  <div class="call" id="call" data-phase="hoeren">
    <button type="button" class="orb" id="orb"><ha-icon icon="mdi:microphone"></ha-icon></button>
    <div class="ct"><b id="calltitle"></b><small id="callsub"></small></div>
    <button type="button" class="end" id="endcall"><ha-icon icon="mdi:phone-hangup"></ha-icon><span id="endtext"></span></button>
  </div>
  <form id="form">
    <textarea id="text" rows="1" placeholder="" enterkeyhint="send"></textarea>
    <button type="button" id="deep" class="round ghost" hidden aria-pressed="false"><ha-icon icon="mdi:lightbulb-outline"></ha-icon></button>
    <button type="button" id="mic" class="round ghost"><ha-icon icon="mdi:microphone"></ha-icon></button>
    <button id="send" type="submit" class="round"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
  </form>
</div>`;
      const $ = (id) => this._root.getElementById(id);
      this._$ = $;
      this._texteSetzen();
      this._applyOptions();
      // Protokoll und „Für später“ sind Ansichten: Antippen öffnet sie, nochmal Antippen führt zurück zum Chat.
      this._root
        .querySelectorAll("header [data-tab]")
        .forEach((b) => b.addEventListener("click", () => this._setTab(this._tab === b.dataset.tab ? "chat" : b.dataset.tab)));
      $("new").addEventListener("click", () => {
        // Mit Better Assist bleibt der Verlauf erhalten (ein Faden je Nutzer); nur der Admin-Modus fragt nach.
        if (this._skript && !confirm(tr("chat.confirm.new") + tr("chat.confirm.new_admin"))) return;
        if (this._skript) localStorage.setItem(gidKey(this._skript), neueId());
        else localStorage.removeItem(this._speicherKey);
        this._ladeGespraech();
        // Bewusst neues Thema: nicht den Verlauf vom Server zurückholen; die nächste Frage schickt new_topic.
        if (!this._skript) {
          this._lokal.neu = true;
          this._lokal.thema = true;
          this._speichern();
        }
      });
      $("admin").addEventListener("click", () => this._setAdmin(!this._adminAn()));
      $("deep").addEventListener("click", () => this._tiefSchalten(!this._lokal?.tief));
      $("mic").addEventListener("click", () => (this._rec ? this._stopRec() : this._startRec()));
      $("talk").addEventListener("click", () => this._gespraechStart());
      $("endcall").addEventListener("click", () => this._gespraechEnde());
      $("orb").addEventListener("click", () => {
        if (!this._call_on) return;
        if (this._phase === "sprechen") this._stumm();
        else if (this._phase === "hoeren" && this._rec) this._stopRec();
      });
      // Am Ende kleben: neue Nachrichten, Karten und Bilder, die später Höhe bekommen, ziehen mit.
      this._kleben = true;
      $("main").addEventListener(
        "scroll",
        () => {
          const m = $("main");
          this._kleben = m.scrollHeight - m.scrollTop - m.clientHeight < 120;
        },
        { passive: true },
      );
      this._ro = new ResizeObserver(() => this._zumEnde());
      this._beobachteViewport(true);
      this._passe();
      setTimeout(() => this._passe(), 400);
      // Fokus ins Eingabefeld: iOS schiebt die Seite – danach neu einpassen und ans Ende.
      $("text").addEventListener("focus", () => {
        setTimeout(() => {
          this._passe();
          this._zumEnde(true);
        }, 350);
      });
      $("text").addEventListener("blur", () => setTimeout(() => this._passe(), 350));
      $("form").addEventListener("submit", (e) => {
        e.preventDefault();
        this._send();
      });
      const ta = $("text");
      // Höhe wächst mit dem Text. Wo der Browser das selbst kann (field-sizing), fasst das Skript das Feld nie an.
      // Sonst nur beim Wachsen nachziehen; das kurze Zurücksetzen auf „auto“ (lässt auf iOS den Cursor springen)
      // nur, wenn Text gelöscht wurde.
      const selbst = window.CSS?.supports?.("field-sizing", "content");
      let laenge = 0;
      ta.addEventListener("input", () => {
        if (!selbst) {
          if (ta.value.length < laenge) {
            ta.style.height = "auto";
            ta.style.height = Math.min(160, ta.scrollHeight) + "px";
          } else if (ta.scrollHeight > ta.clientHeight + 1) ta.style.height = Math.min(160, ta.scrollHeight) + "px";
        }
        laenge = ta.value.length;
        this._knoepfe();
      });
      // Mit der Skript-Gegenstelle den Stand holen, wenn die Seite wieder sichtbar wird (statt „Aktualisieren“).
      this._sichtbarFn = () => {
        // Seite verborgen (Handy gesperrt, App gewechselt): Wiedergabe verwerfen, Telefonmodus beenden – nie später fortsetzen.
        if (document.visibilityState === "hidden") {
          this._stumm();
          if (this._call_on) this._gespraechEnde();
          return;
        }
        if (this._skript && !this._busy) this._call({ aktion: "status" }, { busy: false });
      };
      document.addEventListener("visibilitychange", this._sichtbarFn);
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing && window.matchMedia("(pointer:fine)").matches) {
          e.preventDefault();
          this._send();
        }
      });
      // „Etwas anderes …“ unter Antwortoptionen: ganz normal als Nachricht.
      this._root.addEventListener("submit", (e) => {
        if (!e.target.classList?.contains("ofrei")) return;
        e.preventDefault();
        const t = e.target.elements.text;
        const v = String(t?.value || "").trim();
        if (!v || this._busy) return;
        t.value = "";
        this._frage(v);
      });
      this._root.addEventListener("click", (e) => {
        this._unlockAudio();
        const b = e.target.closest("[data-act]");
        if (!b) return;
        const { act, id } = b.dataset;
        if (act === "ja") this._decide(id, true);
        if (act === "nein") this._decide(id, false);
        if (act === "zurueck" && confirm(tr("chat.confirm.undo"))) {
          if (this._skript) this._call({ aktion: "rueckgaengig", id });
          else this._baDienst("undo", { proposal_id: id }, "chat.undone");
        }
        if (act === "diff") b.closest(".prop").classList.toggle("open");
        if (act === "kopieren") {
          const m = this._state?.verlauf?.[Number(id)];
          if (m?.text) this._kopieren(klartext(m.text));
        }
        if (act === "q-ja" || act === "q-nein") this._rueckfrageAntworten(Number(id), act === "q-ja");
        if (act === "rueck-letzte") this._letzteRueckgaengig(Number(id));
        if (act === "merken" && id) {
          const [i, j] = id.split(":").map(Number);
          this._merken(i, j);
        }
        if (act.startsWith("entwurf-") && id) this._entwurf(id, act.slice(8));
        if (act.startsWith("zug-") && id) this._zugriff(id, act.slice(4));
        if (act === "opt" && id) this._option(id);
        if (act === "vs" && id) {
          e.preventDefault();
          this._vorschlagTipp(id, b.dataset.v);
        }
        if (act === "quellen" && id) {
          this._qOffen = this._qOffen || new Set();
          this._qOffen.has(id) ? this._qOffen.delete(id) : this._qOffen.add(id);
          this._chatHtml = null;
          this._render();
        }
        if (act === "link" && id) {
          e.preventDefault();
          this._oeffnen(id);
        }
        if (act === "info" && id)
          this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
        if (act === "vorschlag") {
          this._$("text").value = b.textContent.trim();
          this._send();
        }
      });
      this._timer = setInterval(() => this._renderMode(), 30_000);
      this._ladePipeline();
      this._ladeGespraech();
    }

    /** Feste Beschriftungen (title, aria-label, Gesprächsleiste) in der aktuellen Sprache setzen. */
    _texteSetzen() {
      const $ = this._$;
      const setze = (id, text, mitTitel = true) => {
        const b = $(id);
        b.setAttribute("aria-label", text);
        if (mitTitel) b.title = text;
      };
      setze("tabchat", tr("chat.tab.chat"));
      setze("tablog", tr("chat.log"));
      setze("admin", tr("chat.admin"));
      $("admin").title = tr("chat.admin.title");
      setze("talk", tr("chat.talk"));
      $("talk").title = tr("chat.talk.title");
      setze("new", tr("chat.new"));
      setze("orb", tr("chat.orb"), false);
      setze("send", tr("chat.send"), false);
      $("mic").title = tr("chat.voice.title");
      this._tiefZeigen();
      $("mic").setAttribute("aria-label", this._rec ? tr("chat.mic.stop") : this._micBenutzt ? tr("chat.mic.speak") : tr("chat.voice"));
      $("endtext").textContent = tr("chat.end_call");
      if (this._phase) this._setPhase(this._phase);
      else {
        $("calltitle").textContent = tr("chat.phase.hoeren");
        $("callsub").textContent = tr("chat.call.sub");
      }
    }

    /** HA-Sprache gewechselt: alles neu beschriften und neu zeichnen. */
    _neueSprache() {
      if (!this._$) return;
      this._texteSetzen();
      if (this._rec) this._platzhalter(tr("chat.phase.hoeren"));
      this._chatHtml = null;
      this._applyOptions();
      this._render();
      if (this._ba) this._baLaden();
    }

    /** Gespräch laden: beim Skript vom Skript (Status), beim Assistenten aus dem Browser. */
    _ladeGespraech() {
      this._haCards.clear();
      this._chatHtml = null;
      this._state = null;
      this._live = null;
      if (this._skript) {
        this._gid = localStorage.getItem(gidKey(this._skript)) || neueId();
        localStorage.setItem(gidKey(this._skript), this._gid);
        this._render();
        this._call({ aktion: "status" });
        return;
      }
      let l = null;
      try {
        l = JSON.parse(localStorage.getItem(this._speicherKey) || "null");
      } catch {}
      this._lokal = l && Array.isArray(l.verlauf) ? l : { id: neueId(), cid: null, verlauf: [] };
      // Für ein bestimmtes Gespräch geöffnet (Chat-Seite von Better Assist, „Open in chat“ der Chat-Leiste)?
      const start = this._startGespraech();
      if (start && start !== this._startGenutzt) {
        this._startGenutzt = start;
        if (this._lokal.id !== start) this._lokal = { id: start, cid: start, verlauf: [], fest: true };
      }
      this._gid = this._lokal.id;
      this._state = { verlauf: this._lokal.verlauf, ...this._baStand };
      this._tiefZeigen();
      this._render();
      this._histLaden();
    }

    /** Gesprächs-ID aus der Konfiguration (conversation_id) oder aus der Adresse (?conversation_id= bzw. ?conversation=). */
    _startGespraech() {
      if (this._skript) return null;
      const q = new URLSearchParams(location.search);
      const id = this._config?.conversation_id || q.get("conversation_id") || q.get("conversation");
      return typeof id === "string" && /^[\w.:-]{1,80}$/.test(id) ? id : null;
    }

    _speichern() {
      // Gekürzt verschieben sich die Positionen – dann passen die gemerkten Karten nicht mehr.
      if (this._lokal.verlauf.length > MAX_VERLAUF) {
        this._lokal.verlauf = this._lokal.verlauf.slice(-MAX_VERLAUF);
        this._haCards.clear();
      }
      this._state = { verlauf: this._lokal.verlauf, ...this._baStand };
      try {
        localStorage.setItem(this._speicherKey, JSON.stringify(this._lokal));
      } catch {}
    }

    _ladePipeline() {
      this._pipeline()
        .then((p) => {
          this._pipeName = ohneSymbol(p?.name);
          this._renderMode();
        })
        .catch(() => {});
    }

    /**
     * In einer Panel-Ansicht setzt HA --ha-card-border-radius auf 0. Der Chat ist aber keine randlose
     * Fläche, sondern besteht aus Karten – darum den Radius des Themes von weiter oben übernehmen.
     */
    _rundung() {
      if (!this.isConnected) return;
      this._rund = true;
      if (parseFloat(getComputedStyle(this).getPropertyValue("--ha-card-border-radius")) > 0) return;
      let e = this.parentElement || this.getRootNode()?.host;
      while (e) {
        const v = getComputedStyle(e).getPropertyValue("--ha-card-border-radius").trim();
        if (parseFloat(v) > 0) return this.style.setProperty("--ha-card-border-radius", v);
        e = e.parentElement || e.getRootNode()?.host;
      }
    }

    _applyOptions() {
      const c = this._config || {};
      if (this._$) {
        const skript = !!this._skript;
        this._$("name").textContent = this._n;
        this._$("avatar").setAttribute("icon", c.icon || STANDARD_ICON);
        // Admin, Verbrauch, Protokoll, Aktualisieren und Bilder gibt es nur mit einer Skript-Gegenstelle.
        for (const id of ["admin", "tablog"]) this._$(id).hidden = !skript && !this._ba;
        // Neuer Stand: Admin-Knopf nur für Admins und nur, wenn die Werkzeuge erst eingeschaltet werden müssen.
        if (!skript && this._ba && !this._baSchalter) this._$("admin").hidden = !(this._baUi?.is_admin && this._baStand?.adminSchalter);
        // Der Chat-Knopf führt aus Protokoll und „Für später“ zurück; ohne diese Ansichten braucht es ihn nicht.
        this._$("tabchat").hidden = !skript && !this._ba && !c.todo;
        if (!skript && !this._ba && this._tab === "log") this._tab = "chat"; // mit Better Assist bleibt das Protokoll offen
        this._renderMode();
        this._tiefPruefen();
        if (!this._call_on && !this._rec) this._platzhalter(tr("chat.placeholder", { name: this._n }));
        this._$("tabclaude").hidden = !c.todo;
        this._$("tabclaude").title = this._$("tabclaude").ariaLabel = c.todo_title || tr("chat.later");
        if (this._todoKarte !== c.todo) {
          this._todoCard = null;
          this._todoKarte = c.todo;
        }
        if (!c.todo && this._tab === "claude") this._setTab("chat");
        else if (this._state || this._busy) this._render();
      }
      const host = this._root?.host ?? this;
      host.style.setProperty("--lw-schrift", { klein: "14px", gross: "17px" }[c.schrift] || "15.5px");
      host.style.setProperty("--lw-abstand", c.dichte === "kompakt" ? "4px" : "10px");
    }

    /**
     * Höhe = sichtbarer Bereich minus HA-Kopfzeile. Gemessen wird nur, wenn sich der sichtbare Bereich ändert
     * (Tastatur, Drehen) – nie beim Scrollen. Die Seite selbst bleibt oben stehen, nur der Chat scrollt.
     */
    _passe() {
      if (this._passeRaf || !this._root) return;
      this._passeRaf = requestAnimationFrame(() => {
        this._passeRaf = 0;
        const w = this._root.querySelector(".wrap");
        if (!w || !this.isConnected) return;
        const vv = window.visualViewport;
        const sichtbar = vv ? vv.height : window.innerHeight;
        const tast = window.innerHeight - sichtbar > 120;
        // Während des Tippens nur beim Öffnen/Schließen der Tastatur eingreifen, nicht bei jeder kleinen Änderung
        // (Vorschlagsleiste) – das Zurückscrollen und Umbrechen ließ auf iOS den Cursor springen.
        const tippt = this._root.activeElement === this._$("text");
        if (window.scrollY !== 0 && (!tippt || tast !== this._tast)) window.scrollTo(0, 0);
        // Abstand zur Fensteroberkante einmal messen (HA-Kopfzeile), solange die Seite oben steht.
        const oben = w.getBoundingClientRect().top + window.scrollY;
        if (!(this._oben > 0) || (Math.abs(oben - this._oben) > 2 && sichtbar === window.innerHeight)) this._oben = Math.max(0, oben);
        const h = Math.max(280, Math.round(sichtbar - this._oben));
        if (h !== this._hoehe && (!tippt || tast !== this._tast || Math.abs(h - this._hoehe) > 60)) {
          w.style.height = h + "px";
          this._hoehe = h;
        }
        w.classList.toggle("tastatur", tast);
        if (tast !== this._tast) {
          this._tast = tast;
          this._zumEnde();
        }
      });
    }
    _beobachteViewport(an) {
      if (!this._passeFn) this._passeFn = () => this._passe();
      const f = an ? "addEventListener" : "removeEventListener";
      window.visualViewport?.[f]("resize", this._passeFn);
      window[f]("resize", this._passeFn);
      window[f]("orientationchange", this._passeFn);
    }

    disconnectedCallback() {
      this._beobachteViewport(false);
      if (this._sichtbarFn) document.removeEventListener("visibilitychange", this._sichtbarFn);
      clearInterval(this._timer);
      this._timer = null;
      if (this._call_on) this._gespraechEnde();
      this._baAboEnde?.();
      this._baAboEnde = null;
      this._baAbo = false;
    }
    connectedCallback() {
      if (this._root && !this._timer) this._timer = setInterval(() => this._renderMode(), 30_000);
      if (this._root) {
        if (this._sichtbarFn) document.addEventListener("visibilitychange", this._sichtbarFn);
        this._beobachteViewport(true);
        this._passe();
        setTimeout(() => this._passe(), 400);
        this._rund = false;
        this._rundung();
      }
      this._zumEnde?.(true);
    }

    async _call(daten, { busy } = {}) {
      const nr = (this._anfrageNr = (this._anfrageNr || 0) + 1);
      const wartend = busy ?? daten.aktion === "nachricht";
      if (wartend) {
        this._busy = true;
        this._render();
      }
      try {
        const r = await this._hass.callWS({
          type: "call_service",
          domain: "script",
          service: this._config.script.split(".")[1],
          service_data: { daten: { gespraech: this._gid, ...daten } },
          return_response: true,
        });
        const res = r?.response ?? {};
        if (res.fehler) throw new Error(res.fehler);
        // Ältere Antworten (z. B. ein langsamer Status vom Laden) dürfen neuere nicht überschreiben.
        if (res.verlauf && nr >= (this._angewandt || 0)) {
          this._state = res;
          this._angewandt = nr;
        } else if (daten.aktion !== "status") await this._call({ aktion: "status" }, { busy: false });
        if (res.ok === false && res.text) this._toast(res.text);
        if (typeof res.oeffnen === "string" && res.oeffnen.startsWith("/")) setTimeout(() => this._oeffnen(res.oeffnen), 900);
      } catch (e) {
        this._toast(e?.message || String(e));
      } finally {
        if (wartend) this._busy = false;
        this._render();
      }
    }

    /** HA-Seite öffnen wie ein Klick in der Seitenleiste (ohne Neuladen). */
    _oeffnen(pfad) {
      if (this._call_on) this._gespraechEnde();
      history.pushState(null, "", pfad);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }

    _decide(id, ja) {
      if (!this._skript) return this._baDienst("decide", { proposal_id: id, approve: ja }, ja ? "chat.applied" : "chat.rejected");
      this._call({ aktion: "entscheiden", id, ja, erklaeren: !ja }, { busy: !ja });
    }

    async _send() {
      const ta = this._$("text");
      const text = ta.value.trim();
      if (!text || this._busy) return;
      ta.value = "";
      ta.style.height = "auto";
      this._pending = { text };
      const vorher = this._state?.verlauf?.length ?? 0;
      // Vorlesen gibt es nur im Telefonmodus – ein Diktat per Mikrofon wird nie vorgelesen.
      const sprache = !!this._call_on;
      if (this._skript) await this._call({ aktion: "nachricht", text, ...(sprache ? { sprache: true } : {}) });
      else await this._frage(text);
      this._pending = null;
      this._render();
      const neu = (this._state?.verlauf ?? []).slice(vorher).filter((m) => m.rolle === "lumo");
      if (this._call_on) {
        this._setPhase("sprechen");
        if (neu.length) await this._sprich(neu.map((m) => m.sprache || m.text).join(" "));
        // offene Freigabe: Gespräch pausiert, bis du Ja/Nein tippst
        if ((this._state?.offen ?? []).length) return this._gespraechEnde(tr("chat.approval_hint"));
        if (this._call_on) this._startRec();
      }
    }

    // ---------- Assistent über die Assist-Pipeline ----------

    /**
     * Eine Nachricht an den Gesprächsagenten der Pipeline. Text kommt gestreamt (chat_log_delta),
     * Aktionen als tool_result; daraus entstehen Kacheln (geschaltete Geräte) und Hinweise (abgelehnt).
     */
    async _frage(text, { still = false, vorab = null, klein = false } = {}) {
      if (!text && !vorab) return;
      const l = this._lokal;
      // Offene Rückfragen gelten als beantwortet, sobald weitergeschrieben wird (ein getipptes „Ja“ erkennt Better Assist selbst).
      for (const m of l.verlauf) if (m.rueckfrage?.status === "pending") m.rueckfrage.status = "answered";
      // Offene Antwortoptionen verschwinden, sobald es weitergeht.
      for (const m of l.verlauf) if (m.optionen?.status === "open" && !m.optionen.gewaehlt) m.optionen.status = "expired";
      // still: Frage nach einer Freigabe noch einmal stellen – ohne neue Nutzerblase.
      if (!still) l.verlauf.push({ rolle: "ich", text, t: Date.now(), ...(klein ? { klein: true } : {}) });
      const antwort = { rolle: "lumo", text: "", t: Date.now(), chips: [] };
      const geschaltet = [];
      const gezeigt = { gelesen: [], verlaeufe: [], extra: [] };
      this._live = antwort;
      this._pending = null;
      this._busy = true;
      this._speichern();
      this._render();
      const agent = await this._agent().catch(() => null);
      // Mit Better Assist speichert chat/send Frage und Antwort selbst im Verlauf.
      // vorab: Ergebnis kommt nicht von chat/send, sondern z. B. aus access/decide (answer im chat/send-Format).
      const perBa = !!(agent && this._baUi) || !!vorab;
      if (!perBa && !still) this._histAnhaengen({ role: "user", text });
      const sprache = this._hass.locale?.language || this._hass.language;
      try {
        if (perBa) {
          // Nicht-ULID-IDs übernimmt HA unverändert – so bleibt die Verlaufs-ID gleich der conversation_id.
          // Gespräch: neueste conversation_id von HA (Rückfragen hängen daran); Verlauf: history_id bleibt die ID des Gesprächs.
          const tief = !!(l.tief && this._tiefZiel);
          const cid = l.cid || (tief ? null : l.id);
          const r = vorab
            ? await vorab()
            : await baChatSenden(this._hass, {
                type: "better_assist/chat/send",
                text,
                agent_id: tief ? this._tiefZiel : agent,
                ...(cid ? { conversation_id: cid } : {}),
                history_id: l.id,
                ...(l.thema ? { new_topic: true } : {}),
                ...(sprache ? { language: sprache } : {}),
              });
          if (r && !vorab) delete l.thema;
          if (!r) {
            this._live = null;
            this._busy = false;
            this._speichern();
            this._chatHtml = null;
            this._render();
            return;
          }
          this._baErgebnis(r, antwort, geschaltet, gezeigt);
        } else if (agent) {
          const r = await this._hass.callWS({
            type: "conversation/process",
            text,
            agent_id: agent,
            ...(sprache ? { language: sprache } : {}),
            ...(l.cid ? { conversation_id: l.cid } : {}),
          });
          if (r.conversation_id) l.cid = r.conversation_id;
          antwort.text = r.response?.speech?.plain?.speech || "";
          for (const z of r.response?.data?.success ?? []) if (z.type === "entity" && z.id) geschaltet.push(z.id);
        } else await this._frageUeberPipeline(text, antwort, geschaltet, gezeigt);
      } catch (e) {
        antwort.chips.push({ ok: false, text: e?.message || String(e) });
      }
      this._antwortAbschliessen(antwort, geschaltet, gezeigt, perBa);
    }

    /** Antwort im chat/send-Format auswerten: IDs, Text, Quellen, Karten, Ergebnisse, Rückfrage. */
    _baErgebnis(r, antwort, geschaltet, gezeigt) {
      const l = this._lokal;
      if (r.conversation_id) l.cid = r.conversation_id;
      // Mit history_id bleibt der Verlauf unter seiner ID, auch wenn HA eine neue conversation_id vergibt.
      if (r.history_id) l.hid = r.history_id;
      // Geordnete Teile (Text, Karte, Text …): Interaktionen wandern zu den bekannten Feldern.
      const teile = teileSaeubern(r.parts, r.cards);
      if (teile) {
        // Werte-Karten stehen in den Teilen; unten bleiben nur Interaktionen (Zugriff, „Merken?“, Optionen).
        r = { ...r, cards: (r.cards ?? []).filter((k) => INTERAKTION.includes(k?.kind)) };
        antwort.teile = teile.liste;
        antwort.text = r.text || teile.text;
      } else antwort.text = r.text || "";
      if (typeof r.speech === "string" && r.speech.trim()) antwort.sprache = r.speech;
      // Statuszeilen zur Antwort (z. B. card_failed): erscheinen nach der Antwort, ohne Blase.
      const ev = baEvents(r.events);
      if (ev.length) antwort.events = ev;
      const quellen = quellenSaeubern(r.sources ?? r.activity?.sources);
      if (quellen.length) antwort.quellen = quellen;
      const optionen = optionenAusKarten(r.cards);
      if (optionen) antwort.optionen = optionen;
      const vorschlaege = vorschlaegeAusKarten(r.cards);
      if (vorschlaege.length) antwort.vorschlaege = vorschlaege;
      this._delta(antwort, { role: "tool_result", tool_name: "show", tool_result: { show: r.cards ?? [] } }, geschaltet, gezeigt);
      this._delta(
        antwort,
        {
          role: "tool_result",
          tool_name: "control",
          tool_result: { done: r.done ?? [], denied: r.denied ?? [], ...(r.confirm ? { confirm: r.confirm } : {}) },
        },
        geschaltet,
        gezeigt,
      );
    }

    /** Text über die Assist-Pipeline (gestreamt). */
    async _frageUeberPipeline(text, antwort, geschaltet, gezeigt) {
      const l = this._lokal;
      {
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
                  this._delta(antwort, d.chat_log_delta, geschaltet, gezeigt);
                  this._liveZeichnen();
                } else if (ev.type === "intent-end") {
                  const o = d.intent_output || {};
                  if (o.conversation_id) l.cid = o.conversation_id;
                  const sp = o.response?.speech?.plain?.speech;
                  if (sp && !antwort.text.trim()) antwort.text = sp;
                  // Lokal erledigte Befehle (ohne Modell) melden ihre Ziele hier.
                  for (const z of o.response?.data?.success ?? []) if (z.type === "entity" && z.id) geschaltet.push(z.id);
                } else if (ev.type === "error") ende(new Error(d.message || d.code || tr("chat.error")));
                else if (ev.type === "run-end") ende();
              },
              {
                type: "assist_pipeline/run",
                start_stage: "intent",
                end_stage: "intent",
                input: { text },
                ...(p?.id ? { pipeline: p.id } : {}),
                ...(l.cid ? { conversation_id: l.cid } : {}),
              },
            )
            .then((u) => {
              unsub = u;
              if (vorbei) u();
            }, ende);
        });
      }
    }

    /** Karten bilden, Antwort in den Verlauf legen und (ohne chat/send) beim Server anhängen. */
    _antwortAbschliessen(antwort, geschaltet, gezeigt, perBa) {
      const l = this._lokal;
      // Karten: geschaltete Geräte, dann gelesene Werte, dann Verläufe – jedes Gerät nur einmal.
      const da = (id) => !!this._hass.states[id];
      const ids = [...new Set(geschaltet)].filter(da).slice(0, 4);
      const gelesen = [...new Set(gezeigt.gelesen)].filter((id) => da(id) && !ids.includes(id));
      const karten = [];
      if (ids.length) karten.push({ typ: "kachel", entity_ids: ids });
      if (gelesen.length)
        karten.push(gelesen.length > 4 ? { typ: "liste", entity_ids: gelesen.slice(0, 12) } : { typ: "kachel", entity_ids: gelesen });
      for (const v of gezeigt.verlaeufe.slice(0, 3)) {
        const e = v.entity_ids.filter(da);
        if (e.length) karten.push({ ...v, typ: "verlauf", entity_ids: e });
      }
      for (const k of gezeigt.extra.slice(0, 4)) {
        const e = k.entity_ids.filter(da);
        if (e.length || ["eigene", "merken", "automation"].includes(k.typ)) karten.push({ ...k, entity_ids: e });
      }
      if (karten.length) antwort.karten = karten;
      // Mit Better Assist lässt sich das zuletzt Geschaltete rückgängig machen.
      if (ids.length && this._baUi) antwort.erledigt = true;
      if (!antwort.text.trim() && !ids.length && !antwort.chips.length && !antwort.rueckfrage) antwort.text = tr("chat.no_answer");
      if (!antwort.chips.length) delete antwort.chips;
      antwort.t = Date.now();
      const events = antwort.events ?? [];
      delete antwort.events;
      l.verlauf.push(antwort);
      for (const text of events) l.verlauf.push({ rolle: "system", text, t: Date.now() });
      if (!perBa)
        this._histAnhaengen({
          role: "assistant",
          text: antwort.text,
          ...(antwort.karten ? { cards: antwort.karten.slice(0, 8).map(karteZuShow) } : {}),
        });
      else {
        this._histDa = true;
        // Verlauf liegt unter einer anderen ID als bisher (altes Gespräch mit ULID abgelaufen, HA hat eine neue
        // vergeben): ganzes Gespräch unter der neuen ID sichern, damit es beim Neuladen vollständig bleibt.
        const hid = l.hid || l.cid;
        delete l.hid;
        if (hid && hid !== l.id) {
          l.id = hid;
          this._gid = l.id;
          this._haCards.clear();
          this._chatHtml = null;
          this._histSichern();
        }
        this._baLaden();
      }
      if (antwort.rueckfrage)
        setTimeout(
          () => {
            this._chatHtml = null;
            this._render();
          },
          Math.max(0, antwort.rueckfrage.bis - Date.now()) + 200,
        );
      this._live = null;
      this._busy = false;
      this._speichern();
    }

    /**
     * Gesprächsagent für Text: aus der Konfiguration (agent_id), sonst der Agent der Pipeline, wenn er zu
     * Better Assist gehört (dann über chat/send). Null = über die Pipeline.
     */
    // ---------- Gründlich-Modus (Better Assist: thorough_agent des Alltagsagenten) ----------

    /** Gründlich-Agent zum Alltagsagenten ermitteln; ohne (oder bei älteren Ständen) keine Taste. */
    async _tiefPruefen() {
      if (this._skript || !this._baUi) {
        this._tiefZiel = null;
        return this._tiefZeigen();
      }
      const agenten = this._baUi.agents ?? [];
      let ziel = null;
      try {
        const alltag = await this._agent();
        ziel = agenten.find((a) => a.agent_id === alltag)?.thorough_agent || null;
      } catch {}
      this._tiefZiel = typeof ziel === "string" && ziel ? ziel : null;
      if (!this._tiefZiel && this._lokal?.tief) {
        delete this._lokal.tief;
        this._speichern();
      }
      this._tiefZeigen();
    }

    _tiefZeigen() {
      const b = this._$?.("deep");
      if (!b) return;
      const an = !!(this._tiefZiel && this._lokal?.tief);
      const t = this._baUi?.texts ?? {};
      b.hidden = !this._tiefZiel;
      b.classList.toggle("an", an);
      b.setAttribute("aria-pressed", String(an));
      b.setAttribute("aria-label", t.deep || tr("chat.deep"));
      b.title = an ? t.deep_on || tr("chat.deep_on") : t.deep_off || tr("chat.deep_off");
      b.querySelector("ha-icon")?.setAttribute("icon", an ? "mdi:lightbulb-on" : "mdi:lightbulb-outline");
    }

    /** Umschalten: Die kurze HA-Sitzung gehört zu einem Agenten, also neu beginnen; der Verlauf bleibt. */
    _tiefSchalten(an) {
      if (!this._lokal || !this._tiefZiel) return;
      if (an) this._lokal.tief = true;
      else delete this._lokal.tief;
      this._lokal.cid = null;
      this._speichern();
      this._tiefZeigen();
    }

    async _agent() {
      if (this._config.agent_id) return this._config.agent_id;
      const agenten = (this._baUi?.agents ?? []).map((a) => a.agent_id);
      if (!agenten.length) return null;
      const p = await this._pipeline();
      return (this._agentGemerkt = agenten.includes(p?.conversation_engine) ? p.conversation_engine : null);
    }

    /**
     * Ein chat_log_delta auswerten: Text anhängen, Ergebnisse von Werkzeugen merken.
     * Karten entstehen aus: control (done/success) → Kachel; get_state mit Entitäten → Wertkarte;
     * history → Verlauf; „show“ (Better Assist: Geräte, aus denen die Antwort stammt) → Wertkarte oder Verlauf.
     * did_you_mean und Fehlerzeilen sind nur fürs Modell und werden nicht gezeigt.
     */
    _delta(antwort, d, geschaltet, gezeigt = { gelesen: [], verlaeufe: [], extra: [] }) {
      if (typeof d.content === "string") antwort.text += d.content;
      if (d.role !== "tool_result") return;
      const r = d.tool_result ?? d.result ?? {};
      const daten = r.data ?? r;
      const werkzeug = d.tool_name || "";
      const treffer = (daten.entities ?? []).filter((x) => x?.entity_id && !x.error);
      if (werkzeug === "get_state" && (!daten.query || treffer.length <= 4)) gezeigt.gelesen.push(...treffer.map((x) => x.entity_id));
      if (werkzeug === "history" && daten.entity_id && !daten.error)
        gezeigt.verlaeufe.push({ entity_ids: [daten.entity_id], stunden: daten.hours || 24 });
      const gesperrt = new Set(daten.skipped ?? []);
      for (const k of (daten.show ?? []).slice(0, 4)) {
        const z = showEintrag(k, gesperrt);
        if (!z) continue;
        if (z.wohin === "gelesen") gezeigt.gelesen.push(...z.karte.entity_ids);
        else gezeigt[z.wohin].push(z.karte);
      }
      for (const x of daten.done ?? []) if (x?.entity_id) geschaltet.push(x.entity_id);
      for (const x of daten.success ?? []) if (x?.type === "entity" && x.id) geschaltet.push(x.id);
      for (const x of daten.denied ?? []) {
        const wer = x?.name || this._hass.states[x?.entity_id]?.attributes?.friendly_name || x?.entity_id || "";
        antwort.chips.push({ ok: false, text: [wer, x?.reason || tr("chat.not_allowed")].filter(Boolean).join(": ") });
      }
      // Abgelehnte show-Karten (card_not_allowed) still übergehen; sonst die Fehlermeldung als Chip.
      const fehler = typeof r.error === "string" ? r.error : r.error ? daten.error_text || daten.error : "";
      if (werkzeug === "propose_change") this._baLaden();
      if (fehler && werkzeug !== "show") antwort.chips.push({ ok: false, text: String(fehler) });
      // Rückfrage vor dem Ausführen (Better Assist): Antippen bestätigt über better_assist.confirm.
      const c = daten.confirm;
      if (c && typeof c === "object" && c.id && c.status === "pending") {
        antwort.rueckfrage = {
          id: String(c.id),
          title: String(c.title || ""),
          actions: (Array.isArray(c.actions) ? c.actions : []).slice(0, 6).map((x) => ({ entity_id: x?.entity_id, name: x?.name })),
          status: "pending",
          bis: Date.now() + (Number(c.seconds) || 60) * 1000,
        };
      }
    }

    /** Während des Streamens höchstens einmal pro Bild neu zeichnen. */
    _liveZeichnen() {
      if (this._liveRaf) return;
      this._liveRaf = requestAnimationFrame(() => {
        this._liveRaf = 0;
        this._render();
      });
    }

    // ---------- Gesprächsmodus ----------

    async _gespraechStart() {
      if (this._busy || this._call_on) return;
      this._unlockAudio();
      this._call_on = true;
      this._leer = 0;
      this._root.querySelector(".wrap").classList.add("in-call");
      try {
        this._wake = await navigator.wakeLock?.request("screen");
      } catch {}
      this._startRec();
    }

    _gespraechEnde(hinweis) {
      this._call_on = false;
      this._stopRec();
      this._stumm();
      this._wake?.release?.().catch(() => {});
      this._wake = null;
      this._root.querySelector(".wrap").classList.remove("in-call");
      if (hinweis) this._toast(hinweis);
    }

    _setPhase(p) {
      this._phase = p;
      const c = this._$?.("call");
      if (!c) return;
      c.dataset.phase = p;
      const icon = { hoeren: "microphone", denken: "dots-horizontal", sprechen: "volume-high" }[p];
      this._$("calltitle").textContent = tr("chat.phase." + p, { name: this._n });
      this._$("callsub").textContent = tr("chat.phase." + p + ".sub");
      this._$("orb").innerHTML = `<ha-icon icon="mdi:${icon}"></ha-icon>`;
    }

    // ---------- Sprache (lokale Assist-Pipeline) ----------

    _unlockAudio() {
      if (!this._audio) {
        this._audio = new Audio();
        this._audio.setAttribute("playsinline", "");
        this._audio.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
        this._entsperrt = this._audio.play().catch(() => {});
      }
    }

    async _pipeline() {
      if (!this._pipe)
        this._pipe = await this._hass.callWS({
          type: "assist_pipeline/pipeline/get",
          ...(this._config.pipeline ? { pipeline_id: this._config.pipeline } : {}),
        });
      return this._pipe;
    }

    /**
     * Vorlesen satzweise: HA rechnet jede Sprachdatei erst komplett (≈ so lange, wie sie dauert).
     * Darum ein kurzer erster Teil (schnell hörbar), und die nächsten Teile entstehen nacheinander,
     * während der vorige schon läuft.
     */
    async _sprich(text) {
      if (!this._call_on) return; // nur im Telefonmodus
      const token = (this._sprechToken = (this._sprechToken || 0) + 1);
      try {
        const p = await this._pipeline();
        if (!p.tts_engine) return;
        const plain = text
          .replace(/[*_`#>]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 1200);
        if (!plain) return;
        this._unlockAudio();
        await this._entsperrt;
        const laden = async (teil) => {
          // tts_get_url ist REST (kein WebSocket-Befehl); relativer Pfad vermeidet Mixed Content über HTTPS.
          const r = await this._hass.callApi("POST", "tts_get_url", {
            engine_id: p.tts_engine,
            message: teil,
            language: p.tts_language || p.language || "de",
            options: p.tts_voice ? { voice: p.tts_voice } : {},
          });
          // komplett laden: Safari bricht sonst gestreamtes Abspielen mit „operation aborted“ ab
          const resp = await fetch(r.path || r.url);
          if (!resp.ok) throw new Error(tr("chat.tts.http", { status: resp.status }));
          return URL.createObjectURL(await resp.blob());
        };
        let kette = Promise.resolve();
        const dateien = sprechTeile(plain).map((teil) => {
          const pr = (kette = kette.then(() => (token === this._sprechToken ? laden(teil) : null)));
          pr.catch(() => {});
          return pr;
        });
        for (const pr of dateien) {
          const url = await pr;
          if (!url) break;
          if (token !== this._sprechToken || !this._call_on || document.visibilityState === "hidden") {
            URL.revokeObjectURL(url);
            break;
          }
          await this._spiele(url);
          URL.revokeObjectURL(url);
          if (token !== this._sprechToken) break;
        }
      } catch (e) {
        if (token !== this._sprechToken || (e?.name === "AbortError" && !this._call_on)) return;
        this._toast(e?.name === "NotAllowedError" ? tr("chat.tts.blocked") : tr("chat.tts.failed", { error: e?.message || e }));
      }
    }

    /** Eine Datei abspielen; löst bei Ende, Fehler oder Unterbrechung auf. */
    async _spiele(url) {
      const a = this._audio;
      const fertig = new Promise((res) => {
        const ende = () => {
          a.removeEventListener("ended", ende);
          a.removeEventListener("error", ende);
          this._sprechEnde = null;
          res();
        };
        this._sprechEnde = ende;
        a.addEventListener("ended", ende);
        a.addEventListener("error", ende);
      });
      a.src = url;
      try {
        await a.play();
      } catch (e) {
        if (e?.name !== "AbortError") {
          this._sprechEnde?.();
          throw e;
        }
        await a.play().catch(() => this._sprechEnde?.());
      }
      await fertig;
    }

    /** Vorlesen sofort beenden (auch alle noch wartenden Teile). */
    _stumm() {
      this._sprechToken = (this._sprechToken || 0) + 1;
      if (this._audio) {
        this._audio.pause();
        // Quelle verwerfen: iOS setzt eine nur pausierte Wiedergabe sonst beim Entsperren fort.
        this._audio.removeAttribute("src");
        this._audio.load();
      }
      this._sprechEnde?.();
    }

    async _startRec() {
      if (this._busy) return;
      this._unlockAudio();
      let stream;
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        if (this._call_on) this._gespraechEnde();
        // Browser geben das Mikrofon nur über HTTPS frei. Link nur, wenn HA eine externe HTTPS-Adresse kennt.
        const extern = this._hass?.config?.external_url;
        const link = extern?.startsWith("https://")
          ? { href: extern.replace(/\/$/, "") + location.pathname, text: tr("chat.mic.https_link") }
          : undefined;
        return this._toast(tr("chat.mic.https"), 10000, link);
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (e) {
        if (this._call_on) this._gespraechEnde();
        if (e?.name === "NotFoundError") return this._toast(tr("chat.mic.none"));
        return this._toast(tr("chat.mic.blocked"), 9000);
      }
      const p = await this._pipeline().catch(() => null);
      const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const rec = { stream, ctx, proc, handler: null, queue: [], unsub: null, done: false };
      this._rec = rec;
      this._setMic(true);
      if (this._call_on) this._setPhase("hoeren");
      const send = (pcm) => {
        if (rec.handler === null) return rec.queue.push(pcm);
        const buf = new Uint8Array(pcm.byteLength + 1);
        buf[0] = rec.handler;
        buf.set(new Uint8Array(pcm.buffer), 1);
        this._hass.connection.socket.send(buf);
      };
      proc.onaudioprocess = (e) => {
        if (rec.done) return;
        send(toPcm16(e.inputBuffer.getChannelData(0), ctx.sampleRate));
      };
      src.connect(proc);
      proc.connect(ctx.destination);
      const stopTimer = setTimeout(() => this._stopRec(), 30_000);
      try {
        rec.unsub = await this._hass.connection.subscribeMessage(
          (ev) => {
            if (ev.type === "run-start") {
              rec.handler = ev.data.runner_data.stt_binary_handler_id;
              rec.queue.splice(0).forEach(send);
            } else if (ev.type === "stt-vad-end" || ev.type === "stt-end") {
              this._stopRec(false);
            }
            if (ev.type === "stt-end") {
              clearTimeout(stopTimer);
              const text = ev.data?.stt_output?.text?.trim();
              rec.unsub?.();
              if (!text) return this._nichtsGehoert();
              this._leer = 0;
              this._$("text").value = text;
              if (this._call_on) this._setPhase("denken");
              this._send();
            } else if (ev.type === "error") {
              clearTimeout(stopTimer);
              this._stopRec(false);
              rec.unsub?.();
              if (ev.data?.code === "stt-no-text-recognized" || ev.data?.message === "No text recognized") return this._nichtsGehoert();
              if (this._call_on) this._gespraechEnde();
              this._toast(tr("chat.stt.error", { error: ev.data?.message || tr("chat.error") }));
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
        this._toast(tr("chat.stt.unavailable", { error: e?.message || e }));
      }
    }

    _nichtsGehoert() {
      if (!this._call_on) return this._toast(tr("chat.stt.nothing"));
      this._leer = (this._leer || 0) + 1;
      if (this._leer >= 3) return this._gespraechEnde(tr("chat.stt.ended"));
      setTimeout(() => this._call_on && !this._rec && this._startRec(), 300);
    }

    /** Stop recording; with flush=true tell HA the audio has ended */
    _stopRec(flush = true) {
      const rec = this._rec;
      if (!rec || rec.done) return;
      rec.done = true;
      if (flush && rec.handler !== null) this._hass.connection.socket.send(new Uint8Array([rec.handler]));
      rec.proc.disconnect();
      rec.stream.getTracks().forEach((t) => t.stop());
      rec.ctx.close().catch(() => {});
      this._rec = null;
      this._setMic(false);
    }

    _setMic(on) {
      const b = this._$("mic");
      queueMicrotask(() => this._knoepfe());
      b.classList.toggle("rec", on);
      b.innerHTML = on ? '<ha-icon icon="mdi:stop"></ha-icon>' : '<ha-icon icon="mdi:microphone"></ha-icon>';
      this._micBenutzt = true;
      b.setAttribute("aria-label", on ? tr("chat.mic.stop") : tr("chat.mic.speak"));
      this._platzhalter(on ? tr("chat.phase.hoeren") : tr("chat.placeholder", { name: this._n }));
    }

    // ---------- Better Assist: Admin-Modus, Freigaben, Protokoll ----------

    /** Schalter beobachten: Admin-Zustand übernehmen, bei neuen/erledigten Vorschlägen nachladen. */
    _baHass(hass) {
      const sw = hass.states[BA_SCHALTER];
      if (!sw) return;
      const an = sw.state === "on";
      const bis = an ? Date.parse(sw.attributes.until) || Date.now() + 30 * 60000 : 0;
      const merk = `${sw.state}|${sw.attributes.pending_proposals ?? ""}|${sw.last_updated}`;
      const neu = this._baMerk !== merk;
      this._baMerk = merk;
      this._baStand = { ...this._baStand, modus: an ? "admin" : "assistent", adminBis: bis };
      if (this._state) Object.assign(this._state, { modus: this._baStand.modus, adminBis: bis });
      if (!this._baAbo) this._baAbonnieren();
      if (neu) {
        this._applyOptions?.();
        this._baLaden();
      }
    }

    /** Schnittstelle von Better Assist erfragen (einmal). Fehlt sie, bleibt es beim Schalter bzw. bei der reinen Pipeline. */
    async _baUiLaden() {
      this._baUiVersucht = true;
      try {
        const sprache = this._hass.locale?.language || this._hass.language;
        this._baUi = await this._hass.callWS({ type: "better_assist/ui", ...(sprache ? { language: sprache } : {}) });
      } catch {
        return;
      }
      this._histAus = false;
      if (!this._baAbo) this._baAbonnieren();
      this._applyOptions?.();
      this._baLaden();
    }

    /** Live-Updates zu Vorschlägen (Event darf nicht jeder abonnieren – dann reicht der Schalter). */
    _baAbonnieren() {
      this._baAbo = true;
      this._hass.connection
        .subscribeEvents(() => this._baLaden(), "better_assist_proposal")
        .then((u) => {
          this._baAboEnde = u;
        })
        .catch(() => {});
    }

    /** Offene und letzte Vorschläge holen, im Protokoll-Reiter auch das Protokoll. */
    async _baLaden(mitLog = this._tab === "log") {
      if (!this._ba) return;
      const nr = (this._baNr = (this._baNr || 0) + 1);
      try {
        const [p, log] = await Promise.all([
          this._hass.callWS({ type: "better_assist/proposals" }),
          mitLog ? this._hass.callWS({ type: "better_assist/log", limit: 100 }) : null,
        ]);
        if (nr !== this._baNr) return;
        const jetzt = Date.now();
        const zuletzt = (p.recent ?? []).filter((x) => x.status === "applied" && Date.parse(x.undo_until) > jetzt);
        const stand = {
          offen: (p.pending ?? []).map(baVorschlag),
          zuletzt: zuletzt.map((x) => ({ id: x.id })),
        };
        if (log) stand.protokollAnsicht = baProtokoll(log.log ?? [], new Set(zuletzt.map((x) => x.id)));
        // Neuer Stand ohne Schalter-Entität: Admin-Modus je Benutzer. Nur mit der Option „erst nach Einschalten“
        // gibt es ihn als Modus; sonst haben Admins die Werkzeuge immer, ohne roten Rahmen.
        if (!this._baSchalter) {
          const an = !!(p.admin_switch && p.admin_mode);
          Object.assign(stand, {
            modus: an ? "admin" : "assistent",
            adminBis: an ? Date.parse(p.admin_until) || Date.now() + 30 * 60000 : 0,
            adminSchalter: !!p.admin_switch,
          });
        }
        this._baStand = { ...this._baStand, ...stand };
        if (this._state) Object.assign(this._state, stand);
        if (!this._baSchalter) this._applyOptions();
        this._chatHtml = null;
        this._render();
      } catch (e) {
        if (mitLog) this._toast(e?.message || String(e));
      }
    }

    /** decide/undo aufrufen; das Ergebnis als Zeile im Chat festhalten (wasKey: Textschlüssel des Ergebnisses). */
    async _baDienst(dienst, daten, wasKey) {
      if (this._baBusy) return;
      this._baBusy = true;
      this._render();
      try {
        const r = await this._hass.callWS({
          type: "call_service",
          domain: "better_assist",
          service: dienst,
          service_data: daten,
          return_response: true,
        });
        const p = r?.response?.proposal ?? {};
        const fehler = p.status === "failed" ? p.error || tr("chat.failed") : "";
        this._lokal.verlauf.push({
          rolle: "system",
          text: "",
          t: Date.now(),
          chips: [
            {
              ok: !fehler && wasKey !== "chat.rejected",
              text: `${tr(wasKey)}:${p.title || daten.proposal_id}${fehler ? " – " + fehler : ""}`,
              ...(dienst === "decide" && daten.approve && !fehler ? { aenderung: daten.proposal_id } : {}),
            },
          ],
        });
        this._speichern();
      } catch (e) {
        this._toast(e?.message || String(e));
      } finally {
        this._baBusy = false;
        await this._baLaden();
      }
    }

    /** Rückfrage beantworten (better_assist.confirm). Ergebnis: Kachel der geschalteten Geräte, Ablehnungen als Hinweis. */
    async _rueckfrageAntworten(i, ja) {
      const m = this._lokal?.verlauf?.[i];
      const r = m?.rueckfrage;
      if (!r || r.status !== "pending" || r.busy || Date.now() > r.bis) return;
      r.busy = true;
      this._chatHtml = null;
      this._render();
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
          m.karten = [...(m.karten ?? []), { typ: "kachel", entity_ids: ids }];
          m.erledigt = true;
        }
        for (const x of o.denied ?? [])
          (m.chips = m.chips || []).push({
            ok: false,
            text: [x?.name || x?.entity_id, x?.reason || tr("chat.not_allowed")].filter(Boolean).join(": "),
          });
      } catch (e) {
        this._toast(e?.message || String(e));
        if (Date.now() > r.bis) r.status = "expired";
      }
      delete r.busy;
      this._speichern();
      this._chatHtml = null;
      this._render();
    }

    /** Das zuletzt Geschaltete zurücksetzen (better_assist.undo_last, nur eigenes Gespräch). */
    async _letzteRueckgaengig(i) {
      const m = this._lokal?.verlauf?.[i];
      if (!m || m.rueck || this._baBusy) return;
      this._baBusy = true;
      try {
        const res = await this._hass.callWS({
          type: "call_service",
          domain: "better_assist",
          service: "undo_last",
          service_data: { conversation_id: this._lokal.cid || this._lokal.id },
          return_response: true,
        });
        const o = res?.response ?? {};
        m.rueck = true;
        const nein = (o.denied ?? []).length;
        this._lokal.verlauf.push({
          rolle: "system",
          text: "",
          t: Date.now(),
          chips: [{ ok: !nein, text: `${tr("chat.undone")}${o.title ? ": " + o.title : ""}` }],
        });
        this._speichern();
      } catch (e) {
        this._toast(e?.message || String(e));
      }
      this._baBusy = false;
      this._chatHtml = null;
      this._render();
    }

    /** „Merken?“ antippen: als Vorliebe speichern (better_assist/preferences/add). Der Assistent speichert nie selbst. */
    async _merken(i, j) {
      const k = this._lokal?.verlauf?.[i]?.karten?.[j];
      if (!k || k.typ !== "merken" || k.gemerkt) return;
      try {
        await this._hass.callWS({ type: "better_assist/preferences/add", text: k.text });
        k.gemerkt = true;
        this._speichern();
        this._chatHtml = null;
        this._render();
      } catch (e) {
        this._toast(e?.message || String(e));
      }
    }

    /** Knopf einer Vorschlagskarte im Chat (decide, draft, undo); die Karte zeigt danach den neuen Stand. */
    async _vorschlagTipp(ziel, v) {
      const [i, j] = String(ziel).split(":").map(Number);
      const m = this._lokal?.verlauf?.[i];
      const p = m?.vorschlaege?.[j];
      if (!p || p.busy) return;
      if (v === "open") return vsUrl(p) && this._oeffnen(vsUrl(p));
      if (v === "undo" && !confirm(tr("chat.confirm.undo"))) return;
      p.busy = true;
      this._chatHtml = null;
      this._render();
      try {
        const neu = await vorschlagDienst(this._hass, p, v);
        m.vorschlaege[j] = neu;
        if (v === "draft-view" && vsUrl(neu)) this._oeffnen(vsUrl(neu));
      } catch (e) {
        this._toast(e?.message || String(e));
        delete p.busy;
      }
      this._speichern();
      this._chatHtml = null;
      this._render();
      this._baLaden?.();
    }

    /** Entwurf einer neuen Automation: aktivieren, als Entwurf ansehen (Editor öffnen) oder verwerfen. */
    async _entwurf(id, aktion) {
      if (this._baBusy) return;
      this._baBusy = true;
      this._render();
      try {
        const r = await this._hass.callWS({
          type: "call_service",
          domain: "better_assist",
          service: "draft",
          service_data: { proposal_id: id, action: aktion },
          return_response: true,
        });
        const p = r?.response?.proposal ?? {};
        const was = { activate: "chat.draft.activated", view: "chat.draft.viewed", discard: "chat.draft.discarded" }[aktion];
        this._lokal.verlauf.push({
          rolle: "system",
          text: "",
          t: Date.now(),
          chips: [{ ok: aktion !== "discard", text: `${tr(was)}: ${p.title || id}` }],
        });
        this._speichern();
        const url = p.draft?.url;
        if (aktion === "view" && typeof url === "string" && url.startsWith("/")) this._oeffnen(url);
      } catch (e) {
        this._toast(e?.message || String(e));
      } finally {
        this._baBusy = false;
        await this._baLaden();
      }
    }

    _rueckfrageHtml(r, i) {
      const st = r.status === "pending" && Date.now() > r.bis ? "expired" : r.status;
      const ziele = (r.actions ?? [])
        .map((a) => a.name || this._hass?.states?.[a.entity_id]?.attributes?.friendly_name || a.entity_id)
        .filter(Boolean);
      const unten =
        st === "pending"
          ? `<div class="rk"><button class="ok" data-act="q-ja" data-id="${i}" ${r.busy ? "disabled" : ""}>${esc(tr("chat.q.run"))}</button><button class="dezent" data-act="q-nein" data-id="${i}" ${r.busy ? "disabled" : ""}>${esc(tr("chat.q.cancel"))}</button></div>`
          : TEXTE.en["chat.q." + st] !== undefined
            ? `<small class="rs ${esc(st)}">${esc(tr("chat.q." + st))}</small>`
            : "";
      return `<div class="rueckfrage"><b>${esc(r.title)}</b>${ziele.length ? `<small>${esc(ziele.join(", "))}</small>` : ""}${unten}</div>`;
    }

    // ---------- Better Assist: Verlauf beim Server (je HA-Benutzer) ----------

    /** Verlauf vom Server holen. Quelle ist der Server, localStorage ist nur Zwischenspeicher. */
    async _histLaden() {
      if (this._skript || this._histAus || !this._hass) return;
      const id = this._lokal.id;
      try {
        const liste = await this._hass.callWS({ type: "better_assist/history/list" });
        this._histDa = true;
        const gespraeche = liste.conversations ?? [];
        let ziel = gespraeche.find((g) => g.id === id);
        // Better Assist ab 1.5: ein Verlauf je Nutzer („verlauf“), jede andere ID meint ihn. Ältere lokale ID übernehmen.
        const faden = gespraeche.find((g) => g.id === "verlauf");
        if (!ziel && faden && !this._lokal.neu) ziel = faden;
        if (!ziel && this._lokal.verlauf.length) return this._busy ? undefined : this._histSichern(); // lokales Gespräch nachtragen (nicht während einer Frage)
        if (!ziel && (this._lokal.neu || this._lokal.fest)) return; // bewusst neues bzw. noch leeres bestimmtes Gespräch
        ziel = ziel || gespraeche[0];
        if (!ziel) return;
        const g = await this._hass.callWS({ type: "better_assist/history/get", conversation_id: ziel.id });
        if (this._lokal.id !== id || this._busy) return; // inzwischen neues Gespräch oder Frage läuft
        const verlauf = (g.messages ?? []).map((m) => {
          // Entscheidungen (beantwortete Rückfragen, ausgelöste Aufträge, Entwürfe) als Statuszeile.
          if (m.role === "event") return { rolle: "system", text: m.text || "", t: Date.parse(m.time) || Date.now() };
          // Mit parts stehen die Werte-Karten in den Teilen; unten nur Interaktionen.
          const karten = (Array.isArray(m.parts) ? (m.cards ?? []).filter((k) => INTERAKTION.includes(k?.kind)) : (m.cards ?? []))
            .map(karteAusShow)
            .filter(Boolean);
          const quellen = m.role === "user" ? [] : quellenSaeubern(m.sources);
          const optionen = m.role === "user" ? null : optionenAusKarten(m.cards);
          const teile = m.role === "user" ? null : teileSaeubern(m.parts, m.cards);
          const vorschlaege = m.role === "user" ? [] : vorschlaegeAusKarten(m.cards);
          return {
            rolle: m.role === "user" ? "ich" : "lumo",
            text: m.text || "",
            t: Date.parse(m.time) || Date.now(),
            ...(karten.length ? { karten } : {}),
            ...(quellen.length ? { quellen } : {}),
            ...(optionen ? { optionen } : {}),
            ...(teile ? { teile: teile.liste } : {}),
            ...(vorschlaege.length ? { vorschlaege } : {}),
          };
        });
        this._lokal = {
          id: ziel.id,
          cid: ziel.id === id ? this._lokal.cid || (this._lokal.fest ? ziel.id : null) : null,
          verlauf,
          ...(this._lokal.tief ? { tief: true } : {}),
        };
        this._gid = ziel.id;
        this._haCards.clear();
        this._chatHtml = null;
        this._speichern();
        this._render();
      } catch (e) {
        // Ohne Better Assist bleibt der Verlauf im Browser.
        if (/unknown/i.test(`${e?.code || ""} ${e?.message || ""}`)) this._histAus = true;
      }
    }

    _histTitel() {
      return (this._lokal.verlauf.find((m) => m.rolle === "ich")?.text || "").slice(0, 60);
    }

    async _histAnhaengen(message) {
      if (this._skript || this._histAus || !this._histDa) return;
      try {
        await this._hass.callWS({
          type: "better_assist/history/append",
          conversation_id: this._lokal.id,
          title: this._histTitel(),
          message: { ...message, text: String(message.text || "").slice(0, 8000), time: new Date().toISOString() },
        });
      } catch {}
    }

    async _histSichern() {
      const messages = this._lokal.verlauf
        .filter((m) => m.rolle === "ich" || m.rolle === "lumo")
        .map((m) => ({
          role: m.rolle === "ich" ? "user" : "assistant",
          text: String(m.text || "").slice(0, 8000),
          time: new Date(m.t || Date.now()).toISOString(),
          ...teileZumSichern(m),
          ...(m.quellen?.length ? { sources: m.quellen } : {}),
        }));
      try {
        await this._hass.callWS({
          type: "better_assist/history/save",
          conversation: { id: this._lokal.id, title: this._histTitel(), messages },
        });
      } catch {}
    }

    // ---------- Better Assist: Freigabe einzelner Entitäten ----------

    /** Zugriffsanfrage: Admins erlauben (dieses Mal oder immer) oder lehnen ab, alle anderen fragen einen Admin. */
    _zugangHtml(k, i, j) {
      return zugriffHtml(k, `${i}:${j}`, { admin: k.admin ?? !!this._hass?.user?.is_admin, bot: this._botName(), hass: this._hass });
    }

    /** Name des Assistenten für „Toni möchte lesen“: eigener Name der Karte, sonst der Name des Agenten. */
    _botName() {
      if (this._eigenerName) return this._eigenerName;
      const id = this._config?.agent_id || this._agentGemerkt;
      const agenten = this._baUi?.agents ?? [];
      return String(agenten.find((x) => x.agent_id === id)?.name || (agenten.length === 1 ? agenten[0].name : "")).replace(
        /^Better Assist\s+/i,
        "",
      );
    }

    /**
     * Zugriffsanfrage beantworten. Mit request_id über access/decide bzw. access/ask: Bei der eigenen Anfrage eines
     * Admins kommt die Antwort gleich mit (answer) – Statuszeile plus Antwort, die Frage wird nicht erneut gesendet.
     * Ältere Karten ohne request_id: access/set und die Frage noch einmal (ohne Nutzerblase).
     */
    async _zugriff(key, wahl) {
      if (wahl === "undo") return this._zugriffUndo(Number(key));
      const [i, j] = String(key).split(":").map(Number);
      const k = this._lokal?.verlauf?.[i]?.karten?.[j];
      const status = { ja: "allowed", immer: "always", nein: "denied", admin: "asked" }[wahl];
      if (!status || !k || k.typ !== "freigabe" || (k.status && k.status !== "pending") || k.busy) return;
      const was = zugriffWas(k, this._hass);
      const frage =
        this._lokal.verlauf
          .slice(0, i)
          .reverse()
          .find((x) => x.rolle === "ich")?.text || "";
      const zeile = (res) =>
        this._lokal.verlauf.push({
          rolle: "system",
          text: tr(status === "always" ? "chat.access.allowed_always" : "chat.access.allowed_once", { was }),
          t: Date.now(),
          ...(res?.undo_id ? { zugUndo: String(res.undo_id) } : {}),
        });
      if (k.rid && (status === "allowed" || status === "always")) {
        if (this._busy) return;
        k.busy = true;
        return this._frage(frage, {
          still: true,
          vorab: async () => {
            try {
              const res = await zugriffEntscheiden(this._hass, k, wahl);
              k.status = status;
              zeile(res);
              return res?.answer && typeof res.answer === "object" ? res.answer : null;
            } finally {
              delete k.busy;
            }
          },
        });
      }
      k.busy = true;
      this._chatHtml = null;
      this._render();
      try {
        const res = await zugriffEntscheiden(this._hass, k, wahl);
        k.status = status;
        if (status === "allowed" || status === "always") zeile(res);
      } catch (e) {
        this._toast(e?.code === "no_label" ? tr("chat.access.no_label") : e?.message || String(e));
      }
      delete k.busy;
      this._speichern();
      this._chatHtml = null;
      this._render();
      if (!k.rid && (k.status === "allowed" || k.status === "always") && frage && !this._busy) this._frage(frage, { still: true });
    }

    /** „Immer teilen“ zurücknehmen (access/undo, 24 Stunden). */
    async _zugriffUndo(i) {
      const m = this._lokal?.verlauf?.[i];
      if (!m?.zugUndo || m.zugBusy) return;
      m.zugBusy = true;
      try {
        await this._hass.callWS({ type: "better_assist/access/undo", undo_id: m.zugUndo });
        delete m.zugUndo;
        m.text += " · " + tr("chat.access.undone");
      } catch (e) {
        this._toast(e?.message || String(e));
      }
      delete m.zugBusy;
      this._speichern();
      this._chatHtml = null;
      this._render();
    }

    /**
     * Antwortoption antippen – immer über better_assist/choices/choose.
     * reply: kleine Nutzerblase, dann die Antwort (answer). action: Statuszeile („Gewählt: …“), Ergebnisse und
     * Rückfrage. proposal: Statuszeile, der Entwurf kommt mit den offenen Vorschlägen.
     */
    async _option(key) {
      const [i, n] = String(key).split(":").map(Number);
      const o = this._lokal?.verlauf?.[i]?.optionen;
      const c = o?.liste?.[n];
      if (!c || !optionenOffen(o) || this._busy) return;
      o.gewaehlt = c.id;
      o.status = "chosen";
      const l = this._lokal;
      const waehlen = async () => {
        try {
          return await this._hass.callWS({ type: "better_assist/choices/choose", choice_id: o.cid, option_id: c.id });
        } catch (e) {
          if (e?.code === "not_found" || e?.code === "not_open") {
            o.status = "expired";
            delete o.gewaehlt;
          } else {
            o.status = "open";
            delete o.gewaehlt;
          } // nochmal wählbar
          throw e;
        }
      };
      if (c.kind === "reply") {
        return this._frage(c.label, {
          klein: true,
          vorab: async () => {
            const r = await waehlen();
            return r?.answer && typeof r.answer === "object" ? r.answer : null;
          },
        });
      }
      return this._frage(c.label, {
        still: true,
        vorab: async () => {
          const r = await waehlen();
          l.verlauf.push({
            rolle: "system",
            text: typeof r?.text === "string" && r.text ? r.text : tr("chat.choice.chosen", { label: c.label }),
            t: Date.now(),
          });
          if (r?.error) l.verlauf.push({ rolle: "system", text: "", t: Date.now(), chips: [{ ok: false, text: String(r.error) }] });
          this._baLaden?.(); // Entwurf (proposal) erscheint bei den offenen Vorschlägen
          // Ergebnisse und Rückfrage wie bei einer Antwort zeigen – ohne eigenen Text.
          return r && (r.done?.length || r.denied?.length || r.confirm)
            ? { done: r.done, denied: r.denied, confirm: r.confirm, text: "" }
            : null;
        },
      });
    }

    _adminAn() {
      const s = this._state;
      return !!(s && s.modus === "admin" && s.adminBis > Date.now());
    }

    _setAdmin(on) {
      const admin = this._adminAn();
      if (on === admin) return;
      const was = tr(this._skript ? "chat.admin.what_script" : "chat.admin.what");
      if (on && !confirm(tr("chat.admin.confirm", { name: this._n, what: was }))) return;
      if (!this._skript && this._baSchalter) {
        this._hass
          .callService("switch", on ? "turn_on" : "turn_off", { entity_id: BA_SCHALTER })
          .catch((e) => this._toast(e?.message || String(e)));
        return;
      }
      if (!this._skript) {
        this._hass
          .callWS({ type: "better_assist/admin_mode", on })
          .then(() => this._baLaden())
          .catch((e) => this._toast(e?.message || String(e)));
        return;
      }
      this._call({ aktion: "modus", admin: on });
    }

    _setTab(t) {
      this._tab = t;
      this._chatHtml = null;
      this._root.querySelectorAll("header [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
      this._render();
      if (t === "log" && this._skript) this._call({ aktion: "status" }, { busy: false });
      if (t === "log" && this._ba) this._baLaden(true);
      if (t === "chat") this._zumEnde(true);
    }

    _toast(text, ms = 6000, link) {
      const d = document.createElement("div");
      d.className = "toast";
      d.textContent = text;
      if (link) {
        const a = document.createElement("a");
        a.href = link.href;
        a.textContent = link.text;
        a.style.cssText = "display:block;margin-top:6px;color:inherit;font-weight:600";
        d.appendChild(a);
      }
      this._root.querySelector(".wrap").appendChild(d);
      setTimeout(() => d.remove(), ms);
    }

    _renderMode() {
      const btn = this._$?.("admin");
      if (!btn) return;
      const s = this._state;
      const admin = this._adminAn();
      if (s && s.modus === "admin" && !admin) s.modus = "werkzeugkasten";
      btn.classList.toggle("on", admin);
      btn.setAttribute("aria-pressed", String(admin));
      btn.querySelector("ha-icon")?.setAttribute("icon", admin ? "mdi:shield-edit" : "mdi:shield-outline");
      this._root.querySelector(".wrap").classList.toggle("is-admin", admin);
      const sub = this._config.subtitle || (this._skript ? "" : this._pipeName || "");
      const rest = admin ? Math.max(1, Math.ceil((s.adminBis - Date.now()) / 60000)) : 0;
      this._$("sub").textContent = this._busy ? tr("chat.typing") : admin ? tr("chat.admin.sub", { min: rest }) : sub;
    }

    /** Verbrauch (nur Skript-Gegenstelle): steht im Protokoll, nicht mehr im Kopf.
     *  Bewusst nicht übersetzt: der Skript-Modus (Lumo-Gate) fällt bald weg. */
    _verbrauchHtml() {
      const v = this._state?.verbrauch;
      if (!v || !this._hass) return "";
      const auto = Number(v.heute ?? this._hass.states["sensor.lumo_anfragen_heute"]?.state);
      const grenze = Number(v.grenze) || 0;
      const pct = grenze ? Math.min(100, Math.round((auto / grenze) * 100)) : 0;
      const eigene = `${esc(this._n)}: ${esc(v.werkstatt)}${v.werkstattLimit ? ` von ${esc(v.werkstattLimit)}` : ""} Anfragen heute${v.werkstattLimit ? "" : " (ohne Grenze)"}`;
      const automationen =
        Number.isFinite(auto) && grenze
          ? `<div class="vz"><span>Automationen: ${auto} von ${grenze} Anfragen am Tag</span><div class="bar ${pct > 80 ? "warn" : ""}"><i style="width:${pct}%"></i></div></div>`
          : "";
      return `<div class="verbrauch"><div class="vz"><span>${eigene}</span></div>${automationen}</div>`;
    }

    /** Platzhalter nur bei Änderung setzen: Neu gesetzt springt auf iOS sonst der Cursor im Feld. */
    _platzhalter(text) {
      const ta = this._$?.("text");
      if (ta && ta.placeholder !== text) ta.placeholder = text;
    }

    /** Text in die Zwischenablage; ohne HTTPS über ein unsichtbares Textfeld. */
    async _kopieren(text) {
      let ok = false;
      try {
        if (window.isSecureContext && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch {}
      if (!ok) {
        const t = document.createElement("textarea");
        t.value = text;
        t.setAttribute("readonly", "");
        t.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
        this._root.appendChild(t);
        t.select();
        t.setSelectionRange(0, text.length);
        try {
          ok = document.execCommand("copy");
        } catch {}
        t.remove();
      }
      this._toast(tr(ok ? "chat.copied" : "chat.copy_failed"), 2500);
    }

    /** Senden blass, solange weder Text noch Bild da ist. */
    _knoepfe() {
      const leer = !this._$("text").value.trim();
      // Mikrofon und Senden stehen immer da; Senden ist blass, solange nichts zu senden ist.
      this._$("send").classList.toggle("leer", leer && !this._busy);
    }

    _render() {
      if (!this._root) return;
      this._renderMode();
      this._knoepfe();
      const main = this._$("main");
      const chat = this._tab === "chat";
      this._$("form").style.display = chat ? "" : "none";
      this._$("send").disabled = this._busy;
      this._$("mic").disabled = this._busy;
      this._$("talk").disabled = this._busy;
      if (this._tab === "claude") return this._renderClaude(main);
      if (this._tab === "log") return this._renderLog(main);
      this._renderChat(main);
    }

    _renderChat(main) {
      const s = this._state;
      const undoable = new Set((s?.zuletzt ?? []).map((a) => a.id));
      const out = [];
      let lastDay = "";
      const verlaufListe = s?.verlauf ?? [];
      let letzteAntwort = -1;
      verlaufListe.forEach((m, i) => {
        if (m.rolle === "lumo") letzteAntwort = i;
      });
      verlaufListe.forEach((m, i) => {
        const d = tag(m.t);
        if (d !== lastDay) {
          out.push(`<div class="day">${d === tag(Date.now()) ? tr("chat.today") : d}</div>`);
          lastDay = d;
        }
        if (m.rolle === "system")
          return out.push(
            `<div class="sys">${esc(m.text)}${m.zugUndo && Date.now() - m.t < 864e5 ? ` <button class="zundo" data-act="zug-undo" data-id="${i}">${esc(tr("chat.access.undo"))}</button>` : ""}${chips(m.chips, undoable)}</div>`,
          );
        const me = m.rolle === "ich" || m.rolle === "jannik";
        const bilder = m.bilder
          ? `<div class="imgnote"><ha-icon icon="mdi:image-outline"></ha-icon> ${esc(tr("chat.images", { n: m.bilder }))}</div>`
          : "";
        // Raster: schmale Karten (eine Kachel, ein Ring) stehen nebeneinander, alles andere über die volle Zeile.
        const schmal = (k) => ["kachel", "anzeige"].includes(k.typ) && (k.entity_ids?.length ?? 0) === 1;
        const merken = (k, j) =>
          `<div class="merken breit">${
            k.gemerkt
              ? `<span class="chip ok"><ha-icon icon="mdi:check"></ha-icon>${esc(tr("chat.remembered"))}: ${esc(k.text)}</span>`
              : `<button class="chip tap" data-act="merken" data-id="${i}:${j}"><ha-icon icon="mdi:bookmark-plus-outline"></ha-icon>${esc(tr("chat.remember"))} „${esc(k.text)}“</button>`
          }</div>`;
        const karte = (k, j) =>
          k.typ === "freigabe"
            ? this._zugangHtml(k, i, j)
            : k.typ === "merken"
              ? merken(k, j)
              : k.typ === "automation"
                ? automationHtml(k)
                : `<div class="hacard${schmal(k) ? "" : " breit"}" data-key="${esc(this._gid)}:${i}:${j}"></div>`;
        const karten = m.karten?.length ? `<div class="karten">${m.karten.map(karte).join("")}</div>` : "";
        const frage =
          (!me && m.vorschlaege?.length
            ? `<div class="vorschlaege">${m.vorschlaege.map((p, j) => vorschlagHtml(p, `${i}:${j}`, { busy: !!p.busy || this._baBusy, hass: this._hass })).join("")}</div>`
            : "") + (!me && m.rueckfrage ? this._rueckfrageHtml(m.rueckfrage, i) : "");
        const optionen =
          !me && i === letzteAntwort && optionenOffen(m.optionen)
            ? optionenHtml(m.optionen, i, { bot: this._botName(), busy: this._busy })
            : "";
        const rueck =
          !me && m.erledigt && !m.rueck && this._baUi && i === letzteAntwort
            ? `<div class="chips"><button class="undo" data-act="rueck-letzte" data-id="${i}">${esc(tr("chat.undo_last"))}</button></div>`
            : "";
        out.push(
          `<div class="msg ${me ? "me" : "lumo"}${m.klein ? " klein" : ""}${!me && m.teile?.some((t) => t.typ === "karte") ? " mitkarten" : ""}">${me ? "" : `<div class="dot"><ha-icon icon="${esc(this._config.icon)}"></ha-icon></div>`}<div class="col"><div class="bubble${!me && m.teile?.some((t) => t.typ === "karte") ? " mitkarten" : ""}${!me && !bilder && !m.teile?.length && !String(m.text || "").trim() && (m.karten?.length || m.vorschlaege?.length || m.rueckfrage || m.chips?.length) ? " leer" : ""}">${bilder}${!me && m.teile ? teileHtml(m.teile, `${esc(this._gid)}:${i}`) : fmt(m.text)}<span class="t">${!me && m.text ? `<button class="kopie" data-act="kopieren" data-id="${i}" aria-label="${esc(tr("chat.copy"))}" title="${esc(tr("chat.copy"))}"><ha-icon icon="mdi:content-copy"></ha-icon></button>` : ""}${zeit(m.t)}</span></div>${me ? "" : quellenHtml(m.quellen, !!this._qOffen?.has(String(i)), i)}${karten}${frage}${optionen}${me ? "" : chips(m.chips, undoable)}${rueck}</div></div>`,
        );
      });
      // Offene Vorschläge, die schon als Karte im Chat stehen, nicht doppelt zeigen.
      const imChat = new Set(verlaufListe.flatMap((m) => (m.vorschlaege ?? []).map((p) => p.id)));
      for (const a of s?.offen ?? []) if (!imChat.has(a.id)) out.push(propHtml(a, this._busy || this._baBusy));
      if (this._busy && this._pending) {
        out.push(`<div class="msg me"><div class="col"><div class="bubble">${fmt(this._pending.text)}</div></div></div>`);
      }
      const dot = `<div class="dot"><ha-icon icon="${esc(this._config.icon)}"></ha-icon></div>`;
      if (this._busy && this._live?.text.trim())
        out.push(`<div class="msg lumo">${dot}<div class="col"><div class="bubble">${fmt(this._live.text)}</div></div></div>`);
      else if (this._busy)
        out.push(`<div class="msg lumo">${dot}<div class="col"><div class="bubble typing"><i></i><i></i><i></i></div></div></div>`);
      const vorname = this._config.user_name || String(this._hass?.user?.name || "").split(" ")[0];
      const einladung = esc(tr("chat.invite") + (this._skript && this._state?.modus ? tr("chat.invite_admin") : ""));
      const gruss = tr("chat.greeting", { vorname: vorname ? esc(vorname) : "", bot: this._eigenerName ? esc(this._eigenerName) : "" });
      const html = out.length
        ? `<div class="chat">${out.join("")}</div>`
        : `<div class="empty"><div class="avatar big"><ha-icon icon="${esc(this._config.icon)}"></ha-icon></div><b>${gruss}</b><p>${einladung}</p><div class="sugg">${(this._config.suggestions?.length ? this._config.suggestions : VORSCHLAEGE()).map((v, i) => `<button data-act="vorschlag"><ha-icon icon="mdi:${ICONS[i] || "chat-outline"}"></ha-icon><span>${esc(v)}</span></button>`).join("")}</div></div>`;
      // Nur neu zeichnen, wenn sich wirklich etwas geändert hat – sonst springt der Chat beim Lesen.
      if (html === this._chatHtml && main.querySelector(".chat, .empty")) return;
      const mehr = out.length > (this._chatAnzahl || 0);
      const pos = main.scrollTop;
      this._chatHtml = html;
      this._chatAnzahl = out.length;
      main.innerHTML = html;
      this._mountCards(main);
      const chatEl = main.querySelector(".chat");
      this._ro.disconnect();
      if (chatEl) this._ro.observe(chatEl);
      if (mehr || this._kleben) this._zumEnde(true);
      else main.scrollTop = pos;
    }

    _zumEnde(erzwingen = false) {
      const main = this._$?.("main");
      if (!main || this._tab !== "chat" || (!erzwingen && !this._kleben)) return;
      if (erzwingen) this._kleben = true;
      requestAnimationFrame(() => (main.scrollTop = main.scrollHeight));
    }

    async _mountCards(main) {
      const slots = [...main.querySelectorAll(".hacard")];
      if (!slots.length) return;
      const helpers = await window.loadCardHelpers();
      for (const slot of slots) {
        const key = slot.dataset.key;
        let el = this._haCards.get(key);
        if (!el) {
          const [, si, sj] = key.split(":");
          const m = this._state?.verlauf?.[Number(si)];
          let cfg;
          if (sj?.startsWith("t")) {
            // Karte aus den geordneten Teilen: fertige HA-Konfiguration, auf Wunsch als Pebble-Karte.
            const t = m?.teile?.[Number(sj.slice(1))];
            if (!t?.konfig) continue;
            // Breite für die Spaltenzahl; ist der Platz gerade nicht im Bild, die Breite des Chats.
            cfg = teilConfig(t, !!this._config.pebble_parts, this._hass, this, slot.clientWidth || Math.max(0, main.clientWidth - 80));
          } else {
            const k = m?.karten?.[Number(sj)];
            if (!k) continue;
            cfg = kartenConfig(k, this._hass, this);
          }
          el = helpers.createCardElement(cfg);
          // Nachgeladene HA-Karten (statistics-graph, weather-forecast …) erst nach dem Laden neu anlegen.
          if (!customElements.get(el.localName)) {
            await Promise.race([customElements.whenDefined(el.localName), new Promise((r) => setTimeout(r, 5000))]);
            if (customElements.get(el.localName)) el = helpers.createCardElement(cfg);
            if (!slot.isConnected) continue; // inzwischen neu gezeichnet – der neue Durchlauf übernimmt
            el = this._haCards.get(key) ?? el;
          }
          // Karte lässt sich nicht zeichnen (Fehlerkarte, unbekannter Typ): stattdessen der Klartext der Karte.
          if (sj?.startsWith("t") && teilFehlt(el)) el = teilErsatz(m?.teile?.[Number(sj.slice(1))]);
          hassGeben(el, this._hass);
          this._haCards.set(key, el);
        }
        slot.appendChild(el);
      }
      this._zumEnde();
    }

    _renderLog(main) {
      const v = this._state?.protokollAnsicht;
      if (!v) {
        main.innerHTML = `<h3 class="vt">${esc(tr("chat.log"))}</h3><p class="small hint">${esc(tr(this._ba ? "chat.loading" : "chat.log_needs_gate"))}</p>`;
        return;
      }
      const heute = new Date();
      heute.setHours(0, 0, 0, 0);
      const gestern = heute.getTime() - 86_400_000;
      const tagName = (t) =>
        t >= heute.getTime()
          ? tr("chat.today")
          : t >= gestern
            ? tr("chat.yesterday")
            : fmtDatum(t, { weekday: "long", day: "numeric", month: "long" });
      const icon = {
        ok: "check",
        nein: "close",
        gemerkt: "bookmark-outline",
        zurueck: "undo",
        vorschlag: "file-document-edit-outline",
        admin: "shield-account-outline",
        fehler: "alert-circle-outline",
      };
      let letzterTag = "";
      const zeilen = v.zeilen
        .map((z) => {
          const tg = tagName(z.t);
          const kopf = tg !== letzterTag ? `<div class="ptag">${esc(tg)}</div>` : "";
          letzterTag = tg;
          const unter = [zeit(z.t), z.info, z.admin ? "Admin" : ""].filter(Boolean).map(esc).join(" · ");
          return `${kopf}<div class="pz ${z.art}"><ha-icon icon="mdi:${icon[z.art]}"></ha-icon><div class="pt"><div>${esc(z.text)}</div><small>${unter}${z.undo ? ` · <button class="plink" data-act="zurueck" data-id="${esc(z.undo)}">${esc(tr("chat.undo"))}</button>` : ""}</small></div></div>`;
        })
        .join("");
      const k = v.kopf;
      const kacheln = v.kacheln ?? [
        [tr("chat.today"), tr("chat.questions", { n: k.fragen })],
        [tr("chat.changed"), k.geaendert],
        [tr("chat.rejected"), k.abgelehnt],
      ];
      main.innerHTML = `<h3 class="vt">${esc(tr("chat.log"))}</h3>${this._verbrauchHtml()}<div class="pkopf">${kacheln.map(([l, w]) => `<div><small>${esc(l)}</small><b>${esc(w)}</b></div>`).join("")}</div>
<div class="plist">${zeilen || `<p class="small hint">${esc(tr("chat.nothing_changed", { name: this._n }))}</p>`}</div>`;
    }

    async _renderClaude(main) {
      if (!this._todoCard) {
        const helpers = await window.loadCardHelpers();
        this._todoCard = await helpers.createCardElement(
          hat("pebble-todo-card")
            ? {
                type: "custom:pebble-todo-card",
                entity: this._config.todo,
                ...(this._config.todo_title ? { title: this._config.todo_title } : {}),
                input: true,
                show_completed: true,
                max_items: 50,
              }
            : { type: "todo-list", entity: this._config.todo },
        );
        this._todoCard.hass = this._hass;
      }
      main.innerHTML = `<p class="small hint">${esc(tr("chat.later_hint"))}</p>`;
      main.appendChild(this._todoCard);
    }
  }

  /**
   * Text in Sprechteile. HA erzeugt etwa in Echtzeit; der nächste Teil entsteht, während der vorige
   * läuft. Darum: erster Teil kurz, danach je ein Satz (lange Sätze am Komma geteilt), damit kein Teil
   * viel länger ist als der vorige und keine Pausen entstehen.
   */
  function sprechTeile(text) {
    const saetze = text
      .match(/[^.!?…]+[.!?…]+["“”»«)]*|[^.!?…]+$/g)
      ?.map((x) => x.trim())
      .filter(Boolean) ?? [text];
    const teile = [];
    const teilen = (satz, max, ab) => {
      while (satz.length > max) {
        const k = satz.indexOf(", ", ab);
        if (k < 0 || k > satz.length - 12) break;
        teile.push(satz.slice(0, k + 1));
        satz = satz.slice(k + 2);
      }
      teile.push(satz);
    };
    saetze.forEach((x, i) => teilen(x, i === 0 ? 45 : 100, i === 0 ? 12 : 30));
    return teile.filter((t) => /[\p{L}\p{N}]/u.test(t));
  }

  /** Pebble Cards zuerst (Designsystem der Dashboards), Standardkarten nur als Ersatz. */
  const PEBBLE_KACHEL = {
    light: "pebble-light-card",
    climate: "pebble-climate-card",
    media_player: "pebble-media-card",
    cover: "pebble-cover-card",
  };
  const hat = (t) => !!customElements.get(t);

  /** Linienfarben für apexcharts: Palette aus dem Theme (aufgelöst am Chat-Element), sonst Pebble-Vorgaben. */
  const ERSATZ_FARBEN = ["#FF9F0A", "#0A84FF", "#30D158", "#BF5AF2", "#64D2FF", "#FF453A", "#FFD60A", "#8E8E93"];
  const linienFarben = (el) => {
    const cs = el && getComputedStyle(el);
    return ["orange", "blau", "gruen", "lila", "tuerkis", "rot", "grau"].map(
      (f, i) => cs?.getPropertyValue(`--pb-c-${f}`).trim() || ERSATZ_FARBEN[i],
    );
  };

  /** Kombiniertes Diagramm: eine Achse je Einheit (apexcharts), sonst Pebble-Diagramm bzw. Verlauf. */
  function diagrammConfig(k, hass, statistik = false, el = null) {
    const FARBEN = linienFarben(el);
    const ids = k.entity_ids;
    const h = k.stunden || 24;
    const einheit = (id) => String(hass?.states?.[id]?.attributes?.unit_of_measurement ?? "");
    const einheiten = [...new Set(ids.map(einheit))];
    if (!statistik && einheiten.length === 1 && ids.length <= 4 && hat("pebble-chart-card") && k.art !== "balken") {
      return { type: "custom:pebble-chart-card", entities: ids, hours: h, chart: "linie", ...(k.titel ? { title: k.titel } : {}) };
    }
    if (!hat("apexcharts-card")) {
      if (statistik)
        return {
          type: "vertical-stack",
          cards: einheiten.map((u) => ({
            type: "statistics-graph",
            entities: ids.filter((id) => einheit(id) === u),
            days_to_show: Math.max(1, Math.round(h / 24)),
            period: h > 72 ? "day" : "hour",
            stat_types: ["mean", "min", "max"],
            chart_type: "line",
            title: (k.titel ? k.titel + " · " : "") + (u || tr("chat.values")),
          })),
        };
      return { type: "history-graph", entities: ids, hours_to_show: h, ...(k.titel ? { title: k.titel } : {}) };
    }
    const dunkel = !!hass?.themes?.darkMode;
    const achse = (u) => "y" + einheiten.indexOf(u);
    return {
      type: "custom:apexcharts-card",
      graph_span: `${h}h`,
      header: { show: true, title: k.titel || tr("chat.history"), show_states: true, colorize_states: true },
      apex_config: {
        chart: { height: 280, background: "transparent", toolbar: { show: false }, fontFamily: "inherit" },
        theme: { mode: dunkel ? "dark" : "light" },
        grid: { borderColor: dunkel ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.06)" }, // apexcharts braucht feste Farben
        legend: { show: false },
        stroke: { curve: "smooth" },
      },
      // Bis 2 Einheiten mit beschrifteten Achsen; bei mehr eigene, unsichtbare Achsen je Einheit
      // (jede Linie nutzt ihre Höhe, Werte stehen farbig oben) – sonst wird es unlesbar.
      yaxis: einheiten.map((u, i) => ({
        id: achse(u),
        min: "auto",
        max: "auto",
        show: einheiten.length <= 2,
        opposite: i === 1,
        decimals: u === "%" || u === "ppm" ? 0 : 1,
        apex_config: { title: { text: u }, tickAmount: 4 },
      })),
      series: ids.map((entity, i) => ({
        entity,
        yaxis_id: achse(einheit(entity)),
        type: k.art === "balken" ? "column" : "line",
        stroke_width: 2,
        color: FARBEN[i % FARBEN.length],
        ...(statistik
          ? { statistics: { type: "mean", period: h > 72 ? "hour" : "5minute", align: "middle" } }
          : { group_by: { func: "avg", duration: h > 72 ? "1h" : h > 24 ? "30min" : "10min" } }),
      })),
    };
  }

  /**
   * hass an eine HA-Karte geben. Nachgeladene Karten (z. B. statistics-graph) sind beim Anlegen
   * noch nicht definiert; ein früh gesetztes hass würde dann die Lit-Eigenschaft verdecken.
   */
  function hassGeben(el, hass) {
    const klasse = customElements.get(el.localName);
    if (klasse) {
      // Abgehängte Elemente werden nicht von selbst aufgewertet – das hier nachholen.
      if (!(el instanceof klasse)) customElements.upgrade(el);
      if (el instanceof klasse && Object.prototype.hasOwnProperty.call(el, "hass")) delete el.hass;
      el.hass = hass;
      return;
    }
    el._pbHass = hass;
    if (el._pbWartet) return;
    el._pbWartet = true;
    customElements.whenDefined(el.localName).then(() => hassGeben(el, el._pbHass));
  }

  /**
   * Ein show-Eintrag von Better Assist → Karte der Chat-Karte.
   * wohin: 'gelesen' (zusammengefasste Wertkacheln), 'verlaeufe' oder 'extra'.
   */
  function showEintrag(k, gesperrt = new Set()) {
    const e = (k?.entity_ids ?? []).filter((x) => typeof x === "string" && !gesperrt.has(x));
    const titel = typeof k?.title === "string" && k.title ? { titel: k.title } : {};
    const stunden = Math.min(168, Math.max(1, Number(k?.hours) || 24));
    if (k?.kind === "card" && k.card && typeof k.card === "object")
      return { wohin: "extra", karte: { typ: "eigene", konfig: k.card, entity_ids: e } };
    // „Merken?“-Chip: Antippen speichert den Text als Vorliebe.
    if (k?.kind === "automation") {
      const a = automationTeil(k);
      return a ? { wohin: "extra", karte: { ...a, entity_ids: [] } } : null;
    }
    if (k?.kind === "remember")
      return typeof k.text === "string" && k.text.trim()
        ? { wohin: "extra", karte: { typ: "merken", text: k.text.trim().slice(0, 200), entity_ids: [] } }
        : null;
    // Zugriffsanfrage („access“ bzw. „access_request“): was genau, ob „Immer teilen“ angeboten wird, Stand der Entscheidung.
    if (k?.kind === "access" || k?.kind === "access_request") {
      const stufe = typeof k.level === "string" ? k.level : undefined;
      const zugang = (Array.isArray(k.access) && k.access.length ? k.access : e.map((entity_id) => ({ entity_id })))
        .filter((a) => a && typeof a.entity_id === "string")
        .slice(0, 4)
        .map((a) => ({ entity_id: a.entity_id, level: a.level, needed: a.needed || stufe }));
      const status = ["allowed", "always", "denied", "asked"].includes(k.status) ? { status: k.status } : {};
      const rid = typeof k.request_id === "string" && k.request_id ? { rid: k.request_id } : {};
      const admin = typeof k.admin === "boolean" ? { admin: k.admin } : {};
      const was = typeof k.what === "string" && k.what.trim() ? { was: k.what.trim().slice(0, 200) } : {};
      return zugang.length
        ? {
            wohin: "extra",
            karte: {
              typ: "freigabe",
              entity_ids: zugang.map((a) => a.entity_id),
              zugang,
              ...titel,
              ...was,
              ...(k.permanent === true ? { permanent: true } : {}),
              ...status,
              ...rid,
              ...admin,
            },
          }
        : null;
    }
    if (!e.length) return null;
    switch (k.kind) {
      case "history":
        return {
          wohin: "verlaeufe",
          karte: { typ: "verlauf", entity_ids: e.slice(0, 4), stunden, art: k.chart === "bar" ? "balken" : "linie", ...titel },
        };
      case "statistics":
        return {
          wohin: "extra",
          karte: {
            typ: "statistik_wunsch",
            entity_ids: e.slice(0, 4),
            stunden,
            periode: k.period,
            werte: k.stat_types,
            art: k.chart,
            ...titel,
          },
        };
      case "gauge":
        return { wohin: "extra", karte: { typ: "anzeige", entity_ids: e.slice(0, 4), ...titel } };
      case "list":
        return { wohin: "extra", karte: { typ: "liste", entity_ids: e.slice(0, 12), ...titel } };
      case "overview":
        return {
          wohin: "extra",
          karte: e.length > 4 ? { typ: "liste", entity_ids: e.slice(0, 12), ...titel } : { typ: "kachel", entity_ids: e, ...titel },
        };
      case "events":
        return {
          wohin: "extra",
          karte: {
            typ: "eigene",
            konfig: { type: "logbook", entities: e.slice(0, 8), hours_to_show: stunden, ...(titel.titel ? { title: titel.titel } : {}) },
            entity_ids: e,
          },
        };
      case "forecast":
        return {
          wohin: "extra",
          karte: { typ: "vorhersage", entity_ids: e.slice(0, 1), vorhersage: k.forecast === "hourly" ? "hourly" : "daily", ...titel },
        };
      case "calendar":
        return {
          wohin: "extra",
          karte: { typ: "termine", entity_ids: e, ...(Number(k.days) > 0 ? { tage: Math.min(14, Number(k.days)) } : {}), ...titel },
        };
      case "map":
        return { wohin: "extra", karte: { typ: "ort", entity_ids: e.slice(0, 8), ...(Number(k.hours) > 0 ? { stunden } : {}), ...titel } };
      default:
        return titel.titel
          ? { wohin: "extra", karte: { typ: "kachel", entity_ids: e.slice(0, 4), ...titel } }
          : { wohin: "gelesen", karte: { typ: "kachel", entity_ids: e } };
    }
  }

  /** Karte der Chat-Karte → show-Eintrag zum Speichern im Verlauf von Better Assist (ohne Messwerte). */
  function karteZuShow(k) {
    const t = k.titel ? { title: k.titel } : {};
    const e = { entity_ids: k.entity_ids ?? [] };
    if (k.typ === "liste") return { kind: "list", ...e, ...t };
    if (k.typ === "verlauf") return { kind: "history", ...e, hours: k.stunden || 24, chart: k.art === "balken" ? "bar" : "line", ...t };
    if (k.typ === "statistik_wunsch")
      return { kind: "statistics", ...e, hours: k.stunden || 24, period: k.periode, stat_types: k.werte, chart: k.art, ...t };
    if (k.typ === "anzeige") return { kind: "gauge", ...e, ...t };
    if (k.typ === "vorhersage") return { kind: "forecast", ...e, forecast: k.vorhersage, ...t };
    if (k.typ === "termine") return { kind: "calendar", ...e, ...(k.tage ? { days: k.tage } : {}), ...t };
    if (k.typ === "eigene") return { kind: "card", ...e, card: k.konfig };
    if (k.typ === "ort") return { kind: "map", ...e, ...(k.stunden ? { hours: k.stunden } : {}), ...t };
    if (k.typ === "freigabe")
      return {
        kind: k.rid ? "access_request" : "access",
        ...(k.rid ? { request_id: k.rid } : {}),
        ...(typeof k.admin === "boolean" ? { admin: k.admin } : {}),
        ...e,
        access: k.zugang,
        ...t,
        ...(k.was ? { what: k.was } : {}),
        ...(k.permanent ? { permanent: true } : {}),
        ...(k.status ? { status: k.status } : {}),
      };
    if (k.typ === "merken") return { kind: "remember", text: k.text };
    if (k.typ === "automation")
      return { kind: "automation", ...(k.titel ? { title: k.titel } : {}), rows: k.zeilen, ...(k.url ? { url: k.url } : {}) };
    return { kind: "state", ...e, ...t };
  }

  /** Gespeicherte show-Einträge wieder in Karten verwandeln (beim Laden des Verlaufs). */
  function karteAusShow(k) {
    const z = showEintrag(k);
    if (!z) return null;
    if (z.wohin === "gelesen")
      return z.karte.entity_ids.length > 4 ? { typ: "liste", entity_ids: z.karte.entity_ids.slice(0, 12) } : z.karte;
    return z.karte;
  }

  function kartenConfig(k, hass, el = null) {
    const ids = k.entity_ids;
    const titel = k.titel ? { title: k.titel } : {};
    const dom = (id) => id.split(".")[0];
    const grid = (cards) => ({ type: "grid", columns: 2, square: false, cards });
    switch (k.typ) {
      case "eigene":
        return k.konfig; // vom Gate geprüft: nur erlaubte Typen, keine Aktionen/Vorlagen/JS
      case "diagramm":
        return diagrammConfig(k, hass, false, el);
      case "statistik":
        return diagrammConfig({ ...k, stunden: k.stunden || 48 }, hass, true, el);
      case "verlauf":
        if (hat("pebble-chart-card"))
          return {
            type: "custom:pebble-chart-card",
            entities: ids.slice(0, 4),
            hours: k.stunden || 24,
            chart: k.art === "balken" ? "balken" : "linie",
            ...titel,
          };
        return { type: "history-graph", entities: ids, hours_to_show: k.stunden || 24, ...titel };
      case "statistik_wunsch": {
        // Wunsch des Assistenten: eingebaute Statistik-Karte mit Zeitraster, Werten und Diagrammart.
        const h = k.stunden || 24;
        const periode = ["5minute", "hour", "day", "week", "month"].includes(k.periode) ? k.periode : h > 72 ? "day" : "hour";
        const werte = (k.werte ?? []).filter((w) => ["mean", "min", "max", "sum", "state", "change"].includes(w));
        return {
          type: "statistics-graph",
          entities: ids,
          days_to_show: Math.max(1, Math.round(h / 24)),
          period: periode,
          stat_types: werte.length ? werte : ["mean", "min", "max"],
          chart_type: k.art === "bar" ? "bar" : "line",
          ...titel,
        };
      }
      case "ort":
        return { type: "map", entities: ids, aspect_ratio: "16:10", ...(k.stunden ? { hours_to_show: k.stunden } : {}), ...titel };
      case "vorhersage":
        return {
          type: "weather-forecast",
          entity: ids[0],
          show_current: true,
          show_forecast: true,
          forecast_type: k.vorhersage || "daily",
          ...(k.titel ? { name: k.titel } : {}),
        };
      case "kachel":
        if (k.titel)
          return { type: "vertical-stack", title: k.titel, cards: [kartenConfig({ ...k, typ: "werte", titel: undefined }, hass, el)] };
        return kartenConfig({ ...k, typ: "werte" }, hass, el);
      case "anzeige":
        if (hat("pebble-gauge-card"))
          return ids.length === 1
            ? { type: "custom:pebble-gauge-card", entity: ids[0], ...(k.titel ? { name: k.titel } : {}) }
            : grid(ids.map((entity) => ({ type: "custom:pebble-gauge-card", entity })));
        return ids.length === 1
          ? { type: "gauge", entity: ids[0], ...(k.titel ? { name: k.titel } : {}) }
          : grid(ids.map((entity) => ({ type: "gauge", entity })));
      case "termine":
        if (hat("pebble-agenda-card") && !(k.tage > 2))
          return {
            type: "custom:pebble-agenda-card",
            title: k.titel || tr("chat.events"),
            calendars: ids.filter((id) => dom(id) === "calendar"),
            show_tomorrow: true,
          };
        return { type: "calendar", entities: ids.filter((id) => dom(id) === "calendar"), initial_view: "listWeek", ...titel };
      case "liste":
        if (hat("pebble-entities-card")) return { type: "custom:pebble-entities-card", entities: ids, ...titel };
        return { type: "entities", entities: ids, ...titel };
      default: {
        const einzel = (id) => {
          const d = dom(id);
          if (PEBBLE_KACHEL[d] && hat(PEBBLE_KACHEL[d])) return { type: "custom:" + PEBBLE_KACHEL[d], entity: id };
          if (["switch", "input_boolean", "fan"].includes(d) && hat("pebble-toggles-card"))
            return { type: "custom:pebble-toggles-card", entities: [id] };
          if (["sensor", "binary_sensor", "input_number", "number", "counter"].includes(d) && hat("pebble-value-card"))
            return { type: "custom:pebble-value-card", entity: id, graph: d === "sensor" };
          if (hat("pebble-entities-card")) return { type: "custom:pebble-entities-card", entities: [id] };
          return { type: "tile", entity: id };
        };
        if (ids.length === 1) return einzel(ids[0]);
        if (ids.length > 4 && hat("pebble-entities-card")) return { type: "custom:pebble-entities-card", entities: ids, ...titel };
        return grid(ids.map(einzel));
      }
    }
  }

  const BA_SCHALTER = "switch.better_assist_admin_modus";

  /**
   * better_assist/chat/send mit history_id. Ältere Stände kennen den Schlüssel nicht und lehnen die Anfrage schon
   * bei der Prüfung ab (ohne Modellaufruf) – dann einmal ohne history_id senden und es danach dabei belassen.
   */
  async function baChatSenden(hass, daten) {
    // new_topic kennt Better Assist erst ab 1.5: ältere lehnen den Schlüssel ab – dann ohne (die neue ID trennt dort).
    if (daten.new_topic) {
      if (!baChatSenden.ohneThema) {
        try {
          return await hass.callWS(daten);
        } catch (e) {
          if (!(e?.code === "invalid_format" || /extra keys|new_topic/i.test(e?.message || ""))) throw e;
          baChatSenden.ohneThema = true;
        }
      }
      const { new_topic: _t, ...rest } = daten;
      daten = rest;
    }
    if (!baChatSenden.ohneHid && daten.history_id) {
      try {
        return await hass.callWS(daten);
      } catch (e) {
        if (!(e?.code === "invalid_format" || /extra keys|history_id/i.test(e?.message || ""))) throw e;
        baChatSenden.ohneHid = true;
      }
    }
    const { history_id: _weg, ...ohne } = daten;
    return hass.callWS(ohne);
  }
  /** Sichtbare Namen für Werte aus Better Assist (zur Laufzeit übersetzt); unbekannte Werte bleiben, wie sie sind. */
  const baName = (gruppe, wert) => (TEXTE.en[`chat.ba.${gruppe}.${wert}`] !== undefined ? tr(`chat.ba.${gruppe}.${wert}`) : wert);

  /** Vorschlag von Better Assist in die Form bringen, die propHtml zeigt. */
  function baVorschlag(x) {
    return {
      id: x.id,
      zusammenfassung: x.title || x.id,
      art: [x.action && baName("action", x.action), x.kind && baName("kind", x.kind)].filter(Boolean).join(" · "),
      ziel: x.entity_id || tr("chat.ba.new"),
      diff: x.diff,
      grund: x.reason,
      hinweis: tr("chat.ba.undo_window"),
      // Neue Automationen kommen als Entwurf mit Kurzfassung: aktivieren, ansehen oder verwerfen.
      entwurf: !!(x.summary || x.draft),
      kurz: x.summary && typeof x.summary === "object" ? x.summary : null,
      warnungen: Array.isArray(x.warnings) ? x.warnings.map(String).slice(0, 5) : [],
      angepasst: !!x.adapted,
    };
  }

  /** Protokolltext lesbar machen: „script X: create“ → „Vorschlag: Skript X anlegen“. */
  function baText(z) {
    const t = String(z.text || "");
    if (z.event === "admin_mode") {
      const st = z.state || (/\bon\b/i.test(t) ? "on" : /\boff\b/i.test(t) ? "off" : t);
      if (st === "on") return tr("chat.ba.admin_on");
      if (st === "off") return z.via === "timer" ? tr("chat.ba.admin_timeout") : tr("chat.ba.admin_off");
      return tr("chat.ba.admin_other", { state: t });
    }
    if (z.event === "access")
      return tr("chat.ba.access_log", {
        name: z.entity_id || t,
        level: z.level ? tr("chat.access." + z.level) : "",
        scope: tr(z.scope === "once" ? "chat.access.scope_once" : "chat.access.scope_permanent"),
      });
    // Der Text kommt von Better Assist im Format „<art> <name>: <aktion>“ (englisch) – nur zum Erkennen, nicht übersetzen.
    const m = t.match(/^(automation|script|scene) (.+): (create|update|delete|restart)$/);
    // Im Englischen steht die Art mitten im Satz und wird kleingeschrieben („Create automation …“).
    const art = m && (uiSprache() === "de" ? baName("kind", m[1]) : baName("kind", m[1]).toLowerCase());
    const lesbar = m ? tr(`chat.ba.verb.${m[3]}`, { kind: art, name: m[2] }) : t;
    const ereignis = TEXTE.en[`chat.ba.event.${z.event}`] !== undefined ? tr(`chat.ba.event.${z.event}`) : "";
    return ereignis ? `${ereignis}: ${lesbar}` : lesbar || z.event;
  }

  /** Protokoll von Better Assist → Zeilen und Kopf-Kacheln für _renderLog. */
  function baProtokoll(log, undoIds) {
    const ART = {
      control: "ok",
      applied: "ok",
      denied: "nein",
      rejected: "nein",
      failed: "fehler",
      undone: "zurueck",
      proposed: "vorschlag",
      admin_mode: "admin",
    };
    const heute = new Date();
    heute.setHours(0, 0, 0, 0);
    const zeilen = log.map((z) => {
      const t = Date.parse(z.time) || 0;
      return {
        t,
        art: ART[z.event] || "ok",
        text: baText(z),
        info: [z.entity_id, z.reason, z.via && baName("via", z.via === "repair" ? "repairs" : z.via)].filter(Boolean).join(" · "),
        undo: z.event === "applied" && undoIds.has(z.proposal_id) ? z.proposal_id : null,
      };
    });
    const zaehle = (...ev) => log.filter((z) => ev.includes(z.event) && (Date.parse(z.time) || 0) >= heute.getTime()).length;
    return {
      zeilen,
      kacheln: [
        [tr("chat.switched_today"), zaehle("control")],
        [tr("chat.changed"), zaehle("applied")],
        [tr("chat.rejected"), zaehle("denied", "rejected")],
      ],
    };
  }

  const ZUGANG_STUFEN = ["full", "coarse", "display", "never"];

  // ---------- Quellen und Zugriffsanfrage (Chat-Karte und Chat-Leiste) ----------

  /** Quellen säubern: nur http/https, Domain notfalls aus der URL, Reihenfolge wie geliefert. */
  function quellenSaeubern(liste) {
    if (!Array.isArray(liste)) return [];
    const out = [];
    for (const q of liste.slice(0, 50)) {
      let u;
      try {
        u = new URL(String(q?.url || ""));
      } catch {
        continue;
      }
      if (u.protocol !== "http:" && u.protocol !== "https:") continue;
      const domain = String(typeof q.domain === "string" && q.domain.trim() ? q.domain.trim() : u.hostname)
        .replace(/^www\./, "")
        .slice(0, 80);
      out.push({
        title: String(typeof q.title === "string" && q.title.trim() ? q.title.trim() : domain).slice(0, 160),
        url: u.href,
        domain,
      });
    }
    return out;
  }

  /** Zeile „Quellen“: ein Chip je Domain (höchstens 3), „+n“ klappt die Liste auf (höchstens 8 Zeilen). Keine Favicons. */
  function quellenHtml(q, offen, key) {
    if (!q?.length) return "";
    const erste = new Map();
    for (const x of q) if (!erste.has(x.domain)) erste.set(x.domain, x);
    const sichtbar = [...erste.values()].slice(0, 3);
    const rest = q.length - sichtbar.length;
    const link = (x, inhalt, cls) =>
      `<a class="${cls}" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${inhalt}</a>`;
    const mehr =
      rest > 0 ? `<button class="qchip qmehr" data-act="quellen" data-id="${esc(key)}" aria-expanded="${offen}">+${rest}</button>` : "";
    const liste =
      offen && rest > 0
        ? `<ul class="qliste">${q
            .slice(0, 8)
            .map((x) => `<li>${link(x, `<span>${esc(x.title)}</span><em>${esc(x.domain)}</em>`, "qz")}</li>`)
            .join("")}${q.length > 8 ? `<li class="qrest">${esc(tr("chat.sources.more", { n: q.length - 8 }))}</li>` : ""}</ul>`
        : "";
    return `<div class="quellen"><div class="qzeile"><ha-icon icon="mdi:web"></ha-icon><span class="ql">${esc(tr("chat.sources"))}</span>${sichtbar.map((x) => link(x, esc(x.domain), "qchip")).join("")}${mehr}</div>${liste}</div>`;
  }

  // ---------- Geordnete Teile einer Antwort (parts) ----------

  const TEIL_TYPEN = [
    "tile",
    "glance",
    "history-graph",
    "statistics-graph",
    "logbook",
    "weather-forecast",
    "calendar",
    "map",
    "gauge",
    "entities",
  ];
  const TEIL_LAYOUT = ["grid", "horizontal-stack", "vertical-stack"];
  const TEIL_AKTIONEN = ["more-info", "toggle", "perform-action", "call-service", "navigate", "none"];
  /** Karten, die als Interaktion unter der Blase stehen (nicht in den Teilen). */
  const INTERAKTION = ["access", "access_request", "remember", "choices", "proposal"];

  /**
   * Kartenkonfiguration säubern: eingebaute Typen und Layoutkarten (grid, horizontal-/vertical-stack, zusammen
   * höchstens 12 Karten). Aktionen (tap/hold/double_tap) nur more-info, toggle, perform-action, navigate (intern);
   * keine Vorlagen, kein card_mod.
   */
  function teilKarte(c, zaehler = { n: 0 }) {
    if (!c || typeof c !== "object") return null;
    if (TEIL_LAYOUT.includes(c.type)) {
      const cards = (Array.isArray(c.cards) ? c.cards : []).map((x) => teilKarte(x, zaehler)).filter(Boolean);
      if (!cards.length) return null;
      const { cards: _, ...rest } = c;
      return { ...teilWerte(rest), cards };
    }
    // Eingebaute Typen; Community-Karten (custom:*) hat Better Assist schon geprüft.
    const typOk = TEIL_TYPEN.includes(c.type) || (typeof c.type === "string" && /^custom:[\w-]+$/.test(c.type));
    if (!typOk || zaehler.n >= 12) return null;
    zaehler.n++;
    return teilWerte(c);
  }

  function teilWerte(c) {
    const rein = (v) => {
      if (Array.isArray(v)) return v.map(rein);
      if (v && typeof v === "object") {
        return Object.fromEntries(
          Object.entries(v)
            .filter(([k, x]) => {
              if (/^card_mod$|^style$/.test(k)) return false;
              if (/_action$/.test(k)) return teilAktionOk(x);
              return true;
            })
            .map(([k, x]) => [k, rein(x)]),
        );
      }
      return typeof v === "string" && /\{\{|\{%|\[\[\[/.test(v) ? "" : v;
    };
    return rein(c);
  }

  function teilAktionOk(a) {
    if (!a || typeof a !== "object" || !TEIL_AKTIONEN.includes(a.action)) return false;
    if (a.action === "navigate") return typeof a.navigation_path === "string" && /^\/(?!\/)/.test(a.navigation_path);
    return true;
  }

  /**
   * Für die Blase anpassen: Raster bekommen eine zur Breite passende Spaltenzahl (etwa 120 px je Spalte),
   * keine quadratischen Zellen, und zu breite horizontal-stacks werden zum Raster.
   */
  function teilBreite(c, breite) {
    if (!c || typeof c !== "object" || !breite) return c;
    const passt = Math.max(1, Math.floor(breite / 120));
    if (c.type === "horizontal-stack" && c.cards?.length > passt) {
      return teilBreite({ type: "grid", square: false, columns: passt, cards: c.cards, ...(c.title ? { title: c.title } : {}) }, breite);
    }
    if (c.type === "grid")
      return {
        ...c,
        square: c.square ?? false,
        columns: Math.min(Number(c.columns) || 3, passt),
        cards: c.cards.map((x) => teilBreite(x, breite)),
      };
    if (TEIL_LAYOUT.includes(c.type)) return { ...c, cards: c.cards.map((x) => teilBreite(x, breite)) };
    return c;
  }

  /** Steckbrief einer Automation (kind "automation"): Titel, Zeilen (Wenn / Nur wenn / Dann), Link zum Editor. */
  function automationTeil(k) {
    const zeilen = (Array.isArray(k?.rows) ? k.rows : [])
      .filter((z) => z && typeof z.text === "string" && z.text.trim())
      .slice(0, 12)
      .map((z) => ({ label: String(z.label || "").slice(0, 30), text: z.text.trim().slice(0, 400) }));
    if (!zeilen.length) return null;
    const url = typeof k.url === "string" && /^\/[\w\-/.?=&%]*$/.test(k.url) ? k.url : "";
    return {
      typ: "automation",
      zeilen,
      ...(typeof k.title === "string" && k.title ? { titel: k.title.slice(0, 120) } : {}),
      ...(url ? { url } : {}),
    };
  }

  function automationHtml(a) {
    return `<div class="auto"><div class="at"><ha-icon icon="mdi:robot-outline"></ha-icon><span class="an">${esc(a.titel || "")}</span>${a.url ? `<a href="${esc(a.url)}">${esc(tr("chat.automation.open"))}</a>` : ""}</div>${a.zeilen.map((z) => `<div class="ez"><span>${esc(z.label)}</span><em>${esc(z.text)}</em></div>`).join("")}</div>`;
  }

  /**
   * parts (Format von Better Assist) → { liste, text }.
   * Teile: {type:"text", text} | {type:"card", card: Index in cards} | {type:"interaction", …}.
   * Eine Karte bringt fertige HA-Konfigurationen (configs, auch Raster); mehrere stehen untereinander. Höchstens 12 Teile mit Karten.
   * Interaktionen erscheinen weiter unter der Blase (Optionen, Rückfrage, Zugriff, „Merken?“).
   */
  function teileSaeubern(parts, cards) {
    if (!Array.isArray(parts) || !parts.length) return null;
    const karten = Array.isArray(cards) ? cards : [];
    const liste = [];
    let anzahl = 0;
    for (const p of parts.slice(0, 40)) {
      if (!p || typeof p !== "object") continue;
      if (p.type === "text" && typeof p.text === "string" && p.text.trim()) {
        const letzte = liste[liste.length - 1];
        if (letzte?.typ === "text") letzte.text += "\n\n" + p.text;
        else liste.push({ typ: "text", text: p.text });
      } else if (p.type === "card" && anzahl < 12) {
        const k = karten[p.card];
        if (!k || typeof k !== "object" || INTERAKTION.includes(k.kind)) continue;
        if (k.kind === "automation") {
          const a = automationTeil(k);
          if (a) {
            liste.push(a);
            anzahl++;
          }
          continue;
        }
        const zaehler = { n: 0 };
        const cfgs = (Array.isArray(k.configs) ? k.configs : []).map((c) => teilKarte(c, zaehler)).filter(Boolean);
        if (!cfgs.length) continue;
        const { configs, speech, ...quelle } = k;
        liste.push({
          typ: "karte",
          konfig: cfgs.length === 1 ? cfgs[0] : { type: "vertical-stack", cards: cfgs },
          quelle,
          ...(typeof speech === "string" && speech ? { speech: speech.slice(0, 300) } : {}),
        });
        anzahl++;
      }
    }
    if (!liste.length) return null;
    return {
      liste,
      text: liste
        .filter((t) => t.typ === "text")
        .map((t) => t.text)
        .join("\n\n"),
    };
  }

  /** Teile in der Blase: Text mit dem bestehenden Markdown, Karten in voller Breite, Automationen als Steckbrief. */
  function teileHtml(teile, key) {
    return teile
      .map((t, n) =>
        t.typ === "karte"
          ? `<div class="hacard teil" data-key="${key}:t${n}"></div>`
          : t.typ === "automation"
            ? automationHtml(t)
            : `<div class="tt">${fmt(t.text)}</div>`,
      )
      .join("");
  }

  /** Karte aus einem Teil: Standard sind die Konfigurationen von Better Assist; auf Wunsch Pebble-Karten nach kind. */
  function teilConfig(t, pebble, hass, el, breite = 0) {
    if (pebble && t.quelle && !TEIL_LAYOUT.includes(t.konfig?.type)) {
      const z = showEintrag(t.quelle);
      const k = z?.karte;
      if (k && k.typ !== "eigene" && k.entity_ids?.length) return kartenConfig(k, hass, el);
    }
    return teilBreite(t.konfig, breite);
  }

  /** events aus chat/send (role "event", etwa extra.kind "card_failed"; unbekannte Arten genauso) → Texte.
   *  „Neues Thema“ (extra.kind "topic") nicht: Die Ansicht ist dann schon leer, die Zeile käme sonst nach der Antwort. */
  function baEvents(liste) {
    return (Array.isArray(liste) ? liste : [])
      .filter((e) => e && (e.role ?? "event") === "event" && e.extra?.kind !== "topic" && typeof e.text === "string" && e.text.trim())
      .slice(0, 8)
      .map((e) => e.text.trim().slice(0, 300));
  }

  /** Fehlerkarte oder nicht geladener Typ? */
  function teilFehlt(el) {
    return !el || el.localName === "hui-error-card" || !customElements.get(el.localName);
  }

  /** Ersatz für eine Karte, die nicht gezeichnet werden kann: ihr Klartext (speech). */
  function teilErsatz(t) {
    const d = document.createElement("div");
    d.className = "tfehl";
    d.textContent = t?.speech || "–";
    return d;
  }

  /** Für history/save: Teile wieder als parts mit Index auf cards, Karten mit configs. */
  function teileZumSichern(m) {
    const cards = [
      ...(m.karten ?? []).slice(0, 8).map(karteZuShow),
      ...(m.optionen ? [optionenZuKarte(m.optionen)] : []),
      ...(m.vorschlaege ?? []).map(({ busy, ...p }) => ({ kind: "proposal", proposal_id: p.id, proposal: p })),
    ];
    if (!m.teile) return cards.length ? { cards } : {};
    const parts = m.teile.map((t) => {
      if (t.typ === "text") return { type: "text", text: t.text };
      const karte =
        t.typ === "automation"
          ? karteZuShow(t)
          : {
              ...(t.quelle ?? {}),
              configs: t.konfig.type === "vertical-stack" && !t.quelle?.configs ? t.konfig.cards : [t.konfig],
              ...(t.speech ? { speech: t.speech } : {}),
            };
      return { type: "card", card: cards.push(karte) - 1 };
    });
    return { cards, parts };
  }

  /**
   * Antwortoptionen aus der Karte kind "choices" (höchstens eine je Antwort):
   * { cid, frage, liste: [{id, kind, label}], frei, status: open|chosen|expired, gewaehlt? }.
   */
  function optionenAusKarten(cards) {
    const k = (Array.isArray(cards) ? cards : []).find((x) => x?.kind === "choices" && x.choice_id && Array.isArray(x.options));
    if (!k) return null;
    const liste = k.options
      .filter(
        (c) =>
          c &&
          (typeof c.id === "string" || typeof c.id === "number") &&
          ["action", "proposal", "reply"].includes(c.kind) &&
          typeof c.label === "string" &&
          c.label.trim(),
      )
      .slice(0, 4)
      .map((c) => ({ id: String(c.id), kind: c.kind, label: c.label.trim().slice(0, 120) }));
    if (!liste.length) return null;
    return {
      cid: String(k.choice_id),
      ...(typeof k.question === "string" && k.question ? { frage: k.question } : {}),
      liste,
      frei: k.allow_free_text === true,
      status: ["open", "chosen", "expired"].includes(k.status) ? k.status : "open",
      ...(k.chosen ? { gewaehlt: String(k.chosen) } : {}),
    };
  }

  /** Für den Verlauf: Optionen zurück in die Karte kind "choices". */
  function optionenZuKarte(o) {
    return {
      kind: "choices",
      choice_id: o.cid,
      ...(o.frage ? { question: o.frage } : {}),
      options: o.liste,
      allow_free_text: o.frei,
      status: o.status,
      ...(o.gewaehlt ? { chosen: o.gewaehlt } : {}),
    };
  }

  /** Optionen nur zeigen, solange sie offen sind. */
  const optionenOffen = (o) => !!o && o.status === "open" && !o.gewaehlt && !o.vorbei;

  /** Antwortoptionen: Nummer im Kreis, Beschriftung, rechts klein, was passiert; darunter optional „Etwas anderes …“. */
  function optionenHtml(o, key, { bot = "", busy = false } = {}) {
    if (!o?.liste?.length) return "";
    const hinweis = (c) =>
      c.kind === "reply" ? (bot ? tr("chat.choice.reply", { bot }) : tr("chat.choice.reply_anon")) : tr("chat.choice." + c.kind);
    const zeilen = o.liste
      .map(
        (c, n) =>
          `<li><button class="opt" data-act="opt" data-id="${esc(key)}:${n}" ${busy ? "disabled" : ""}><span class="onr">${n + 1}</span><span class="ol">${esc(c.label)}</span><small class="oh"><ha-icon icon="${c.kind === "reply" ? "mdi:message-reply-text-outline" : "mdi:lightning-bolt-outline"}"></ha-icon>${esc(hinweis(c))}</small></button></li>`,
      )
      .join("");
    const frei = o.frei
      ? `<form class="ofrei"><input name="text" type="text" autocomplete="off" enterkeyhint="send" placeholder="${esc(tr("chat.choice.other"))}"><button type="submit" aria-label="${esc(tr("chat.choice.send"))}" ${busy ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon></button></form>`
      : "";
    return `<div class="optionen"><ol>${zeilen}</ol>${frei}</div>`;
  }

  /** Eine Zeile, was genau gelesen werden soll. */
  function zugriffWas(k, hass) {
    return k.was || (k.zugang ?? []).map((a) => hass?.states?.[a.entity_id]?.attributes?.friendly_name || a.entity_id).join(", ");
  }

  /** Zugriffsanfrage als Karte. Nach „Erlauben“ verschwindet sie; an ihre Stelle tritt eine graue Systemzeile. */
  function zugriffHtml(k, key, { admin, bot, hass }) {
    if (k.status === "allowed" || k.status === "always") return "";
    const was = zugriffWas(k, hass);
    const dis = k.busy ? "disabled" : "";
    const id = esc(key);
    let unten;
    if (k.status === "denied") unten = `<small class="rs rejected">${esc(tr("chat.access.denied"))}</small>`;
    else if (k.status === "asked") unten = `<small class="rs approved">${esc(tr("chat.access.asked"))}</small>`;
    else if (admin) {
      unten = `<div class="rk"><button class="za" data-act="zug-ja" data-id="${id}" ${dis}>${esc(tr("chat.access.allow"))}</button>${k.permanent ? `<button class="zb2" data-act="zug-immer" data-id="${id}" ${dis}>${esc(tr("chat.access.always"))}</button>` : ""}<button class="zn" data-act="zug-nein" data-id="${id}" ${dis}>${esc(tr("chat.access.no"))}</button></div>${k.permanent ? `<small class="zh">${esc(tr("chat.access.always_hint"))}</small>` : ""}`;
    } else
      unten = `<div class="rk"><button class="zb2" data-act="zug-admin" data-id="${id}" ${dis}>${esc(tr("chat.access.ask"))}</button></div>`;
    const titel = admin ? k.titel || (bot ? tr("chat.access.wants", { bot }) : tr("chat.access.wants_anon")) : tr("chat.access.no_access");
    return `<div class="zugang"><div class="zk"><ha-icon icon="mdi:key-variant"></ha-icon><b>${esc(titel)}</b></div>${was ? `<small class="zw">${esc(was)}</small>` : ""}${unten}</div>`;
  }

  /** Erlauben: jede Entität mit der gewünschten Stufe, einmal (once) oder dauerhaft (permanent). */
  async function zugriffErlauben(hass, k, scope) {
    for (const a of k.zugang ?? []) {
      await hass.callWS({
        type: "better_assist/access/set",
        entity_id: a.entity_id,
        level: ZUGANG_STUFEN.includes(a.needed) && a.needed !== "never" ? a.needed : "full",
        scope,
      });
    }
  }

  /**
   * Entscheidung zu einer Zugriffsanfrage. wahl: ja | immer | nein | admin.
   * Mit request_id: access/decide (allow, always, deny) bzw. access/ask; sonst ältere Wege.
   */
  async function zugriffEntscheiden(hass, k, wahl) {
    if (k.rid) {
      if (wahl === "admin") return hass.callWS({ type: "better_assist/access/ask", request_id: k.rid });
      return hass.callWS({
        type: "better_assist/access/decide",
        request_id: k.rid,
        decision: { ja: "allow", immer: "always", nein: "deny" }[wahl],
      });
    }
    if (wahl === "admin") {
      await zugriffAnfragen(hass, zugriffWas(k, hass));
      return { status: "asked" };
    }
    if (wahl === "nein") return { status: "denied" };
    await zugriffErlauben(hass, k, wahl === "immer" ? "permanent" : "once");
    return {};
  }

  /** Nicht-Admins ohne request_id (älterer Stand): Admins über eine HA-Benachrichtigung fragen. */
  async function zugriffAnfragen(hass, was) {
    await hass.callService("persistent_notification", "create", {
      title: tr("chat.access.ask_title"),
      message: tr("chat.access.ask_message", { user: hass.user?.name || "", was }),
    });
  }

  const QZ_CSS = `
.vorschlaege{display:flex;flex-direction:column;gap:8px;max-width:100%}
.vs{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--pb-r-m);background:var(--pb-karte);box-shadow:var(--pb-schatten);max-width:100%;font-size:13.5px;color:var(--pb-text)}
.vs .vsh{display:flex;gap:10px;align-items:flex-start}.vs .vsh ha-icon{--mdc-icon-size:20px;color:var(--pb-akzent);flex:none;margin-top:1px}
.vs .vsh b{display:block;font-size:14.5px;font-weight:600}.vs .vsh small{display:block;color:var(--pb-text2);font-size:12px;margin-top:2px}
.vs .vsr,.vs .vsk{color:var(--pb-text2)}
.vs .entwurf{display:flex;flex-direction:column;gap:3px}.vs .ez{display:flex;gap:10px}.vs .ez span{flex:none;width:72px;color:var(--pb-text2)}.vs .ez b{font-weight:500}
.vs .warn{display:flex;gap:6px;align-items:center;color:var(--pb-orange,#e8890c);font-size:12.5px}.vs .warn ha-icon{--mdc-icon-size:15px}
.vs details summary{cursor:pointer;color:var(--pb-akzent-text);font-size:12.5px;font-weight:600}
.vs pre.diff{margin:6px 0 0;max-height:220px;overflow:auto;font:11.5px/1.45 ui-monospace,Menlo,monospace;background:var(--pb-flaeche);border-radius:8px;padding:8px;white-space:pre}
.vs pre.diff .add{color:var(--pb-gruen)}.vs pre.diff .del{color:var(--pb-rot,#d33)}.vs pre.diff .kopf{color:var(--pb-text3)}
.vs .vsf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:2px}
.vs .vss{font-size:12.5px;color:var(--pb-text2)}.vs[data-st=applied] .vss{color:var(--pb-gruen)}.vs[data-st=failed] .vss{color:var(--pb-rot,#d33)}
.vs .vsb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.vs .vsb button{border:0;cursor:pointer;border-radius:999px;padding:7px 14px;font:600 13px var(--pb-font);background:var(--pb-flaeche);color:var(--pb-text)}
.vs .vsb button.ok{background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf)}.vs .vsb button:disabled{opacity:.5;cursor:default}
.vs .vsl{font:600 13px var(--pb-font);color:var(--pb-akzent-text);text-decoration:none;padding:7px 4px}
.quellen{display:flex;flex-direction:column;gap:6px;max-width:min(620px,82vw)}
.qzeile{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px;color:var(--pb-text2)}
.qzeile ha-icon{--mdc-icon-size:16px;color:var(--pb-text3)}.ql{margin-right:2px}
.qchip{display:inline-flex;align-items:center;min-height:26px;padding:0 10px;border-radius:999px;background:var(--pb-flaeche);color:var(--pb-text);font:600 12px var(--pb-font);text-decoration:none;border:0;cursor:pointer;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qchip:hover{background:var(--pb-linie)}.qmehr{color:var(--pb-text2)}
.qliste{list-style:none;margin:0;padding:4px 0;display:flex;flex-direction:column;border-radius:var(--pb-r-m);background:var(--pb-flaeche)}
.qliste li{min-width:0}.qz{display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:6px 12px;color:var(--pb-text);text-decoration:none;font-size:13px}
.qz:hover{background:var(--pb-linie)}.qz span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz em{flex:none;font-style:normal;font-size:12px;color:var(--pb-text3)}
.qrest{padding:4px 12px 6px;font-size:12px;color:var(--pb-text3)}
.zugang{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:var(--pb-r-m);background:var(--pb-karte);box-shadow:var(--pb-schatten);grid-column:1/-1}
.zugang .zk{display:flex;gap:8px;align-items:center}.zugang .zk ha-icon{--mdc-icon-size:18px;color:var(--pb-akzent)}.zugang b{font-size:14.5px;font-weight:600}
.zugang small{font-size:12.5px;color:var(--pb-text2)}.zugang .zh{color:var(--pb-text3);font-size:12px;margin-top:2px}
.zugang .rk{display:flex;gap:8px;align-items:center;margin-top:8px}
.zugang .za,.zugang .zb2{border:0;border-radius:999px;min-height:38px;padding:0 18px;font:600 14px var(--pb-font);cursor:pointer}
.zugang .za{background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf)}.zugang .zb2{background:var(--pb-flaeche);color:var(--pb-text)}
.zugang .zn{margin-left:auto;border:0;background:none;min-height:38px;padding:0 10px;font:500 14px var(--pb-font);color:var(--pb-text2);cursor:pointer}
.zugang button:disabled{opacity:.5;cursor:default}
.optionen{display:flex;flex-direction:column;gap:6px;max-width:min(620px,100%)}
.optionen ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;border-radius:var(--pb-r-m);background:var(--pb-karte);box-shadow:var(--pb-schatten);overflow:hidden}
.optionen li+li{border-top:1px solid var(--pb-linie)}
.opt{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:10px 12px;font:500 14px var(--pb-font);color:var(--pb-text);text-align:left;cursor:pointer}
.opt:hover{background:var(--pb-flaeche)}.opt:disabled{opacity:.5;cursor:default}
.onr{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--pb-linie);font-size:12px;font-weight:600;color:var(--pb-text2)}
.ol{flex:1;min-width:0}
.oh{flex:none;display:inline-flex;align-items:center;gap:3px;font-size:11.5px;color:var(--pb-text3)}.oh ha-icon{--mdc-icon-size:14px}
.ofrei{display:flex;gap:6px;align-items:center}
.ofrei input{flex:1;min-width:0;height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--pb-linie);background:var(--pb-karte);color:var(--pb-text);font:14px var(--pb-font)}
.ofrei button{flex:none;width:36px;height:36px;border-radius:50%;border:0;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);display:grid;place-items:center;cursor:pointer}
.ofrei button ha-icon{--mdc-icon-size:18px}
.tfehl{padding:10px 12px;border-radius:var(--pb-r-m);background:var(--pb-flaeche);color:var(--pb-text2);font-size:13.5px}
.auto{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--pb-r-m);background:var(--pb-karte);box-shadow:var(--pb-schatten);grid-column:1/-1}
.auto .at{display:flex;align-items:center;gap:8px}.auto .at ha-icon{--mdc-icon-size:18px;color:var(--pb-akzent)}.auto .at .an{flex:1;font-size:14.5px;font-weight:600;color:var(--pb-text)}
.auto .at a{font-size:12.5px;color:var(--pb-akzent-text);text-decoration:none;white-space:nowrap}
.auto .ez{display:flex;gap:10px;font-size:13.5px}.auto .ez span{flex:none;width:72px;color:var(--pb-text2)}.auto .ez em{font-style:normal;font-weight:500;color:var(--pb-text)}
.zundo{border:0;background:none;padding:0 4px;font:600 12.5px var(--pb-font);color:var(--pb-akzent);cursor:pointer}
.zugang .rs{font-weight:600;margin-top:4px}.zugang .rs.approved{color:var(--pb-gruen)}.zugang .rs.rejected{color:var(--pb-text3)}
`;

  function propHtml(a, busy) {
    const lines = String(a.diff ?? "")
      .split("\n")
      .filter((l) => ["add", "del"].includes(diffArt(l))).length;
    const aus = busy ? "disabled" : "";
    if (a.entwurf) {
      const k = a.kurz || {};
      const zeile = (key, v) => (v ? `<div class="ez"><span>${esc(tr("chat.draft." + key))}</span><b>${esc(v)}</b></div>` : "");
      const warn = a.warnungen.map((w) => `<small class="warn"><ha-icon icon="mdi:alert-outline"></ha-icon>${esc(w)}</small>`).join("");
      return `<div class="prop"><div class="ph"><span class="q"><ha-icon icon="mdi:robot-outline"></ha-icon>${esc(tr("chat.prop.question"))}</span><b>${esc(a.zusammenfassung)}</b><small>${esc(a.art)}${a.angepasst ? " · " + esc(tr("chat.draft.adapted")) : ""}</small></div>
<div class="entwurf">${zeile("when", k.when)}${zeile("only_if", k.only_if)}${zeile("then", k.then)}</div>${warn}
${a.diff ? `<button class="link" data-act="diff">${esc(tr("chat.prop.diff"))}</button><pre class="diff">${diffHtml(a.diff)}</pre>` : ""}
<div class="pb"><button class="ok" data-act="entwurf-activate" data-id="${esc(a.id)}" ${aus}>${esc(tr("chat.draft.activate"))}</button><button class="no" data-act="entwurf-view" data-id="${esc(a.id)}" ${aus}>${esc(tr("chat.draft.view"))}</button></div>
<button class="link" data-act="entwurf-discard" data-id="${esc(a.id)}" ${aus}>${esc(tr("chat.draft.discard"))}</button></div>`;
    }
    return `<div class="prop"><div class="ph"><span class="q"><ha-icon icon="mdi:shield-alert-outline"></ha-icon>${esc(tr("chat.prop.question"))}</span><b>${esc(a.zusammenfassung)}</b><small>${esc(a.art)} · ${esc(a.ziel)} · ${esc(tr("chat.prop.lines", { n: lines }))} · ${esc(a.hinweis || tr("chat.prop.backup"))}</small>${a.grund ? `<small>${esc(a.grund)}</small>` : ""}</div>
<button class="link" data-act="diff">${esc(tr("chat.prop.diff"))}</button><pre class="diff">${diffHtml(a.diff)}</pre>
<div class="pb"><button class="ok" data-act="ja" data-id="${esc(a.id)}" ${busy ? "disabled" : ""}>${esc(tr("chat.prop.yes"))}</button><button class="no" data-act="nein" data-id="${esc(a.id)}" ${busy ? "disabled" : ""}>${esc(tr("chat.prop.no"))}</button></div></div>`;
  }

  function chips(list, undoable) {
    if (!list || !list.length) return "";
    return `<div class="chips">${list
      .map((c) => {
        const wartet = /^⏳/.test(c.text);
        const ic = wartet ? "progress-clock" : c.ok ? "check" : "close";
        const info = c.entity_id
          ? ` tap" data-act="info" data-id="${esc(c.entity_id)}" role="button" tabindex="0" title="${esc(tr("chat.details"))}`
          : "";
        return `<span class="chip ${wartet ? "wait" : c.ok ? "ok" : "bad"}${info}"><ha-icon icon="mdi:${ic}"></ha-icon>${esc(String(c.text).replace(/^[✓✗⏳]\s*/u, ""))}${c.entity_id ? '<ha-icon class="more" icon="mdi:chevron-right"></ha-icon>' : ""}${c.aenderung && undoable.has(c.aenderung) ? ` <button class="undo" data-act="zurueck" data-id="${esc(c.aenderung)}">${esc(tr("chat.undo"))}</button>` : ""}</span>`;
      })
      .join("")}</div>`;
  }

  /**
   * Kleines Markdown: **fett**, *kursiv*, `Code`, Listen, Links, Zeilenumbrüche.
   * Tabellen werden auf dem Handy schnell zu breit – darum wird jede Zeile eine kleine Karte
   * (erste Spalte als Titel, die übrigen als „Spalte: Wert“).
   */
  function fmt(text) {
    const lines = esc(text).split("\n");
    const out = [];
    let list = null;
    for (let n = 0; n < lines.length; n++) {
      const l = lines[n];
      if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[n + 1] || "") && (lines[n + 1] || "").includes("-")) {
        if (list) {
          out.push(`</${list}>`);
          list = null;
        }
        const zellen = (z) =>
          z
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((x) => x.trim());
        const kopf = zellen(l);
        const reihen = [];
        n += 2;
        while (n < lines.length && /^\s*\|.*\|\s*$/.test(lines[n])) reihen.push(zellen(lines[n++]));
        n--;
        out.push(
          `<div class="tab">${reihen
            .map(
              (r) =>
                `<div class="tz"><b>${inline(r[0] || "")}</b>${r
                  .slice(1)
                  .map((v, i) => (v ? `<span>${kopf[i + 1] ? inline(kopf[i + 1]) + ": " : ""}${inline(v)}</span>` : ""))
                  .join("")}</div>`,
            )
            .join("")}</div>`,
        );
        continue;
      }
      const m = l.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)$/);
      if (m) {
        if (!list) {
          list = /^\s*\d+\./.test(l) ? "ol" : "ul";
          out.push(`<${list}>`);
        }
        out.push(`<li>${inline(m[1])}</li>`);
        continue;
      }
      if (list) {
        out.push(`</${list}>`);
        list = null;
      }
      out.push(inline(l) + "<br>");
    }
    if (list) out.push(`</${list}>`);
    return out
      .join("")
      .replace(/(<br>)+$/, "")
      .replace(/<br>(<div class="tab">)/g, "$1");
  }
  /** Link: interne Pfade (/…) öffnen die HA-Seite ohne Neuladen, externe einen neuen Tab. */
  const link = (url, text) =>
    url.startsWith("/")
      ? `<a href="${url}" data-act="link" data-id="${url}">${text}</a>`
      : `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const inline = (s) => {
    const teile = [];
    const merke = (h) => `\u0000${teile.push(h) - 1}\u0000`;
    s = s.replace(/`([^`]+)`/g, (_, c) => merke(`<code>${c}</code>`));
    // Bilder aus Modelltext nie laden oder verlinken (sonst könnten Daten über die Bild-URL abfließen): nur der Alt-Text.
    s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
    s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/))[^\s)]+)\)/g, (_, t, u) => merke(link(u, t)));
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<]*[^\s<.,;:!?)])/g, (_, v, u) => v + merke(link(u, u.replace(/^https?:\/\//, ""))));
    s = s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|\s)\*(\S.*?)\*/g, "$1<i>$2</i>");
    // eslint-disable-next-line no-control-regex -- \u0000 trennt Platzhalter, die sonst nicht im Text stehen
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => teile[i]);
  };

  /** Markdown der Antwort als lesbarer Klartext (zum Kopieren): ohne **, *, ` und mit „Text (Link)“. */
  const klartext = (t) =>
    String(t)
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, "$1 ($2)")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/(^|\s)\*(\S.*?)\*/g, "$1$2")
      .replace(/`([^`]+)`/g, "$1");

  function diffArt(l) {
    if (l.startsWith("+++") || l.startsWith("---")) return "kopf";
    return l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : "";
  }

  function diffHtml(d) {
    return String(d ?? "")
      .split("\n")
      .map((l) => `<span class="${diffArt(l)}">${esc(l)}</span>`)
      .join("\n");
  }

  // ---------- Vorschlagskarten (Better Assist: cards[] mit kind "proposal") ----------

  /** Vorschläge einer Antwort: [{id, status, action, title, reason, kind, diff, summary?, warnings?, draft?, undo_until?, error?}]. */
  function vorschlaegeAusKarten(cards) {
    return (Array.isArray(cards) ? cards : [])
      .filter((k) => k?.kind === "proposal" && (k.proposal_id || k.proposal?.id))
      .slice(0, 3)
      .map((k) => ({ ...(k.proposal && typeof k.proposal === "object" ? k.proposal : {}), id: k.proposal?.id || k.proposal_id }));
  }

  const vsEntwurf = (p) => p.kind === "automation" && p.action === "create";
  const vsUrl = (p) => (typeof p.draft?.url === "string" && p.draft.url.startsWith("/") ? p.draft.url : null);

  /**
   * Vorschlag als Karte. ziel: Schlüssel für die Knöpfe (data-id). Der Tipp ist die Freigabe:
   * pending → Ablehnen/Bestätigen (decide) bzw. bei neuen Automationen Verwerfen/Ansehen/Aktivieren (draft);
   * applied mit undo_until in der Zukunft → Rückgängig (undo).
   */
  function vorschlagHtml(p, ziel, { busy = false, hass = null } = {}) {
    const aus = busy ? "disabled" : "";
    const knopf = (v, text, art = "") =>
      `<button class="${art}" data-act="vs" data-v="${v}" data-id="${esc(ziel)}" ${aus}>${esc(text)}</button>`;
    const art = [p.action && baName("action", p.action), p.kind && baName("kind", p.kind)].filter(Boolean).join(" · ");
    const kurz =
      p.summary && typeof p.summary === "object"
        ? `<div class="entwurf">${["when", "only_if", "then"].map((k) => (p.summary[k] ? `<div class="ez"><span>${esc(tr("chat.draft." + k))}</span><b>${esc(p.summary[k])}</b></div>` : "")).join("")}</div>`
        : typeof p.summary === "string" && p.summary
          ? `<div class="vsk">${esc(p.summary)}</div>`
          : "";
    const warn = (Array.isArray(p.warnings) ? p.warnings : [])
      .slice(0, 5)
      .map((w) => `<small class="warn"><ha-icon icon="mdi:alert-outline"></ha-icon>${esc(w)}</small>`)
      .join("");
    const diff = p.diff
      ? `<details class="vsd"><summary>${esc(tr("chat.prop.diff"))}</summary><pre class="diff">${diffHtml(p.diff)}</pre></details>`
      : "";
    let status = "",
      knoepfe = "";
    const bis = p.undo_until ? new Date(p.undo_until) : null;
    if (p.status === "pending" || !p.status) {
      status = tr("chat.vs.pending");
      if (vsEntwurf(p)) {
        knoepfe =
          (vsUrl(p)
            ? `<a class="vsl" href="${esc(vsUrl(p))}" data-act="vs" data-v="open" data-id="${esc(ziel)}">${esc(tr("chat.vs.open"))}</a>`
            : knopf("draft-view", tr("chat.draft.view"), "no")) +
          knopf("draft-discard", tr("chat.draft.discard"), "no") +
          knopf("draft-activate", tr("chat.draft.activate"), "ok");
      } else knoepfe = knopf("decide-0", tr("chat.vs.reject"), "no") + knopf("decide-1", tr("chat.vs.approve"), "ok");
    } else {
      status = TEXTE.en["chat.vs." + p.status] !== undefined ? tr("chat.vs." + p.status) : String(p.status);
      if (p.error) status += " · " + p.error;
      if (p.status === "applied" && bis && bis > new Date()) {
        status += " · " + tr("chat.vs.undo_until", { zeit: fmtUhrzeit(bis, hass) });
        knoepfe = knopf("undo", tr("chat.vs.undo"), "no");
      }
    }
    const icon =
      p.status === "applied"
        ? "mdi:check-circle-outline"
        : p.status === "failed"
          ? "mdi:alert-circle-outline"
          : vsEntwurf(p)
            ? "mdi:robot-outline"
            : "mdi:file-document-edit-outline";
    return `<div class="vs" data-st="${esc(p.status || "pending")}"><div class="vsh"><ha-icon icon="${icon}"></ha-icon><div><b>${esc(tr("chat.vs.title"))}: ${esc(p.title || p.entity_id || "")}</b>${art ? `<small>${esc(art)}</small>` : ""}</div></div>
${p.reason ? `<div class="vsr">${esc(p.reason)}</div>` : ""}${kurz}${warn}${diff}
<div class="vsf"><span class="vss">${esc(status)}</span>${knoepfe ? `<span class="vsb">${knoepfe}</span>` : ""}</div></div>`;
  }

  /** Knopf einer Vorschlagskarte ausführen; liefert den neuen Stand des Vorschlags (oder den alten). */
  async function vorschlagDienst(hass, p, v) {
    const [dienst, wert] = v.split("-");
    const daten = { proposal_id: p.id };
    if (dienst === "decide") daten.approve = wert === "1";
    else if (dienst === "draft") daten.action = wert;
    else if (dienst !== "undo") return p;
    const r = await hass.callWS({
      type: "call_service",
      domain: "better_assist",
      service: dienst,
      service_data: daten,
      return_response: true,
    });
    const neu = (r?.response ?? r)?.proposal;
    return neu && typeof neu === "object" ? { ...neu, id: neu.id || p.id } : p;
  }

  /** Float32 samples → 16-bit PCM at 16 kHz (downsampling if the browser ignored the rate) */
  function toPcm16(f32, rate) {
    const ratio = rate / 16000;
    const n = Math.floor(f32.length / ratio);
    const out = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const v = Math.max(-1, Math.min(1, f32[Math.floor(i * ratio)]));
      out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    return out;
  }

  const CSS = `${QZ_CSS}
[hidden]{display:none!important}
main{overscroll-behavior:contain}
.wrap.tastatur form{margin-bottom:6px}
${TOKEN_CSS}
:host{display:block;height:100%;--lw-schrift:15.5px;--lw-abstand:10px}
/* Im Chat sind Trennlinien im Dunkelmodus etwas heller als in den anderen Karten. */
:host([dunkel]){--pb-linie:var(--pebble-divider-color,rgba(255,255,255,.10))}
ha-icon{--mdc-icon-size:20px;display:inline-flex}
/* HA setzt user-select:none auf der Dashboard-Ebene; Nachrichten und Karten sollen markierbar und kopierbar sein. */
main{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
button,.orb{-webkit-user-select:none;user-select:none}
textarea{field-sizing:content}
.kopie{border:0;background:none;color:inherit;padding:0 6px 0 0;margin:0;cursor:pointer;vertical-align:-2px;opacity:.85}.kopie ha-icon{--mdc-icon-size:13px}
.wrap{position:relative;display:flex;flex-direction:column;gap:12px;height:calc(100dvh - var(--header-height,56px) - env(safe-area-inset-top,0px));max-width:860px;margin:0 auto;padding:12px 12px 0;box-sizing:border-box;color:var(--pb-text);font-family:var(--pb-font)}
.karte,header,.prop,textarea,.round.ghost{background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe)}
header{display:flex;align-items:center;gap:12px;border-radius:var(--pb-radius);padding:10px 10px 10px 12px}
.is-admin header{box-shadow:var(--pb-schatten),inset 0 0 0 1.5px var(--pb-rot)}
.acts{display:flex;gap:2px;flex:none}
header .icon{border:0;background:none;color:var(--pb-text2);width:40px;height:40px;border-radius:999px;display:grid;place-items:center;cursor:pointer;padding:0}
header .icon:hover{background:var(--pb-flaeche)}
header .icon.on{background:var(--pb-akzent-flaeche);color:var(--pb-akzent-text)}
header #admin.on{background:color-mix(in srgb,var(--pb-rot) 14%,transparent);color:var(--pb-rot)}
header #talk{color:var(--pb-akzent-text)}
header .icon:disabled{opacity:.35;cursor:default}
.vt{margin:6px 8px 10px;font-size:20px;font-weight:700}
.verbrauch{display:flex;flex-direction:column;gap:6px;margin:0 8px 14px;font-size:13px;color:var(--pb-text2)}
.vz{display:flex;align-items:center;gap:10px;justify-content:space-between}
.avatar{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);flex:none;box-shadow:0 4px 14px color-mix(in srgb,var(--pb-akzent) 35%,transparent)}
.avatar ha-icon{--mdc-icon-size:24px}
.is-admin .avatar{background:var(--pb-rot);color:var(--pb-auf-farbe);box-shadow:0 4px 14px color-mix(in srgb,var(--pb-rot) 35%,transparent)}
.avatar.big{width:72px;height:72px;margin:0 auto 14px}.avatar.big ha-icon{--mdc-icon-size:38px}
.who{flex:1;min-width:0}.title,.sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.title{font-size:17px;font-weight:700;line-height:1.2}.sub{font-size:13px;color:var(--pb-text2)}
.is-admin .sub{color:var(--pb-rot);font-weight:600}
.bar{width:64px;height:6px;border-radius:3px;background:var(--pb-flaeche);overflow:hidden;flex:none}.bar i{display:block;height:100%;background:var(--pb-akzent)}.bar.warn i{background:var(--pb-rot)}
main{flex:1;overflow-y:auto;padding:4px 4px 8px;-webkit-overflow-scrolling:touch;font-size:var(--lw-schrift)}
.chat{display:flex;flex-direction:column;gap:var(--lw-abstand)}
.day{align-self:center;font-size:12px;font-weight:600;color:var(--pb-text2);background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe);padding:4px 12px;border-radius:999px;margin:4px 0}
.msg{display:flex;gap:8px;max-width:92%;align-items:flex-end}
.msg.me{align-self:flex-end}.msg.lumo{align-self:flex-start}
.col{display:flex;flex-direction:column;gap:6px;min-width:0}.me .col{align-items:flex-end}
.dot{width:30px;height:30px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);margin-bottom:2px}
.dot ha-icon{--mdc-icon-size:18px}
.bubble{padding:10px 14px;border-radius:var(--pb-r-m);line-height:1.45;overflow-wrap:anywhere}
.me .bubble{background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf)}
.me.klein .bubble{font-size:13px;padding:6px 12px}
.bubble.leer{display:none}
.msg.mitkarten{width:100%;max-width:680px}.msg.mitkarten>.col{flex:1}
.bubble.mitkarten{width:100%;box-sizing:border-box;padding:10px}
.bubble .auto{margin:8px 0}.bubble .teil{margin:8px 0;--ha-card-box-shadow:none}.bubble .tt+.tt{margin-top:8px}
.me .bubble code{background:rgba(0,0,0,.08)}
.lumo .bubble{background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe)}
.bubble a{color:var(--pb-akzent-text);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}.me .bubble a{color:inherit}
.tab{display:grid;gap:6px;margin:6px 0}.tz{display:flex;flex-direction:column;gap:2px;background:var(--pb-flaeche);border-radius:var(--pb-r-s);padding:8px 10px}.tz span{font-size:.92em;color:var(--pb-text2)}
.bubble ul,.bubble ol{margin:4px 0;padding-left:20px}.bubble li{margin:2px 0}
.bubble .t{display:block;font-size:11px;opacity:.5;margin-top:3px;text-align:right;font-variant-numeric:tabular-nums}
.bubble code{background:var(--pb-flaeche);padding:1px 5px;border-radius:6px;font-size:.92em}
.imgnote{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.75;margin-bottom:4px}.imgnote ha-icon{--mdc-icon-size:16px}
.karten{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;width:min(620px,82vw)}.hacard{min-width:0}.hacard.breit{grid-column:1/-1}
.sys{align-self:center;font-size:12.5px;color:var(--pb-text2);text-align:center;max-width:90%;padding:2px 0}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 12px 0 9px;border-radius:999px;background:var(--pb-karte);box-shadow:var(--pb-schatten);font-size:12.5px;font-weight:600;color:var(--pb-text)}
.chip ha-icon{--mdc-icon-size:16px}.chip.tap{cursor:pointer}.chip.tap:hover{background:var(--pb-akzent-flaeche)}.chip .more{color:var(--pb-text3);margin-left:-2px}.chip.ok ha-icon{color:var(--pb-gruen)}.lumo .bubble b{color:var(--pb-akzent-text)}.chip.bad ha-icon{color:var(--pb-rot)}.chip.wait{background:var(--pb-akzent-flaeche);color:var(--pb-akzent-text)}.chip.wait ha-icon{color:var(--pb-akzent)}
.undo{border:0;background:var(--pb-flaeche);color:var(--pb-text);border-radius:999px;font:600 12px var(--pb-font);padding:5px 10px;cursor:pointer}
.typing{display:flex;gap:5px;padding:15px 16px}.typing i{width:7px;height:7px;border-radius:50%;background:var(--pb-akzent);animation:b 1.2s infinite}.typing i:nth-child(2){animation-delay:.2s}.typing i:nth-child(3){animation-delay:.4s}
@keyframes b{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-2px)}}
.empty{padding:32px 12px;color:var(--pb-text2);line-height:1.5;text-align:center;max-width:460px;margin:0 auto}.empty b{display:block;color:var(--pb-text);font-size:22px;font-weight:700;margin-bottom:6px}
.sugg{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:18px}
.sugg button ha-icon{--mdc-icon-size:16px;color:var(--pb-akzent);margin-right:6px}
.sugg button{display:inline-flex;align-items:center;border:0;background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe);color:var(--pb-text);border-radius:999px;min-height:34px;padding:0 14px;font:600 13px var(--pb-font);cursor:pointer}
.small{font-size:13px;color:var(--pb-text2)}.hint{margin:4px 8px 12px}
.prop{align-self:stretch;border-radius:var(--pb-radius);padding:16px 16px 14px}
.ph{display:flex;flex-direction:column;gap:4px}.ph .q{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--pb-akzent-text)}.ph .q ha-icon{color:var(--pb-akzent);--mdc-icon-size:18px}
.ph b{font-size:16px;font-weight:600}.ph small{color:var(--pb-text2);font-size:12.5px}
.link{border:0;background:none;color:var(--pb-text2);padding:10px 0 8px;font:600 13px var(--pb-font);cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.diff{display:none;max-height:40vh;overflow:auto;font-size:11.5px;line-height:1.45;background:var(--pb-flaeche);padding:10px 12px;border-radius:var(--pb-r-s);margin:0 0 12px;white-space:pre}
.prop.open .diff{display:block}.diff .add{color:var(--pb-gruen)}.diff .del{color:var(--pb-rot)}.diff .kopf{color:var(--pb-text3)}
.rueckfrage{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:var(--pb-r-m);background:var(--pb-karte);box-shadow:var(--pb-schatten);max-width:min(620px,82vw)}
.rueckfrage b{font-size:14.5px;font-weight:600}.rueckfrage small{font-size:12.5px;color:var(--pb-text2)}
.rueckfrage .rk{display:flex;gap:8px;align-items:center;margin-top:8px}
.rueckfrage .ok{border:0;border-radius:999px;min-height:38px;padding:0 20px;font:600 14px var(--pb-font);background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);cursor:pointer}
.rueckfrage .dezent{border:0;background:none;min-height:38px;padding:0 10px;font:500 14px var(--pb-font);color:var(--pb-text2);cursor:pointer}
.rueckfrage button:disabled{opacity:.5;cursor:default}
.karten,.quellen,.rueckfrage{max-width:100%}
.rueckfrage .rs{font-weight:600;margin-top:4px}.rueckfrage .rs.approved{color:var(--pb-gruen)}
.merken{display:flex;grid-column:1/-1}.merken .chip{border:0;font-family:var(--pb-font);cursor:pointer;text-align:left}.merken .chip.ok{cursor:default}
.merken .chip ha-icon{--mdc-icon-size:16px;color:var(--pb-akzent)}.merken .chip.ok ha-icon{color:var(--pb-gruen)}
.entwurf{display:flex;flex-direction:column;gap:6px;margin:10px 0 4px}.ez{display:flex;gap:10px;font-size:14px}.ez span{flex:none;width:72px;color:var(--pb-text2)}.ez b{font-weight:500}
.prop .warn{display:flex;align-items:center;gap:6px;color:var(--pb-rot);font-size:12.5px;margin-top:4px}.prop .warn ha-icon{--mdc-icon-size:16px}
.pb{display:flex;gap:8px}.pb button{flex:1;border:0;border-radius:var(--pb-r-m);min-height:48px;font:600 15px var(--pb-font);cursor:pointer}
.pb .ok{background:var(--pb-gruen);color:var(--pb-auf-farbe)}.pb .no{background:var(--pb-flaeche);color:var(--pb-text)}.pb button:disabled{opacity:.5}
/* Eingabe wie in Messengern: das Feld wächst nach oben, die runden Knöpfe daneben bleiben unten. */
form{display:flex;gap:8px;align-items:flex-end;padding:0 2px;margin-bottom:calc(10px + env(safe-area-inset-bottom,0px))}
textarea{flex:1;min-width:0;box-sizing:border-box;resize:none;border:0;border-radius:22px;min-height:44px;padding:11px 16px;font:16px/1.35 var(--pb-font);color:var(--pb-text);max-height:160px;outline:none;display:block}
textarea:focus-visible{box-shadow:var(--pb-schatten),inset 0 0 0 1.5px var(--pb-akzent)}
textarea::placeholder{color:var(--pb-text3)}
.round{width:44px;height:44px;border-radius:50%;border:0;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);cursor:pointer;flex:none;display:grid;place-items:center;padding:0}
.round.ghost{color:var(--pb-text)}
.round.ghost.an{color:var(--pb-akzent)}
.round.leer{opacity:.45}
.round:disabled{opacity:.35}
.round.rec{background:var(--pb-rot);color:var(--pb-auf-farbe);animation:pulse 1.2s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--pb-rot) 45%,transparent)}70%{box-shadow:0 0 0 12px transparent}100%{box-shadow:0 0 0 0 transparent}}
.log{background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe);border-radius:var(--pb-radius);padding:8px 16px 12px}
.log h4{margin:12px 0 4px;font-size:13px;font-weight:600;color:var(--pb-text2)}
.lr{display:flex;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid var(--pb-linie);font-size:14px}.lr:last-child{border-bottom:0}
.li{display:grid;place-items:center;color:var(--pb-text3)}.lr.ok .li{color:var(--pb-gruen)}.lr.abgelehnt .li,.lr.fehler .li{color:var(--pb-rot)}.lr.vorgeschlagen .li{color:var(--pb-akzent)}
.pkopf{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}.pkopf>div{background:var(--pb-karte);box-shadow:var(--pb-schatten);border-radius:var(--pb-r-m);padding:9px 12px}.pkopf small{display:block;font-size:12px;color:var(--pb-text2)}.pkopf b{font-size:18px;font-weight:600;white-space:nowrap}
.plist{background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe);border-radius:var(--pb-radius);padding:4px 16px 8px}
.ptag{font-size:12px;color:var(--pb-text3);margin:12px 0 2px}
.pz{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--pb-linie);font-size:14px}.ptag+.pz{border-top:0}
.pz ha-icon{--mdc-icon-size:18px;margin-top:1px;color:var(--pb-text3)}.pz.ok ha-icon{color:var(--pb-gruen)}.pz.nein ha-icon{color:var(--pb-rot)}
.pt{flex:1;min-width:0;word-break:break-word}.pt small{display:block;font-size:12px;color:var(--pb-text3);margin-top:1px}
.plink{border:0;background:none;padding:0;font:inherit;color:var(--pb-akzent-text);cursor:pointer}
.lt{flex:1;min-width:0;word-break:break-word}.lt small{display:block;font-size:12px;color:var(--pb-text2)}.lt .g{color:var(--pb-rot)}
.call{display:none;align-items:center;gap:14px;padding:12px 14px;border-radius:var(--pb-radius);background:var(--pb-karte);box-shadow:var(--pb-schatten);backdrop-filter:var(--pb-unschaerfe);-webkit-backdrop-filter:var(--pb-unschaerfe)}
.in-call .call{display:flex}.in-call #form{display:none!important}
.orb{width:56px;height:56px;border-radius:50%;border:0;flex:none;display:grid;place-items:center;cursor:pointer;background:var(--pb-akzent-fuell);color:var(--pb-akzent-auf);transition:transform .2s}
.orb ha-icon{--mdc-icon-size:28px}
.call[data-phase=hoeren] .orb{animation:orb 1.4s ease-in-out infinite}
.call[data-phase=denken] .orb{background:var(--pb-flaeche);color:var(--pb-akzent)}
.call[data-phase=sprechen] .orb{animation:orb .7s ease-in-out infinite alternate}
@keyframes orb{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--pb-akzent) 50%,transparent);transform:scale(1)}70%{box-shadow:0 0 0 16px transparent;transform:scale(1.05)}100%{box-shadow:0 0 0 0 transparent;transform:scale(1)}}
.call .ct{flex:1;min-width:0}.call .ct b{display:block;font-size:16px}.call .ct small{color:var(--pb-text2);font-size:12.5px}
.call .end{border:0;border-radius:999px;min-height:44px;padding:0 16px;font:600 14px var(--pb-font);background:var(--pb-rot);color:var(--pb-auf-farbe);cursor:pointer;display:flex;align-items:center;gap:6px}
.toast{position:absolute;left:16px;right:16px;bottom:96px;background:var(--pb-dunkelknopf);color:var(--pb-dunkelknopf-text);padding:12px 16px;border-radius:var(--pb-r-m);font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.3)}
@media (max-width:600px){
.wrap{padding:8px 8px 0;gap:8px}
header{padding:8px 6px 8px 10px;gap:10px}
header .icon{width:36px;height:36px}.acts{gap:0}
.avatar{width:36px;height:36px}.avatar ha-icon{--mdc-icon-size:20px}
.title{font-size:16px}.sub{font-size:12px}
.empty{padding:12px 2px}.avatar.big{width:56px;height:56px;margin-bottom:10px}.avatar.big ha-icon{--mdc-icon-size:30px}
.empty b{font-size:19px}.empty p{font-size:14px;margin:4px 0}
.sugg{flex-direction:column;align-items:stretch;gap:6px;margin-top:12px}.sugg button{justify-content:flex-start;text-align:left;font-size:14px;width:100%;min-height:40px}
form{gap:6px;padding:0;margin-bottom:calc(8px + env(safe-area-inset-bottom,0px))}
.round{width:40px;height:40px}textarea{min-height:40px;border-radius:20px;padding:9px 14px}
.msg.lumo>.dot{display:none}.lumo .karten{width:100%}
}
`;

  // Bausteine für die Chat-Leiste (src/51-chat-leiste.js): Karten aus Antworten, Text, Diktat.
  ChatKarte.helfer = {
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
    zugriffErlauben,
    zugriffAnfragen,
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
    tr,
  };
  return ChatKarte;
})();
