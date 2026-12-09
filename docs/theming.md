# Theming Pebble Cards

Pebble Cards work with **any** Home Assistant theme. This page lists the variables you can set in your theme to fine-tune them.

The theme sets the usual Home Assistant variables (`primary-color`, `card-background-color`, `ha-card-border-radius`, …) and, on top, the `pebble-*` variables that Pebble Cards read.

Every `pebble-*` variable is optional. Pebble Cards resolve each value in this order: Pebble variable → Home Assistant variable → built-in default. Derived tones, such as surfaces and text on colours, are computed with `color-mix()` from the base colours.

| Variable                                                | Falls back to                                 | Role                                                         |
| ------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------ |
| **Basics**                                              |                                               |                                                              |
| `pebble-font-family`                                    | `primary-font-family`                         | Font                                                         |
| `pebble-text-color`                                     | `primary-text-color`                          | Main text                                                    |
| `pebble-secondary-text-color`                           | `secondary-text-color`                        | Secondary text, labels                                       |
| `pebble-tertiary-text-color`                            | –                                             | Quiet text                                                   |
| `pebble-divider-color`                                  | `divider-color`                               | Dividers                                                     |
| `pebble-fill-color`                                     | –                                             | Surfaces inside cards (sliders, icons)                       |
| **Card**                                                |                                               |                                                              |
| `pebble-card-background`                                | `ha-card-background`, `card-background-color` | Card background, may be translucent                          |
| `pebble-card-background-solid`                          | `card-background-color`                       | Solid background (rings, dots, navigation)                   |
| `pebble-card-backdrop-filter`                           | `ha-card-backdrop-filter`                     | Blur behind the card                                         |
| `pebble-card-shadow`                                    | `ha-card-box-shadow`                          | Shadow                                                       |
| `pebble-card-border-width`                              | `ha-card-border-width`                        | Border width (default `0px`)                                 |
| `pebble-card-border-color`                              | `ha-card-border-color`, `divider-color`       | Border colour                                                |
| `pebble-card-border-radius`                             | `ha-card-border-radius`                       | Card corner radius                                           |
| `pebble-radius-medium` / `-small`                       | –                                             | Inner radii (0.64 × / 0.43 × card radius)                    |
| **Accent**                                              |                                               |                                                              |
| `pebble-accent-color`                                   | `primary-color`                               | Accent (active lights, scenes, buttons)                      |
| `pebble-accent-fill`                                    | –                                             | Filled accent surfaces (sliders, active segments)            |
| `pebble-accent-surface`                                 | –                                             | Pale accent surface (active tiles)                           |
| `pebble-accent-text`                                    | –                                             | Accent as text colour                                        |
| `pebble-on-accent-fill`                                 | –                                             | Text on `pebble-accent-fill`                                 |
| `pebble-on-color`                                       | `text-primary-color`                          | Text and icons on strong colours                             |
| `pebble-tint-amount`                                    | –                                             | Strength of derived surfaces, e.g. `9%`                      |
| **Status**                                              |                                               |                                                              |
| `pebble-success-color`                                  | `success-color`                               | OK, toggle on                                                |
| `pebble-error-color`                                    | `error-color`                                 | Errors, admin mode in the chat                               |
| `pebble-info-color`                                     | `info-color`                                  | Info, rain, lists                                            |
| `pebble-switch-on-color` / `-off-color` / `-knob-color` | –                                             | Toggle switch                                                |
| `pebble-contrast-button` / `pebble-on-contrast-button`  | –                                             | Dark main button and its text                                |
| **Palette**                                             |                                               |                                                              |
| `pebble-color-<name>`                                   | `<name>-color`                                | Base colour for orange, blue, green, red, purple, cyan, grey |
| `pebble-color-<name>-surface`                           | –                                             | Pale surface of that colour                                  |
| `pebble-color-<name>-text`                              | –                                             | Readable text in that colour                                 |
| **Traffic-light zones**                                 |                                               |                                                              |
| `pebble-zone-good` / `-fair` / `-poor`                  | –                                             | Zones in comfort and range cards                             |
| `pebble-zone-amount`                                    | –                                             | Strength of the zones, e.g. `16%`                            |
| **Focus**                                               |                                               |                                                              |
| `pebble-focus-width` / `-color` / `-offset`             | –                                             | Focus ring for keyboard and TV remote (`2px`, accent, `2px`) |

The [Pebble theme](https://github.com/Jannik99/pebble-theme) sets all of them; the comments at the top of its `pebble.yaml` list the same variables.
