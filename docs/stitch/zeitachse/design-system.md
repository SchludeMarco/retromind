---
name: "RetroMind"
description: "Dark retro-futuristic design system for RetroMind, a calm, editorial time-travel app exploring past predictions, present events, and future timelines."
---

## Overview

RetroMind ("Zurück, Jetzt, Vorwärts") is a calm, retro-futuristic iOS time-travel companion designed for reading, reflecting, and forecasting without visual noise. Unlike loud neon-cyberpunk interfaces, RetroMind pairs deep midnight-indigo surfaces with restrained phosphor-inspired accents—warm amber for the past, cool cyan for the future, and soft violet for speculative possibilities.

The visual language relies on crisp 1px borders, tabular monospaced timestamps, and generous breathing room. There are no gradients, no drop shadows, and no decorative emojis. Every icon is a clean outline glyph. All interface copy is written in clear, understated German.

## Colors

The palette is anchored in a dark midnight canvas (`#0E0F1A`) and elevated card surfaces (`#181A2B`) separated by hairline borders (`#2A2D45`). Semantic time hues encode temporal direction:

- **Past (`past` / `#FFB347`):** Warm amber representing recorded history, old predictions, and archived time capsules.
- **Future (`future` / `#5EE6D0`):** Cool cyan representing confirmed milestones, emerging trends, and primary forward-looking actions.
- **Speculative (`speculative` / `#B79CFF`):** Soft violet reserved strictly for "Was wäre wenn" scenarios and speculative borders.
- **Verdict Miss (`verdict-miss` / `#FF8794`):** Muted rose for predictions marked "Daneben".

```yaml
colors:
  background: "#0E0F1A"
  on-background: "#F2F0EA"
  surface: "#181A2B"
  on-surface: "#F2F0EA"
  surface-elevated: "#202338"
  on-surface-elevated: "#F2F0EA"
  outline: "#2A2D45"
  muted: "#A3A6BF"
  primary: "#5EE6D0"
  on-primary: "#00201B"
  primary-container: "#122C2D"
  on-primary-container: "#B5FFF0"
  past: "#FFB347"
  on-past: "#2A1800"
  past-container: "#2B2118"
  on-past-container: "#FFDDB6"
  future: "#5EE6D0"
  on-future: "#00201B"
  future-container: "#122C2D"
  on-future-container: "#B5FFF0"
  speculative: "#B79CFF"
  on-speculative: "#22005D"
  speculative-container: "#221E3B"
  on-speculative-container: "#E9DDFF"
  verdict-miss: "#FF8794"
  on-verdict-miss: "#40000F"
  verdict-miss-container: "#2F1924"
  on-verdict-miss-container: "#FFDADB"
```

## Typography

RetroMind uses a three-font editorial-technical pairing: **Space Grotesk** for geometric, characterful headings; **Inter** for calm, legible body copy and controls; and **JetBrains Mono** with tabular numerals for all years, dates, countdowns, and score counters.

```yaml
typography:
  display-md:
    fontFamily: "Space Grotesk"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 15px
    letterSpacing: 0.2px
```

## Layout & Spacing

Designed for a 390px iOS mobile viewport with a fixed 16px horizontal page margin and an 8px spacing rhythm. Content stacks vertically with 16px–24px section gaps and clears a persistent 4-tab bottom navigation bar (`Damals`, `Jetzt`, `Zukunft`, `Zeitkapsel`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

RetroMind uses **flat tonal layering and crisp 1px borders** instead of drop shadows, blurs, or gradients. Cards (`#181A2B`) sit cleanly above the `#0E0F1A` canvas, framed by `#2A2D45` borders. On the "Was kommt" screen, border stroke style communicates certainty directly: solid `#2A2D45` for confirmed events, dashed `#5EE6D0` for emerging trends, and dotted `#B79CFF` for speculative scenarios.

## Shapes

Corners are controlled and architectural—soft enough for iOS touch targets without feeling bubbly. Cards use `14px` (`md`), interactive buttons and inputs use `10px` (`DEFAULT`), and status chips or time pills use `full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 14px
  lg: 18px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, quiet, and immediate. Tab switches, segmented controls, and prediction reveals transition opacity and color in 150ms without bouncy springs or pulsing decorative animations.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, curious, and editorial—like a well-edited science and culture almanac. No hype, no exclamation marks in navigation, no sci-fi clichés.
- **Language:** 100% German UI copy, using natural phrasing ("Gerade passiert", "Zeichnet sich ab", "Was wäre wenn", "Kapsel verschließen").
- **Numbers & Dates:** Years (`1985`, `1993`, `2050`), relative times (`vor 2 T`, `noch 312 T`), and scores (`1/3 aufgelöst`) always render in `JetBrains Mono` with `tabular-nums`.
- **Icons & Surfaces:** Strictly Material Symbols Outlined (`FILL 0`), zero emojis, zero gradients.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
