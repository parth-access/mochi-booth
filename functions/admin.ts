import { dayOf, type Context } from './_shared'

const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' }
const DAYS = 30

/** Compares digests, so the time taken says nothing about how much of the password was right. */
async function same(a: string, b: string) {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
  const [x, y] = await Promise.all([hash(a), hash(b)])
  return x.reduce((diff, v, i) => diff | (v ^ y[i]), 0) === 0
}

/** The password from the browser's own sign-in box. Any user name works. */
function given(request: Request) {
  const [kind, code] = (request.headers.get('authorization') ?? '').split(' ')
  if (kind !== 'Basic' || !code) return null
  try {
    const text = new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)))
    return text.slice(text.indexOf(':') + 1)
  } catch {
    return null
  }
}

export async function onRequestGet({ request, env }: Context) {
  if (!env.ADMIN_PASSWORD) return new Response('The admin page is locked until ADMIN_PASSWORD is set. See "Visitor counts" in the README.', { status: 503, headers: HEADERS })
  const password = given(request)
  if (password === null || !(await same(password, env.ADMIN_PASSWORD)))
    return new Response('Wrong password.', { status: 401, headers: { ...HEADERS, 'www-authenticate': 'Basic realm="mochi booth admin", charset="UTF-8"' } })

  const { results } = await env.DB.prepare('SELECT day, event, n FROM counts ORDER BY day').all<{ day: string; event: string; n: number }>()
  const by = new Map<string, Record<string, number>>()
  for (const r of results) by.set(r.day, { ...by.get(r.day), [r.event]: r.n })
  const now = Date.now()
  const days = Array.from({ length: DAYS }, (_, i) => {
    const day = dayOf(new Date(now - (DAYS - 1 - i) * 86_400_000))
    const c = by.get(day)
    return { day, visits: c?.visit ?? 0, savers: c?.saver ?? 0, saves: c?.save ?? 0 }
  })
  const all = { visits: 0, savers: 0, saves: 0 }
  for (const c of by.values()) {
    all.visits += c.visit ?? 0
    all.savers += c.saver ?? 0
    all.saves += c.save ?? 0
  }
  // The site's own stylesheet brings its fonts and colours.
  const home = await env.ASSETS.fetch(new URL('/', request.url)).then((r) => r.text())
  const css = home.match(/href="(\/assets\/[^"]+\.css)"/)?.[1] ?? ''
  return new Response(page(days, all, css), { headers: { ...HEADERS, 'content-type': 'text/html; charset=utf-8' } })
}

type Totals = { visits: number; savers: number; saves: number }
type Day = Totals & { day: string }

const num = (n: number) => n.toLocaleString('en-IN')
const label = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const share = (t: Totals) => (t.visits ? `${Math.min(100, Math.round((t.savers / t.visits) * 100))}%` : '–')

/** A round number at or above the tallest bar. */
function top(max: number) {
  if (max <= 4) return 4
  const unit = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 4, 6, 8, 10].map((k) => k * unit).find((v) => v >= max)!
}

function chart(days: Day[]) {
  const W = 900
  const H = 260
  const base = H - 28
  const left = 44
  const step = (W - left) / days.length
  const w = Math.min(12, (step - 6) / 2)
  const max = top(Math.max(...days.flatMap((d) => [d.visits, d.savers])))
  const y = (v: number) => base - (v / max) * (base - 12)
  const bar = (x: number, v: number, c: string) => {
    if (!v) return ''
    const t = y(v)
    const r = Math.min(4, base - t)
    return `<path class="${c}" d="M${x} ${base}V${t + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${base}z"/>`
  }
  const grid = [0, 0.5, 1].map((k) => `<line x1="${left}" x2="${W}" y1="${y(max * k)}" y2="${y(max * k)}"/><text x="${left - 8}" y="${y(max * k) + 4}" text-anchor="end">${num(max * k)}</text>`).join('')
  const cols = days
    .map((d, i) => {
      const x = left + i * step
      const mid = x + step / 2
      const tick = (days.length - 1 - i) % 7 === 0 ? `<text x="${i === days.length - 1 ? W : mid}" y="${H - 6}" text-anchor="${i === days.length - 1 ? 'end' : 'middle'}">${label(d.day)}</text>` : ''
      return `<g class="day" data-tip="${label(d.day)}|${num(d.visits)}|${num(d.savers)}"><rect class="hit" x="${x}" y="0" width="${step}" height="${base}"/>${bar(mid - w - 1, d.visits, 'v')}${bar(mid + 1, d.savers, 's')}${tick}</g>`
    })
    .join('')
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visits and visits that saved a strip, per day. The same numbers are in the table below.">${grid}${cols}</svg>`
}

