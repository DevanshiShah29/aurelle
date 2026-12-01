# Aurelle — Personal Wardrobe & Trip Outfit Planner

A feminine, minimal digital wardrobe for styling real clothes across a trip. Built with React, TypeScript and Vite.

## Run it

```bash
npm install
npm run dev
```

Open `http://localhost:4173`. `npm run dev` starts both the Vite dev server and a small local API that writes your wardrobe to SQLite at `data/aurelle.db`. The dev server is fixed to that port so your saved wardrobe stays available. To make a production build:

```bash
npm run build
npm run preview
```

`npm run preview` also starts the API. If you only want the database API (for example while running Vite separately), use `npm run api`.

## What is included

- **Digital wardrobe** — add pieces from a photo *or* by pasting a direct image link, organise them into eight categories, and edit, replace or delete them at any time. The item name is pre-filled from the file name or image URL when possible, and only when you have not typed one yourself. Backgrounds are removed automatically on-device so every piece becomes a clean cut-out. Every piece gets a unique ID (`T1`, `SK2`, `SH1`, and so on).
- **Owned vs wishlist** — every piece can be marked **I own this** (the default, so regular clothing stays effortless) or **Wishlist**. Ownership is separate from favourite and other wardrobe status: wishlist pieces stay available for outfit inspiration, carry a quiet "Wishlist" marker wherever they appear, and can be filtered alongside category and colour. Existing pieces read as owned automatically.
- **Colour-coded wardrobe** — every piece has a dominant colour and can keep up to four extra colours for prints, stripes and trims. The colour is detected from a new photo on-device (and can always be adjusted or set manually). A calm swatch row filters by colour family — neutrals, browns, reds, pinks, oranges, yellows, greens, blues, purples, metallics and multicolour — and "Colour groups" sorting files the wardrobe into those same families without changing the usual grid. A small **Auto-fill missing colours** action updates legacy pieces with a blank or unrecognised colour, without overwriting choices you have already made.
- **Material guide** — choose fabrics from small texture thumbnails, or open the guide beside the material picker and the wardrobe's material filters. It groups fibres, weaves, constructions and hides, then explains what each fabric looks like, how it feels and how to spot it in your own clothes. Not sure is always an option: material stays optional, and a piece can be saved without one.
- **Trip planner** — an editable 9-day Uttarakhand Road Trip is preloaded for 5–13 December 2026, with the exact route, day-by-day destinations, places, scenes, activities, notes and seasonal weather estimates.
- **Route map** — a stylised map of the whole loop (Delhi → Almora → Kausani → Bhimtal → Jim Corbett → Rishikesh → Mussoorie → Delhi) with overnight stops, day trips, drive times and a day-focused "Today on the map" view on each day.
- **Scenes bank** — every day’s places are tagged as temples, lakes, forests, waterfalls, bridges, markets, viewpoints and cafés, each with a short scene note and a styling cue.
- **AI stylist with reasons** — recommends a primary and a backup outfit from your own wardrobe using the day’s forecast, scenes, walking load, temple modesty and your style profile. Every pick and every summary explains *why*, and one tap applies the look to the day.
- **Independent primary + backup styling** — each wardrobe category supports a primary choice and a backup choice independently. The same piece can be both, and changing one never changes the other.
- **Live outfit previews** — primary and backup outfits are assembled from the actual uploaded photos, with ratings for colour, weather, comfort, walking, activity and style, plus wardrobe-aware styling suggestions.
- **Outfit calendar** — a visual day-by-day calendar with both looks, completion status and quick links back into each day.
- **Local persistence** — wardrobe items, images, trips and outfit selections are saved to a SQLite database (`data/aurelle.db`) through a small local API, with IndexedDB kept as an offline cache, so CRUD changes survive reloads, browser-data clears and different browsers on the same machine. The database keeps a rolling history of the last 40 snapshots. The curated wardrobe pieces are bundled as the seed wardrobe, with transparent background-removed cut-outs, so they also appear in a fresh browser.
- **Mobile-first responsive layout** — a bottom navigation bar, full-width hero cards and two-column outfit selection on phones.

## Notes

- Uploaded photos are compressed to WebP (max 1500 px) before being stored, keeping the wardrobe fast while preserving good image quality.
- Your wardrobe lives in `data/aurelle.db` (SQLite, created on first save and excluded from git). Copy that file to back up everything, or open it with any SQLite browser to inspect items. The API keeps the last 40 snapshots in `state_history`, and `GET /api/history` lists them.
- Background removal runs entirely on-device via `@imgly/background-removal`. The AI model is downloaded once from img.ly's CDN and cached by the browser; your photos are never uploaded. Paste a **direct** image link (a `.jpg`, `.png` or `.webp` URL) — product-page links such as a Zara PDP are not images and will be rejected.
- Background removal is on by default for both uploads and pasted links; use the "Remove background automatically" toggle on an item to keep the original image instead.
- The preloaded weather values are clearly labelled **seasonal estimates** and can be edited on each day.
- The route is drawn from approximate coordinates for each stop; distances and drive times come from the supplied itinerary, not live traffic.
- The AI stylist runs on-device from a transparent scoring model (weather, scene type, walking, modesty, palette and your saved style profile). No wardrobe photos leave your device.
- The style profile starts with the requested preferences (cute skirts and dresses, feminine Pinterest-inspired looks, modest temple outfits, cold-weather layering and practical sightseeing) and can be personalised.
