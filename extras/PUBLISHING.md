# Publishing checklist (HACS default list)

## Repository settings (set when the repository goes public)

**pebble-cards**

- Description: `Calm, Apple-like cards for Home Assistant dashboards – visual editor, themeable, light and dark`
- Topics: `home-assistant`, `hacs`, `lovelace`, `custom-card`, `dashboard`, `lovelace-card`, `home-assistant-dashboard`
- Issues: on (already on)

**pebble-theme** (prepared locally in `~/Developer/smart-home/pebble-theme`, not yet on GitHub)

- Description: `Pebble – a calm, Apple-like theme for Home Assistant, with a Lite variant for older tablets`
- Topics: `home-assistant`, `hacs`, `theme`, `home-assistant-theme`, `lovelace`

## What HACS checks (hacs/action, category plugin / theme)

| Check                                                              | pebble-cards                           | pebble-theme |
| ------------------------------------------------------------------ | -------------------------------------- | ------------ |
| `hacs.json` with `name` (plugin: `filename` matches the repo name) | ✓ `pebble-cards.js` in `dist/`         | ✓            |
| README (information) with images                                   | ✓ (images in `docs/images/`)           | ✓            |
| Description set                                                    | German now → set the English one above | to do        |
| Topics set                                                         | ✓ (add the extra ones above)           | to do        |
| Issues enabled                                                     | ✓                                      | to do        |
| Not archived                                                       | ✓                                      | ✓            |
| Licence (OSI, detected by GitHub)                                  | ✓ MIT                                  | ✓ MIT        |
| GitHub release                                                     | to do (1.0.0)                          | to do        |
| Repository public                                                  | to do                                  | to do        |
| Brands                                                             | not needed (plugin/theme)              | not needed   |

Only possible once the repository is public: running the workflow without errors on GitHub-hosted HACS checks, the pull request to `hacs/default`, and HACS fetching releases.

While the repositories are private, the workflows (`ci.yml`, `validate.yml`) only run by hand (`workflow_dispatch`), to save Actions minutes. When publishing, enable the commented `push`, `pull_request` and `schedule` triggers. Public repositories have unlimited minutes.

## Road from rc.37 to 1.0.0

Done in the repository (local, not pushed):

- esbuild bundle with minify (593 → 416 KB, 123 KB gzip), ESLint (per file and across all source files), Prettier.
- Smoke tests with vitest and happy-dom: every card renders in English and German, every editor loads; chat card, chat bar and assistant section without Better Assist.
- CI (lint, format, build, `dist/` up to date, tests), release workflow (tag `v*` → draft release with `pebble-cards.js`), Dependabot, CONTRIBUTING, issue and pull request templates.
- Theme moved to its own repository (prepared locally).

Still to do, in this order:

1. **Freeze features.** Only fixes until 1.0.0. New cards and options go to 1.1.
2. **Check on real devices** with the minified bundle: iPad (Companion app), iPhone, Mac Safari, Chrome, a TV browser. Light and dark, English and German, card picker and every editor.
3. **CHANGELOG in English.** The entries up to rc.37 are German. Write the 1.0.0 section in English from `extras/release-notes-1.0.0.md` (the release workflow takes the notes from `CHANGELOG.md`) and keep German history below it, or translate it.
4. **Fresh screenshots** from the demo dashboard (no personal data), including the chat card and a TV view.
5. **History decision** after the privacy review: publish the history as is, or rewrite it before going public.
6. **Go public** (needs Jannik's OK): push, make both repositories public, set description and topics, enable the commented workflow triggers, run CI and HACS validation until green.
7. **1.0.0**: bump `package.json`, build, commit, tag `v1.0.0`, publish the drafted release. Same for `pebble-theme` (tag `v1.0.0`, release without assets).
8. **HACS default**: pull request to `hacs/default` (`plugin`: `Jannik99/pebble-cards`, `theme`: `Jannik99/pebble-theme`), after both repositories have a release and a green HACS action.

## Release 1.0.0

1. Bump `package.json` to `1.0.0`, build, add the CHANGELOG entry (draft notes: `extras/release-notes-1.0.0.md`).
2. Commit, then push the tag `v1.0.0`. The release workflow drafts the GitHub release with `dist/pebble-cards.js` attached; check and publish it.
3. Pull request to `hacs/default`: add `Jannik99/pebble-cards` to the `plugin` file (and later `Jannik99/pebble-theme` to `theme`), in alphabetical order.
