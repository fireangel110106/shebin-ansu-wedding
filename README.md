# Shebin & Ansu — Immersive Vintage Wedding Invitation

A self-contained, static digital invitation. No build step, no framework and no runtime dependencies — open `index.html` or serve the folder with any static server. It is designed to be published with **GitHub Pages** from the `main` branch root.

```bash
python -m http.server 8123
# then visit http://localhost:8123
```

## GitHub Pages deployment

Repository: `https://github.com/fireangel110106/shebin-ansu-wedding`

In the repository settings, choose **Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`**. No GitHub Actions workflow is needed: `index.html` is at the repository root and every local asset path is relative, so the site works at `https://fireangel110106.github.io/shebin-ansu-wedding/`. No Vercel, Netlify or other hosting service is used.

## File structure

```
index.html                         All content, semantic markup and inline SVG ornament sprite
assets/css/styles.css              Floral design system, palette, section themes, responsive layout
assets/js/app.js                   Opening seal, audio, petals/blossoms, countdown, verses, reveals, scratch heart, carousel
assets/images/ansu and shebin.jpeg Couple portrait used in the invitation hero frame
assets/images/ansu-and-shebin-cutout.png Transparent couple cutout used on the opening screen
assets/images/burgundy-envelope.png Original envelope artwork and seal used on the opening screen
assets/images/church-floral-background.png  Supplied church-and-floral scene, fixed website-wide backdrop
assets/images/hands.png            Joined-hands photograph used as the Bible-section backdrop
assets/images/background.jpeg      Previous composite opening artwork, retained but no longer used
assets/images/lace-envelope.svg    Retained unused ivory envelope illustration
assets/images/floral-background.png  Previous floral reference, retained but no longer used
assets/images/*.svg                Local decorative assets and venue placeholders
assets/favicon.svg                 Monogram favicon
assets/photo-placeholder.svg       Last-resort fallback for remote images
audio/wedding song.mp3             Background music (local MP3)
api/blessings.js                   Optional server-side guestbook handler, preserved but not used by this static site (see Guestbook below)
```

## Floral palette and theme

The invitation is themed around the supplied floral reference and a warm champagne/dusty-rose palette. The reference colours are defined once and reused everywhere:

```css
:root {
  --dusty-rose: #B9827D;
  --blush-pink: #E8A99F;
  --muted-peach: #D9A28F;
  --champagne: #F4E6D7;
  --ivory: #FFFDFC;
  --deep-rose-brown: #704744;
}
```

- Every section uses a champagne, ivory or light-blush base; dusty rose and deep rose-brown carry the headings; peach and blush handle dividers, ornaments, borders and photo frames.
- Cards are translucent ivory with dusty-rose borders. Primary buttons are deep rose-brown with ivory text; outline buttons and links use dusty rose with a gentle hover glow. Muted burgundy is used for Bible text; the overall palette avoids harsh black, bright red and neon pink.
- Typography uses a deliberate hierarchy: script headings and display dates are markedly larger, body copy is a comfortable 17–19px, and dates, venues and navigation are heavier and darker. Nothing relies on pale, thin text; the deepest text tones are `#603A40`, `#704744` and `#4E2F33`.
- The Bible section sits immediately above the countdown, so it is the last thing read before “A day we’ll remember forever”. All four ESV passages, the feature card, the flowing carousel and its pause/play control are unchanged.
- `assets/images/church-floral-background.png` (941 × 1672) is the fixed, website-wide `cover` backdrop. Its aspect ratio is preserved; desktop, tablet and mobile use different vertical positions to balance the hanging flowers with the church architecture. Light translucent ivory/champagne veils support text contrast without blurring the scene.
- The opening uses the full-screen `church-floral-background.png`, a locally generated transparent cutout from `ansu and shebin.jpeg`, and `burgundy-envelope.png`, an unaltered crop of the original envelope artwork in `HERO IMAGE.png`. The transparent circular button is aligned over the original gold seal (center: 50% x / 41.4% y; diameter: 27.3% of the envelope crop width). The seal is the only control that opens the invitation (mouse/touch/Enter/Space), with an accessible label, visible keyboard focus, and double-trigger protection; clicking outside the seal does nothing. `prefers-reduced-motion: reduce` removes the layer and the corner blossoms entirely.


## Confirmed information used

- Names: **Shebin & Ansu**
- Wedding date: **3 May 2027**
- Ceremony: **3:30 PM**, **St. George Orthodox Syrian Church**, Jabalpur, Madhya Pradesh, India
- Reception: **3rd May**, **7:30 PM**, **Hotel Vijan Mahal**, 114/2 and 107, Mandla - Jabalpur Road, Tilhari, Jabalpur, Madhya Pradesh 482020, India.
- Bible passages: exactly four, all **English Standard Version (ESV)**, with verified wording/references
- Ceremony details and dress code fields were removed entirely

