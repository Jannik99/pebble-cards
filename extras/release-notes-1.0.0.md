# Pebble Cards 1.0.0

First stable release. Formerly "Glas cards" (≤ 0.12).

## Highlights

- **35 cards** for structure, information, numbers and charts, control, and an assistant chat with a compact chat bar.
- **Visual editor for every card.** No YAML needed.
- **Works with any theme.** Every value falls back from `--pebble-*` to the matching Home Assistant variable. Derived tones are computed with `color-mix()`.
- **English and German**, following the language of your user profile.
- **Chat card** for any Assist conversation agent: streamed answers, devices as cards, voice and call mode. With [Better Assist](https://github.com/Jannik99/better-assist) it also shows the cards the assistant picks, an admin mode with approvals, diffs and undo, and a log.
- **Pebble theme** (light/dark, Lite variant for older tablets, TV variant) now lives in its own repository: [pebble-theme](https://github.com/Jannik99/pebble-theme), installable with HACS.

## Upgrading

- The old `custom:glas-*-card` types keep working as aliases.
- Remove the old resource `/local/glas-karten/glas-karten.js` if you used it.
- When installed with HACS, the resource is added for you.

See [CHANGELOG.md](CHANGELOG.md) for all changes.
