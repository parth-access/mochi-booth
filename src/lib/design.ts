import { LAYOUTS, type Layout, type LayoutId, type Rect } from './layouts'
import type { Design } from './render'
import { THEMES, type PlacedSticker } from './themes'
import { FILTERS } from './filters'
import { STICKERS, stickerCanvas } from './stickers'

export function freshDesign(layout: LayoutId, theme = 'house'): Design {
  return {
    layout,
    theme,
    customColor: '#ffb3c7',
    customColor2: '#cf2f49',
    customPattern: 'checks',
    filter: 'none',
    mirror: false,
    caption: '',
    font: 'theme',
    showDate: true,
    date: new Date(),
    stickers: [],
    strokes: [],
    showThemeDeco: true,
    credit: false,
  }
}

let uid = 0
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/**
 * New stickers land where faces and the caption aren't: hugging a photo's corner, picking a corner
 * nothing else is on yet. Long word stickers sit across the gap between two photos. Users drag from there.
 */
export function placeSticker(id: string, layout: LayoutId, others: PlacedSticker[] = []): PlacedSticker {
  const L = LAYOUTS[layout]
  const c = stickerCanvas(id)
  const word = !!c && c.width / c.height > 1.4
  const unit = L.width <= 600 ? 0.32 : L.width > L.height ? 0.11 : 0.18
  const spots = word
    ? L.cells.map((a) => ({ x: a.x + a.w * (0.4 + Math.random() * 0.2), y: a.y + a.h * 0.95 }))
    : L.cells.flatMap((a) => [0.08, 0.92].flatMap((fx) => [0.14, 0.86].map((fy) => ({ x: a.x + a.w * fx, y: a.y + a.h * fy }))))
  const free = spots.filter((p) => others.every((o) => Math.hypot(o.x * L.width - p.x, o.y * L.height - p.y) > unit * L.width * 0.8))
  const p = pick(free.length ? free : spots)
  return { uid: `st${uid++}`, id, x: p.x / L.width, y: p.y / L.height, size: word ? unit * 1.85 : unit, rot: Math.round((Math.random() - 0.5) * 30) }
}

/** The photo slot (or caption area, last) a point sits in, or the nearest one. */
function regionAt(L: Layout, x: number, y: number) {
  const gap = (r: Rect) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h))
  const all = [...L.cells, L.footer]
  return all.reduce((best, r, i) => (gap(r) < gap(all[best]) ? i : best), 0)
}

/**
 * Change the paper and take the decorations along. Papers differ in shape, so each sticker follows
 * the photo it sits on, and the drawing on a photo moves and scales as one piece without stretching.
 */
export function refit(d: Design, to: LayoutId): Design {
  if (to === d.layout) return d
  const A = LAYOUTS[d.layout]
  const B = LAYOUTS[to]
  const move = (i: number, x: number, y: number) => {
    const a = i < A.cells.length ? A.cells[i] : A.footer
    const b = i < A.cells.length ? B.cells[i % B.cells.length] : B.footer
    return { x: b.x + ((x - a.x) / a.w) * b.w, y: b.y + ((y - a.y) / a.h) * b.h, k: Math.sqrt((b.w * b.h) / (a.w * a.h)) }
  }
  const keep = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

  const stickers = d.stickers.map((s) => {
    const x = s.x * A.width
    const y = s.y * A.height
    const m = move(regionAt(A, x, y), x, y)
    return { ...s, x: keep(m.x / B.width, 0, 1), y: keep(m.y / B.height, 0, 1), size: keep((s.size * A.width * m.k) / B.width, 0.04, 1.4) }
  })

  const boxes = d.strokes.map((s) => {
    const xs = s.pts.filter((_, i) => i % 2 === 0).map((v) => v * A.width)
    const ys = s.pts.filter((_, i) => i % 2 === 1).map((v) => v * A.height)
    const b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
    return { ...b, region: regionAt(A, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) }
  })
  const strokes = d.strokes.map((s, i) => {
    const mates = boxes.filter((b) => b.region === boxes[i].region)
    const x0 = Math.min(...mates.map((b) => b.x0))
    const x1 = Math.max(...mates.map((b) => b.x1))
    const y0 = Math.min(...mates.map((b) => b.y0))
    const y1 = Math.max(...mates.map((b) => b.y1))
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    const m = move(boxes[i].region, cx, cy)
    // A line down a whole strip has to shrink to fit across a short sheet.
    const k = Math.min(m.k, B.width / Math.max(1, x1 - x0), B.height / Math.max(1, y1 - y0))
    const hw = ((x1 - x0) / 2) * k
    const hh = ((y1 - y0) / 2) * k
    const nx = keep(m.x, hw, B.width - hw)
    const ny = keep(m.y, hh, B.height - hh)
    return {
      ...s,
      size: (s.size * Math.min(A.width, A.height) * k) / Math.min(B.width, B.height),
      pts: s.pts.map((v, j) => (j % 2 ? (ny + (v * A.height - cy) * k) / B.height : (nx + (v * A.width - cx) * k) / B.width)),
    }
  })
  return { ...d, layout: to, stickers, strokes }
}

/** "Surprise me": a new frame, a look and a few stickers. Text, drawings and photos stay put. */
export function surprise(d: Design): Design {
  const themes = THEMES.filter((t) => t.id !== d.theme && t.id !== 'custom')
  const cat = pick(['mochi', 'cute', 'y2k'])
  const pool = STICKERS.filter((s) => s.cat === cat)
  const stickers: PlacedSticker[] = []
  for (let i = 2 + Math.floor(Math.random() * 3); i > 0; i--) stickers.push(placeSticker(pick(pool).id, d.layout, stickers))
  return {
    ...d,
    theme: pick(themes).id,
    filter: Math.random() < 0.35 ? 'none' : pick(FILTERS).id,
    font: 'theme',
    showThemeDeco: true,
    stickers,
  }
}