function page(days: Day[], all: Totals, css: string) {
  const today = days[days.length - 1]
  const card = (name: string, t: Totals) =>
    `<section><h2>${name}</h2><dl><div><dt>Visits</dt><dd>${num(t.visits)}</dd></div><div><dt>Saved a strip</dt><dd>${num(t.savers)}</dd></div></dl><p>${share(t)} of visits saved one. ${num(t.saves)} ${t.saves === 1 ? 'file' : 'files'} in total.</p></section>`
  const rows = [...days].reverse().map((d) => `<tr><th scope="row">${label(d.day)}</th><td>${num(d.visits)}</td><td>${num(d.savers)}</td><td>${num(d.saves)}</td></tr>`).join('')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#2b0a13">
<title>Visitor counts: mochi booth</title><link rel="icon" href="/favicon.svg">${css && `<link rel="stylesheet" href="${css}">`}
<style>
body{margin:0;background:#2b0a13;color:#fff5ec;font-family:'M PLUS Rounded 1c',ui-rounded,system-ui,sans-serif}
main{max-width:1000px;margin:0 auto;padding:2.5rem 1.25rem 4rem;font-variant-numeric:tabular-nums}
h1{font-size:clamp(2rem,6vw,3.25rem);line-height:1.1;margin:0}
.soft{color:#e9bdb6}.note{margin:1.25rem 0 0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:1rem;margin:2rem 0 1rem}
section{background:#3d101c;border-radius:1.5rem;padding:1.5rem}
h2{font-size:1.25rem;margin:0}
dl{display:flex;gap:2.5rem;margin:1rem 0 .75rem}
dt{color:#e9bdb6;font-weight:700}
dd{margin:0;font-family:'Mochiy Pop One',sans-serif;font-size:2.75rem;line-height:1.2;font-variant-numeric:normal}
section p{margin:0;color:#e9bdb6}
.plot{position:relative;overflow-x:auto;margin-top:1rem}
svg{display:block;width:100%;min-width:640px}
svg line{stroke:#6b2c3e}
svg text{fill:#e9bdb6;font-size:13px;font-weight:500}
.v,.key .v{fill:#cf2f49;background:#cf2f49}.s,.key .s{fill:#8d70d6;background:#8d70d6}
.hit{fill:transparent}.day:hover .hit{fill:#581a2b}
.key{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;margin-top:.5rem}
.key i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:.5rem}
#tip{position:fixed;pointer-events:none;background:#fff5ec;color:#2b0a13;border-radius:.75rem;padding:.6rem .9rem;font-weight:700;white-space:pre;transform:translate(-50%,calc(-100% - 12px))}
summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;margin-top:1rem}
table{width:100%;border-collapse:collapse}
th,td{text-align:right;padding:.55rem .25rem;border-top:1px solid #581a2b;font-weight:500}
thead th{border:0;color:#e9bdb6;font-weight:700}th:first-child{text-align:left}
</style></head><body><main>
<h1>Visitor counts</h1>
<div class="cards">${card('Today', today)}${card('Since counting began', all)}</div>
<section><h2>Last ${DAYS} days</h2>
<div class="key"><span><i class="v"></i>Visits</span><span><i class="s"></i>Saved a strip</span></div>
<div class="plot">${chart(days)}</div>
<details><summary>Show the numbers</summary><table><thead><tr><th scope="col">Day</th><th scope="col">Visits</th><th scope="col">Saved a strip</th><th scope="col">Files saved</th></tr></thead><tbody>${rows}</tbody></table></details></section>
<p class="soft note">A visit is one browser tab, so someone who comes back later counts again. Days start at midnight in India. This browser is no longer counted, because you opened this page in it.</p>
</main><div id="tip" hidden></div>
<script>
try{localStorage.setItem('pb.uncounted','1')}catch{}
const tip=document.getElementById('tip'),plot=document.querySelector('.plot');plot.scrollLeft=plot.scrollWidth
plot.addEventListener('pointermove',show);plot.addEventListener('pointerdown',show);plot.addEventListener('pointerleave',()=>tip.hidden=true)
function show(e){const d=e.target.closest('.day');tip.hidden=!d;if(!d)return;const[a,b,c]=d.dataset.tip.split('|');tip.textContent=a+'\\nVisits: '+b+'\\nSaved a strip: '+c;tip.style.left=Math.max(90,Math.min(innerWidth-90,e.clientX))+'px';tip.style.top=Math.max(100,e.clientY)+'px'}
</script></body></html>`
}
