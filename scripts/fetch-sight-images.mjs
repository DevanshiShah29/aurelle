const SPOTS = [
  { day: 1, date: '2026-12-05', name: 'Kathgodam (Kumaon foothills)', kind: 'viewpoint', q: 'Kathgodam', fb: 'Kathgodam town', ex: /Enfield/i, note: 'A transit halt - the station and town stand in for the foothills drive.', style: 'A light knit you can shed as the afternoon warms up.' },
  { day: 1, date: '2026-12-05', name: 'Almora ridge', kind: 'hill town', q: 'Almora town', fb: 'Almora Uttarakhand', style: 'Add a warm wrap for the resort evening.' },
  { day: 2, date: '2026-12-06', name: 'Bright End Corner', kind: 'viewpoint', q: 'Almora Himalaya panorama', fb: 'Almora view', ex: /temple|cave|bell/i, note: 'Commons has no photo of the viewpoint itself - these are the Almora ridge and Nanda Devi views it looks out on.', style: 'Layers you can peel off as the sun climbs.' },
  { day: 2, date: '2026-12-06', name: 'Chitai Golu Devta Temple', kind: 'temple', q: 'Chitai Golu Devta', fb: 'Golu Devta temple Almora', style: 'Covered shoulders and a longer hem keep it temple-easy.' },
  { day: 2, date: '2026-12-06', name: 'Jageshwar Dham', kind: 'forest temple', q: 'Jageshwar Dham', fb: 'Jageshwar temples', style: 'Cushioned shoes for the forest path and a knit for the shade.' },
  { day: 2, date: '2026-12-06', name: 'Kausani & Nanda Devi view', kind: 'viewpoint', q: 'Kausani', fb: 'Kausani Nanda Devi', style: 'A photogenic midi or maxi in a soft, earthy palette.' },
  { day: 3, date: '2026-12-07', name: 'Bhimtal Lake & island', kind: 'lake', q: 'Bhimtal lake', fb: 'Bhimtal', style: 'A pretty daytime look that moves from a boat to a cafe.' },
  { day: 3, date: '2026-12-07', name: 'Sattal', kind: 'lake', q: 'Sattal lake', fb: 'Sattal Uttarakhand', style: 'A light layer for the water breeze and grippy shoes.' },
  { day: 3, date: '2026-12-07', name: 'Naukuchiatal', kind: 'lake', q: 'Naukuchiatal', fb: 'Naukuchiatal lake', style: 'A soft colour that photographs well against the water.' },
  { day: 4, date: '2026-12-08', name: 'Corbett Falls', kind: 'waterfall', q: 'Corbett Falls', fb: 'Corbett falls Ramnagar', style: 'Closed shoes you do not mind getting a little damp.' },
  { day: 4, date: '2026-12-08', name: 'Garjiya Devi Temple', kind: 'temple', q: 'Garjiya Devi', fb: 'Garjiya temple Kosi river', style: 'Modest layers and shoes that are easy to slip off.' },
  { day: 4, date: '2026-12-08', name: 'Corbett Museum', kind: 'hill town', q: 'Corbett Museum Kaladhungi', fb: 'Corbett house Kaladhungi', note: 'The museum is inside this Kaladhungi house, and it is the only Commons photo of it.', style: 'A relaxed, put-together look for a slow afternoon.' },
  { day: 4, date: '2026-12-08', name: 'Jungle safari (optional)', kind: 'wildlife', q: 'Jim Corbett National Park jeep safari', fb: 'Jim Corbett National Park', style: 'Earthy tones, no bright white, and a warm layer for the open jeep.' },
  { day: 5, date: '2026-12-09', name: 'Triveni Ghat', kind: 'river', q: 'Triveni Ghat Rishikesh', fb: 'Triveni Ghat', style: 'Modest, easy layers and shoes you can slip off at the ghat.' },
  { day: 5, date: '2026-12-09', name: 'Parmarth Niketan', kind: 'ashram', q: 'Parmarth Niketan', fb: 'Parmarth Niketan ashram', style: 'A calm, covered silhouette for the ashram courtyard.' },
  { day: 5, date: '2026-12-09', name: 'Ganga Aarti', kind: 'aarti', q: 'Ganga Aarti Rishikesh', fb: 'Ganga aarti Haridwar', style: 'A warm shawl over your layers for the cool riverside breeze.' },
  { day: 6, date: '2026-12-10', name: 'Lakshman Jhula', kind: 'bridge', q: 'Lakshman Jhula', fb: 'Laxman Jhula Rishikesh', style: 'A crossbody bag keeps your hands free on the bridge.' },
  { day: 6, date: '2026-12-10', name: 'Ram Jhula', kind: 'bridge', q: 'Ram Jhula Rishikesh', fb: 'Ram Jhula', style: 'Cushioned shoes for the walk between the two bridges.' },
  { day: 6, date: '2026-12-10', name: 'Beatles Ashram', kind: 'ashram', q: 'Beatles Ashram Rishikesh', fb: 'Chaurasi Kutia ashram', style: 'A playful, photogenic layer that stands out against the murals.' },
  { day: 6, date: '2026-12-10', name: 'Neem Karoli Baba Ashram', kind: 'ashram', q: 'Neem Karoli Baba Ashram Rishikesh', fb: 'Neem Karoli ashram', ex: /Vrindavan/i, note: "Most Commons photos show Kainchi Dham, the guru's main ashram; the Rishikesh one looks similar.", style: 'Keep it modest and simple out of respect.' },
  { day: 6, date: '2026-12-10', name: 'Handicraft markets', kind: 'market', q: 'Rishikesh bazaar', fb: 'Rishikesh shopping street', ex: /ashram|guesthouse/i, note: 'Generic Rishikesh lane shots - the closest Commons has to the ghat-side stalls.', style: 'A hands-free bag and a light layer for the evening.' },
  { day: 7, date: '2026-12-11', name: 'Sahastradhara', kind: 'waterfall', q: 'Sahastradhara waterfall', fb: 'Sahastradhara Dehradun', style: 'Shoes with grip and a layer you can take off in the sun.' },
  { day: 7, date: '2026-12-11', name: "Robber's Cave", kind: 'adventure', q: "Robber's Cave Dehradun", fb: 'Gucchupani cave', ex: /information board|welcome gate/i, style: 'Quick-dry trousers and a bag that can handle a splash.' },
  { day: 7, date: '2026-12-11', name: 'Mall Road, Mussoorie', kind: 'hill town', q: 'Mall Road Mussoorie', fb: 'Mussoorie mall road', ex: /statue/i, style: 'A polished layer and a scarf for the evening stroll.' },
  { day: 7, date: '2026-12-11', name: 'Kulri Bazaar', kind: 'market', q: 'Kulri Bazaar Mussoorie', fb: 'Mussoorie bazaar', style: 'Comfortable shoes and a warm knit for the shaded lanes.' },
  { day: 8, date: '2026-12-12', name: 'Kempty Falls', kind: 'waterfall', q: 'Kempty Falls', fb: 'Kempty falls Mussoorie', style: 'Shoes with grip for wet stone, and a layer that dries fast.' },
  { day: 8, date: '2026-12-12', name: 'Gun Hill', kind: 'viewpoint', q: 'Gun Hill Mussoorie', fb: 'Mussoorie ropeway', ex: /Sussex|Horam|Chiddingly|geograph/i, style: 'Your warmest layer - it is exposed and windy up here.' },
  { day: 8, date: '2026-12-12', name: 'Company Garden', kind: 'garden', q: 'Company Garden Mussoorie', fb: 'Botanical garden Mussoorie', style: 'A soft colour that photographs well among the flowers.' },
  { day: 8, date: '2026-12-12', name: 'Lal Tibba', kind: 'viewpoint', q: 'Lal Tibba', fb: 'Lal Tibba Mussoorie', style: 'A proper coat, a knit and something warm for your ears.' },
  { day: 8, date: '2026-12-12', name: 'Landour', kind: 'cafe', q: 'Landour Mussoorie', fb: 'Landour', style: 'A bookish, cosy look for a slow cafe afternoon.' },
]

