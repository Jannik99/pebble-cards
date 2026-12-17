# Pebble Cards

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories)
![Version](https://img.shields.io/github/v/release/Jannik99/pebble-cards?include_prereleases)

Calm, Apple-like cards for Home Assistant dashboards. Every card is solid, uses the system font and has fixed colour roles: orange for on or attention, blue for water, windows and info, green for done, red for errors. Light and dark mode are built in.

The cards take colours, radius and shadow from **any** Home Assistant theme. You can fine-tune them with your own `--pebble-*` variables. **Every card can be set up in the visual editor**, so you do not need YAML.

<p align="center">
  <img src="https://raw.githubusercontent.com/Jannik99/pebble-cards/main/docs/images/dashboard-light.png" alt="Pebble Cards dashboard in light mode" width="49%">
  <img src="https://raw.githubusercontent.com/Jannik99/pebble-cards/main/docs/images/dashboard-dark.png" alt="Pebble Cards dashboard in dark mode" width="49%">
</p>

## Installation

### HACS (recommended)

1. Open HACS and search for **Pebble Cards**.
2. Select **Download**. HACS adds the dashboard resource for you.

Until Pebble Cards is listed in the HACS default store, add it as a custom repository first: HACS → ⋮ → **Custom repositories**, enter `https://github.com/Jannik99/pebble-cards` and choose the type **Dashboard**.

### Manual

1. Download `dist/pebble-cards.js`. Copy it to `/config/www/pebble-cards/`.
2. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**. Enter
   `/local/pebble-cards/pebble-cards.js?v=1.0.0`. Set the type to **JavaScript module**.
   (The **Resources** menu is only visible when **Advanced mode** is on in your user profile.)
3. Increase `?v=` after each update so that browsers load the new file.

## Usage

Open a dashboard in edit mode. Select **Add card** and search for **Pebble**. Every card has a visual editor. To hide a card in some situations, use the normal **Visibility** tab of the card editor.

The cards adapt to narrow screens:

<p align="center"><img src="https://raw.githubusercontent.com/Jannik99/pebble-cards/main/docs/images/phone-light.png" alt="Pebble Cards on a phone" width="260"></p>

## Cards

All cards use the type `custom:<name>`. The examples show the minimum configuration. The editor shows all other options.

### Structure

| Card                     | What it does                                          | Minimal example                                            |
| ------------------------ | ----------------------------------------------------- | ---------------------------------------------------------- |
| `pebble-header-card`     | Clock, date, greeting, next event and weather         | `weather: weather.home`                                    |
| `pebble-title-card`      | Section or page title, optional link                  | `title: Living room`                                       |
| `pebble-pills-card`      | Row of small status pills                             | `entities: [binary_sensor.door]`                           |
| `pebble-navigation-card` | Bar with page buttons. The active page is highlighted | `items: [{name: Home, icon: mdi:home, path: /lovelace/0}]` |
| `pebble-room-tabs-card`  | Chips to switch between views                         | `rooms: [{name: Office, path: /lovelace/office}]`          |

### Information

| Card                   | What it does                                                                                                                                                                                | Minimal example                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `pebble-notice-card`   | Notice such as "Dishwasher done", with colour, optional progress ring and optional history graph in the background (`graph`, `graph_hours`)                                                 | `title: Dishwasher done`                 |
| `pebble-sky-card`      | Large animated weather for TVs and big screens: sky by weather and time of day, sun/moon arc, hourly curve with rain bars, light and dark mode (`appearance: auto \| sun \| dark \| light`) | `entity: weather.home`                   |
| `pebble-agenda-card`   | Today's events with colour bars and a line for tomorrow                                                                                                                                     | `calendars: [calendar.family]`           |
| `pebble-entities-card` | Rows with icon, name and state                                                                                                                                                              | `entities: [sensor.outdoor_temperature]` |
| `pebble-people-card`   | People with picture, location and an "at home" dot                                                                                                                                          | `entities: [person.alex]`                |
| `pebble-todo-card`     | To-do list that updates live, with an optional "Clear completed"                                                                                                                            | `entity: todo.shopping_list`             |
| `pebble-weather-card`  | Hourly strip with rain bars                                                                                                                                                                 | `entity: weather.home`                   |
| `pebble-news-card`     | Summary and headlines from a sensor                                                                                                                                                         | `entity: sensor.news`                    |
| `pebble-picture-card`  | Image URL, camera or image entity, with caption                                                                                                                                             | `image: /local/garden.jpg`               |

### Numbers and charts

| Card                        | What it does                                                                                                              | Minimal example                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `pebble-value-card`         | Large value with a history strip                                                                                          | `entity: sensor.power`                                              |
| `pebble-chart-card`         | Line or bar chart for up to 4 sensors                                                                                     | `entities: [sensor.temperature]`                                    |
| `pebble-gauge-card`         | Ring gauge with warning and critical thresholds                                                                           | `entity: sensor.battery`                                            |
| `pebble-comfort-card`       | Temperature × humidity field with a comfort zone and a plain-language verdict                                             | `x: {entity: sensor.temperature}`<br>`y: {entity: sensor.humidity}` |
| `pebble-air-card`           | Air quality 0–100 as a softly breathing circle, every value as a traffic-light track with a 24 h range and a CO₂ forecast | `entities: [sensor.co2, sensor.humidity]`                           |
| `pebble-air-window-card`    | Round "window" into the air: CO₂ as haze, particulates as dust, humidity as fog, temperature as light                     | `co2: sensor.co2`                                                   |
| `pebble-room-climate-card`  | One room at a glance: verdict, comfort field, CO₂ with daily history. Can also be a compact tile                          | `co2: sensor.co2`                                                   |
| `pebble-range-history-card` | History across traffic-light zones, with a forecast from the trend                                                        | `entity: sensor.co2`                                                |
| `pebble-pillar-card`        | Vertical traffic-light pillar with value and 24 h range                                                                   | `entity: sensor.co2`                                                |

### Control

| Card                      | What it does                                                                                                                        | Minimal example                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pebble-button-card`      | Large button for scenes, scripts and any action                                                                                     | `name: All off`                             |
| `pebble-light-card`       | Light tile that turns warm orange when on                                                                                           | `entity: light.desk`                        |
| `pebble-room-card`        | Room with light status and active scene. Tap to toggle                                                                              | `name: Living room`                         |
| `pebble-room-light-card`  | Light column for the whole room, with each lamp as a glowing dot                                                                    | `lights: [light.ceiling, light.floor_lamp]` |
| `pebble-scenes-card`      | Segmented control for the scenes of a room                                                                                          | `entities: [scene.relax, scene.bright]`     |
| `pebble-toggles-card`     | List of toggle switches                                                                                                             | `entities: [switch.fan]`                    |
| `pebble-slider-card`      | Slider for lights, covers, volume, fans and numbers                                                                                 | `entity: light.desk`                        |
| `pebble-cover-card`       | Cover, awning or gate: open, stop, close and position                                                                               | `entity: cover.living_room`                 |
| `pebble-climate-card`     | Thermostat with target temperature and mode                                                                                         | `entity: climate.bedroom`                   |
| `pebble-media-card`       | Now playing, with cover art, controls and volume                                                                                    | `entity: media_player.kitchen`              |
| `pebble-alarm-clock-card` | Alarm clock with a weekly plan, next alarm and a "skip tomorrow" button. Needs helpers that follow a naming scheme (see the editor) | `title: Alarm`                              |

### Assistant

| Card               | What it does                                                                                                                                       | Minimal example                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pebble-chat-card` | Full-page chat with any Assist conversation agent. Answers stream in, devices appear as cards, and it supports voice and a hands-free call mode    | `pipeline: ""` (empty = preferred pipeline) |
| `pebble-chat-bar`  | Compact input bar for any dashboard. Shows only the latest question and answer with at most one card, and follow-ups stay in the same conversation | `type: custom:pebble-chat-bar`              |

The chat card only uses the standard Assist API (`assist_pipeline/run`). It works with every conversation agent, for example OpenAI, Ollama or Google. Devices the assistant switched or read appear as cards, histories as charts, and refused actions as hints. Links can be opened, and tables become small cards. The browser stores the conversation. Place the card in a **panel view** for the best result. The microphone needs HTTPS.

```yaml
type: custom:pebble-chat-card
pipeline: "" # Assist pipeline (empty = preferred)
name: Assistant
todo: todo.later # optional "Later" tab with a to-do list
```

The chat bar asks the same Assist pipeline from any dashboard and shows the answer below the bar, in a pop-up or on your chat page. If the agent asks for confirmation or reports its activity, the bar shows both.

<img src="https://raw.githubusercontent.com/Jannik99/pebble-cards/main/docs/images/chat-bar.png" alt="Chat bar with a confirmation" width="360">

### TV

| Card             | What it does                                                                                                                                                                        | Minimal example               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `pebble-tv-card` | Invisible helper for TVs and monitors: remote-control navigation (arrow keys jump between elements, OK activates, Back closes dialogs), night mode, zoom and an animated background | `type: custom:pebble-tv-card` |

Add the card to a view, and that view becomes TV-friendly while it is open. By default it only acts on TV browsers (webOS, Tizen, Android TV); `?tv=1` in the address forces it on, `?tv=0` turns it off. The built-in browser of LG webOS TVs does not pass arrow keys to web pages, so use a small app that opens your dashboard. A template for webOS is in [`extras/webos-app`](extras/webos-app). `node extras/webos-app/pack.mjs --url http://<home-assistant>:8123 --room <view>` packs it with the address built in; the red key opens the app settings, also from inside the dashboard. The **Pebble TV** theme from [pebble-theme](https://github.com/Jannik99/pebble-theme) is made for this.

## Works great with

- **[Pebble theme](https://github.com/Jannik99/pebble-theme).** The matching theme, installable with HACS: light and dark mode, a soft gradient background, a "Lite" variant for older tablets and a "TV" variant for screens seen from a distance.
- **[Better Assist](https://github.com/Jannik99/better-assist).** A conversation agent for Home Assistant. The chat card reads its activity and card data: it shows the cards the assistant picks (values, charts, statistics, forecasts) and its admin mode. In admin mode you approve proposed changes with a diff, undo them for 24 hours and see a log. Better Assist's own chat page in the sidebar can also use `custom:pebble-chat-card` as its chat view (option _Chat view → Own card_). With Better Assist the card sends through its chat interface, so history, questions before acting (_Run_ / _Cancel_), undo, “Remember?” chips and automation drafts work in the card. Without Better Assist the chat card still works with any Assist agent.

## Theming

Pebble Cards do **not** need the Pebble theme. Every design value is resolved in this order:

1. a **Pebble variable** from your theme (`pebble-…`), if set,
2. the matching **Home Assistant variable**,
3. the built-in Pebble default.

So with the default theme or any other theme, the cards use that theme's colours.

| Pebble variable                                                               | Falls back to                                   | Role                                    |
| ----------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| `pebble-text-color`                                                           | `primary-text-color`                            | Main text                               |
| `pebble-secondary-text-color`                                                 | `secondary-text-color`                          | Secondary text                          |
| `pebble-divider-color`                                                        | `divider-color`                                 | Dividers                                |
| `pebble-card-background`                                                      | `ha-card-background`, `card-background-color`   | Card background                         |
| `pebble-card-background-solid`                                                | `card-background-color`                         | Solid background                        |
| `pebble-card-shadow`                                                          | `ha-card-box-shadow`                            | Shadow                                  |
| `pebble-card-border-width` / `-color`                                         | `ha-card-border-width` / `ha-card-border-color` | Border                                  |
| `pebble-card-border-radius`                                                   | `ha-card-border-radius`                         | Corner radius                           |
| `pebble-card-backdrop-filter`                                                 | `ha-card-backdrop-filter`                       | Blur                                    |
| `pebble-accent-color`                                                         | `primary-color`                                 | Accent (active lights, scenes, buttons) |
| `pebble-success-color` / `-error-color` / `-info-color`                       | `success-color` / `error-color` / `info-color`  | Status                                  |
| `pebble-color-orange`, `-blue`, `-green`, `-red`, `-purple`, `-cyan`, `-grey` | `orange-color`, `blue-color`, …                 | Palette                                 |
| `pebble-font-family`                                                          | `primary-font-family`                           | Font                                    |

The cards compute derived tones with `color-mix()`: pale accent surfaces, text on accent, palette surfaces and traffic-light zones. A theme with only `primary-color: "#7B61FF"` already gives matching violet tiles. You can still set every value yourself. The full list is in [docs/theming.md](docs/theming.md).

Example: rounder, green cards in any theme:

```yaml
My theme:
  pebble-accent-color: "#30D158"
  pebble-card-border-radius: 24px
```

`color-mix()` needs iOS/iPadOS 16.2 or newer.

## Languages

The cards and editors follow the language of your Home Assistant user profile. English and German are included.

## Development

The source is in `src/`. `npm ci` and `npm run build` build it into the single file `dist/pebble-cards.js`; `npm test` renders every card and editor. See [CONTRIBUTING.md](CONTRIBUTING.md). Design notes (German): [DESIGN.md](DESIGN.md).

## License

[MIT](LICENSE)
