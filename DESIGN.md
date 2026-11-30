---
name: Anki Miner
description: A classic, clean, cake-inspired workspace for mining English sentences into Anki.
colors:
  bg: '#faf7f2'
  panel: '#ffffff'
  line: '#e8dfd6'
  ink: '#2e2725'
  ink-muted: '#6f6360'
  accent: '#a8546a'
  accent-hover: '#924759'
  accent-wash: 'rgba(168, 84, 106, 0.08)'
  accent-ring: 'rgba(168, 84, 106, 0.22)'
  frosting: '#f3cdd5'
  rose-mid: '#cf8fa0'
  danger: '#b3261e'
typography:
  display:
    fontFamily: 'Playfair Display, Georgia, serif'
    fontSize: '26px'
    fontWeight: 500
    lineHeight: 1.25
  heading:
    fontFamily: 'Playfair Display, Georgia, serif'
    fontSize: '20px'
    fontWeight: 500
    lineHeight: 1.25
  stat:
    fontFamily: 'Playfair Display, Georgia, serif'
    fontSize: '30px'
    fontWeight: 500
    lineHeight: 1.2
  body:
    fontFamily: 'Source Sans 3, system-ui, sans-serif'
    fontSize: '15px'
    fontWeight: 400
    lineHeight: 1.5
  input:
    fontFamily: 'Source Sans 3, system-ui, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: 'Source Sans 3, system-ui, sans-serif'
    fontSize: '15px'
    fontWeight: 600
  small:
    fontFamily: 'Source Sans 3, system-ui, sans-serif'
    fontSize: '13px'
    fontWeight: 400
    lineHeight: 1.5
rounded:
  key: '4px'
  default: '10px'
  full: '999px'
spacing:
  xs: '8px'
  sm: '12px'
  md: '16px'
  lg: '20px'
  xl: '22px'
  2xl: '28px'
components:
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.panel}'
    rounded: '{rounded.default}'
    padding: '11px 20px'
    typography: '{typography.button}'
  button-primary-hover:
    backgroundColor: '{colors.accent-hover}'
    textColor: '{colors.panel}'
  button-ghost:
    backgroundColor: 'transparent'
    textColor: '{colors.accent}'
    rounded: '{rounded.default}'
    padding: '11px 20px'
    typography: '{typography.button}'
  input-field:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.default}'
    padding: '10px 14px'
    typography: '{typography.input}'
  card-panel:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.default}'
    padding: '22px'
  chip:
    backgroundColor: 'transparent'
    textColor: '{colors.ink-muted}'
    rounded: '{rounded.full}'
    padding: '2px 10px'
  toast:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.default}'
    padding: '12px 16px'
---

# Design System: Anki Miner

## Overview

**Creative North Star: "Vanilla & Rose"**

A classic patisserie reduced to its essentials: an ivory page, white panels, one muted rose accent and a single stripe of pastel frosting across the top. The cake flavor comes from color and a fine serif, not from decoration.

**Key Characteristics:**
- Ivory ground, white panels, thin warm borders, no panel shadows.
- Playfair Display for headings and numbers; Source Sans 3 for everything else.
- One accent, used for action and active state.
- Generous white space; fine dividers instead of nested boxes.

## Colors

- **Ivory** (`#faf7f2`): page background, read-only fields, deck bar track.
- **White** (`#ffffff`): topbar, panels, fields, toasts, text on the accent.
- **Warm Line** (`#e8dfd6`): every border and divider.
- **Cocoa Ink** (`#2e2725`): primary text and counts.
- **Muted Cocoa** (`#6f6360`): labels, helper text, placeholders, notes.
- **Rose** (`#a8546a`): primary button, ghost button text and border, links, focus, active stage, "found in deck" status. Hover is `#924759`; `rgba(168, 84, 106, 0.08)` is the ghost hover wash and `rgba(168, 84, 106, 0.22)` the focus ring.
- **Frosting** (`#f3cdd5`): top stripe, cached chip, text selection, "new" deck segment.
- **Mid Rose** (`#cf8fa0`): "in progress" deck segment only.
- **Danger** (`#b3261e`): errors, the disconnected status and an over-limit character count.

**Named rules.** Never put Muted Cocoa text on Frosting (below 4.5:1); use Cocoa Ink. An error is never signalled by color alone: the text says what failed.

## Typography

Both faces are self-hosted in `public/fonts/`; there are no external font requests. Source Sans 3 ships latin, latin-ext and Greek (regular weight) subsets so IPA pronunciation renders in one face.

- **Display** (Playfair 500, 26px): product name and the word field.
- **Heading** (Playfair 500, 20px, sentence case): panel titles.
- **Stat** (Playfair 500, 30px, tabular lining figures): deck counts.
- **Body** (Source Sans 400, 15px); inputs are 16px.
- **Emphasis** (Source Sans 600): labels, buttons, active states.
- **Small** (13px): labels, helpers, notes. Badges and key hints are 12px.

No uppercase labels and no italics (no italic face is shipped).

## Layout

Centered, max-width 1400px. The topbar is sticky and full-bleed. The deck panel spans both columns; below it the form takes 52fr and the preview 48fr with a 20px gap. Outer padding is 24px 28px.

- **940px:** single column, padding 18px 16px.
- **640px:** voice and deck stack; action buttons take the full width.
- **560px:** panels pad 18px 16px; deck counts become a 2x2 grid.

## Elevation & Depth

Flat. Panels are separated by borders. The only shadow belongs to toasts (`0 12px 28px -16px rgba(46, 39, 37, 0.45)`), because they float over content.

## Shapes

10px radius for panels, fields, buttons and blocks. Full pill for chips, badges and the deck bar. 4px for keyboard hints. Circles for status and legend dots.

## Components

- **Topbar:** white, 5px Frosting top stripe, 1px line below.
- **Status:** muted text; a 7px Rose dot when OK, Danger dot and text when failing, no dot when neutral.
- **Deck counts:** four columns split by fine dividers, legend dots matching the bar segments.
- **Buttons:** 46px minimum height. Primary is filled Rose; ghost is outlined Rose. Disabled is 55% opacity.
- **Fields:** white with a warm border; focus adds a Rose border and ring.
- **Progress:** divided rows; the active stage pulses in Rose.
- **History:** divided rows with an outlined `Deshacer` button.
- **Toasts:** white with a 3px left border: Rose (success), Muted Cocoa (warning), Danger (error).
- **Native controls:** select and audio stay native.

## Do's and Don'ts

### Do:
- **Do** keep one accent and plenty of white space.
- **Do** keep text contrast at 4.5:1 or better and focus visible.
- **Do** keep elements with `hidden` hidden, whatever their class sets.

### Don't:
- **Don't** add gradients, illustrations, a dark mode or extra decoration.
- **Don't** add panel shadows or a third typeface.
- **Don't** load fonts or assets from external hosts.