const UA = 'TripPlanner/1.0 (local itinerary research; contact: dev@localhost)'
const WANT = 4

// Drop historical plates, maps, signboards, UK geograph shots and obvious non-scenery.
const BAD = /(18\d\d|19[0-3]\d|map of|information board|welcome gate|geograph\.org\.uk)/i

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clean = (u) => u.split('?')[0]

// Full-size originals on upload.wikimedia.org get rate-limited (429);
// the /thumb/ path is reliable, so build one when the API omits thumburl.
function thumbFrom(url, width = 800) {
  const m = url.match(
    /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/,
  )
  if (!m) return url
  const [, base, a, ab, file] = m
  return `${base}/thumb/${a}/${ab}/${file}/${width}px-${file}`
}

async function search(q, limit = 20) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
    `&gsrsearch=${encodeURIComponent('filetype:bitmap ' + q)}` +
    '&gsrnamespace=6&gsrlimit=' + limit +
    '&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=500'

  let res
  for (let attempt = 0; attempt < 6; attempt++) {
    res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) break
    await sleep(1500 * (attempt + 1))
  }
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const json = await res.json()
  const pages = Object.values(json.query?.pages ?? {})
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
  return pages
    .map((p) => {
      const info = p.imageinfo?.[0]
      if (!info) return null
      const meta = info.extmetadata ?? {}
      const title = p.title.replace(/^File:/, '')
      const thumb = info.thumburl && /\/thumb\//.test(info.thumburl) ? clean(info.thumburl) : null
      return {
        title,
        width: info.width ?? 0,
        hasThumb: Boolean(thumb),
        image:
          thumb ??
          `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(title)}?width=600`,
        page: info.descriptionurl,
        author: (meta.Artist?.value || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim() || 'Unknown',
        license: (meta.LicenseShortName?.value || '').trim() || 'See file page',
      }
    })
    .filter(Boolean)
    .filter((r) => !BAD.test(r.title))
}

const claimed = new Set()

