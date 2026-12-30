# MISSING_ASSETS.md: client handover checklist

## Blocks launch

- [ ] **Consent for the photos now on the site** (`assets/photos/`, taken from the client's Instagram): parents of every child shown, especially the birthday shoot (`birthday-*.jpg`, another family's child, name on the cake); the two adults in `boss-2.jpg`
- [ ] Original files to replace those web copies
- [ ] Wedding, henna night, engagement, circumcision, Love Story and Ramadan photos: none are visible on Instagram without logging in

- [ ] Logo as SVG (mark and wordmark). Do not redraw it from the Instagram avatar.
- [ ] Portfolio photos, originals, at least 2400px on the long edge
- [ ] Hero selection (3–5 frames)
- [ ] One cover image per service (8)
- [ ] Video reels: files or YouTube/Vimeo links, each with a poster frame
- [ ] **Written consent** to publish each identifiable person; parent or guardian consent for every child (Baby Photo, Syneti, Ramadan)
- [ ] Confirm `075 / 326 - 320` receives WhatsApp

## Pricing

- [ ] **2027 offers:** the posters are for 2026, which ends 31 December 2026
- [ ] *Marrja e Nusës* is `150€` on the posters: give the MKD figure
- [ ] Confirm *Photoshooting* and Drone are `200€ / 12,300 MKD` each
- [ ] Prices for *Oferta 1, 2, 3*, if they should be public
- [ ] Which add-ons apply to which event types

## Business details

- [ ] City, address, service area, travel fees
- [ ] Opening hours, email
- [ ] Confirm the Instagram bio map pin (`42.009987, 21.443010`) is where clients should go
- [ ] Facebook page URL (the posters show `BOXAGENCYMK`, no link is published); any TikTok, YouTube
- [ ] Legal business name for the footer
- [ ] What is on `www.boxagency.mk` today, and who controls its DNS and hosting
- [ ] Albanian brand spellings to keep (`Syneti`, `LoveStory`, `PhotoShooting`)

## Instagram sync (optional)

- [ ] Studio confirms the account is Business or Creator and creates the access token (`tools/instagram/README.md`)
- [ ] Studio agrees to tag chosen posts `#web` plus an event tag, with consent for everyone shown
- [ ] A host that can run the job daily

## Copy review

- [ ] Alt text of the nine photos (`photo.*.alt` in `data/i18n.json`), written by us

- [ ] Native check of Macedonian and English service and add-on names
- [ ] Sign-off on Albanian copy

## Asset slots

File names match the slots in `data/portfolio.json`. Deliver each file, then set its `src` (and `poster` for video).

Hero

- [x] `hero_01_wedding_portrait.jpg` (4:5) (temporary Instagram copy)
- [x] `hero_02_lovestory_landscape.jpg` (3:2) (temporary Instagram copy)
- [x] `hero_03_engagement_portrait.jpg` (4:5) (temporary Instagram copy)
- [x] `hero_04_studio_gear_in_action.jpg` (3:2) (temporary Instagram copy)

Service covers (3:2)

- [ ] `cover_dasma.jpg`
- [ ] `cover_kanagjegje.jpg`
- [ ] `cover_fejesa.jpg`
- [ ] `cover_syneti.jpg`
- [ ] `cover_lovestory.jpg`
- [x] `cover_photoshooting.jpg` (temporary Instagram copy)
- [x] `cover_baby.jpg` (temporary Instagram copy)
- [ ] `cover_ramadan.jpg`

Portfolio photos

- [ ] `portfolio_dasma_01.jpg` (4:5)
- [ ] `portfolio_kanagjegje_01.jpg` (3:2)
- [ ] `portfolio_fejesa_01.jpg` (4:5)
- [ ] `portfolio_syneti_01.jpg` (3:2)
- [ ] `portfolio_lovestory_01.jpg` (3:2)
- [x] `portfolio_photoshooting_01.jpg` (4:5) (temporary Instagram copy)
- [x] `portfolio_baby_01.jpg` (4:5) (temporary Instagram copy)
- [ ] `portfolio_ramadan_01.jpg` (3:2)

Video reels (16:9, each needs a poster frame)

- [ ] `reel_dasma_01.mp4`
- [ ] `reel_kanagjegje_01.mp4`
- [ ] `reel_fejesa_01.mp4`
- [ ] `reel_lovestory_01.mp4`
