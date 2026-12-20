# Aurelle — Personal Wardrobe & Trip Outfit Planner

A feminine, minimal digital wardrobe for styling real clothes across a trip. Built with React, TypeScript and Vite.

## Run it

```bash
npm install
npm run dev
```

Open `http://localhost:4173`. `npm run dev` starts both the Vite dev server and a small local API. The API writes to Neon Postgres when `DATABASE_URL` is present (pulled into `.env.local` by `neon deploy`) and falls back to SQLite at `data/aurelle.db` offline. The dev server is fixed to that port so your saved wardrobe stays available. To make a production build:

```bash
npm run build
npm run preview
```

`npm run preview` also starts the API. If you only want the database API (for example while running Vite separately), use `npm run api`.

## Hosted database (Neon)

Aurelle uses Neon Postgres for the wardrobe, photos, trips and outfit selections, so the same data opens on every device and survives a rebuild or redeploy.

- The project is linked by `.neon`; `neon.ts` declares the branch policy.
- `neon deploy` applies the policy and pulls `DATABASE_URL` (pooled, used by the API) and `DATABASE_URL_UNPOOLED` (direct, used for schema) into `.env.local`.
- On startup the API creates `aurelle_state`, `aurelle_images` and `aurelle_state_history` if they do not exist.
- Uploaded cut-outs are deduplicated by SHA-256, stored as `bytea` in `aurelle_images`, and served from stable `/api/images/<hash>` URLs with immutable year-long caching. Reloading or rebuilding never re-uploads or re-downloads the same image.
- `GET /api/events` streams state revisions over server-sent events, so other tabs and devices update without a refresh.
- On the first Neon start, an existing `data/aurelle.db` is migrated automatically (including its inline photos).

The API uses `pg` with the pooled connection for request traffic and the direct connection only for schema setup. Without `DATABASE_URL`, or when Neon is unreachable, the app falls back to the local SQLite API and IndexedDB cache.

## What is included

- **Digital wardrobe** — add pieces from a photo *or* by pasting a direct image link, organise them into eight categories, and edit, replace or delete them at any time. The item name is pre-filled from the file name or image URL when possible, and only when you have not typed one yourself. Backgrounds are removed automatically on-device so every piece becomes a clean cut-out. Every piece gets a unique ID (`T1`, `SK2`, `SH1`, and so on).
- **Owned vs wishlist** — every piece can be marked **I own this** (the default, so regular clothing stays effortless) or **Wishlist**. Ownership is separate from favourite and other wardrobe status: wishlist pieces stay available for outfit inspiration, carry a quiet "Wishlist" marker wherever they appear, and can be filtered alongside category and colour. Existing pieces read as owned automatically.
- **Colour-coded wardrobe** — every piece has a dominant colour and can keep up to four extra colours for prints, stripes and trims. The colour is detected from a new photo on-device (and can always be adjusted or set manually). A calm swatch row filters by colour family — reds, oranges, yellows, greens, blues, purples, pinks, neutrals, browns, metallics and multicolour — and "Rainbow colour order" sorting files the wardrobe into those same families in rainbow order without changing the usual grid. A small **Auto-fill missing colours** action updates legacy pieces with a blank or unrecognised colour, without overwriting choices you have already made.
- **Material guide** — choose fabrics from small texture thumbnails, or open the guide beside the material picker and the wardrobe's material filters. It groups fibres, weaves, constructions and hides, then explains what each fabric looks like, how it feels and how to spot it in your own clothes. Not sure is always an option: material stays optional, and a piece can be saved without one.
- **Trip planner** — an editable 9-day Uttarakhand Road Trip is preloaded for 5–13 December 2026, with the exact route, day-by-day destinations, places, scenes, activities, notes and seasonal weather estimates.
- **Route map** — a stylised map of the whole loop (Delhi → Almora → Kausani → Bhimtal → Jim Corbett → Rishikesh → Mussoorie → Delhi) with overnight stops, day trips, drive times and a day-focused "Today on the map" view on each day.
- **Scenes bank** — every day’s places are tagged as temples, lakes, forests, waterfalls, bridges, markets, viewpoints and cafés, each with a short scene note and a styling cue.
- **AI stylist with reasons** — recommends a primary and a backup outfit from your own wardrobe using the day’s forecast, scenes, walking load, temple modesty and your style profile. Every pick and every summary explains *why*, and one tap applies the look to the day.
- **Independent primary + backup styling** — each wardrobe category supports a primary choice and a backup choice independently. The same piece can be both, and changing one never changes the other.
- **Live outfit previews** — primary and backup outfits are assembled from the actual uploaded photos, with ratings for colour, weather, comfort, walking, activity and style, plus wardrobe-aware styling suggestions.
- **Outfit calendar** — a visual day-by-day calendar with both looks, completion status and quick links back into each day.
- **Durable persistence** — wardrobe items, photos, trips and outfit selections live in Neon Postgres, update live across tabs and devices through server-sent events, and survive rebuilds and redeploys. Uploaded photos are content-addressed in Postgres and served from cached URLs. Without `DATABASE_URL` it falls back to the local SQLite API (`data/aurelle.db`) and IndexedDB cache. The curated wardrobe pieces are bundled as the seed wardrobe, with transparent background-removed cut-outs, so they also appear in a fresh browser.
- **Mobile-first responsive layout** — a bottom navigation bar, full-width hero cards and two-column outfit selection on phones.

