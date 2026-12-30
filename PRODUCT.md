# PRODUCT.md

## Client

**Studio Box / BOX AGENCY** (`@boxagencymk`), photography and videography studio in North Macedonia.
Domain: `www.boxagency.mk`. Phone and WhatsApp: `075 / 326 - 320` (`+389 75 326 320`).
Map pin from the Instagram bio: `42.009987, 21.443010` (shown as "Location", no address claimed).
Taglines (kept in English in all languages): **All in one BOX**, **Enjoy Your Videos**.

## Register

Brand site. The work is the product; the page exists to show it and start a conversation.

## Audience (assumption, confirm with client)

Couples and families planning an event, mostly on a phone, mostly arriving from Instagram.
They want to see real work, know whether the studio covers their event, and ask for an offer without a form or an account.

## Primary action

A pre-filled WhatsApp message. There is no other conversion path: no contact form, no booking, no payment.
Secondary: view portfolio, open Instagram.

## Services

Names in `mk` and `en` are drafts and need a native-speaker check.

| id | SQ | MK | EN |
|---|---|---|---|
| `dasma` | Dasma | Свадби | Weddings |
| `kanagjegje` | Kanagjegje | Вечер на кна | Henna Night |
| `fejesa` | Fejesa | Свршувачка | Engagements |
| `syneti` | Syneti | Сунет | Circumcision Celebration |
| `lovestory` | Love Story | Love Story | Love Story |
| `photoshooting` | PhotoShooting | Фотосесија | Photoshoot |
| `baby` | Foto për bebe | Бебешка фотосесија | Baby Photography |
| `ramadan` | Ramazan dhe evente | Рамазан и настани | Ramadan & Events |

All eight ship. The Phase 3B list omitted Ramadan / events; it is included because the brand brief lists it.

## Add-ons (*Oferta Shtesë*)

| id | SQ | MK | EN | Price |
|---|---|---|---|---|
| `bride-pickup` | Marrja e Nusës | Земање на невестата | Bride pick-up | `150€`, MKD not confirmed (shows request offer) |
| `photoshoot` | Photoshooting | Фотосесија | Photoshoot | `200€ / 12,300 MKD` |
| `drone` | Drone | Дрон | Drone | `200€ / 12,300 MKD` |

Source for the EUR figures: the client's three pinned offer posters (posted 6 February 2026). `200€ = 12,300 MKD` was given by the user. No MKD figure exists for `150€`.

Until the client says otherwise, all add-ons are offered for all event types.

## Ofertat 2026

Three packages from the same posters. No package prices are published, so each shows "Kërko Ofertën 2026". All record 4K to USB.

| id | Poster name | Contents |
|---|---|---|
| `offer-1` | Oferta 1 | 1 video camera, 1 photo camera |
| `offer-2` | Oferta 2 | 2 video cameras, 2 photo cameras |
| `offer-3` | Oferta 3 | camera crane, 1 video camera, 1 photo camera |

## Inquiry builder

Fields: event category (required), package (optional, one of the three offers), add-ons (0–3), date (optional, no past dates), city (optional, free text, ≤ 60 characters).
No data is stored or sent anywhere except into the WhatsApp message the visitor chooses to send.

## Success

A visitor on a 390px phone gets from landing to a ready-to-send WhatsApp message in their language in three taps or fewer (category trigger path).

## Out of scope

Back end, CMS, booking calendar, payments, client galleries, analytics, cookie tracking.

One addition since: an optional scheduled script (`tools/instagram/`) that mirrors posts the studio tags `#web` into the portfolio.
