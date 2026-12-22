// All geometry is in "print pixels" at 300 DPI. Rendering multiplies by a scale factor.

export type LayoutId = 'strip4' | 'strip3' | 'wide' | 'grid4' | 'six' | 'duo' | 'polaroid'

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

function sheet(id: LayoutId, name: string, blurb: string, cols: number, rows: number, footerH: number): Layout {
  const W = 1200
  const H = 1800
  const m = 64
  const gap = 28
  const cellW = (W - m * 2 - gap * (cols - 1)) / cols
  const cellH = (H - m - footerH - gap * (rows - 1)) / rows
  const cells: Rect[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) cells.push({ x: m + c * (cellW + gap), y: m + r * (cellH + gap), w: cellW, h: cellH })
  return {
    id,
    name,
    blurb,
    shots: cols * rows,
    width: W,
    height: H,
    cells,
    footer: { x: m, y: H - footerH, w: W - m * 2, h: footerH },
    inches: { w: 4, h: 6 },
  }
}

/** A strip laid on its side: three photos across, caption at the end. */
function wide(): Layout {
  const W = 1800
  const H = 600
  const m = 40
  const gap = 22
  const footerW = 300
  const cellW = (W - m - footerW - gap * 2) / 3
  return {
    id: 'wide',
    name: 'Sideways strip',
    blurb: '3 photos · 6×2 in',
    shots: 3,
    width: W,
    height: H,
    cells: Array.from({ length: 3 }, (_, i) => ({ x: m + i * (cellW + gap), y: m, w: cellW, h: H - m * 2 })),
    footer: { x: W - footerW + 8, y: m, w: footerW - 28, h: H - m * 2 },
    inches: { w: 6, h: 2 },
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
    blurb: '1 photo · instant film',
    shots: 1,
    width: W,
    height: H,
    cells: [{ x: m, y: m, w: cell, h: cell }],
    footer: { x: m, y: m + cell, w: cell, h: H - m - cell },
    inches: { w: 4, h: 4.8 },
  }
}

export const LAYOUTS: Record<LayoutId, Layout> = {
  strip4: strip('strip4', 'Classic strip', '4 photos · 2×6 in', 4),
  strip3: strip('strip3', 'Mini strip', '3 photos · 2×6 in', 3),
  wide: wide(),
  grid4: sheet('grid4', 'Grid', '4 photos · 4×6 in', 2, 2, 300),
  six: sheet('six', 'Six pack', '6 photos · 4×6 in', 2, 3, 230),
  duo: sheet('duo', 'Duo', '2 photos · 4×6 in', 1, 2, 260),
  polaroid: polaroid(),
}

export const LAYOUT_ORDER: LayoutId[] = ['strip4', 'strip3', 'grid4', 'six', 'duo', 'wide', 'polaroid']

/** Strips are the formats that print two-up on one 4×6 sheet. */
export const isStripLayout = (L: Layout) => Math.min(L.width, L.height) <= 600

export function cellAspect(layout: Layout) {
  const c = layout.cells[0]
  return c.w / c.h
}
