---
name: Anki Miner
description: A card-catalog workspace for mining English sentences into Anki.
colors:
  desk: '#2e2119'
  desk-deep: '#241a13'
  card: '#e5d5b8'
  paper: '#efe3cd'
  ink: '#1e1a15'
  ink-soft: '#3f3319'
  ink-muted: '#55432a'
  label: '#5c4a28'
  red: '#9e2f23'
  red-deep: '#7c241a'
  red-text: '#f2e7cd'
  bronze: '#b08d57'
  bronze-soft: '#c9b48b'
  border: '#c4b48f'
  border-strong: '#a8926a'
  desk-line: '#4a3a2c'
  red-hover: '#8c2a1f'
  field-raised: '#f5ebd8'
  field-readonly: '#e9ddc5'
  placeholder: '#6a5636'
  wire-hover: '#8f7a52'
  bar-track: '#d8c6a3'
  filed-umber: '#6f5a33'
  dash-bronze: '#b9a67f'
  rust: '#d15a45'
  rust-pale: '#f0b9ae'
  wash-warm: 'rgba(245, 225, 190, 0.12)'
  wash-deep: 'rgba(0, 0, 0, 0.38)'
  wash-mid: 'rgba(0, 0, 0, 0.1)'
  wash-light: 'rgba(255, 255, 255, 0.1)'
typography:
  display:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '24px'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '0em'
  brand:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '21px'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '0.4px'
  stat:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '26px'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: '-0.02em'
  body:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: '0em'
  prose:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '14.5px'
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: '0em'
  label:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '11px'
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: '1.4px'
  helper:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '12px'
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: '0em'
  small:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '12.5px'
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: '0em'
  heading:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '13px'
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: '1.5px'
  stat-mobile:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '22px'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: '-0.02em'
  button:
    fontFamily: 'Courier Prime, Courier New, Courier, monospace'
    fontSize: '14px'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '0.2px'
rounded:
  none: '0px'
spacing:
  xs: '8px'
  sm: '12px'
  md: '16px'
  lg: '20px'
  xl: '24px'
  2xl: '28px'
components:
  button-primary:
    backgroundColor: '{colors.red}'
    textColor: '{colors.red-text}'
    rounded: '{rounded.none}'
    padding: '12px 18px'
    typography: '{typography.button}'
  button-primary-hover:
    backgroundColor: '#8c2a1f'
    textColor: '{colors.red-text}'
  button-ghost:
    backgroundColor: 'transparent'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '12px 18px'
    typography: '{typography.button}'
  input-field:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '11px 13px'
    typography: '{typography.body}'
  card-panel:
    backgroundColor: '{colors.card}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '24px'
  chip:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.label}'
    rounded: '{rounded.none}'
    padding: '3px 9px'
  status-pill:
    backgroundColor: 'transparent'
    textColor: '{colors.bronze-soft}'
    rounded: '{rounded.none}'
    padding: '7px 12px'
  history-item:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink-soft}'
    rounded: '{rounded.none}'
    padding: '9px 12px'
  toast:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '12px 14px'
---

# Design System: Anki Miner

## Overview

**Creative North Star: "Catálogo de Fichas"**

Anki Miner is a wooden desk at reading time. Every mined word is a typed index card entering a card catalog: buff stock, a red top rule, bronze wire controls, and a drawer of filed entries. The interface is stationery, not a dashboard. Its warmth comes from paper and ink, not from ornament.

The system is an Operate surface, so the world stays inside type, palette, density, and one signature move. Inputs remain standard inputs, selects remain native selects, and audio remains the browser's player. The catalog shows in how the work is framed: panels are sheets, the deck count is a ledger strip, credit cost is a set of stamps, and a saved card is filed into the history drawer.

**Key Characteristics:**
- Warm paper surfaces on a deep walnut desk, never dark chrome.
- Square-cut sheets with a 2px sealing-wax top rule.
- One self-hosted typewriter face; hierarchy from size, weight, case, and tracking.
- Red reserved for action, active process, destructive warnings, and the top rule.
- Credit scarcity presented as a ledger, not a warning banner.

## Colors