## Notes

- Uploaded photos are compressed to WebP (max 1500 px) before being stored, keeping the wardrobe fast while preserving good image quality.
- Your wardrobe lives in Neon in the `aurelle_state` table, with photos in `aurelle_images`. The API keeps the last 40 snapshots per state in `aurelle_state_history`, and `GET /api/history` lists them. Without Neon, the wardrobe lives in `data/aurelle.db` (SQLite, excluded from git); copy that file to back up the fallback, or open it with any SQLite browser.
- Background removal runs entirely on-device via `@imgly/background-removal`. The AI model is downloaded once from img.ly's CDN and cached by the browser; your photos are never uploaded. Paste a **direct** image link (a `.jpg`, `.png` or `.webp` URL) — product-page links such as a Zara PDP are not images and will be rejected.
- Background removal is on by default for both uploads and pasted links; use the "Remove background automatically" toggle on an item to keep the original image instead.
- The preloaded weather values are clearly labelled **seasonal estimates** and can be edited on each day.
- The route is drawn from approximate coordinates for each stop; distances and drive times come from the supplied itinerary, not live traffic.
- The AI stylist runs on-device from a transparent scoring model (weather, scene type, walking, modesty, palette and your saved style profile). No wardrobe photos leave your device.
- The style profile starts with the requested preferences (cute skirts and dresses, feminine Pinterest-inspired looks, modest temple outfits, cold-weather layering and practical sightseeing) and can be personalised.
- **Private deployment & concurrency:** State writes use `expectedRevision` (`409 Conflict` when the server holds a newer revision, prompting clients to fetch the latest state instead of overwriting it).

## Login

The wardrobe is gated behind a single login (one username, one passphrase) so a
random visitor can't open it just by visiting the site.

- Credentials are stored server-side as a salted scrypt hash in `server/auth.mjs` — the plaintext username and passphrase never appear in the source. Set `AURELLE_USERNAME` and `AURELLE_PASSWORD` in `.env.local` (gitignored) to rotate them without editing code.
- Signing in issues a stateless, HMAC-signed session token in an `HttpOnly` cookie, and the API endpoints (`/api/state`, `/api/images`, `/api/history`, `/api/events`) reject requests that don't carry a valid session.
- `AURELLE_SESSION_SECRET` is **required in production** — the server refuses to start without it, and never falls back to a committed secret. In development a random per-process secret is generated automatically.
- Sessions expire after 30 minutes of inactivity: the client signs out on idle, and the server enforces the same expiry on the token itself.
- Login attempts are rate-limited (10 failures lock the address+username for 15 minutes). On serverless platforms this is per-instance; a shared store would be needed for a hard cross-instance cap, but it is enough to stop casual brute-forcing of a private app.
- When the API is unreachable (offline / static hosting), the app falls back to its previous local behaviour rather than blocking access.
