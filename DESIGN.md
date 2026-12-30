# DESIGN.md: Editorial Dark

## Direction

Cinema gear and photography contact sheets. Dense charcoal, hard edges, frames in strips, one yellow mark.
Not SaaS: left-aligned asymmetric compositions, media-led, no icon-card trios.

**Signature:** the grease-pencil selection. A 2px yellow frame marks what is selected (category, filter, add-on, portfolio frame), the way a photographer marks a contact sheet. Yellow means "chosen" or "act"; it is never decoration.

**The tape:** the client's offer posters run a tilted yellow band across charcoal reading "Enjoy Your Videos". The hero carries one such band with both taglines in `--on-accent`. It is the only decorative use of yellow, once per page.

Reference: `https://www.instagram.com/boxagencymk/`.

## Color

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0B0D10` | page |
| `--surface` | `#14171C` | sections, cards |
| `--surface-elevated` | `#1C2026` | controls, modal |
| `--text` | `#F3F1EC` | headings, body |
| `--text-secondary` | `#B4BAC4` | supporting copy |
| `--text-muted` | `#939AA6` | metadata, captions |
| `--accent` | `#F2C21A` | primary CTA, selection, focus ring |
| `--accent-hover` | `#FFD23F` | hover |
| `--accent-active` | `#D9AC0F` | pressed |
| `--on-accent` | `#0B0D10` | only ink allowed on yellow |
| `--danger` | `#FF8F80` | errors |
| `--border-hairline` | `rgba(255,255,255,0.09)` | decorative separation |
| `--border-control` | `#737B88` | inputs, toggles, outlined buttons |

Budget: ~60% surfaces, ~30% text and neutrals, ≤10% yellow.

### Contrast (computed, WCAG 2.x)

| Foreground | on `--bg` | on `--surface` | on `--surface-elevated` |
|---|---|---|---|
| `--text` | 17.24 | 15.91 | 14.49 |
| `--text-secondary` | 9.97 | 9.21 | 8.38 |
| `--text-muted` | 6.87 | 6.34 | 5.77 |
| `--accent` | 11.59 | 10.70 | 9.74 |
| `--danger` | 8.80 | 8.12 | 7.39 |
| `--border-control` (needs 3:1) | 4.56 | 4.21 | 3.83 |

`--on-accent` on yellow: 11.59 (accent), 13.47 (hover), 9.13 (active). White on `--accent` is 1.68: **forbidden**.

The hairline is too faint to identify a control; anything clickable or typable without a fill uses `--border-control`.

Text over photography sits on a solid `--bg` plate, never directly on the image.

## Type

```
https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=Fira+Sans+Extra+Condensed:wght@700;800&display=swap
```

| Role | Family | Fallback |
|---|---|---|
| Display | Fira Sans Extra Condensed 700/800 | `"Arial Narrow", sans-serif` |
| Body, UI | Golos Text 400/500/600 | `system-ui, sans-serif` |

Both ship `latin`, `latin-ext`, `cyrillic`, `cyrillic-ext` subsets (checked against the Google Fonts CSS API), covering `ë ç` and Macedonian `ѓ ќ ѕ џ љ њ ј`.

Do not use Sofia Sans: it renders Bulgarian letterforms under `lang="mk"` (`т` reads as `m`). Check any new font visually in Macedonian, not only by subset.

| Token | Size | Line-height | Tracking |
|---|---|---|---|
| `--fs-display` | `clamp(3rem, 11vw, 6rem)` | 1.1 | -0.02em |
| `--fs-h2` | `clamp(2.25rem, 6vw, 4rem)` | 1.1 | -0.02em |
| `--fs-h3` | `1.5rem` | 1.2 | -0.02em |
| `--fs-lead` | `1.125rem` | 1.5 | 0 |
| `--fs-body` | `1rem` | 1.5 | 0 |
| `--fs-meta` | `0.875rem` | 1.45 | 0 |

- No italics for `mk` (italic Cyrillic letterforms differ by locale). Keep `lang` correct.
- Uppercase only for short display lines, never body copy.
- `overflow-wrap: anywhere` and `hyphens: auto` on headings; `tabular-nums` for prices.

## Space, shape, motion

```
--space-1:4px  --space-2:8px  --space-3:12px --space-4:16px
--space-5:24px --space-6:32px --space-7:48px --space-8:64px
--radius-1:4px --radius-2:8px --radius-3:12px --radius-4:16px
--target-min:44px
--duration:180ms  --ease:cubic-bezier(0.2, 0.8, 0.2, 1)
```

| Container | Outer | Padding | Inner |
|---|---|---|---|
| Media card | 12px | 8px | 4px |
| Builder panel | 12px | 16px | 4px |
| Lightbox | 16px | 8px | 8px |

Standalone buttons and inputs: `--radius-1`.

Focus: `outline: 2px solid var(--accent); outline-offset: 2px`. On a yellow button the offset gap keeps the ring visible.

## Layout

- Mobile first, designed at 390px; breakpoints 768px and 1024px. Container `max-width: 1200px`; gutters 16 / 32px.
- **Header, 390px:** stacked text wordmark (until a logo arrives), `SQ MK EN`, icon-only WhatsApp, menu button. Nav links sit in a native `popover` below 1024px. Under 360px the header WhatsApp icon is dropped so the row does not wrap. `--header-height` follows the measured header. Header is solid `--bg` with a hairline; no blur.
- **Hero headline:** uppercase, as on the posters. `hero.title` carries soft hyphens (`\u00ad`) at syllables, used only when large text no longer fits its column. Macedonian is set smaller on desktop so its longest word fits. New headline copy needs both rechecked.
- **Hero:** left-aligned condensed headline, asymmetric strip of aspect-locked frames bleeding off one edge inside an `overflow: hidden` wrapper, one primary CTA.
- **Services:** an indexed list / contact-sheet grid with varied frame sizes, not identical cards.
- **Sticky WhatsApp bar (<768px):** solid, respects `env(safe-area-inset-bottom)`. Hidden while the hero actions, the inquiry section or the footer are in view, so it never covers them and needs no reserved space; `scroll-padding-bottom` keeps focused controls clear of it.

## Media

Fixed ratios: `3:2` landscape, `4:5` portrait, `16:9` video. Until real assets arrive, each slot shows a flat frame labelled `[REPLACE_ASSET: filename_description]` in `--text-muted`. No stock imagery, no generated photos.

## Components

| Component | Rules |
|---|---|
| Primary button | yellow fill, `--on-accent`, 600, min 44px, labels may wrap to two lines |
| Secondary button | transparent, `--border-control` |
| Language switcher | three buttons, `aria-pressed`, 8px gaps, selected = yellow frame |
| Filter | buttons with `aria-pressed` |
| Add-on toggle | native checkbox, full-row label |
| Lightbox | native `<dialog>`, focus returns to opener, Esc and arrow keys, video never autoplays with sound |
| Skeleton | same ratio as final content, static or slow opacity pulse, none under reduced motion |

Icons: inline SVG, 24px grid, 1.75px stroke, `currentColor`.
