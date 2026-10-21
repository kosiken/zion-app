# Zion design language

Zion uses a warm, quiet dark theme. Pine backgrounds give content room to breathe; champagne sand calls attention to one primary action at a time. Fraunces carries devotional and section headings, while Space Grotesk keeps controls and body copy clear.

## Source of truth

`apps/mobile/global.css` defines Tailwind v4 tokens for Uniwind. Import it once in `apps/mobile/app/_layout.tsx`; `apps/mobile/metro.config.js` passes it to Uniwind. New static UI styles belong in `className`. Use inline `style` for runtime values, React Navigation options, gradient stops, or third-party components that do not forward `className`.

`apps/mobile/src/theme.ts` still supports screens written with `StyleSheet`. When changing a brand value, update both files until those screens have moved to Uniwind.

## Color roles

| Role | Class | Value | Use |
| --- | --- | --- | --- |
| App background | `bg-background` | `#0E1A14` | Root screens |
| Surface | `bg-surface` | `#1B2C22` | Cards and panels |
| Raised surface | `bg-surface-raised` | `#223429` | Featured cards |
| Primary text | `text-primary` | `#F5EFE2` | Titles and important copy |
| Secondary text | `text-secondary` | `#A9B8AE` | Explanatory copy |
| Muted text | `text-muted` | `#6E8076` | Metadata |
| Accent | `bg-accent`, `text-accent` | `#E9CE9F` | Primary button and highlights |
| Border | `border-border` | `#344239` | Card outlines |
| Positive | `text-success` | `#8FC9A0` | Completion states |
| Error | `text-danger` | `#E08A7A` | Errors only |

Use the accent sparingly so the primary action remains easy to find. Status colors should carry text or icon cues too.

## Typography, spacing, and shape

- `font-display`: Fraunces semibold for page titles and card headlines. `font-display-italic` is for scripture or reflective quotations.
- `font-body`: Space Grotesk regular for reading. `font-body-medium` labels actions; `font-body-bold` is for short numbers and emphasis.
- Use the named spacing scale below for padding, margins, and gaps. Keep page gutters at `4xl` (20 px).
- `rounded-card` is 20 px, `rounded-control` is 16 px, and `rounded-pill` is for chips and buttons.
- Body text should usually be at least 14–15 px with comfortable line height. Eyebrows are 11 px uppercase with letter spacing.

| Token | xxs | xs | sm | md | lg | xl | 2xl | 3xl | 4xl | 5xl | 6xl | 7xl | 8xl | 9xl | 10xl | 11xl | 12xl |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| px | 2 | 4 | 6 | 8 | 10 | 12 | 14 | 16 | 20 | 24 | 32 | 36 | 40 | 48 | 64 | 72 | 80 |

There are 17 values in the scale, so the two sizes beyond `10xl` are named `11xl` and `12xl`. Use them as `p-xxs`, `gap-md`, `mt-4xl`, `px-12xl`, and similar Tailwind utilities. `apps/mobile/src/theme.ts` exports the same values as `spacingScale` for styles that still require JavaScript numbers.

## Component patterns

Use `Card`, `Button`, `Pill`, `Eyebrow`, `H1`, `H2`, and `Body` from `apps/mobile/src/components/ui.tsx` before creating a new variant. They accept a `className` for Tailwind adjustments; existing `style` props remain available for dynamic or unmigrated layouts. `Card` has a raised variant, and `Button` has gold, green, and ghost variants.

```jsx
<Card className="mb-4xl">
  <Eyebrow>Dear Christlike</Eyebrow>
  <H2 className="mt-md">Today's word</H2>
  <Body dim className="mt-md">A short introduction.</Body>
  <Button title="Read now" onPress={openDevotional} className="mt-3xl" />
</Card>
```

For new screens, use `bg-background` at the root and keep the content within `px-4xl`. The Play tab is a complete example using Uniwind classes; older screens continue to render with their existing `StyleSheet` values during migration.

## Tooling

Uniwind uses Tailwind CSS v4 and a Metro wrapper; it needs no Babel plugin or `tailwind.config.js`. From `apps/mobile/`, after changing `global.css` or `metro.config.js`, restart Expo with `npx expo start --clear`. Validate a styling change with `npx expo export --platform ios`, `--platform android`, and `--platform web` when it affects all targets.
