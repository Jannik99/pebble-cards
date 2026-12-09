# Changelog

All notable changes to Pebble Cards. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## 1.0.0

First public release.

### Cards

- **37 cards** in the card picker: structure (header, title, pills, navigation), information (notices, agenda, entities, people, to-do, weather, sky, news, picture), numbers and charts (value, chart, gauge, comfort zone, range history, pillar, air quality, room climate, room tabs, air window), control (button, light, room, room light, scenes, toggles, slider, cover, climate, media, alarm clock), assistant (chat, chat bar) and TV mode.
- **Visual editor for every card**, and a sensible default when you add a card from the picker. No YAML needed.
- **Works with any theme.** Every value falls back from `--pebble-*` to the matching Home Assistant variable and a built-in default. Derived tones are computed with `color-mix()`. See [docs/theming.md](docs/theming.md).
- **Light and dark mode**, **English and German** (following your user profile), and layouts for narrow screens.
- **Chat card and chat bar** for any Assist conversation agent: streamed answers, devices as cards, histories as charts, voice and a hands-free call mode. With [Better Assist](https://github.com/Jannik99/better-assist) also: the cards the assistant picks, questions before acting, proposals with approve and undo, a shared history per user and a "thorough" mode.
- **TV mode** (`pebble-tv-card`): remote-control navigation, night mode, zoom and an animated background for TVs; a webOS app template is in `extras/webos-app`.

### Removed

- The experimental script backend of the chat card (`script:` option). The chat card always talks to an Assist pipeline; an old `script:` entry is ignored.

### Security

- Text from the assistant is escaped before it is shown. Links are only allowed for `http(s)` and internal paths; image Markdown is shown as its alt text and never loaded.

### Theme

- The **Pebble** theme (Pebble, Pebble Lite for older tablets, Pebble TV) lives in its own repository: [pebble-theme](https://github.com/Jannik99/pebble-theme), installable with HACS as a theme.

### Development

- Bundled and minified with esbuild (about 420 KB, 125 KB gzipped), linted with ESLint, formatted with Prettier.
- Smoke tests with vitest and happy-dom: every card renders and every editor loads, in English and German; the chat card also without Better Assist.
- CI, a release workflow that attaches `pebble-cards.js` to the GitHub release, and Dependabot.
