// Turn the generated markdown into a self-contained HTML gallery.
// Images stay remote (Wikimedia); nothing is downloaded into the project.
import { readFileSync, writeFileSync } from 'node:fs'

const md = readFileSync(process.argv[2], 'utf8')
const lines = md.split('\n')

const days = []
let day = null
let spot = null

for (const raw of lines) {
  const line = raw.trimEnd()
  const dayMatch = line.match(/^## Day (\d+) - (\S+)$/)
  if (dayMatch) {
    day = { n: dayMatch[1], date: dayMatch[2], spots: [] }
    days.push(day)
    continue
  }
  if (line.startsWith('## ')) { day = null; continue }
  if (!day) continue

  const spotMatch = line.match(/^### (.+)$/)
  if (spotMatch) {
    spot = { name: spotMatch[1], kind: '', style: '', note: '', images: [] }
    day.spots.push(spot)
    continue
  }
  if (!spot) continue

  const kindMatch = line.match(/^\*(.+?)\* - (.+)$/)
  if (kindMatch) { spot.kind = kindMatch[1]; spot.style = kindMatch[2]; continue }
  if (line.startsWith('> ')) { spot.note = line.slice(2); continue }

  const imgMatch = line.match(/^!\[[^\]]*\]\((\S+)\)$/)
  if (imgMatch) { spot.images.push({ src: imgMatch[1], credit: '' }); continue }

  const creditMatch = line.match(/^<sub>\[(.+?)\]\((\S+?)\) - (.+?) - (.+?)<\/sub>$/)
  if (creditMatch && spot.images.length) {
    const last = spot.images[spot.images.length - 1]
    last.title = creditMatch[1]
    last.page = creditMatch[2]
    last.credit = `${creditMatch[3]} - ${creditMatch[4]}`
  }
}

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const spotHtml = (s) => `
      <section class="spot">
        <header>
          <h3>${esc(s.name)}</h3>
          <p class="kind">${esc(s.kind)}${s.kind && s.style ? ' · ' : ''}${esc(s.style)}</p>
          ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
        </header>
        <div class="grid">
          ${s.images
            .map(
              (i) => `<figure>
            <a href="${esc(i.page || i.src)}" target="_blank" rel="noopener"><img src="${esc(i.src)}" alt="${esc(s.name)}" loading="lazy"></a>
            <figcaption>${esc(i.credit || 'Wikimedia Commons')}</figcaption>
          </figure>`,
            )
            .join('\n          ')}
        </div>
      </section>`

const body = days
  .map(
    (d) => `
    <section class="day">
      <h2>Day ${d.n} <span>${esc(d.date)}</span></h2>
      ${d.spots.map(spotHtml).join('\n')}
    </section>`,
  )
  .join('\n')

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uttarakhand sightseeing - visual reference</title>
<style>
  :root { --ink:#2c2925; --muted:#6f675e; --line:#e4ded4; --bg:#faf7f2; --card:#fff; --accent:#8a6a4a; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--ink);
         font:16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
  .wrap { max-width:1180px; margin:0 auto; padding:48px 24px 80px; }
  h1 { font-size:30px; font-weight:600; letter-spacing:-.02em; margin:0 0 8px; }
  .lede { color:var(--muted); margin:0 0 8px; max-width:70ch; }
  .day { margin-top:56px; border-top:1px solid var(--line); padding-top:28px; }
  .day h2 { font-size:14px; text-transform:uppercase; letter-spacing:.12em; color:var(--accent);
            font-weight:600; margin:0 0 24px; }
  .day h2 span { color:var(--muted); font-weight:400; letter-spacing:.04em; }
  .spot { background:var(--card); border:1px solid var(--line); border-radius:14px;
          padding:22px 22px 18px; margin-bottom:22px; }
  .spot h3 { margin:0 0 6px; font-size:19px; font-weight:600; }
  .kind { margin:0; color:var(--muted); font-size:14px; }
  .note { margin:10px 0 0; font-size:14px; color:var(--accent); background:#f6efe4;
          border-left:2px solid var(--accent); padding:8px 12px; border-radius:0 6px 6px 0; }
  .grid { display:grid; gap:14px; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); margin-top:18px; }
  figure { margin:0; }
  figure img { width:100%; height:190px; object-fit:cover; border-radius:10px;
               background:#efe9e0; display:block; }
  figcaption { font-size:11.5px; color:var(--muted); margin-top:6px; line-height:1.4; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Uttarakhand Road Trip - visual reference</h1>
  <p class="lede">5-13 Dec 2026. Photos from Wikimedia Commons to show the vibe of each stop, next to what the outfit needs to do there. Click any photo to open its source page.</p>
  ${body}
</div>
</body>
</html>
`

writeFileSync(process.argv[3], html)
const imgs = days.flatMap((d) => d.spots.flatMap((s) => s.images))
console.log(`days=${days.length} spots=${days.flatMap((d) => d.spots).length} images=${imgs.length}`)