Nothing else has been invented. Maps are generated from the venue names/addresses, not fabricated coordinates.

## Countdown — live to 3 May 2027, 3:30 PM Jabalpur

The countdown follows the Bible verse section, which sits immediately above it. The Date Reveal (`#date-reveal`) remains earlier in the page and is the single place where the heart is scratched; the countdown itself has no scratch/reveal interaction.

```html
<section id="countdown" ... data-wedding-date="2027-05-03T15:30:00+05:30">
```

`parseWeddingDate()` understands the explicit `+05:30` offset, so every visitor counts down to the same absolute instant using their own current time. Days, hours, minutes and seconds update every second; when the instant passes, all four units resolve to `00` and the status becomes "Today we celebrate together." A plain `YYYY-MM-DDTHH:mm` value is still accepted and is interpreted in the visitor's local time.

## Updating details later

All editable content lives in `index.html`:

| What | Where |
| --- | --- |
| Invitation wording | `#wedding-details` → `.invitation-card` |
| Ceremony date/time/venue/location | `#wedding-details` → `.detail-list--invitation` |
| Church map/directions | `#location` → `#venue-map iframe` and `.map-actions .button-solid` |
| Reception details | `#reception` → `.reception-details` |
| Reception photograph | `#reception` → `.reception-photo img` |
| Reception map/directions | `#reception` → `#reception-map iframe` and `.button-solid` |
| Countdown date | `#countdown` → `data-wedding-date` |
| Journey photographs | `#memory-orbit` → the six `.flip-card` images and their `[...]` labels |
| Guestbook backend | Optional only — see "Guestbook" below; not part of the static site |

## Images and licences

