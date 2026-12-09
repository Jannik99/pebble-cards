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

| Check                                                              | pebble-cards                   | pebble-theme |
| ------------------------------------------------------------------ | ------------------------------ | ------------ |
| `hacs.json` with `name` (plugin: `filename` matches the repo name) | ✓ `pebble-cards.js` in `dist/` | ✓            |
| README (information) with images                                   | ✓ (images in `docs/images/`)   | ✓            |
| Description set                                                    | ✓                              | ✓            |
| Topics set                                                         | ✓                              | ✓            |
| Issues enabled                                                     | ✓                              | ✓            |
| Not archived                                                       | ✓                              | ✓            |
| Licence (OSI, detected by GitHub)                                  | ✓ MIT                          | ✓ MIT        |
| GitHub release                                                     | to do (1.0.0)                  | to do        |
| Repository public                                                  | to do                          | to do        |
| Brands                                                             | not needed (plugin/theme)      | not needed   |

Only possible once the repository is public: running the workflow without errors on GitHub-hosted HACS checks, the pull request to `hacs/default`, and HACS fetching releases.

While a repository is private, the jobs in `ci.yml` and `validate.yml` skip themselves unless started by hand (`workflow_dispatch`), to save Actions minutes. Public repositories have unlimited minutes.

## Status

Everything in the repository is ready for 1.0.0 (CI green, version 1.0.0, English CHANGELOG, theme in its own repository). The CI and HACS jobs skip themselves while a repository is private and run on every push once it is public. What is left needs the owner:

1. Make `pebble-cards` and `pebble-theme` public.
2. Run the workflows, check that CI and the HACS validation are green.
3. Tag `v1.0.0` in both repositories and publish the releases (the release workflow of `pebble-cards` drafts its release with `pebble-cards.js` attached).
4. Pull request to `hacs/default`.

The exact steps are in the hand-over checklist.
