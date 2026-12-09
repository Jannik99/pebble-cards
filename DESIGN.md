# Pebble Cards · Designsystem

Ruhig, deckend, Apple-artig, mit eigener Note: warmes Orange als einzige Akzentfarbe für „an“.

## Grundsätze

1. **Ruhe vor Vollständigkeit.** Eine Karte zeigt eine Sache. Leere Zustände sind erlaubt („Alles ruhig“).
2. **Farbe hat Bedeutung, nie Deko.** Orange = an / Achtung · Blau = Wasser, Fenster, Info · Grün = fertig / ok · Rot = Fehler / Alarm · Lila, Türkis = Kalender-/Datenreihen · Grau = neutral.
3. **Eine Kartenform.** Radius 28 px (Kacheln), 18 px (Schieber), 26 px (Kapsel/Wetter), weicher Doppelschatten, kein Rand, kein Blur in der Karte (Blur macht das Theme „Pebble“).
4. **Systemschrift.** -apple-system / SF Pro, Gewichte 400/500/600/700. Zahlen mit `tabular-nums`.
5. **Fingerfreundlich.** Bedienflächen ≥ 44 px. Tippen = Hauptaktion, Halten (500 ms) = Details.
6. **Hell und dunkel** über `hass.themes.darkMode` (Attribut `dunkel` am Host).

## Farbtöne (hell / dunkel)

| Rolle  | Vordergrund       | Fläche  | Text auf Fläche |
| ------ | ----------------- | ------- | --------------- |
| orange | #FF9500 / #FF9F0A | #FFF4E5 | #8A3D00         |
| blau   | #1D5BD6 / #0A84FF | #E8F0FE | #1D4FB8         |
| grün   | #34C759 / #30D158 | #E8F8ED | #1F7A3A         |
| rot    | #FF3B30 / #FF453A | #FFECEB | #B3261E         |
| grau   | #8E8E93           | #F2F2F5 | #4A4A4F         |

Die Tabelle zeigt die Pebble-Vorgaben (Theme „Pebble“). Andere Themes können jede Farbe ändern.

**Zwei Ebenen von Variablen:**

