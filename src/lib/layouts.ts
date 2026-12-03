// All geometry is in "print pixels" at 300 DPI. Rendering multiplies by a scale factor.

export type LayoutId = 'strip4' | 'strip3' | 'grid4' | 'polaroid'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Layout {
  id: LayoutId
  name: string
  blurb: string
  shots: number
  width: number
  height: number
  cells: Rect[]
  /** Area under the photos used for caption + date. */
  footer: Rect
  /** Physical size, for the print exports. */
  inches: { w: number; h: number }
}

function strip(id: LayoutId, name: string, blurb: string, n: number): Layout {
  const W = 600
  const H = 1800
  const m = 40
  const gap = 22
  const footerH = 250
  const cellW = W - m * 2
  const cellH = (H - m - footerH - gap * (n - 1)) / n
  const cells = Array.from({ length: n }, (_, i) => ({ x: m, y: m + i * (cellH + gap), w: cellW, h: cellH }))
  return {
    id,
    name,
    blurb,
    shots: n,
    width: W,
    height: H,
    cells,
    footer: { x: m, y: H - footerH, w: cellW, h: footerH },
    inches: { w: 2, h: 6 },
  }
}

function grid(): Layout {
  const W = 1200
  const H = 1800
  const m = 64
  const gap = 28
  const footerH = 300
  const cellW = (W - m * 2 - gap) / 2
  const cellH = (H - m - footerH - gap) / 2
  const cells: Rect[] = []
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) cells.push({ x: m + c * (cellW + gap), y: m + r * (cellH + gap), w: cellW, h: cellH })
  return {
    id: 'grid4',
    name: 'Grid',
    blurb: '4 photos · 4×6 print',
    shots: 4,
    width: W,
    height: H,
    cells,
    footer: { x: m, y: H - footerH, w: W - m * 2, h: footerH },
    inches: { w: 4, h: 6 },
  }
}

function polaroid(): Layout {
  const W = 1200
  const H = 1440
  const m = 70
  const cell = W - m * 2
  return {
    id: 'polaroid',
    name: 'Polaroid',
    blurb: '1 photo · instant-film look',
    shots: 1,
    width: W,
    height: H,
    cells: [{ x: m, y: m, w: cell, h: cell }],
    footer: { x: m, y: m + cell, w: cell, h: H - m - cell },
    inches: { w: 4, h: 4.8 },
  }
}

export const LAYOUTS: Record<LayoutId, Layout> = {
  strip4: strip('strip4', 'Classic strip', '4 photos · 2×6 strip', 4),
  strip3: strip('strip3', 'Mini strip', '3 photos · 2×6 strip', 3),
  grid4: grid(),
  polaroid: polaroid(),
}

export const LAYOUT_ORDER: LayoutId[] = ['strip4', 'strip3', 'grid4', 'polaroid']

export function cellAspect(layout: Layout) {
  const c = layout.cells[0]
  return c.w / c.h
}