async function gather(spot) {
  const seen = new Map()
  for (const q of [spot.q, spot.fb].filter(Boolean)) {
    try {
      for (const r of await search(q)) {
        if (spot.ex && spot.ex.test(r.title)) continue
        if (!seen.has(r.page)) seen.set(r.page, r)
      }
    } catch (e) {
      /* try the fallback query */
    }
    if (seen.size >= WANT) break
    await sleep(700)
  }
  // Prefer photos no other spot has already used, then allow overlap if short.
  const pool = [...seen.values()]
  const hiRes = pool.filter((r) => r.width >= 640)
  const usable = hiRes.length >= 2 ? hiRes : pool
  const fresh = usable.filter((r) => !claimed.has(r.page))
  const pick = (fresh.length >= 2 ? fresh : usable).slice(0, WANT)
  pick.forEach((r) => claimed.add(r.page))
  return { ...spot, results: pick }
}

async function pool(items, n, fn) {
  const out = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const idx = i++
        out[idx] = await fn(items[idx])
      }
    }),
  )
  return out
}

const rows = await pool(SPOTS, 2, gather)

// Second pass: retry anything that came back thin, one at a time, gently.
for (let i = 0; i < rows.length; i++) {
  if (rows[i].results.length >= 2) continue
  await sleep(2500)
  for (const q of [rows[i].q, rows[i].fb].filter(Boolean)) {
    try {
      const again = (await search(q)).filter((r) => !rows[i].ex?.test(r.title))
      if (again.length) {
        rows[i].results = again.slice(0, WANT)
        break
      }
    } catch (e) {
      await sleep(3000)
    }
  }
  if (!rows[i].results.length) console.error('STILL EMPTY:', rows[i].name)
}

let md = `# Uttarakhand Road Trip - sightseeing images\n\n`
md += `Trip: 5-13 Dec 2026. Photos are **embedded from Wikimedia Commons** (free, no API key) - nothing is downloaded into the project.\n\n`
md += `Use these to get the *vibe* of each place, then match it to the outfit note beside it. Cold-weather trip: expect 1-23 C, colder at altitude and after sunset.\n\n`

let currentDay = null
for (const r of rows) {
  if (r.day !== currentDay) {
    currentDay = r.day
    md += `\n---\n\n## Day ${r.day} - ${r.date}\n\n`
  }
  md += `### ${r.name}\n\n`
  md += `*${r.kind}* - ${r.style}\n\n`
  if (r.note) md += `> ${r.note}\n\n`
  if (!r.results.length) {
    md += `_No Commons photos found. Try a manual search on Google Images._\n\n`
    continue
  }
  for (const img of r.results) {
    // Use the API-provided thumbnail path (Wikimedia only serves a fixed set of
    // widths, so hand-rewriting the size returns 400s), on the canonical host.
    const src = img.image.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/')
    md += `![${r.name}](${src})\n\n`
    md += `<sub>[${img.title}](${img.page}) - ${img.author} - ${img.license}</sub>\n\n`
  }
  md += `\n`
}

const total = rows.reduce((n, r) => n + r.results.length, 0)
const thin = rows.filter((r) => r.results.length < 3).map((r) => r.name)

md += `\n---\n\n## What the vibe means for packing\n\n`
md += `Six repeating settings across the nine days - dress for the pattern, not 30 separate outfits.\n\n`
md += `| Setting | Spots | The vibe | Pack |\n|---|---|---|---|\n`
md += `| Temples & ashrams | Chitai Golu Devta, Jageshwar Dham, Garjiya Devi, Parmarth Niketan, Neem Karoli, Beatles Ashram | Quiet stone, bells, courtyards, murals | Covered shoulders, longer hems, shoes that slip off |\n`
md += `| Waterfalls & caves | Corbett Falls, Sahastradhara, Kempty Falls, Robber's Cave | Wet rock, spray, cold water | Grippy closed shoes, quick-dry bottoms, splash-proof bag |\n`
md += `| Viewpoints | Bright End Corner, Kausani, Gun Hill, Lal Tibba | Open ridge, wind, snow peaks | Warmest layer, windproof outer, something for your ears |\n`
md += `| Lakes | Bhimtal, Sattal, Naukuchiatal | Still blue water, pine hills | Light layer for the breeze, blues/ivory/sage photograph best |\n`
md += `| Hill-town markets | Rishikesh handicrafts, Mall Road, Kulri Bazaar | Crowded lanes, shaded shops | Hands-free crossbody, cushioned shoes, knit for the shade |\n`
md += `| Jungle | Jim Corbett safari, Corbett Museum | Dust, sal forest, open jeep | Khaki/olive/earth tones, no bright white, extra warm layer at dawn |\n\n`
md += `Temperatures sit around 1-23 C: coldest at Lal Tibba and Gun Hill in the morning, mildest in the Corbett plains. Everything is layerable.\n\n`

md += `\n---\n\n**${rows.length} spots, ${total} image links.**\n`
if (thin.length) md += `\nThin results (fewer than 3 photos): ${thin.join(', ')}.\n`

process.stdout.write(md)
