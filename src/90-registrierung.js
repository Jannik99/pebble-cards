/* ───────────────────────── Registrierung ─────────────────────────
 * Neue Karte hinzufügen: Klasse in src/ anlegen (erbt von PebbleKarte), hier eintragen, `node build.mjs`.
 * Spalten: Typ, alter Typ aus der Zeit als „Glas-Karten“ (bleibt als Alias registriert, damit bestehende
 * Dashboards weiterlaufen; erscheint nicht im Kartenpicker), Klasse, Vorschau, im Kartenpicker (Standard: ja).
 * Name und Beschreibung im Picker stehen oben unter picker.<typ ohne pebble-/-card> und werden beim Öffnen übersetzt.
 */
texte({
  "picker.header": ["Pebble: Header", "Pebble: Kopf"],
  "picker.header.desc": ["Time, greeting, next event and weather", "Uhrzeit, Gruß, nächster Termin und Wetter"],
  "picker.title": ["Pebble: Title", "Pebble: Titel"],
  "picker.title.desc": ["Section or page heading, optionally with a link", "Abschnitts- oder Seitenüberschrift, optional mit Link"],
  "picker.pills": ["Pebble: Pills", "Pebble: Kapseln"],
  "picker.pills.desc": ["Row of small status pills", "Reihe kleiner Statuskapseln"],
  "picker.navigation": ["Pebble: Navigation", "Pebble: Navigation"],
  "picker.navigation.desc": ["Bar with page buttons, current page highlighted", "Leiste mit Seiten-Knöpfen, aktive Seite hervorgehoben"],
  "picker.sky": ["Pebble: Sky", "Pebble: Himmel"],
  "picker.sky.desc": [
    "Large animated weather for TVs and big screens: sky by weather and time of day, sun/moon arc, hourly curve",
    "Großes, bewegtes Wetter für Fernseher und große Bildschirme: Himmel nach Wetter und Tageszeit, Sonnen-/Mondbogen, Stundenkurve",
  ],
  "picker.notice": ["Pebble: Notice", "Pebble: Hinweis"],
  "picker.notice.desc": ["Notice with icon, color and optional progress ring", "Hinweis mit Symbol, Farbe und optionalem Fortschrittsring"],
  "picker.agenda": ["Pebble: Agenda", "Pebble: Termine"],
  "picker.agenda.desc": ["Today's events with color bars, line for tomorrow", "Termine von heute mit Farbbalken, Zeile für morgen"],
  "picker.entities": ["Pebble: Entities", "Pebble: Entitäten"],
  "picker.entities.desc": ["Rows with icon, name and state", "Zeilen mit Symbol, Name und Zustand"],
  "picker.people": ["Pebble: People", "Pebble: Personen"],
  "picker.people.desc": ["People with picture, location and home dot", "Personen mit Bild, Ort und Daheim-Punkt"],
  "picker.todo": ["Pebble: List", "Pebble: Liste"],
  "picker.todo.desc": ["To-do list to check off", "To-do-Liste zum Abhaken"],
  "picker.weather": ["Pebble: Weather", "Pebble: Wetter"],
  "picker.weather.desc": ["Hourly strip with rain bars", "Stundenstreifen mit Regenbalken"],
  "picker.news": ["Pebble: News", "Pebble: Nachrichten"],
  "picker.news.desc": ["Summary and headlines from a sensor", "Zusammenfassung und Schlagzeilen aus einem Sensor"],
  "picker.picture": ["Pebble: Picture", "Pebble: Bild"],
  "picker.picture.desc": ["Picture, camera or image entity with caption", "Bild, Kamera oder Bild-Entität mit Beschriftung"],
  "picker.value": ["Pebble: Value", "Pebble: Wert"],
  "picker.value.desc": ["Large figure with history strip", "Große Kennzahl mit Verlaufsstreifen"],
  "picker.chart": ["Pebble: Chart", "Pebble: Diagramm"],
  "picker.chart.desc": ["Line or bar chart for up to 4 sensors", "Linien- oder Balkendiagramm für bis zu 4 Sensoren"],
  "picker.gauge": ["Pebble: Gauge", "Pebble: Ring"],
  "picker.gauge.desc": ["Ring gauge with warning and critical threshold", "Ringanzeige mit Warn- und Kritisch-Schwelle"],
  "picker.comfort": ["Pebble: Comfort", "Pebble: Wohlfühlfeld"],
  "picker.comfort.desc": [
    "Temperature and humidity as a traffic-light field with comfort zone",
    "Temperatur und Luftfeuchte als Ampel-Feld mit Wohlfühlbereich",
  ],
  "picker.range-history": ["Pebble: Range history", "Pebble: Zielbereich-Verlauf"],
  "picker.range-history.desc": [
    "History of a value across traffic-light zones, with a forecast from the trend",
    "Verlauf eines Werts über Ampelzonen, mit Vorhersage aus dem Trend",
  ],
  "picker.pillar": ["Pebble: Pillar", "Pebble: Säule"],
  "picker.pillar.desc": [
    "Vertical traffic-light pillar with value and range of the last hours",
    "Senkrechte Ampel-Säule mit Wert und Spanne der letzten Stunden",
  ],
  "picker.air": ["Pebble: Air", "Pebble: Luftbild"],
  "picker.air.desc": [
    "Air quality as a breathing circle of light, all room-climate values as tracks with 24 h range",
    "Luftgüte als atmender Lichtkreis, alle Raumklima-Werte als Spuren mit 24-h-Spanne",
  ],
  "picker.room-climate": ["Pebble: Room climate", "Pebble: Raumklima"],
  "picker.room-climate.desc": [
    "A room at a glance: verdict, comfort field, CO₂ with daily history and summary, particulate matter; compact as a tile",
    "Ein Raum auf einen Blick: Urteil, Wohlfühlfeld, CO₂ mit Tagesverlauf und Bilanz, Feinstaub; kompakt als Kachel",
  ],
  "picker.room-tabs": ["Pebble: Room tabs", "Pebble: Raumwahl"],
  "picker.room-tabs.desc": [
    "Chip bar to switch between views, current one highlighted",
    "Chip-Leiste zum Wechseln zwischen Ansichten, aktive hervorgehoben",
  ],
  "picker.air-window": ["Pebble: Air window", "Pebble: Luftfenster"],
  "picker.air-window.desc": [
    "A round view into the air: CO₂ as haze, particulates as specks, humidity as condensation, temperature as light, index in the center",
    "Runder Blick in die Luft: CO₂ als Dunst, Feinstaub als Teilchen, Feuchte als Beschlag, Temperatur als Licht, Index in der Mitte",
  ],
  "picker.button": ["Pebble: Button", "Pebble: Knopf"],
  "picker.button.desc": ["Large button for scenes, scripts and actions", "Großer Knopf für Szenen, Skripte und Aktionen"],
  "picker.light": ["Pebble: Light", "Pebble: Licht"],
  "picker.light.desc": ["Light tile, warm orange when on", "Licht-Kachel, warm-orange wenn an"],
  "picker.room": ["Pebble: Room", "Pebble: Raum"],
  "picker.room.desc": ["Room with light status and active scene, tap to toggle", "Raum mit Lichtstatus und aktiver Szene, Tippen schaltet"],
  "picker.room-light": ["Pebble: Room light", "Pebble: Raumlicht"],
  "picker.room-light.desc": [
    "Light pillar for the whole room, next to it the lamps as glowing orbs",
    "Lichtsäule für den ganzen Raum, daneben die Lampen als leuchtende Kugeln",
  ],
  "picker.scenes": ["Pebble: Scenes", "Pebble: Szenen"],
  "picker.scenes.desc": ["Segmented control for a room's scenes", "Segmentschalter für die Szenen eines Raums"],
  "picker.toggles": ["Pebble: Toggles", "Pebble: Schalter"],
  "picker.toggles.desc": ["List of toggle switches", "Liste mit Kippschaltern"],
  "picker.slider": ["Pebble: Slider", "Pebble: Schieber"],
  "picker.slider.desc": ["Slider for light, cover, volume, fan, numbers", "Schieberegler für Licht, Rollo, Lautstärke, Lüfter, Zahlen"],
  "picker.cover": ["Pebble: Cover", "Pebble: Rollo"],
  "picker.cover.desc": ["Blind, awning or gate: open, stop, close and position", "Rollo, Markise oder Tor: Auf, Stopp, Zu und Position"],
  "picker.climate": ["Pebble: Climate", "Pebble: Klima"],
  "picker.climate.desc": ["Thermostat with target temperature and mode", "Thermostat mit Soll-Temperatur und Modus"],
  "picker.media": ["Pebble: Media", "Pebble: Medien"],
  "picker.media.desc": ["Now playing, with cover art, controls and volume", "Jetzt läuft, mit Cover, Bedienung und Lautstärke"],
  "picker.alarm-clock": ["Pebble: Alarm clock", "Pebble: Wecker"],
  "picker.alarm-clock.desc": [
    "Alarm clock with weekly schedule: next alarm, skip button, days and times, rules",
    "Wecker mit Wochenplan: nächste Weckzeit, Überspringen-Knopf, Tage und Zeiten, Regeln",
  ],
  "picker.chat": ["Pebble: Chat", "Pebble: Chat"],
  "picker.chat.desc": [
    "Chat with the assistant (Assist pipeline): cards, voice, approvals, log",
    "Chat mit dem Assistenten (Assist-Pipeline): Karten, Sprache, Freigaben, Protokoll",
  ],
  "picker.chat-bar": ["Pebble: Chat bar", "Pebble: Chat-Leiste"],
  "picker.chat-bar.desc": [
    "Compact input bar for any dashboard: ask, see the latest answer with one card",
    "Kompakte Eingabeleiste für jedes Dashboard: fragen, letzte Antwort mit einer Karte sehen",
  ],
  "picker.assistant-section": ["Pebble: Assistant section", "Pebble: Assistenten-Bereich"],
  "picker.assistant-section.desc": [
    "Area the assistant fills from its daily plan, with live cards for “now” on top",
    "Bereich, den der Assistent aus seinem Tagesplan füllt, oben Live-Karten für „Jetzt“",
  ],
});
const DOKU_URL = "https://github.com/Jannik99/pebble-cards";
const KARTEN = [
  // Struktur
  ["pebble-header-card", "glas-kopf-card", PebbleKopfKarte],
  ["pebble-title-card", "glas-titel-card", PebbleTitelKarte],
  ["pebble-pills-card", "glas-kapseln-card", PebbleKapselnKarte],
  ["pebble-navigation-card", "glas-navigation-card", PebbleNavigationKarte],
  // Hinweise & Information
  ["pebble-notice-card", "glas-hinweis-card", PebbleHinweisKarte],
  ["pebble-agenda-card", "glas-termine-card", PebbleTermineKarte],
  ["pebble-entities-card", "glas-entitaeten-card", PebbleEntitaetenKarte],
  ["pebble-people-card", "glas-personen-card", PebblePersonenKarte],
  ["pebble-todo-card", "glas-liste-card", PebbleListeKarte],
  ["pebble-weather-card", "glas-wetter-card", PebbleWetterKarte],
  ["pebble-sky-card", null, PebbleHimmelKarte],
  ["pebble-news-card", "glas-nachrichten-card", PebbleNachrichtenKarte],
  ["pebble-picture-card", "glas-bild-card", PebbleBildKarte],
  // Zahlen & Diagramme
  ["pebble-value-card", "glas-wert-card", PebbleWertKarte],
  ["pebble-chart-card", "glas-diagramm-card", PebbleDiagrammKarte],
  ["pebble-gauge-card", "glas-ring-card", PebbleRingKarte],
  ["pebble-comfort-card", "glas-wohlfuehl-card", PebbleWohlfuehlKarte],
  ["pebble-range-history-card", "glas-zielverlauf-card", PebbleZielverlaufKarte],
  ["pebble-pillar-card", "glas-saeule-card", PebbleSaeuleKarte],
  ["pebble-air-card", "glas-luft-card", PebbleLuftKarte],
  ["pebble-room-climate-card", "glas-raumklima-card", PebbleRaumklimaKarte],
  ["pebble-room-tabs-card", "glas-raumwahl-card", PebbleRaumwahlKarte],
  ["pebble-air-window-card", "glas-luftfenster-card", PebbleLuftfensterKarte],
  // Steuerung
  ["pebble-button-card", "glas-knopf-card", PebbleKnopfKarte],
  ["pebble-light-card", "glas-licht-card", PebbleLichtKarte],
  ["pebble-room-card", "glas-raum-card", PebbleRaumKarte],
  ["pebble-room-light-card", "glas-raumlicht-card", PebbleRaumlichtKarte],
  ["pebble-scenes-card", "glas-szenen-card", PebbleSzenenKarte],
  ["pebble-toggles-card", "glas-schalter-card", PebbleSchalterKarte],
  ["pebble-slider-card", "glas-schieber-card", PebbleSchieberKarte],
  ["pebble-cover-card", "glas-rollo-card", PebbleRolloKarte],
  ["pebble-climate-card", "glas-klima-card", PebbleKlimaKarte],
  ["pebble-media-card", "glas-medien-card", PebbleMedienKarte],
  ["pebble-alarm-clock-card", "glas-wecker-card", PebbleWeckerKarte],
  // Assistent
  ["pebble-chat-card", "glas-chat-card", PebbleChatKarte, false],
  ["pebble-chat-bar", null, PebbleChatLeiste, false],
  // Ohne Planungsquelle (Better Assist plant keine Bereiche mehr): registriert, aber nicht im Kartenpicker.
  ["pebble-assistant-section", null, PebbleAssistentBereich, false, false],
  // Fernseher
  ["pebble-tv-card", null, PebbleTvKarte, false],
];
window.customCards = window.customCards || [];
for (const [typ, alt, klasse, vorschau = true, imPicker = true] of KARTEN) {
  if (!customElements.get(typ)) customElements.define(typ, klasse);
  // Eigene Unterklasse je Alias: Ein Konstruktor darf nur unter einem Namen registriert sein.
  if (alt && !customElements.get(alt)) customElements.define(alt, class extends klasse {});
  if (imPicker && !window.customCards.some((k) => k.type === typ)) {
    // Getter statt fester Texte: Der Kartenwähler liest sie erst beim Öffnen, also in der dann gültigen Profilsprache.
    const schl = "picker." + typ.replace(/^pebble-|-card$/g, "");
    window.customCards.push({
      type: typ,
      get name() {
        return tr(schl);
      },
      get description() {
        return tr(schl + ".desc");
      },
      preview: vorschau,
      documentationURL: DOKU_URL,
    });
  }
}
console.info(
  `%c PEBBLE CARDS %c ${VERSION} `,
  "background:#FF9500;color:#fff;border-radius:4px 0 0 4px;padding:2px 6px",
  "background:#1D1D1F;color:#fff;border-radius:0 4px 4px 0;padding:2px 6px",
);