- **Theme-Schnittstelle `--pebble-…`** (englisch): Nur Themes setzen sie. Die Karten lesen sie, schreiben sie aber nie.
  Vollständige Liste mit HA-Entsprechungen: [docs/theming.md](docs/theming.md) und der Kopf von `themes/pebble.yaml` im Repo [pebble-theme](https://github.com/Jannik99/pebble-theme).
- **Interne Tokens `--pb-…`**: Jede Karte rechnet sie auf `:host` aus (`TOKENS` und `TOKEN_CSS` in `src/00-kern.js`).
  Reihenfolge: `--pebble-…` → HA-Variable → Vorgabe hell/dunkel. Karten-CSS nutzt nur diese.

Interne Tokens: `--pb-text`, `--pb-text2`, `--pb-text3`, `--pb-linie`, `--pb-flaeche`, `--pb-karte`, `--pb-karte-voll`, `--pb-schatten`, `--pb-radius` (28), `--pb-r-m` (18), `--pb-r-s` (12),
`--pb-akzent` (Symbole), `--pb-akzent-fuell` (gefüllte Knöpfe), `--pb-akzent-flaeche` (aktive Kacheln), `--pb-akzent-text` (Text/Links, kontraststark), `--pb-akzent-auf` (Text auf Füllung),
`--pb-auf-farbe` (Weiß auf kräftigen Farben), `--pb-gruen`, `--pb-rot`, `--pb-blau`, `--pb-schalter-an/-aus/-knopf`, `--pb-dunkelknopf(-text)`,
Palette `--pb-c-<farbe>`, `--pb-c-<farbe>-flaeche`, `--pb-c-<farbe>-text` (orange, blau, gruen, rot, lila, tuerkis, grau), Ampel `--pb-zone-gut/-mittel/-schlecht`.

In JavaScript liefern `fg(f)`, `bg(f)`, `tx(f)` und `ZONEN` passende `var(--pb-…)`-Werte. SVG-Farbattribute mit `var()` schreibt `_zeichne()`
automatisch in `style` um. Für Canvas löst `this._cssWert("text")` eine Variable auf. Keine festen Hex-Farben in Karten, außer bei Bildüberlagerungen und neutralen Schatten.

## Typografie

| Stufe   | Größe / Gewicht | Einsatz                                 |
| ------- | --------------- | --------------------------------------- |
| Anzeige | 72 / 600        | Uhrzeit im Kopf                         |
| Titel 1 | 36 / 700        | Gruß                                    |
| Titel 2 | 28 / 700        | Seitentitel (`pebble-title-card`, groß) |
| Zahl    | 34 / 600        | Kennzahl (`pebble-value-card`)          |
| Text    | 15–16 / 600     | Kartentitel                             |
| Fußnote | 12–13 / 400–600 | Untertitel, Abschnittstitel (grau)      |

## Bausteine (`BEDIEN_CSS` in `src/00-kern.js`)

`.karte` · `.schalter` (Kippschalter) · `.schieber` (+ `.senkrecht`) · `.kapsel` · `.titel` · `.nv` (nicht verfügbar) · `.tippbar`.

Hilfsfunktionen:

- `aktion()` – führt tap/hold_action über HAs eigenes `hass-action` aus (Bestätigung, Navigation, Dienste, Assist wie bei Standardkarten)
- `tippen()` – Tippen/Halten mit Scroll-Erkennung, Tastatur (Enter/Leertaste), Rolle `button`, Fokusrahmen
- `istVerfuegbar()`, `alsZahl()`, `zustandText()` – Zustände robust lesen (unavailable/unknown, Zeitstempel ≠ Zahl, Übersetzung)
- `sichereUrl()`, `cssUrl()`, `esc()` – alles, was aus Entitäten kommt, ist unvertrauenswürdig
- `Vorlagen` (`{{ }}`), `verlauf()` (Historie, auf ~150 Punkte ausgedünnt), `minMax()`, `glattePfad()`, `schieberBinden()` (Zeiger + Pfeiltasten)

## Technik

- Karten zeichnen nur neu, wenn sich ihr HTML wirklich ändert; der Stil wird einmal gesetzt (wichtig fürs iPad 6).
- Abos (Vorlagen, Wetter, To-do) werden beim Ausblenden beendet und bei Konfigurationsänderung neu gestartet.
- Die gebaute Datei ist in eine Funktion gekapselt (keine globalen Namen).

## Eine neue Karte bauen

1. Datei in `src/` (z. B. `src/40-meine.js`), Klasse `extends PebbleKarte`.
2. Pflicht: `static getConfigForm()` (grafischer Editor), `static getStubConfig()`, `_html()`, optional `_css()`, `_binde()`, `_entitaeten()` (für effizientes Neuzeichnen), `getGridOptions()`.
3. Jede Option muss im Editor erreichbar sein, keine reinen YAML-Optionen. Für Listen mit mehreren Feldern pro Eintrag nimmt man den `object`-Selector mit `multiple` und `fields`. Fertige Bausteine in `00-kern.js`: `objektListe(fields, label_field, description_field)`, `NAMEN_LISTE` (Lampe + Kurzname) und `GRENZ_LISTE` (Messwert + Grün ab/bis + Gelb ±). Zusatzangaben zu Entitäten stehen in einer eigenen Liste neben dem normalen Entitäten-Picker (z. B. `lights` + `names`, `entities` + `limits`). `mitZusatz()` und `lampenName()` führen beides zusammen.
4. Nur Bausteine, Tokens und Farbrollen von oben verwenden, keine eigenen Farben. Klickbares immer mit `tippen()` binden, Daten aus Entitäten immer mit `esc()`.
5. In `src/90-registrierung.js` eintragen (englischer Typ `pebble-…-card`, deutscher Name „Pebble: …“), `npm run build` (bzw. `node build.mjs`), Version in `package.json` erhöhen.