A restrained stationery palette: three paper values, one ink family, and one red accent held back for action.

### Primary
- **Sealing Wax Red** (`#9e2f23`): The primary button, the active generation stage, duplicate/destructive wording, the 2px top rule of every panel, and the favicon card. It is the only saturated voice on the page.

### Secondary
- **Muted Bronze** (`#b08d57`): Status marks, history borders, progress dividers, and left rules. It is a wire and label color, never a text color on paper.
- **Faded Bronze** (`#c9b48b`): Topbar secondary text and the lighter status-pill ink.

### Neutral
- **Deep Walnut** (`#2e2119`): The desk ground behind the sheets.
- **Walnut Shadow** (`#241a13`): The sticky topbar and the darkest desk pockets.
- **Buff Card Stock** (`#e5d5b8`): Panel surfaces and the ledger strip.
- **Field Paper** (`#efe3cd`): Inputs, meaning blocks, history tickets, and toasts.
- **Stamp Ink** (`#1e1a15`): Primary text and the largest numbers.
- **Carbon Brown** (`#3f3319`): Secondary body text in preview blocks and history entries.
- **Ledger Umber** (`#55432a`): Helper text, placeholders, notes, and empty states.
- **Label Umber** (`#5c4a28`): Uppercase labels, badges, chips, and meta rows.
- **Rule Bronze** (`#c4b48f`): Panel borders and dividers.
- **Wire Bronze** (`#a8926a`): Control borders, audio frames, and scrollbar thumbs.

### Working Values
These are paper states and hairlines, not new voices; they exist so the palette stays honest instead of drifting into one-off literals.
- **Bar Track** (`#d8c6a3`): the recessed track behind the distribution bar.
- **Filed Umber** (`#6f5a33`): the "new" segment of the distribution bar; a half-step lighter than Ledger Umber so the three segments separate.
- **Dash Bronze** (`#b9a67f`): dashed placeholder borders on empty states.
- **Wire Hover** (`#8f7a52`): input border on hover.
- **Placeholder** (`#6a5636`): italic placeholder text inside fields.
- **Field Raised** (`#f5ebd8`): the focused field background.
- **Field Readonly** (`#e9ddc5`): the muted background of read-only fields.
- **Rust** (`#d15a45`) and **Pale Rust** (`#f0b9ae`): the disconnected-state square and label, used only inside the bad status pill.
- **Desk Line** (`#4a3a2c`): the topbar's bottom hairline.
- **Desk Washes** (`rgba(245, 225, 190, 0.12)`, `rgba(0, 0, 0, 0.38)`, `rgba(0, 0, 0, 0.1)`) and **Card Wash** (`rgba(255, 255, 255, 0.1)`): the low-contrast desk light and the paper's vertical tint. They are atmosphere, never content.

### Named Rules
**The Red Rule.** Red (`#9e2f23`) is reserved for the primary action, the active process state, destructive wording, and the 2px top rule. It is never decoration, a hover tint, or a secondary neutral.

**The Two-Inks Rule.** Secondary text keeps the hue of the paper: use Ledger Umber (`#55432a`), Label Umber (`#5c4a28`), or Carbon Brown (`#3f3319`). Never use neutral gray on a warm ground.

**The Ledger Rule.** Credit cost is shown as stamps and arithmetic — `palabra ✓ cache`, `frase · 62 car.`, `≈ 62 caracteres a sintetizar` — never as a banner, a modal, or a red alert.

## Typography

**Display Font:** Courier Prime (self-hosted; fallback Courier New, Courier, monospace)
**Body Font:** Courier Prime (self-hosted; fallback Courier New, Courier, monospace)
**Label/Mono Font:** Courier Prime, same family

**Character:** Typewritten, exact, and warm. One face carries labels, typed content, numbers, and controls; the page reads like a filled catalog card rather than a dashboard. Italic is the helper voice; 700 is the emphasis voice.

