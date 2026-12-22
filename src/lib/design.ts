import { LAYOUTS, type LayoutId } from './layouts'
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
