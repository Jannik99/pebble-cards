# Contributing to Pebble Cards

Thanks for helping! Bug reports, ideas and pull requests are welcome.

## Reporting a bug

Open an issue with the **Bug report** form. Please include:

- the Pebble Cards version (shown in the browser console as `PEBBLE CARDS x.y.z`) and your Home Assistant version,
- the card's YAML (remove anything private: names, addresses, entity IDs you don't want to share),
- the browser or app and device, and what you expected to happen.

## Development

Requirements: Node.js 22 or newer.

```bash
npm ci
npm run build       # dist/pebble-cards.js (minified)
npm run build:dev   # readable bundle for debugging
npm test            # smoke tests: every card renders, every editor loads
npm run lint        # ESLint, including a check across all source files
npm run format      # Prettier
```

`npm run check` runs everything the CI runs.

### How the code is organised

- `src/` holds the cards. The files are joined in file name order into one scope (see `build.mjs`), so a card can use helpers from `00-kern.js` and `10-karten-basis.js` without imports.
- A new card extends `PebbleKarte` (or a sibling base class), defines its texts with `texte({...})` in English and German, and is registered in `src/90-registrierung.js`.
- Every card needs a visual editor (`getConfigForm` or `getConfigElement`) and a `getStubConfig`, so it can be added from the card picker without YAML.
- Colours, radii and fonts come from CSS variables (`--pebble-*` with Home Assistant fallbacks). The cards must work with any theme.
- `dist/pebble-cards.js` is committed: HACS installs it from the release. Run `npm run build` before you commit.

### Pull requests

- One topic per pull request, with a short description and screenshots for visual changes (light and dark).
- Add a line to `CHANGELOG.md` under the next version.
- `npm run check` must pass.
- No personal data in screenshots, examples or tests.

## Releases

Maintainers bump `package.json`, add the `CHANGELOG.md` section, build, commit and push a tag `vX.Y.Z`. The release workflow drafts a GitHub release with `pebble-cards.js` attached.