### Hierarchy
- **Display** (700, 24px, 1.2): the word being mined, in the first field only.
- **Stat** (700, 26px, 1.1, tabular): the four deck counts; the largest numbers on the page.
- **Stat mobile** (700, 22px, 1.1, tabular): the same counts once the ledger becomes a 2×2 grid.
- **Brand** (700, 21px, 1.2): the product name in the topbar.
- **Body** (400, 16px, 1.55): typed content, inputs, textareas, buttons, and prose.
- **Prose** (400, 14.5px, 1.6): meaning and translation previews.
- **Heading** (400, 13px, 1.5, uppercase, 1.5px tracking): panel headings.
- **Small** (400, 12.5px, 1.5): panel notes, cost stamps, status lines, warning lists.
- **Label** (400, 11px, 1.4, uppercase, 1.4px tracking): field labels, stat labels, audio labels, badges.
- **Helper** (400 italic, 12px, 1.4): char counts, hints, maintenance notes, shortcut legend.

### Named Rules
**The One Typewriter Rule.** Courier Prime is the only family. Hierarchy comes from size, weight, case, and tracking; never introduce a second display face or a system UI face.

**The Label Rule.** Uppercase labels always carry at least 1.3px tracking at 11–13px. If a label needs to be smaller than 11px, it is not a label; rewrite or remove it.

## Layout

A centered, max-width 1320px workbench. The topbar is sticky and full-bleed. The deck ledger spans both columns; below it the form card takes 1.05fr and the preview card 0.95fr with a 20px gap. The page keeps a 24px outer pad on desktop, 18px at the 940px breakpoint, and 14px at the 640px breakpoint.

The form is a single vertical rhythm: panel head, word, sentence, voice/deck pair, optional meaning block, cost ledger, actions, shortcut legend. Fields sit 16px apart; panels use 24px internal padding; the actions pair sits 12px apart and stacks below 640px. The preview card follows the same panel rhythm: head, two audio rows, meaning, translation, then the history drawer.

The responsive collapse is single-column at 940px; the voice/deck pair becomes one column and the actions stack at 640px. The deck ledger becomes a 2×2 count grid on small screens.

### Named Rules
**The Two-Field Rule.** Word and sentence own the first card and the first glance. Everything else — meaning, translation, cost, shortcuts — is secondary and stays collapsed, folded, or below the primary action.

**The Read-Order Rule.** A mined card always reads Word → Sentence → audio → Meaning → Translation → History. Do not reorder the preview to lead with settings or credits.

## Elevation & Depth

Sheets on a desk, not floating glass. Panels use a soft offset shadow and a 1px inset top highlight; the desk is a layered radial wash with no blur. Depth is structural: a sheet is a flat surface lifted a few millimeters, and the 2px red rule is the top edge of the stock.

### Shadow Vocabulary
- **Sheet** (`box-shadow: 0 12px 26px -16px rgba(14, 7, 2, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.28)`): every card and the deck ledger.
- **Filing ticket** (`box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4)`): history entries.
- **Toast slip** (`box-shadow: 0 14px 28px -14px rgba(0, 0, 0, 0.7)`): transient paper slips.
- **Logo card** (`box-shadow: 0 6px 14px -6px rgba(0, 0, 0, 0.7)`): the red "A" card in the topbar.
- **Primary action** (`box-shadow: 0 10px 18px -12px rgba(60, 10, 6, 0.85)`): the red save button at rest.

### Named Rules
**The Sheet Rule.** Depth is a soft shadow under paper plus a red top edge. No blur, no glass, no zero-offset glow, no hard block shadow.

## Shapes

Square-cut. Every panel, input, button, chip, badge, pill, and audio frame has a 0px radius. Borders are 1px in Rule Bronze or Wire Bronze; the panel's top edge is 2px Sealing Wax Red. Dashed 1px lines are reserved for placeholder zones, internal dividers, and the shortcut legend — never for a card border.

The only circles in the system are the browser's own media controls. They stay native.

## Components

### Buttons
- **Shape:** square (0px radius), 1px border, 46px minimum height.
- **Primary:** Sealing Wax Red background, Chalk text, deep-red border, soft red-black shadow; flexes to fill the action row. The keyboard hint is bracketed, not a badge: `Añadir a Anki [Ctrl+Enter]`.
- **Hover / Focus:** primary darkens to `#8c2a1f`; ghost gains a 6% ink wash; focus is a 2px Sealing Wax Red outline with 2px offset.
- **Ghost:** transparent background, 1px Stamp Ink border, Stamp Ink text. Used for Vista previa and Cancelar.

