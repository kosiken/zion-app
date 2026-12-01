# Zion TCOG — Design Language

This document is the human-readable guide to the app's visual system. The
**machine source of truth is [`global.css`](./global.css)** — a Tailwind CSS
v4 `@theme` block consumed by Uniwind. [`src/theme.js`](./src/theme.js) mirrors
the same values as plain JS constants, for the screens still written in
`StyleSheet` and for any place that needs a runtime number (gradients, icon
sizes, shadow objects).

When you change a color, radius, font, or spacing value, change it in **both**
`global.css` and `src/theme.js` so the className world and the StyleSheet world
stay in agreement.

---

## How styling works here

- **Uniwind** binds a `className` prop onto every React Native component, the
  same way NativeWind does. Classes resolve against the tokens in `global.css`.
- **Tailwind CSS v4** is configured entirely in CSS — there is no
  `tailwind.config.js`. Tokens live in the `@theme { … }` block; custom
  utilities (the font helpers) use `@utility`.
- The stylesheet is imported **once**, as the first line of
  [`app/_layout.jsx`](./app/_layout.jsx) (`import "../global.css";`). Metro
  wires this up through [`metro.config.js`](./metro.config.js) via
  `withUniwindConfig`.
- Use `className` for everything static. Keep the **`style` prop for runtime
  values** — anything computed in JS (press-state transforms, gradient colors,
  shadow objects, dynamic dimensions). Every shared component forwards `style`,
  so `className` and `style` compose freely.
- `cn()` ([`src/lib/cn.js`](./src/lib/cn.js)) merges class strings with
  `clsx` + `tailwind-merge`, so a caller's `className` can override a
  component's defaults (last class wins).

---

## Color roles

Brand palette (raw) and semantic tokens both exist. Prefer the **semantic**
token in UI code; reach for a raw brand color only when no semantic role fits.

| Role token            | Value       | Used for                                  |
| --------------------- | ----------- | ----------------------------------------- |
| `background`          | `#0E1A14`   | App background (deepest pine)             |
| `surface`             | `#1B2C22`   | Card surface                              |
| `surface-raised`      | `#223429`   | Elevated card (with shadow)               |
| `primary`            | `#F5EFE2`   | Primary text (warm cream)                 |
| `secondary`           | `#A9B8AE`   | Secondary / muted text (sage)             |
| `muted`               | `#6E8076`   | Dim text                                  |
| `accent`              | `#E9CE9F`   | Champagne accent — CTAs, eyebrows, icons  |
| `border`              | `#344239`   | Default hairline border                   |
| `border-accent`       | `#665F46`   | Accent-tinted border                      |

Raw brand colors also available as classes: `pine`, `pine-2`, `card`,
`card-raised`, `forest`, `forest-soft`, `sand`, `sand-deep`, `cream`, `sage`,
`sage-dim`, `danger`, `success`. Example: `bg-forest`, `text-cream`,
`text-sand`.

---

## Typography

Two families, loaded in `_layout.jsx` via `@expo-google-fonts`. Use the font
utility classes (defined with `@utility` in `global.css`); never hardcode the
raw Expo font name in a component.

| Class                 | Font                              | Used for                    |
| --------------------- | --------------------------------- | --------------------------- |
| `font-display`        | Fraunces 600 SemiBold             | Headings (H1, H2, titles)   |
| `font-display-italic` | Fraunces 500 Medium Italic        | Scripture / editorial quotes |
| `font-body`           | Space Grotesk 400 Regular         | Body copy                   |
| `font-body-medium`    | Space Grotesk 500 Medium          | Buttons, labels, eyebrows   |
| `font-body-bold`      | Space Grotesk 700 Bold            | Emphasis                    |

Shared type components (`H1`, `H2`, `Eyebrow`, `Body`) in
[`src/components/ui.js`](./src/components/ui.js) already apply the right family,
size, and color; use them instead of styling raw `<Text>` where possible.

---

## Radii

| Class            | Value   | Used for                 |
| ---------------- | ------- | ------------------------ |
| `rounded-card`   | `20px`  | Cards, panels            |
| `rounded-control`| `16px`  | Inputs, smaller controls |
| `rounded-pill`   | `100px` | Buttons, chips, pills    |

---

## Named spacing scale

A single named scale drives every margin, padding, and gap. It is defined as
`--spacing-<token>` in `global.css` and exported as `spacingScale` from
`src/theme.js` (same values). Use the **class form** in Uniwind screens
(`p-4xl`, `gap-md`, `mt-xxs`); use the numeric `spacingScale.<token>` only when
a StyleSheet-based screen needs the raw number.

| Token  | px  | Token  | px  | Token   | px  |
| ------ | --- | ------ | --- | ------- | --- |
| `xxs`  | 2   | `2xl`  | 14  | `7xl`   | 36  |
| `xs`   | 4   | `3xl`  | 16  | `8xl`   | 40  |
| `sm`   | 6   | `4xl`  | 20  | `9xl`   | 48  |
| `md`   | 8   | `5xl`  | 24  | `10xl`  | 64  |
| `lg`   | 10  | `6xl`  | 32  | `11xl`  | 72  |
| `xl`   | 12  |        |     | `12xl`  | 80  |

The token applies to any spacing utility: `p-*`, `px-*`, `py-*`, `m-*`,
`mt-*`, `mb-*`, `ml-*`, `mr-*`, `gap-*`, and so on. Example from the Play tab:
`className="flex-row gap-lg mt-[18px]"`, card `className="mb-3xl"`, screen
padding `p-4xl`.

---

## Shared components

[`src/components/ui.js`](./src/components/ui.js) is the component layer, fully
migrated to `className`. Each preserves its original props, interactions, and
`style` passthrough:

- **`Screen`** — page wrapper. `scroll` (default true), `edges`, `style`,
  `className`. Applies `bg-background` + `p-4xl pb-9xl` content padding.
- **`Card`** — `onPress` (adds haptic `selectionAsync` + press opacity/scale),
  `elevated` (uses `surface-raised` + `shadow.card`), `style`, `className`.
- **`Button`** — `variant` of `gold` (accent fill, pine text) / `green`
  (forest fill) / `ghost` (outline); `icon`, `disabled` (opacity 50), haptic
  `impactAsync(Light)`, pressed scale 0.98. `rounded-pill`.
- **`Eyebrow` / `H1` / `H2` / `Body`** — typography. `Body` takes `dim` for
  secondary color.
- **`SectionHeader`** — `eyebrow` / `title` / `right`.
- **`Pill`** — `tone` of `sand` (default) / `sage`.
- **`GradientHeader`** — gradient banner; gradient colors stay in `style`
  because they are runtime values.

[`app/(tabs)/play.jsx`](./app/(tabs)/play.jsx) is the complete migrated example
screen: hero gradient, stat chips, the live trivia card, the coming-soon card,
and the scripture card — all styled with `className` and the named spacing
scale. Other screens remain on `StyleSheet` for now and read their values from
`src/theme.js`; they can be migrated screen-by-screen using Play as the pattern.

---

## className vs. runtime style — rule of thumb

- **className**: static layout, color, type, radius, spacing — anything known
  at author time.
- **style**: values computed at runtime — press-state transforms, gradient
  color arrays, `shadow.*` objects, dynamic sizes. Shared components forward
  `style`, and it layers on top of `className`.