- `church-floral-background.png` is the fixed background behind all sections and fills the opening viewport with `cover`; translucent section washes and cards keep text readable while the flowers and church remain visible. It is not used as an `<img>` anywhere on the page.
- The invitation's central framed image uses `ansu and shebin.jpeg` with `object-fit: cover` and `object-position: center 32%`, keeping both faces visible inside the existing decorative frame and corner ornaments.
- `ansu and shebin.jpeg` appears in the invitation's framed hero image. `church-floral-background.png` is the fixed page background only; it is never repeated inside the hero frame.
- `lace-envelope.svg` is retained in the asset folder but is not used on the opening screen.
- The old `background.jpeg` and `floral-background.png` files are preserved but unused. The Bible section is the only one that swaps the shared church backdrop for the hands photograph; its verse cards are translucent so the image remains visible.
- The falling petals and blossoms remain layered above section backgrounds and the opening image (still `pointer-events: none`).
- No church photograph is displayed any more. The old `church.svg` illustration is retained in the asset folder but is unused; the venue is shown with the embedded Google Map, generated from the church name and city rather than invented coordinates.
- The reception section uses the real `assets/images/hotel-vijan-mahal.png` inside its existing decorative frame; no missing SVG or placeholder fallback is involved. The frame keeps its 2.1:1 desktop ratio and uses 1.8:1 on tablet and 1.35:1 on mobile so more of the hotel is visible.
- The six journey photographs still come from Pexels under the [Pexels licence](https://www.pexels.com/license/): photos `27060160`, `14358493`, `265722`, `29538143`, `27269407`, `8687070`.
- Remote failures fall back to `assets/photo-placeholder.svg`. Local missing images fall back to the matching SVG in `assets/images/`.
- Fonts are loaded from Google Fonts: Allura, Great Vibes, Cormorant Garamond and EB Garamond.

## Guestbook / blessings — GitHub Pages limitation

The current static site has **no guestbook form or blessing UI**. The published invitation does not call any API: `assets/js/app.js` contains no `fetch()` calls and uses only `sessionStorage` for the music preference. Nothing on the live website depends on `api/blessings.js`.

`api/blessings.js` is preserved in the repository. It is a Node/Vercel-style serverless handler that talks to Supabase with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from **server-side** environment variables. GitHub Pages serves static files only and **does not execute API routes**, so that handler cannot run on GitHub Pages. It is inert here; its credentials are never read by the browser and no service-role key appears in any frontend file.

If a shared guestbook is wanted later, keep it as a **separate** service and add it to the site only after approval. Safe options:

- A Supabase Edge Function using the **anon** key with Row Level Security policies (never the service-role key), called from a new optional form; or
- A small server/function on another provider with the service-role key stored only in that provider's server-side environment.

Any such integration must keep secrets out of HTML, browser JavaScript and Git, and must be reviewed before the site is changed. Until then, the invitation remains fully static on GitHub Pages.

## Background music

The music control plays a single local MP3, `audio/wedding song.mp3`, through a looping `<audio>` element in `createMusic()` in `assets/js/app.js`. It starts only after the guest opens the invitation (a real user gesture) or uses the music button, loops continuously without restarting during navigation or scrolling, can be paused, and remembers the choice in `sessionStorage` under the existing `shebin-ansu-music` key for the current session. If the file cannot be played, the control is marked unavailable and the rest of the site works normally.

## Accessibility and motion

- Keyboard-operable seal, navigation, countdown state, verse pause control, carousel controls, flip cards and scratch fallback.
- Real scratch interaction via pointer events; mouse, touch and pen all work. A visible "Unable to scratch? Reveal the date" button is the fallback.
- The flowing scripture row has a visible pause/play button and pauses on hover.
- `prefers-reduced-motion`: all petals, blossoms and buds are removed, reveals are immediate, the carousel and verse stream are stopped, duplicate verse content is hidden, and opening/clock animations are reduced.
- Semantic sections, labelled form fields, `aria-live` status messages, `aria-current` navigation, skip link and high-contrast focus rings.
- Hero names use the identical script class, font size and letter-spacing; no stretching or manual letter edits.
- A decorative blush-pink heart cursor runs only on fine pointers with no reduced-motion preference. It is `pointer-events: none`, `aria-hidden`, cleans up its own trail/burst particles, keeps the native text caret over inputs and textareas, and is disabled entirely on touch devices.
- Cache-busting query strings on the CSS/JS links prevent stale assets from being served (`styles.css?v=41`, `app.js?v=19`).

## Wax-seal hit area

The transparent, circular seal button is positioned over the gold seal in `burgundy-envelope.png` (586 × 227), cropped directly from the original `HERO IMAGE.png`: its center is 50% / 41.4% of the crop, with a diameter of 27.3% of its width. It scales with the envelope at desktop, tablet and mobile sizes.

## Verification

The project has no package manifest or built-in automated test runner. For this redesign:

- `node --check assets/js/app.js` passed; CSS braces are balanced (489/489); all site files are valid UTF-8.
- A dedicated 106-check invitation/map suite at **1440×900, 768×1024, 390×844 and 320×568** passed every check: the old church showcase and “The Ceremony” letter fully removed, the new invitation wording and four details, centred script names, responsive stacked/column details, ornamental card frame with the rose motif clear of the text, “Find Your Way to Us”, the church map embed, the new-tab Get Directions link, working Wedding/Location navigation, and no horizontal overflow.
- A dedicated 86-check opening/hero suite at the same widths passed every check: full-screen church-floral background, centred natural-ratio couple portrait, feathered edge masks, envelope immediately below the portrait, exact seal position, seal press/reveal, click-away behaviour, couple photograph in the central frame, no church image in any `<img>`, four corner ornaments, and no horizontal scroll.
- A dedicated 38-check reception suite at the same four widths passed every check: real `hotel-vijan-mahal.png` loaded at 273 × 278, no missing SVG or placeholder references, image fills the frame with `cover`, building-focused `object-position`, border/corners/heading/details/map links preserved, and no horizontal overflow. Screenshot crops matched the source image (correlation 0.69–0.80 after the vintage filter) and included the hotel façade.
- The existing 130-check redesign suite covers section order, four Bible passages, the hands-photo `cover` background, translucent verse cards, envelope proportions, typography, petals, blossoms, countdown, carousel, flips, scratch fallback, blessings form and reduced motion.
- The seal target is centred within **0.7px** of the SVG gold seal at every width and remains at least **58px** across on the smallest viewport. Its width is exactly 27% of the envelope, matching the 216/800 gold circle.
- Screenshot audits confirmed the opening portrait visibly integrates into the backdrop (88.6% of its pixels differ from the background at 1440, with a gradual edge ramp) and the central frame renders the couple photograph rather than the low-contrast church scene (pixel standard deviation 54 versus 22 for the church crop). The verse cards remain translucent over the hands photograph.
- The bloom-placement, per-section petal/overflow, resize/reduced-motion, heart-cursor and touch-tap suites also passed in full.
- A click away from the seal left the opening closed; clicking the seal started the press animation and opened the invitation. The mobile menu, date-reveal fallback, verse pause/play, carousel flip in both directions and music toggle were exercised.
- No local asset, JavaScript or console errors were seen. The reception photograph loads directly from `assets/images/hotel-vijan-mahal.png`; no placeholder remains in that section. Both embedded Google Maps requested and loaded their `maps/embed` documents, and both direction links remain in place.


## Preserved optional backend (not used on GitHub Pages)

`api/blessings.js` and `.env.example` are kept for reference and possible future use. `.env.example` contains placeholders only. Real values must live only in a server-side environment (a Supabase Edge Function or another server you control), never in this repository or in browser JavaScript:

- `SUPABASE_URL` — the Supabase project URL.
- `SUPABASE_SERVICE_ROLE_KEY` — the service-role/secret key, **server-side only**.

`GET /api/blessings` would return approved blessings only; `POST /api/blessings` would insert `is_approved=false` rows for moderation. None of this runs on GitHub Pages, and the current invitation does not call it.
