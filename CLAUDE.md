# CLAUDE.md: Studio Box / BOX AGENCY website

Read `PRODUCT.md` and `DESIGN.md` before touching any UI file.

## Working rules

- Role: senior front-end engineer. No sugarcoating, production-grade rigor.
- Start every phase response with a blunt 2–3 line TL;DR: risks, architectural decisions, missing client assets.
- One phase per turn. Stop after each, list files written or modified, wait for an explicit "Proceed".
- Never fabricate testimonials, statistics, pricing, client names or photography.
- Instagram follower and post counts are not site content.

## Client reference

`https://www.instagram.com/boxagencymk/` is the reference for brand look, copy and offers. Check it before inventing direction or facts. Open individual posts to read posters (the grid crops them). No login, no interaction, and no copying of client media into the repo without the user's permission and the client's consent.

## Skill routing (relay, never stacked)

| Phase | Skills | Scope |
|---|---|---|
| 1 Contracts | `ui-design-grammar` | `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `MISSING_ASSETS.md` |
| 2 Foundation | none (follow these docs) | tokens, base CSS, JSON data, `dataService.js`, `i18n.js` |
| 3 Build | `frontend-design` + `ui-design-grammar` | one section per turn |
| 4 QA | `impeccable` + `ui-design-grammar` | one section or file per turn; list violations before editing |

- **Never invoke `ui-ux-pro-max`** unless the user explicitly asks to rebrand. The identity is locked.

### Phase 3 order
- **3A** Sticky header (mark, nav, `SQ/MK/EN`, WhatsApp CTA) + editorial hero
- **3B** Services and event categories, each with a pre-selected WhatsApp trigger
- **3C** Filterable portfolio (Photo / Video Reel) + keyboard-accessible lightbox; loading, empty, error states
- **3D** *Ofertat 2026* + WhatsApp inquiry builder (event, add-ons, optional date and city, live preview, `wa.me` launch)
- **3E** Footer + non-intrusive mobile sticky WhatsApp bar

## Architecture

- Semantic HTML5, modular CSS, vanilla ES2020+ modules. No frameworks, no bundler, no build step.
- Serve over HTTP (`node serve.mjs`, port 8080, local preview only). `file://` breaks ES modules and `fetch`.

```
index.html
css/    tokens.css  base.css  components.css  sections.css
js/     main.js  header.js  footer.js  services.js  stateView.js  frame.js  lightbox.js  inquiry.js  dataService.js  i18n.js  portfolio.js  whatsappBuilder.js
data/   i18n.json  services.json  portfolio.json
assets/ (client media only; assets/photos/ holds web copies from their Instagram, used with the user's permission; assets/instagram/ is written by the sync)
tools/instagram/  optional server-side portfolio sync, never deployed; read its README.md before changing portfolio items
```

- All copy, services, packages, add-ons and portfolio metadata live in `/data`.
- Only `js/dataService.js` reads data. It exposes async functions (`getTranslations(lang)`, `getServices()`, `getPortfolio()`), checks `response.ok`, and throws on failure so callers can render error + retry. Swapping to an ASP.NET Core API must change this file only.
- Entities carry stable string `id`s. Translatable fields are keys into `i18n.json`, never inline copy in `services.json` or `portfolio.json`.
- Markup is Razor-friendly: one `<section id>` per partial, `data-*` hooks only.
- Default HTML carries Albanian text and a plain `wa.me` link, so a failed fetch or disabled JS never leaves a blank page or a dead CTA.
- Render data with `textContent`, never `innerHTML`.

## Language

- `sq` (default), `mk` (Cyrillic), `en`. Order of resolution: `?lang=` → `localStorage` → `sq`.
- Switching updates `<html lang>`, all strings, `aria-label`s, `alt`s, `<title>` and the WhatsApp message.
- All three languages must have identical key sets. A missing key falls back to `sq` and logs a console warning.

## WhatsApp contract

- Base: `https://wa.me/38975326320`, message passed through `encodeURIComponent`.
- Content: greeting, event category, package and add-ons if selected, date and city only if filled, all in the active language.
- Open with a real `<a href target="_blank" rel="noopener">` whose `href` updates live. No `window.open` after async work.

## Pricing

- A displayed price always shows both currencies: `200€ / 12,300 MKD`, same format in all languages.
- Price data is `{ "eur": 200, "mkd": 12300 }` or `null`. `null` renders "Kërko Ofertën 2026" (translated) and must be listed in `MISSING_ASSETS.md`.
- Never derive or convert a price the client has not given.

## Strict design contract

1. **Spacing:** only `4, 8, 12, 16, 24, 32, 48, 64px`, as `:root` variables. Inner padding ≤ outer gap between siblings. No inline magic numbers.
2. **Type:** body ≥ 16px, line-height 1.45–1.5; metadata ≥ 14px; headings -0.02em to -0.03em, line-height 1.1–1.2; prose ≤ 65ch.
3. **Targets:** every `a`, `button`, tab, language pill and form control ≥ 44×44px, ≥ 8px apart.
4. **Radii:** `inner = max(outer - padding, 4px)` on every padded card with media or buttons.
5. **Elevation:** 1px hairline or surface shift. No `backdrop-filter` on cards, lists or grids; at most one on the sticky navbar or modal overlay. No card-in-card, no shadow stacks.
6. **Motion:** 150–200ms `cubic-bezier(0.2, 0.8, 0.2, 1)`; `:active { transform: scale(0.98) }`; visible `:hover`, `:focus-visible`, `:disabled`; honor `prefers-reduced-motion`.
7. **States:** every dynamic component has loading skeleton, empty, error with retry, and is overflow-safe at 390px.
8. **Banned:** AI gradients and glows; centered hero + 3 identical cards + fake stats; emoji as icons (inline SVG, one stroke weight); scroll-triggered `opacity: 0` fade-ins.

## Done means (per section)

- 390px: no horizontal scroll in `sq`, `mk` and `en`; all targets ≥ 44px.
- Text ≥ 4.5:1; control boundaries and focus ring ≥ 3:1.
- Keyboard-only pass; no console errors.
- Verified in a browser, not by reading code. Anything unverified is stated as such.