### Chips
- **Style:** Field Paper background at 60% opacity, 1px Wire Bronze border, Label Umber text, square corners. `chip.ok` uses a Stamp Ink border and bold text as a filed stamp.
- **State:** cost chips are read-only status; cache chips carry a leading check in the text, not a colored dot.

### Cards / Containers
- **Corner Style:** square (0px radius).
- **Background:** Buff Card Stock with a 1% white-to-black vertical wash.
- **Shadow Strategy:** Sheet shadow, per Elevation.
- **Border:** 1px Rule Bronze on all sides, 2px Sealing Wax Red on the top edge.
- **Internal Padding:** 24px desktop, 18px below 640px; the ledger strip uses 18px top / 22px side.

### Inputs / Fields
- **Style:** Field Paper background, 1px Wire Bronze border, square corners, 16px Courier Prime, 11px 13px padding. The word field is 24px/700. Read-only fields use a muted paper tint.
- **Focus:** Sealing Wax Red border plus a 3px 16% red ring; the field background lightens to `#f5ebd8`.
- **Placeholder:** italic Ledger Umber, full opacity; never a lighter gray.
- **Error / Disabled:** errors are Sealing Wax Red text below the field; disabled controls drop to 50% opacity.

### Navigation
- **Topbar:** sticky Deep Walnut band with a red "A" card, the product name in Buff Card Stock, the deck/model line in Faded Bronze, and square status pills.
- **Status marks:** a 6px square before the label. OK = Buff Card Stock text with Muted Bronze square; bad = Pale Rust text (`#f0b9ae`) with a Rust square (`#d15a45`). Neutral pills carry no square at all.

### Signature Components

**Deck ledger.** A full-width Buff Card Stock strip headed `Tu deck`, with a stamped deck name, four tabular counts separated by 1px rules, and a segmented distribution bar. Segment colors follow the state: new = Filed Umber (`#6f5a33`), in process = Sealing Wax Red, learned = Carbon Brown. The bar is square and sits on a Bar Track (`#d8c6a3`). The matching count reuses the same color, so the ledger and the bar never disagree.

**Filing drawer.** The history list is a stack of paper tickets, each with a 1px Muted Bronze border and an inline `Deshacer` link. The newest ticket enters with a 0.45s downward filing motion.

**Audio strip.** Each audio row is a label plus the native player framed by a 1px Wire Bronze border on Field Paper. No custom transport; the browser's accessibility and scrubbing behavior stays intact.

**Progress ledger.** Generation stages are rows on Field Paper separated by dashed rules; the active stage pulses in Sealing Wax Red, completed stages are bold Stamp Ink, pending stages are Ledger Umber. A single `Cancelar` ghost button closes the block.

**Toast slip.** A Field Paper slip with a 2px top rule: Stamp Ink for success, Sealing Wax Red for warnings, deep red for errors. It slides up 10px and fades in over 200ms.

## Do's and Don'ts

### Do:
- **Do** keep every corner square (0px) and every border at 1px except the 2px red panel rule.
- **Do** use Courier Prime for all UI text, with the 11–26px ramp above.
- **Do** keep inputs at 16px so typed content and mobile focus stay comfortable.
- **Do** show credit cost as a ledger line of stamps and totals before generation.
- **Do** reserve Sealing Wax Red for the primary action, the active stage, destructive wording, and the top rule.
- **Do** keep the native audio player, select, and textarea behavior intact.

### Don't:
- **Don't** reintroduce the dark SaaS console: no neon accent, blurred glass, or dashboard micro-labels on black.
- **Don't** use pills, rounded cards, or pill-shaped chips.
- **Don't** use neutral gray for secondary text on warm paper; use the umber family.
- **Don't** use more than one type family or a system display face.
- **Don't** turn the credit estimate into an alert banner or a modal.
- **Don't** replace native controls with custom-drawn imitations.
