# Änderungen

## 1.0.0-rc.39
- Chat und Chat-Leiste: Bilder im Antworttext (`![alt](url)`) werden nicht mehr verlinkt, es bleibt nur der Alt-Text. Ein manipuliertes Modell kann so keine Daten über eine Bild- oder Link-URL hinausschleusen. HTML aus dem Modell war schon vorher maskiert; dafür gibt es jetzt Tests.

## 1.0.0-rc.38
- Bündel mit esbuild verkleinert: 593 → 416 KB (gzip 123 KB), übersetzt für iPadOS 15. Verhalten unverändert.
- Entwicklung: ESLint, Prettier, Smoke-Tests (vitest + happy-dom: jede Karte rendert, jeder Editor lädt, Chat ohne Better Assist), CI, Release-Workflow, Dependabot, CONTRIBUTING, Issue- und PR-Vorlagen.
- Das Theme liegt jetzt im eigenen Repo [pebble-theme](https://github.com/Jannik99/pebble-theme) (HACS-Kategorie Theme). Die Variablen der Karten stehen in [docs/theming.md](docs/theming.md).

## 1.0.0-rc.37
- Chat-Karte: Taste **„Gründlich“** (Glühbirne neben dem Mikrofon) für den Gründlich-Modus von Better Assist. Sie erscheint nur, wenn der Alltagsagent in `better_assist/ui` einen `thorough_agent` nennt (Texte aus `texts.deep`, `deep_on`, `deep_off`). Ist sie an, geht `chat/send` an den Gründlich-Agenten, ohne die alte HA-`conversation_id`; der Verlauf bleibt derselbe. Beim Umschalten beginnt die kurze HA-Sitzung neu. „Neues Thema“ schaltet sie aus, sonst bleibt sie für den Chat an.

## 1.0.0-rc.36
- **Himmel:** Auf- und Untergangszeiten sind größer und kräftiger und haben einen weichen Schatten, Wolken sind zurückhaltender und ziehen im oberen Bereich der Karte. Auf dem Monitor waren die Zeiten hinter Wolken schlecht lesbar.
- **Himmel, neue Option `appearance`:**
  - Werte: `auto` (wie Home Assistant), `sun` (dunkel von Sonnenunter- bis -aufgang), `dark`, `light`.
  - Fernseher-Browser melden oft „hell“, obwohl das Dashboard dunkel ist. Nachts zeigte die Karte dann die graue Hell-Variante.

## 1.0.0-rc.35
- **Himmel:** Der Blitz erscheint bei jedem Aufleuchten an einer anderen Stelle entlang des oberen Kartenrands, mit anderer Länge, leichter Neigung und mal gespiegelt. So brennt auf OLED-Fernsehern nichts ein. Ein Blitz kommt nur zufällig alle 10–20 Sekunden. Statt eines Vollbild-Blitzes leuchtet nur ein weicher Schein um den Einschlag auf, im Dunkelmodus schwächer als im hellen. Das schont Augen und Strom.
- **TV-Modus, ein Dashboard für mehrere Bildschirme:** `?raum=<Ansichtspfad>` in der Adresse macht diese Ansicht zur Heimat des Bildschirms. „Zurück“ führt dorthin statt zur ersten Ansicht.
- **webOS-App 1.0.2:**
  - Neue Einstellungen „Raum“ und „Weitere Parameter“. Die App öffnet `<Dashboard>/<Raum>?tv=1&raum=<Raum>&<Parameter>`, z. B. `/dashboard-tv/wohnzimmer`.
  - Auch per `config.json` (`room`, `params`) vorbelegbar.

## 1.0.0-rc.34
- Neue Karte **`pebble-sky-card` (Himmel)**: großes, bewegtes Wetter für Fernseher und große Bildschirme.
  - Der Himmel färbt sich nach Wetter und Tageszeit. Je nach Lage zeigt er Sterne, ziehende Wolken, Regen, Starkregen, Schnee, Schneeregen, Hagel, Nebel, Windböen oder Gewitter mit Blitz, jeweils für Tag und Nacht sowie im Hell- und Dunkelmodus.
  - Ein Sonnenbogen zeigt Auf- und Untergang, nachts ein Mondbogen mit Mondphase.
  - Groß stehen die aktuelle Temperatur und Hinweise wie „Regen ab 7 Uhr“, „Regen bis …“, „Schnee ab …“, „Frost“ oder „starker Wind“.
  - Darunter eine Stundenkurve (6–24 h) mit Regenbalken, Markierung „jetzt“ und Uhrzeiten.
  - Optionen: Sonnen-Entität, Stundenzahl, Bogen, Kurve, Details (gefühlt, Wind, Luftfeuchte), Animationen.
  - Wolken als weiche, leicht verwischte Ballen statt sichtbarer Kreise.
  - Die Szene wird nur bei neuem Wetterbild neu aufgebaut, damit die Animationen nicht springen. Bei „Bewegung reduzieren“ steht sie still.

## 1.0.0-rc.33
- TV-Modus: kein heller Streifen mehr am Rand. Die Seitenfläche bekommt die echte Hintergrundfarbe der Ansicht, denn ein Ansichts-Theme gilt nicht für `<html>`. Dazu kommt keine Bildlaufleiste mehr: Mit Vergrößerung rechnet HA `100vh` größer als das Bild; gerollt wird weiter per Fokus.
- TV-Modus: bewegter Hintergrund deutlich sichtbarer und lebendiger, mit drei Farbflächen auf mehreren Wegpunkten (18–26 s je Runde, eine Fläche pulsiert) und kräftigeren Farben je Tageszeit (nachts gedämpft). Er ist größer als das Bild, damit die Pixelverschiebung keinen Rand freilegt.
- TV-Modus: neue Option `column_width` für schmalere Spalten in der Abschnitte-Ansicht (HA-Variable `--ha-view-sections-column-max-width`).
- Hinweiskarte: Verlauf im Hintergrund dezenter.

## 1.0.0-rc.32
- Hinweiskarte: optionaler **Verlauf im Hintergrund** (`graph`: Sensor, `graph_hours`: Zeitraum, Standard 2 h). Die Karte zeigt ihn als dezente Fläche hinter Symbol und Text, zum Beispiel den CO₂-Verlauf bei „Lüften“. Ohne `graph` bleibt alles wie bisher.
- Wertkarte und Hinweiskarte zeichnen den Verlauf mit derselben Funktion (`flaechenSvg`).

## 1.0.0-rc.31
- TV-Modus: Option „Mit der Fernbedienung anwählbar“ (`navigable: all | buttons`). Mit „Nur Knopf-Karten“ springen die Pfeiltasten nur zwischen Knöpfen (Pebble-Knopf, HA-Knopf, Kachel); Dialoge bleiben voll bedienbar.
- Kopfkarte: von 0 bis 5 Uhr „Gute Nacht“ statt „Guten Morgen“.

## 1.0.0-rc.30
- Neue unsichtbare Karte **`pebble-tv-card` (TV-Modus)** für Fernseher und Monitore: Steuerkreuz-Navigation (Pfeiltasten springen von Element zu Element, Leuchtrahmen, OK löst aus, Zurück schließt Dialoge bzw. geht zur ersten Ansicht, ←/→ am Rand wechselt die Ansicht), Vergrößerung, Kopf- und Seitenleiste ausblenden, bewegter Hintergrund nach Tageszeit und Nachtmodus mit gedimmter Uhr. Wirkt nur auf TV-Geräten oder überall; `?tv=1`/`?tv=0` in der Adresse erzwingt bzw. schaltet ab. Neu gestartete webOS-App mit `{"seite": …}` oder `{"pfad": …}` springt zur Ansicht.
- Neues Theme **„Pebble TV“**: immer dunkel (ohne `modes`), alle abgeleiteten Farben ausgeschrieben, weil ältere TV-Browser (Chromium < 111) kein `color-mix()` kennen.
- Neu in `extras/webos-app`: kleine webOS-App „Pebble TV“, die ein HA-Dashboard im TV-Modus öffnet. Im eingebauten webOS-Browser kommen keine Tasten bei der Seite an; in einer App schon.

## 1.0.0-rc.29
- Chat-Karte: an „ein Verlauf je Nutzer“ von Better Assist angepasst. Die Taste heißt jetzt „Neues Thema“, fragt nicht mehr nach (nur im Admin-Modus) und schickt mit der nächsten Frage `new_topic: true`; ältere Better-Assist-Stände ohne den Schlüssel bekommen die Frage einmal ohne ihn (dort trennt die neue ID wie bisher). Liefert `history/list` den Faden `verlauf`, übernimmt die Karte ihn statt einer älteren lokalen ID. Die Statuszeile „Neues Thema“ aus `events` erscheint nicht unter der Antwort (die Ansicht ist dann schon leer); im geladenen Verlauf steht sie als Trenner.

## 1.0.0-rc.28
- Assistenten-Bereich: Antwortet Home Assistant auf `better_assist/dashboard/get` (oder eine Rückmeldung) mit `unknown_command`, vergisst die Karte den gemerkten Plan, abonniert nichts und zeigt Live-Leiste und `default_cards` mit dem Hinweis „Planung durch den Assistenten nicht verfügbar“. Hintergrund: Better Assist nimmt die geplanten Dashboard-Bereiche heraus.

## 1.0.0-rc.27
- Chat und Chat-Leiste: **Vorschlagskarten** von Better Assist (`cards[]` mit `kind: "proposal"`). Die Karte zeigt Titel, Art, Grund, Kurzfassung (Wenn / Nur falls / Dann), Warnungen und die Änderung (aufklappbar). Der Tipp ist die Freigabe:
  - offen, Ändern/Löschen/Neustart: „Ablehnen“ / „Bestätigen“ über `better_assist.decide`;
  - offen, neue Automation: „Ansehen“ (danach „Im Editor öffnen“), „Verwerfen“, „Aktivieren“ über `better_assist.draft`;
  - übernommen und noch rückgängig zu machen: „Rückgängig“ über `better_assist.undo`.
  Die Antwort der Dienste zeichnet die Karte neu; der Status steht in der Fußzeile. Im Chat erscheinen Vorschläge, die schon als Karte im Verlauf stehen, nicht noch einmal unter den offenen Vorschlägen. Die Leiste klappt nicht ein, solange ein Vorschlag offen ist.
- Statuszeile `proposal_failed` aus `events` (wie `card_failed`) erscheint wie gehabt.

## 1.0.0-rc.26
- Assistenten-Bereich: auf die Schnittstelle „Toni-Bereich“ v1 von Better Assist umgestellt: `better_assist/dashboard/get|subscribe|feedback` mit `section_id` (statt `area`, das als Alias bleibt). Karten bringen `columns` (1–4) bzw. `size` S/M/L/XL; Metazeile aus `updated`, „nächste Runde“ aus der neuen Option `runs` (z. B. `["06:00", "14:00"]`). Festgehaltene Karten aus `feedback.pinned`, dort statt „Immer zeigen“ der Knopf „Nicht mehr festhalten“ (`unpin`). Die Antwort auf eine Rückmeldung ersetzt den Plan sofort. Noch kein Plan (`updated: null`) → letzter Stand bzw. Standardliste; `enabled: false` → nur Standardliste. Neue Sichtbarkeitsbedingung `time` (after, before, weekdays); Bedingungen werden jede Minute neu geprüft.

## 1.0.0-rc.25
- Neue Karte **`pebble-assistant-section`** (Assistenten-Bereich): Container für den Bereich, den der Assistent aus seinem Tagesplan füllt. Kopfzeile mit Satz (einfaches Markdown, fett in Akzentfarbe) und „Zusammengestellt um … · nächste Runde …“; darüber die Live-Leiste „Jetzt“ aus fest konfigurierten Karten mit HA-`visibility` (in Echtzeit, ohne Modell, immer vor den Karten des Assistenten); darunter das Raster nach `priority` mit `size` als Spaltenbreite und eigener `visibility` je Karte. Je Karte „Warum?“, „Immer zeigen“, „Nicht mehr“ (Hover bzw. langes Tippen) mit Rückmeldung an Better Assist; die Karte wird sofort abgeblendet bzw. markiert. Ohne oder bei ungültigem Plan bleibt der letzte Stand (im Browser gemerkt), sonst `default_cards`. Grafischer Editor, Texte englisch und deutsch. Schnittstelle vorläufig: `better_assist/plan/get`, `…/subscribe`, `…/feedback`.

## 1.0.0-rc.24
- Chat und Chat-Leiste: `events` aus chat/send (z. B. `extra.kind: "card_failed"`, „Karte konnte nicht angezeigt werden: …“) erscheinen als dezente Statuszeile nach der Antwort, ohne Blase und ohne Modellaufruf. Unbekannte Arten genauso. Beim Neuladen kommen sie als `role: "event"` aus dem Verlauf (wie bisher als Statuszeile).

## 1.0.0-rc.23
- Chat und Chat-Leiste: Antwortkarten dürfen Community-Karten sein (`custom:*`, z. B. Pebble-Karten oder apexcharts); Better Assist prüft sie vorher.
- Chat und Chat-Leiste: Lässt sich eine Karte nicht zeichnen (Fehlerkarte oder Typ nicht geladen), steht an ihrer Stelle ihr Klartext (`speech`). Der Verlauf speichert `speech` mit.

## 1.0.0-rc.22
- Chat und Chat-Leiste: **Raster in Antworten.** Layoutkarten (`grid`, `horizontal-stack`, `vertical-stack`) mit zusammen bis zu 12 Karten; bis zu 12 Kartenteile je Antwort. Blasen mit Karten nehmen die volle Chatbreite. Raster bekommen eine zur Breite passende Spaltenzahl (etwa 120 px je Spalte, auf dem Handy 2), keine quadratischen Zellen; zu breite `horizontal-stack` werden zum Raster. Karten in der Blase ohne eigenen Schatten.
- Chat und Chat-Leiste: **Aktionen in Karten** (tap, hold, double tap) bleiben erhalten: more-info, toggle, perform-action und navigate (nur interne Pfade). Andere Aktionen (z. B. url) und Vorlagen werden entfernt. Ausgeführt werden sie von HA selbst, auch außerhalb von Dashboards (Chat-Seite).

## 1.0.0-rc.21
- Chat: **Protokoll verschwand sofort wieder.** Ohne Skript-Gegenstelle setzte `_applyOptions()` die Ansicht „Protokoll“ auf den Chat zurück. Seit Better Assist ohne Schalter-Entität (rc.13) ruft das Laden der Vorschläge und des Protokolls genau diese Funktion auf – das Protokoll blitzte kurz auf und war weg. Mit Better Assist bleibt die Ansicht jetzt erhalten.

## 1.0.0-rc.20
- Chat und Chat-Leiste: **Antwortteile im Format von Better Assist.** `parts` verweisen per Index auf `cards`: `{type: "text"}`, `{type: "card", card}`, `{type: "interaction", card | confirm}`. Jede Karte bringt fertige Konfigurationen (`configs`: tile, glance, history-graph, statistics-graph, logbook, weather-forecast, calendar, map, gauge, entities); mehrere stehen untereinander. Höchstens 3 Karten in der Blase, Interaktionen (Optionen, Zugriff, „Merken?“, Rückfrage) darunter. Mit `pebble_parts` werden Karten nach `kind` gegen Pebble-Karten getauscht. Der Verlauf speichert Teile und Karten im selben Format.
- Neue Arten: `overview` (Kacheln bzw. Liste), `events` (Logbuch) und `automation` (Steckbrief: Titel, Wenn / Nur wenn / Dann, Link zum Editor).
- Chat: Vorlesen im Telefonmodus nimmt `speech` (Klartext), wenn geliefert.

## 1.0.0-rc.19
- Chat und Chat-Leiste: Antwortoptionen im Format von Better Assist. Die Optionen kommen als Karte `kind: "choices"` in `cards` (`choice_id`, `question`, `options`, `allow_free_text`, `status`, `chosen`), Knöpfe nur bei `status: "open"`. Jeder Tipp geht über `better_assist/choices/choose {choice_id, option_id}`:
  - reply: kleine Nutzerblase, dann die Antwort aus `answer` (nicht über chat/send).
  - action: Statuszeile (Text von Better Assist), geschaltete Geräte, Ablehnungen und Rückfrage.
  - proposal: Statuszeile; der Entwurf erscheint bei den offenen Vorschlägen.
  - `not_found` / `not_open`: die Optionen gelten als abgelaufen.
- Chat: Antworten ohne Text (nur Karten, Rückfrage oder Hinweise) zeigen keine leere Blase mehr.

## 1.0.0-rc.18
- Chat und Chat-Leiste: **Antworten aus geordneten Teilen** (`parts`, vorläufiges Format: `{type: "text", text}`, `{type: "show", card}`, `{type: "interaction", choices | confirm | card}`). Text und Karten erscheinen in der gelieferten Reihenfolge in der Blase, Karten in voller Blasenbreite, höchstens 3. Text läuft über den bestehenden Markdown (fett, Listen, kurze Tabellen). Erlaubt sind nur eingebaute Karten (tile, glance, history-graph, statistics-graph, logbook, weather-forecast, calendar, map); Aktionen und Vorlagen werden entfernt. Interaktionen landen bei Antwortoptionen, Rückfrage und Zugriffsanfrage. Antworten ohne `parts` wie bisher.
- Neue Option `pebble_parts` (Chat-Karte und Chat-Leiste): Kachel, Übersicht, Verlauf, Wetter und Kalender aus den Teilen als passende Pebble-Karten.

## 1.0.0-rc.17
- Chat und Chat-Leiste: **Antwortoptionen** unter einer Antwort (`choices: [{id, kind: action|proposal|reply, label}]`, `allow_free_text`). Bis zu 4 Zeilen: Nummer im Kreis, Beschriftung, rechts klein, was passiert (Blitz „Wirkt sofort“ bzw. „Sofort als Vorschlag“, Sprechblase „Toni antwortet“). Darunter optional „Etwas anderes …“ mit Senden-Knopf, ganz normal als Nachricht.
  - Tipp auf action/proposal: `better_assist/choice` (vorläufig, ohne Nutzertext), Statuszeile „Gewählt: …“, dann die Antwort, falls eine kommt.
  - Tipp auf reply: der Optionstext als kleine Nutzerblase, gesendet wie eine Nachricht.
  - Nach der Wahl verschwinden die Optionen; ebenso, sobald es anders weitergeht. Optionen stehen nur unter der letzten Antwort.

## 1.0.0-rc.16
- Chat und Chat-Leiste: **Quellen unter der Antwort** (`sources: [{title, url, domain}]` aus der `chat/send`-Antwort oder aus `activity.sources`). Zeile „Quellen“ mit Weltkugel und einem Chip je Domain (höchstens 3), „+n“ klappt eine Liste auf (Titel, Domain rechts, höchstens 8 Zeilen, Rest als „n weitere“). Reihenfolge wie geliefert, nur http/https, Links in neuem Tab (`noopener noreferrer`), keine Favicons. Ohne Quellen keine Zeile. Der Verlauf speichert die Quellen mit.
- Chat und Chat-Leiste: **Zugriffsanfrage** (`kind: "access_request"` mit `request_id`, `title`, `what`, `permanent`, `admin`, `status`). Admins sehen den Titel von Better Assist („Toni möchte lesen“) mit Schlüssel, eine Zeile, was genau, und „Erlauben“, „Immer teilen“ (nur mit `permanent: true`, Hinweis „ändert das Label – gilt für alle“) und „Nein“ dezent rechts – über `better_assist/access/decide` (allow, always, deny). Bei der eigenen Anfrage kommt die Antwort gleich mit (`answer`): graue Systemzeile plus Antwort, die Frage wird nicht erneut gesendet, keine Nutzerblase. Nach „Immer teilen“ steht „Rückgängig“ in der Systemzeile (`access/undo`, 24 Stunden; nur Chat-Karte). Alle anderen sehen „Darauf habe ich keinen Zugriff“ mit „Admin fragen“ (`access/ask`, Push an die Admins). Ältere Karten ohne `request_id` laufen über `access/set` und senden die Frage noch einmal. Ersetzt die alte Freigabe-Karte mit Stufenauswahl.
- Chat-Leiste: Aktivitätsschritte `access` (Zugriff angefragt) und `check` mit eigenem Symbol.
- Chat: Karten, Quellen und Rückfragen laufen in schmalen Chat-Karten nicht mehr über den Rand.

## 1.0.0-rc.15
- Chat und Chat-Leiste: **Text markierbar und kopierbar.** HA setzt `user-select: none` auf der Dashboard-Ebene; Nachrichten, Antworten und Karten heben das jetzt auf (Knöpfe bleiben unmarkierbar). Unter jeder Antwort ein dezenter Knopf „Kopieren“ (Klartext, ohne HTTPS über ein unsichtbares Textfeld).
- Chat und Chat-Leiste: **Cursor springt nicht mehr.** Platzhalter wird nur bei Änderung gesetzt; das Feld wächst per `field-sizing: content` (sonst nur beim Wachsen nachgezogen, kein Zurücksetzen der Höhe bei jedem Zeichen); während des Tippens kein Zurückscrollen und keine Höhenänderung bei kleinen Änderungen des sichtbaren Bereichs (Vorschlagsleiste auf iOS).

## 1.0.0-rc.14
- Chat und Chat-Leiste: `chat/send` bekommt `history_id`. Das Gespräch läuft mit der neuesten `conversation_id` von HA weiter (daran hängen Rückfragen), der Verlauf bleibt unter seiner ID, auch wenn HA eine neue vergibt. Ältere Stände von Better Assist lehnen den Schlüssel bei der Prüfung ab (ohne Modellaufruf); dann wird einmal ohne `history_id` gesendet und es bleibt dabei. „Open in chat“ übergibt die Verlaufs-ID.

## 1.0.0-rc.13
- Chat mit **Better Assist (neue Schnittstellen)**, erkannt an `better_assist/ui`; ältere Stände mit Admin-Schalter laufen weiter:
  - Gehört der Agent zu Better Assist, sendet die Karte über `better_assist/chat/send`. Better Assist legt Frage und Antwort selbst im Verlauf ab; Verlaufs-ID = `conversation_id` (neue Gespräche mit eigener ID, die HA übernimmt).
  - Neue Option `agent_id` (Gesprächsagent statt Pipeline; ohne Better Assist über `conversation/process`). Sprache läuft weiter über die Pipeline.
  - `conversation_id` aus der Konfiguration oder der Adresse (`?conversation_id=` bzw. `?conversation=`) öffnet dieses Gespräch. Damit passt die Karte als „eigene Karte“ auf die Chat-Seite `/better-assist`.
  - Rückfragen vor dem Ausführen mit „Ausführen“ / „Abbrechen“ (`better_assist.confirm`), danach Kachel der geschalteten Geräte.
  - „Rückgängig“ unter der letzten Antwort mit geschalteten Geräten (`better_assist.undo_last`).
  - Entscheidungen im Verlauf (Rolle `event`) als Statuszeile; „Merken?“-Chip (`remember`) speichert per `preferences/add`.
  - Entwürfe neuer Automationen mit Kurzfassung (Wenn / Nur falls / Dann), Warnungen und „Aktivieren“, „Ansehen“ (öffnet den Editor), „Verwerfen“ (`better_assist.draft`).
  - Admin-Modus über `better_assist/admin_mode`; der Knopf erscheint nur, wenn Admin-Werkzeuge erst eingeschaltet werden müssen.
- Chat-Leiste: mit Better Assist über `chat/send` (landet im Verlauf), Aktivität direkt aus der Antwort; „Open in chat“ übergibt an `/better-assist` `?conversation=`. Option `agent_id`.
- Chat: Beim Laden wird ein lokales Gespräch nicht mehr nachgetragen, während schon eine Frage läuft (doppelte erste Frage).

## 1.0.0-rc.12
- To-do-Karte: **Erledigte entfernen** (`todo.remove_completed_items`). Nur wenn die Liste Löschen kann und etwas erledigt ist. Bei sichtbaren Erledigten als dezenter Knopf rechts in der Überschrift, sonst in der Fußzeile („3 erledigt · Entfernen“). Inline-Bestätigung in der Karte, kein Browser-Dialog. Option `show_clear` im Editor (Standard an).
- To-do-Karte: „Wieder drauf“ wird nicht mehr durchgestrichen.
- Chat: Keine fest eingetragene Adresse mehr im Mikrofon-Hinweis; der Link erscheint nur, wenn HA eine externe HTTPS-Adresse kennt.
- GitHub: Prüf-Workflow nur noch von Hand startbar, Dependabot entfernt (bis zur Veröffentlichung).

## 1.0.0-rc.11
- Neue Karte **`pebble-chat-bar`**: kompakte Eingabeleiste für jedes Dashboard. Zeigt nur die letzte Frage und Antwort, höchstens eine Karte, eine Rückfrage („Run“, dezent „Cancel“) und eine Fußzeile mit eingeklappter Aktivitätszeile und optionalem Link „Open in chat“. Antwort unter der Leiste (mit X und optionalem Einklappen nach Zeit), als Pop-up oder auf der Chat-Seite (`chat_path`, bekommt `?conversation_id=`). Nachfragen bleiben im selben Gespräch, kein eigener Verlauf, kein Vorlesen. Läuft mit jedem Assist-Agenten; Rückfragen (`confirm` → `better_assist.confirm`) und Aktivität (`better_assist/activity`) werden am Format erkannt. Alles im grafischen Editor.

## 1.0.0-rc.10
- Chat: **Vorlesen nur noch im Telefonmodus.** Ein Diktat per Mikrofon wird nie mehr vorgelesen. Wird die Seite verborgen (Handy gesperrt, App gewechselt), verwirft die Karte die Wiedergabe und beendet den Telefonmodus. iOS setzt dadurch beim Entsperren nichts mehr fort.

## 1.0.0-rc.9
- Chat mit Better Assist: **Verlauf beim Server.** Jeder HA-Benutzer hat seinen eigenen Verlauf (`better_assist/history/*`), gleich auf allen Geräten. Nach jeder Nachricht wird angehängt, Karten werden als show-Einträge ohne Messwerte gespeichert und beim Öffnen live neu gezeichnet. localStorage bleibt Zwischenspeicher, ein älteres lokales Gespräch wird einmal nachgetragen. „Neues Gespräch“ holt nicht das letzte vom Server zurück. Ohne Better Assist bleibt alles im Browser.
- `show` kann neu `map` (eingebaute Kartenansicht, `hours` als Verlauf) und `access`: eine **Freigabe-Karte** pro Entität mit aktueller Stufe. Admins wählen Teilbar / Nur grob / Nur anzeigen / Nie (nur erlaubte Stufen) und tippen „Nur dieses Mal“ (10 min, die letzte Frage wird danach neu gestellt) oder „Dauerhaft ändern“, jeweils mit Rückfrage. Alle anderen sehen „Frag einen Admin“.
- Protokoll: Admin-Modus über das Feld `state` (inklusive „Zeit abgelaufen“), Freigaben als eigene Zeile.

## 1.0.0-rc.8
- **Englische Oberfläche.** Alle 34 Karten, ihre Editoren, der Kartenwähler und der Chat sprechen jetzt Englisch; Deutsch bleibt erhalten. Maßgeblich ist die Profilsprache in HA: `de…` → Deutsch, jede andere Sprache → Englisch. Ein Sprachwechsel wirkt ohne Neuladen.
- Zahlen, Uhrzeiten und Daten folgen den Profileinstellungen (Sprache, Zahlenformat, 12/24 h) statt fest `de-DE`.
- Konfigurationsschlüssel, Kartentypen und Werte bleiben unverändert (`farbe: orange`, `layout: liste`, `schrift: gross` …), bestehende Dashboards laufen weiter. Übersetzt werden nur die Beschriftungen im Editor.
- Im Code trägt jede Datei ihre Texte mit `texte({ schluessel: ["English", "Deutsch"] })` ein und holt sie mit `tr(schluessel, vars)`; keine externe Bibliothek.

## 1.0.0-rc.7
- Chat mit Better Assist: **Admin-Modus, Freigaben und Protokoll.** Gibt es `switch.better_assist_admin_modus`, erscheinen Admin- und Protokoll-Knopf auch ohne Skript. Der Admin-Knopf schaltet den Schalter (30 min, Restzeit im Untertitel).
- Vorschläge (`propose_change`, offene Vorschläge über `better_assist/proposals`) erscheinen als Freigabe-Karte mit Grund und aufklappbarem Diff (unified YAML-Diff). „Ja, erlauben“ und „Nein“ rufen `better_assist.decide`, „Rückgängig“ (24 h) ruft `better_assist.undo`. Das Ergebnis steht als Zeile im Chat. Fehler wie „inzwischen geändert“ erscheinen als Hinweis. Aktualisiert wird über das Event `better_assist_proposal` und das Attribut `pending_proposals`.
- Protokoll aus `better_assist/log` mit lesbaren Texten („Übernommen: Skript „X“ anlegen“, „Admin-Modus eingeschaltet“) und den Kacheln Geschaltet heute, Geändert, Abgelehnt.

## 1.0.0-rc.6
- Chat: **Erweitertes `show`.** Der Assistent kann die Darstellung wählen: `kind` state, history, gauge, list, statistics, forecast, calendar oder card, dazu `title`, `hours`, `chart` (line/bar), `period`, `stat_types` und `forecast` (hourly/daily). Pro Antwort werden höchstens 4 Einträge gezeigt, in der gelieferten Reihenfolge. Einträge in `data.skipped` werden weggelassen. Bei `card` wird die vom Assistenten geprüfte Kartenkonfiguration genau so gezeigt.
- Kalender: `days` bis 2 nutzt die Pebble-Termine, ab 3 die eingebaute Kalenderkarte (Wochenliste). Abgelehnte Karten (`error: true`, z. B. `card_not_allowed`) zeigen nichts an; andere Werkzeugfehler erscheinen mit ihrem `error_text` statt „true“.
- Statistik mit Wünschen nutzt die eingebaute Statistik-Karte (Zeitraster, Min/Max/Mittel, Linie oder Balken), Vorhersagen die eingebaute Wetterkarte, ein Verlauf als Balken das Pebble-Diagramm.
- Chat: HA-Karten, die HA erst nachlädt (Statistik, Wetter), werden erst nach dem Laden angelegt und bekommen `hass` sicher übergeben.
- Kartenauswahl: Beschreibung der Chat-Karte nennt jetzt die Assist-Pipeline statt Skript und Bilder.

## 1.0.0-rc.5
- Chat: **Karten bei Lesefragen.** Aus `get_state` (Entitäten, bei Suchen höchstens 4 Treffer) werden Wertkarten, aus `history` Verlaufskarten. Neu ist das Werkzeug-Ergebnis `show` (`data.show: [{entity_ids, kind: "state" | "history", hours}]`): Damit kann der Assistent die Geräte nennen, aus denen seine Antwort stammt. Hinweise wie `did_you_mean` und Fehlerzeilen werden nicht gezeigt.
- Chat: **Links** in Antworten sind anklickbar (`[Text](/pfad)`, `[Text](https://…)` und nackte `https://…`). Interne Pfade öffnen die HA-Seite ohne Neuladen.
- Chat: **Tabellen** werden nicht mehr als breite Tabelle gezeigt. Jede Zeile wird eine kleine Karte, mit der ersten Spalte als Titel und den übrigen als „Spalte: Wert“.
- Chat: Reiter „Für später“ nutzt die Pebble-Liste (`pebble-todo-card`, mit Eingabefeld und Erledigten) statt der HA-Aufgabenkarte.
- Chat: **Bilder entfernt.** Die Assist-Pipeline nimmt nur Text an, und der Skript-Modus entfällt bald.

## 1.0.0-rc.4
- Chat: **Kopfleiste in einer Zeile.** Avatar, Name und Untertitel, rechts runde Symbolknöpfe: Chat (Sprechblase, standardmäßig aktiv, führt aus den anderen Ansichten zurück), „Für später“ (Lesezeichen), Protokoll (Uhr), Admin (Schild, rot wenn aktiv, Restzeit im Untertitel), Gespräch (Telefon), Neues Gespräch. Die Reiterleiste mit Unterstrich ist weg, ebenso das Problem, dass der Unterstrich über den runden Rand ragte. Protokoll und „Für später“ öffnen sich als Ansicht mit Überschrift; nochmal Antippen führt zurück zum Chat.
- Gesprächsmodus über den Telefon-Knopf oben. Die Eingabe ist wie in Messengern gebaut: ein eigenes rundes Textfeld, das bei mehreren Zeilen nach oben wächst. Daneben stehen runde Knöpfe für Bild (bei Skript-Gegenstelle), Sprachnachricht und Senden; sie bleiben unten. Senden ist blass, solange nichts zu senden ist.
- Entfernt: Knopf „Vorlesen“ (Antworten werden im Gesprächsmodus und nach einer Sprachnachricht vorgelesen) und Knopf „Aktualisieren“ (der Stand wird beim Öffnen des Protokolls und beim Zurückkehren zur Seite geholt).
- Verbrauch steht nicht mehr im Kopf, sondern verständlich ausgeschrieben im Protokoll („Toni: 105 Anfragen heute (ohne Grenze)“, „Automationen: 21 von 60 Anfragen am Tag“ mit Balken).
- Fix: Die Eingabezeile wurde beim Tippen zu hoch (Polsterung doppelt gerechnet).

## 1.0.0-rc.3
- **Chat mit Assist-Pipeline:** Die Chat-Karte spricht jetzt standardmäßig mit dem Gesprächsagenten einer Assist-Pipeline (z. B. Better Assist), über `assist_pipeline/run` mit `conversation_id`. Antworten kommen gestreamt, geschaltete Geräte erscheinen als Kacheln, abgelehnte Aktionen als Hinweis. Der Verlauf liegt im Browser.
- Das Skript (z. B. Lumo-Gate) ist jetzt die Option „Erweitert: eigene Gegenstelle“. Admin-Schalter, Verbrauch, Protokoll, Aktualisieren und Bilder erscheinen nur in diesem Modus. Bestehende Karten mit `script` laufen unverändert.
- Editor neu geordnet: Assistent oben, darunter Name, Untertitel, Symbol und Begrüßung, dann aufklappbar „Für später“, „Darstellung“ und „Erweitert“. Jedes Feld nennt seine Vorgabe. Neue Karten starten mit Name, Symbol, Schrift und Abständen vorausgefüllt.
- Fix: Unter dem Namen stand immer „Werkzeugkasten“ statt des eingestellten Untertitels. Ohne Untertitel steht dort der Name der Pipeline.
- Begrüßung ohne eigenen Namen: Vorname der angemeldeten Person. Steht nur der Reiter „Chat“ zur Verfügung, gibt es keine Reiterleiste.
- Optik: In Panel-Ansichten setzt HA den Kartenradius auf 0, darum waren Kopf und Eingabe eckig und die Blasen rund. Jetzt übernimmt der Chat den Radius des Themes. Blasen ohne „Schwanzecke“ mit `radius-medium`, Chips und Vorschläge als Pillen, Vorschaubilder und Kacheln mit `radius-medium`.

## 1.0.0-rc.2
- **Alles grafisch einrichtbar:** Optionen, die bisher nur per YAML gingen, haben jetzt Felder im Karteneditor.
  - Raum und Raumlicht: „Kurze Lampennamen“ als Liste (Lampe + Name). Neue Option `names`. Die alte Schreibweise `lights: [{entity, name}]` funktioniert weiter.
  - Wohlfühlfeld: „Grenzen der weiteren Werte“ als Liste (`limits`, je Messwert Grün ab/bis und Gelb ±, Zahl oder Entität) und Schalter „Nur Feld und Achsenwerte“ (`nur_feld`).
  - Luftbild: „Grenzen je Messwert“ als Liste (`limits`). Die Messwerte selbst wählt man im Entitäten-Picker. Die alte Schreibweise mit Objekten in `entities` funktioniert weiter.
  - Navigation und Raumwahl: Einträge bzw. Räume als Liste mit Name, Symbol und Seitenauswahl.
- Grundlage ist der `object`-Selector von Home Assistant mit `multiple` und `fields`. Er braucht keine eigene Editor-Komponente.

## 1.0.0-rc.1
- **Neuer Name: Pebble Cards** (vorher Glas-Karten). Datei `pebble-cards.js`, Theme `themes/pebble.yaml` mit „Pebble“ und „Pebble Lite“.
- **Englische Kartentypen** `custom:pebble-*-card` (z. B. `pebble-light-card`, `pebble-room-card`, `pebble-header-card`). Anzeigenamen im Picker „Pebble: …“.
- **Abwärtskompatibel:** Die alten Typen `custom:glas-*-card` bleiben als Aliase registriert. Die Theme-Namen „Glas“ und „Glas Lite“ sind Aliase in `pebble.yaml`.
- **Über Themes gestaltbar:** Jede Design-Variable wird aufgelöst als `--pebble-…` aus dem Theme → HA-Standardvariable (`--primary-color`, `--primary-text-color`, `--divider-color`, `--ha-card-*` …) → Pebble-Vorgabe. Abgeleitete Töne entstehen per `color-mix()`. Mit dem HA-Standard-Theme passen sich die Karten an. Mit dem Pebble-Theme sieht alles aus wie vorher.
- Feste Hex-Farben in den Karten durch Variablen ersetzt (auch Chat-Karte, Canvas im Luftfenster, Diagrammfarben im Chat).
- Interne CSS-Variablen heißen jetzt `--pb-…` statt `--g-…`.
- Karten zeigen einen Rahmen, wenn das Theme einen vorsieht (`ha-card-border-width`). Ohne Angabe bleibt es wie bisher ohne Rahmen.

## 0.12.0
- Chat, Reiter „Protokoll“ neu: oben heute Fragen, Geändert und Abgelehnt, darunter eine ruhige Liste nach Tagen mit einer Zeile pro Änderung im Klartext. Zeigt Uhrzeit, Grund bei Ablehnungen, „Admin“ und „Rückgängig“, solange möglich. Lese-Schritte und Moduswechsel sind ausgeblendet. Braucht Lumo-Gate 0.17.0.

## 0.11.3
- Chat: Kartentyp `termine` zeigt Kalender als Glas-Terminkarte (heute und morgen), wie am Wandgerät.

## 0.11.2
- Chat: Karten einer Antwort stehen im Raster. Schmale Karten (eine Kachel, ein Ring) nebeneinander, auf dem Handy zwei Spalten. Diagramme, Listen und eigene Karten über die volle Breite.

## 0.11.1
- Chat: Standard-Untertitel „Lumo-Chat“ statt „Lumo-Werkstatt“, Hinweis im Reiter „Für später“ ohne Claude-Bezug.

## 0.11.0
- Neue Karte **Glas: Wecker** (`glas-wecker-card`): nächste Weckzeit groß mit Restzeit, Knopf „Morgen überspringen“ (passt sich an: Heute/Morgen/Wochentag, danach „Doch wecken“), Wochenleiste Mo–So zum Antippen, aufklappbare Uhrzeiten je Tag mit „Mo–Fr wie Montag“, „Nur Mo–Fr“, „Jeden Tag“ und Regel-Schaltern darunter. Erwartet die Helfer aus `zuhause/wecker/wecker.yaml`.
- Fix: Eingeschaltete Kippschalter waren im Dunkelmodus grau statt grün.

## 0.10.0
- Neue Karte **Glas: Chat** (`glas-chat-card`): die bisherige Lumo-Werkstatt-Karte als Teil des Kartensystems. Skript, Name, Untertitel, Symbol, Begrüßung, Aufgabenliste, Assist-Pipeline, Schriftgröße, Abstände und Vorschläge sind im UI-Editor einstellbar. Ohne Aufgabenliste gibt es keinen Reiter „Für Claude“.
- Chat mobil: kompakter Kopf, Nutzung in einer Zeile, Reiter ohne Umbruch, kürzerer Platzhalter, Vorschläge als Liste, Antworten und Karten über die ganze Breite.
- Chat auf dem Handy wie ein Messenger: Höhe folgt dem sichtbaren Bereich (Tastatur), die Seite scrollt nicht mit, nur der Chat. Neu gezeichnet wird nur bei echten Änderungen, die Leseposition bleibt. Eine langsame ältere Antwort überschreibt keine neueren Nachrichten mehr. Zweiter Reiter heißt „Für später“ (Option `todo_title`).
- Registrierung: Karten können die Vorschau im Kartenwähler abschalten (der Chat ruft sonst schon in der Vorschau das Skript auf).

## 0.9.4
- Zurück zur ruhigen Glas-Optik: Leuchtscheine und Verläufe der neuen Elemente entfernt. Eingeschaltete Lampen-Kugeln (Raum `reihe`, Raumlicht) und runde Knöpfe sind jetzt flach in der Akzentfarbe, wie die bisherigen Kreise. Die Lichtsäule füllt sich in der normalen Schieberfarbe, ohne Glanzkante. Raum `reihe` ist eingeschaltet flächig getönt wie die übrigen Raumkarten, das Einkaufssymbol ist flach blau.

## 0.9.3
- Schieber: Beim Ziehen läuft keine Animation mehr hinterher, gezeichnet wird höchstens einmal pro Bildschirmbild.
- Raumlicht: Die Lichtsäule füllt sich per GPU-Skalierung statt über die Höhe, der Leuchtschein an der Kante ist ein eigenes Element. Dadurch zieht die Grafik auf dem Handy flüssig mit.

## 0.9.2
- Raumlicht: Die Lichtsäule arbeitet jetzt relativ. Antippen springt nicht mehr auf einen Wert, Ziehen verändert die aktuelle Helligkeit um die Wegstrecke. Ohne Bewegung wird nichts gesendet. Während des Ziehens scrollt die Seite nicht mehr mit. Nach dem Loslassen hält die Säule 4 s den Zielwert, bis die Lampen nachgezogen haben.
- Szenen: Die angetippte Szene bleibt sofort und für 5 s markiert, auch wenn der Szenen-Schalter während der Lampen-Übergänge kurz „aus“ meldet.
- Schieber allgemein: Option `relativ` in `schieberBinden`, Schutz gegen Scrollen während des Ziehens.

## 0.9.0
- Neue Karte **Glas: Raumlicht** (`glas-raumlicht-card`): eine große Lichtsäule dimmt den ganzen Raum, daneben stehen die Lampen als leuchtende Kugeln (tippen schaltet, halten öffnet Details). Ist alles aus, schaltet Ziehen alle dimmbaren Lampen ein.
- Raum: neue Darstellung `layout: reihe`. Die Lampen stehen in einer festen Reihe mit Namen und Helligkeit, jede Lampe ist einzeln schaltbar, die Kopfzeile führt über `tap_action` weiter. In schmalen Spalten werden daraus nur Kugeln. Lampen dürfen als `{ entity, name }` mit kurzem Namen angegeben werden, dazu `subtitle` (Vorlagen möglich).
- Liste: `input` (Eingabefeld zum Hinzufügen), `show_completed` (Erledigte mit „Wieder drauf“), Beschreibung als zweite Zeile, und `layout: zeile` als Schnellzeile mit Vorschau und Plus.
- Navigation: `fixed_bottom` hält die Leiste am unteren Rand (für das Handy).
- Knopf: `layout: rund` (runder Knopf, Text darunter).

## 0.8.1
- Raumklima und Raumwahl nehmen in breiten Abschnitten die volle Breite ein, Kacheln die halbe.

## 0.8.0
- Neue Karte **Glas: Raumklima** (`glas-raumklima-card`): ein Raum auf einen Blick, in einer Bildsprache.
  - Oben stehen Urteil und Tipp in Klartext.
  - Links das echte Wohlfühlfeld. Rechts CO₂ groß mit Ampel-Streifen, Tagesverlauf über den Zonen und Bilanz („16 h über 1.000 ppm, Spitze 1.548 ppm“).
  - Feinstaub steht als kleine Zeile darunter, die Verläufe von Temperatur und Feuchte lassen sich aufklappen. Optional gibt es einen Knopf „Grenzen anpassen“.
  - Räume ohne CO₂ zeigen rechts die Verläufe.
  - Mit `kompakt: true` wird die Karte zur Kachel für „Alle Räume“, Tippen löst `tap_action` aus.
  - Die Grenzen und Sensoren werden wie beim Luftfenster eingestellt.
- Neue Karte **Glas: Raumwahl** (`glas-raumwahl-card`): eine Chip-Leiste, die zwischen Dashboard-Ansichten wechselt (`rooms: [{name, path}]`) und die aktive Ansicht hervorhebt.
- Wohlfühlfeld: interner Modus `nur_feld` (nur Feld und Werte), den die Raumklima-Karte nutzt.

## 0.7.0
- Neue Karte **Glas: Luftfenster** (`glas-luftfenster-card`) für Räume mit vier Luftwerten. Ein runder Blick in den Raum macht die Luft sichtbar:
  - CO₂ legt Dunst über das Bild, der langsam atmet. Er ist der stärkste Effekt und wird ab etwa zwei Dritteln der Grenze sichtbar.
  - Feinstaub schwebt als Teilchen.
  - Zu hohe Luftfeuchte beschlägt das Glas mit Tropfen am Rand. Zu niedrige zeigt feine Trockenrisse.
  - Die Temperatur färbt das Licht kühl-blau, klar oder warm-bernstein.
  - In der Mitte steht die Luftgüte 0–100 (schlechtester Wert 60 %, Mittel 40 %). Der Rand zeigt die Ampelfarbe.
  - Darüber stehen Urteil und Tipp in Klartext. Darunter die Werte, CO₂ groß zuerst. Antippen öffnet die Details.
  - Grenzen wie beim Wohlfühlfeld. Fehlt ein Sensor, entfällt nur sein Effekt.
  - Die Animation läuft nur, solange die Karte sichtbar ist, mit etwa 20 Bildern/s. Bei „Bewegung reduzieren“ bleibt das Bild stehen.

## 0.6.0
- Wohlfühlfeld: optionaler **dritter Wert als Rahmen** (`ring`, gleiche Felder wie `x`/`y`). Der Rand ums Feld füllt sich ab oben Mitte im Uhrzeigersinn, färbt sich nach Zone und trägt oben ein Schild mit Name und Wert. Er zählt fürs Urteil mit.
- Neue Karte **Glas: Zielbereich-Verlauf** (`glas-zielverlauf-card`): Verlauf eines Werts über Ampelzonen (Standard 3 h), Punkt am aktuellen Wert und gestrichelte Vorhersage aus dem Trend der letzten Stunde („in etwa 35 min stickig“, „wird besser“, „stabil“). Grenzen als Zahl oder Helfer, Voreinstellung nach Geräteklasse.
- Neue Karte **Glas: Säule** (`glas-saeule-card`): senkrechte Ampel-Säule mit Wert, Zonenwort, Grenzmarken und der Spanne der letzten 24 h als Kapsel.

## 0.5.0
- Neue Karte **Glas: Luftbild** (`glas-luft-card`): Luftgüte 0–100 als Lichtkreis in der Farbe des Gesamturteils, der ruhig „atmet“ (schneller, je schlechter die Luft; ohne Bewegung bei „Bewegung reduzieren“). Darunter je Messwert eine Spur rot · gelb · grün · gelb · rot mit dem aktuellen Wert als Punkt und der Spanne der letzten Stunden als Kapsel. Urteil und Tipp in Klartext, Vorhersage aus dem CO₂-Trend der letzten Stunde, optional die Luftqualität des Geräts (z. B. IKEA ALPSTUGA) als Marke. Grenzen wie beim Wohlfühlfeld (Zahl oder Helfer, Voreinstellung nach Geräteklasse).
- Wohlfühlfeld: optionale **weitere Werte** (`extra`, z. B. CO₂, Feinstaub) und **Luftqualität** (`air_quality`) als Ampel-Chips unter dem Feld. Sie zählen fürs Urteil und die Tipps mit („bald lüften“, „Feinstaub – Fenster eher zu“). Bei CO₂, Feinstaub und VOC gibt es kein „zu niedrig“.

## 0.4.3
- Diagramm und Mini-Grafik: Linien machen keine Schlaufen mehr. Die Glättung ist jetzt monoton in der Zeit (wie d3 `curveMonotoneX`) statt Catmull-Rom, die bei unregelmäßigen Messpunkten zurücklief und überschwang.
- Rohdaten aus dem HA-Verlauf (nur Änderungen, z. B. Leistung einer Lampe) werden als Stufen gezeichnet: Der Wert gilt bis zur nächsten Änderung, statt über Stunden schräg zum nächsten Wert zu laufen. Ausgedünnte Daten (viele Messpunkte) bleiben glatt.

## 0.4.2
- Neue Karte **Glas: Wohlfühlfeld** (`glas-wohlfuehl-card`): zwei Messwerte in einem Feld (Standard Temperatur waagerecht, Luftfeuchte senkrecht; Achsen frei wählbar mit Sensor, Name, Randwörtern und Grenzen, Voreinstellungen für Temperatur, Feuchte, CO₂, VOC, Feinstaub, Helligkeit), Wohlfühlbereich mit Toleranzrand, Urteil und Tipp in Klartext (z. B. „Schimmelgefahr – lüften“), Grenzen als Zahl oder Entität, optionaler „Anpassen“-Knopf

## 0.3.4
- Schieber: Bei Zahl-Helfern (`input_number`, `number`) steht rechts der echte Wert mit Einheit statt Prozent des Reglerwegs, auch beim Ziehen

## 0.3.3
- Chips- und Navigationsleiste: Wischen auf der Leiste blättert nicht mehr die Dashboard-Seite um (Swipe Navigation ignoriert scrollbare `.ha-scrollbar`-Elemente)

## 0.3.2
- Zweite Review-Runde: kein Anfrage-Sturm bei fehlerhaften Vorlagen, Bild-Links mit Sonderzeichen laden wieder
- Abos/Ladevorgänge nur für sichtbare Karten; Editor-Tippen lädt Daten nur bei relevanten Änderungen neu
- Tastaturfokus bleibt beim Neuzeichnen erhalten; Schieber/Abhaken fallen bei abgelehnten Aktionen sauber zurück
- Wetter: Rückfall stündlich → zweimal täglich → täglich; Liste zeigt Verbindungsfehler statt „Alles erledigt“
- Rollo zeigt nur unterstützte Knöpfe; Klima mit Bereichsthermostat, Entprellung und „nicht verfügbar“
- Navigation: aktive Seite robuster erkannt; Balkendiagramm ohne Lücken bei langen Zeiträumen

## 0.3.1
- Neue Karten: Entitäten, Rollo, Personen, Navigation (24 Karten insgesamt)

## 0.3.0
- Review-Runde: Links aus Sensoren nur noch http(s), CSS-URLs sicher gebaut
- Tippen: Scrollen auf dem iPad löst keine Aktion mehr aus, Halten nur wo vorgesehen, Tastaturbedienung und Fokusrahmen
- Aktionen laufen über HAs `hass-action` (Bestätigung, Navigation, alle Aktionsarten wie bei Standardkarten)
- „Nicht verfügbar“/„unbekannt“ wird überall erkannt und gedimmt angezeigt, nicht mehr bedienbar
- Neuzeichnen nur bei geänderten Inhalten, Stil einmalig – deutlich ruhiger auf älteren Geräten
- Verlaufsdaten werden ausgedünnt (Diagramm, Wert); Zeitstempel werden nicht mehr als Zahl gelesen
- Liste live per Abo, Wetter mit Rückfall auf andere Vorhersageart, Kopf zeigt Ganztagstermine nachrangig
- Klima: Soll-Temperatur entprellt und begrenzt; Rollo ohne Positionsfunktion öffnet/schließt
- Theme: deckende Dialoge, vollständige Zustandsfarben auch in „Glas Lite“
- Karten nutzen Kartenhintergrund und Unschärfe aus dem Theme

## 0.2.x
- Designsystem: Quellmodule + Bauskript, 20 Karten, Theme „Glas“/„Glas Lite“, DESIGN.md

## 0.1.x
- Erste zehn Karten
