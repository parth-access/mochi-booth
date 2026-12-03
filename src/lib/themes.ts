// Frame themes. Everything is drawn procedurally so it stays crisp at any print size.
import type { Layout, Rect } from './layouts'

export interface PlacedSticker {
  uid: string
  id: string
  /** Centre, as a fraction of the canvas width / height. */
  x: number
  y: number
  /** Width as a fraction of the canvas width. */
  size: number
  rot: number
}

export type FontKey = 'serif' | 'round' | 'hand' | 'script' | 'pixel'

export const FONTS: Record<FontKey, { label: string; css: string; weight: string; scale: number }> = {
  serif: { label: 'Aa Serif', css: "'Instrument Serif', serif", weight: 'italic 400', scale: 1.15 },
  round: { label: 'Aa Bubbly', css: "'Fredoka', sans-serif", weight: '600', scale: 0.92 },
  hand: { label: 'Aa Diary', css: "'Caveat', cursive", weight: '700', scale: 1.15 },
  script: { label: 'Aa Retro', css: "'Pacifico', cursive", weight: '400', scale: 0.82 },
  pixel: { label: 'Aa Pixel', css: "'VT323', monospace", weight: '400', scale: 1.15 },
}

export interface Theme {
  id: string
  name: string
  vibe: string
  /** CSS background for the picker swatch. */
  swatch: string
  bg: (ctx: CanvasRenderingContext2D, L: Layout, w: number, h: number, custom: string) => void
  photo: { radius: number; border: number; borderColor: string; shadow?: boolean; tilt?: number }
  text: string
  /** 'chrome' = Y2K metallic caption (gradient fill + coloured outline in `text`). */
  textStyle?: 'chrome'
  font: FontKey
  dateStyle: 'dots' | 'words' | 'stamp'
  deco?: (L: Layout) => Omit<PlacedSticker, 'uid'>[]
  /** Drawn after photos, before stickers. Units are print pixels (ctx is pre-scaled). */
  after?: (ctx: CanvasRenderingContext2D, L: Layout, dateText: string) => void
}

const fill = (ctx: CanvasRenderingContext2D, color: string | CanvasGradient | CanvasPattern, w: number, h: number) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, w, h)
}

function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.3)
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s)
  ctx.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3)
  ctx.fill()
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
}

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Orange digicam date stamp in the bottom-right of every photo (Y2K / disposable look). */
function stampDates(ctx: CanvasRenderingContext2D, L: Layout, dateText: string) {
  if (!dateText) return
  for (const c of L.cells) {
    const size = Math.round(c.w * (isStrip(L) ? 0.075 : 0.065))
    ctx.font = `400 ${size}px 'VT323', monospace`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.shadowColor = 'rgba(255,120,30,0.9)'
    ctx.shadowBlur = size * 0.35
    ctx.fillStyle = '#ff9a3d'
    ctx.fillText(dateText, c.x + c.w - size * 0.6, c.y + c.h - size * 0.35)
  }
  ctx.shadowBlur = 0
}

/** A white lace doily behind the caption: scalloped rim, eyelet ring and a stitched inner line. */
function doily(ctx: CanvasRenderingContext2D, f: Rect) {
  const cx = f.x + f.w / 2
  const cy = f.y + f.h * 0.5
  const a = f.w * 0.42
  const b = f.h * 0.4
  const n = 44
  const sr = Math.min(a, b) * 0.16
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx + Math.cos(t) * a, cy + Math.sin(t) * b, sr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffd6e3'
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx + Math.cos(t) * (a - sr * 1.6), cy + Math.sin(t) * (b - sr * 1.6), sr * 0.32, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#ffc2d6'
  ctx.lineWidth = Math.max(2, sr * 0.18)
  ctx.setLineDash([sr * 0.7, sr * 0.5])
  ctx.beginPath()
  ctx.ellipse(cx, cy, a - sr * 2.6, b - sr * 2.6, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
}

function scallopEdge(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, r = 14, stitch?: string) {
  ctx.fillStyle = color
  const dot = (x: number, y: number) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let x = r; x < w + r; x += r * 2) {
    dot(x, 0)
    dot(x, h)
  }
  for (let y = r; y < h + r; y += r * 2) {
    dot(0, y)
    dot(w, y)
  }
  // lace eyelets just inside the scallops
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  for (let x = r * 2; x < w - r; x += r * 2) {
    ctx.beginPath()
    ctx.arc(x, r * 1.9, 3.2, 0, Math.PI * 2)
    ctx.arc(x, h - r * 1.9, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  if (stitch) {
    // second eyelet ring down the sides + a dashed stitch line, so it reads as lace, not dots
    for (let y = r * 2; y < h - r; y += r * 2) {
      ctx.beginPath()
      ctx.arc(r * 1.9, y, 3.2, 0, Math.PI * 2)
      ctx.arc(w - r * 1.9, y, 3.2, 0, Math.PI * 2)
      ctx.fill()
    }
    const inset = r * 2.7
    ctx.strokeStyle = stitch
    ctx.lineWidth = 3
    ctx.setLineDash([12, 9])
    ctx.beginPath()
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r)
    ctx.stroke()
    ctx.setLineDash([])
  }
}

const corner = (L: Layout, id: string, fx: number, fy: number, size: number, rot: number) => ({
  id,
  x: fx,
  y: fy,
  size: size * (L.width <= 600 ? 1.6 : 1),
  rot,
})

const isStrip = (L: Layout) => L.width <= 600

export const THEMES: Theme[] = [
  {
    id: 'coquette',
    name: 'Coquette',
    vibe: 'bows, blush & lace',
    swatch: 'linear-gradient(135deg,#ffe4ec,#ffc2d6)',
    bg(ctx, _L, w, h) {
      fill(ctx, '#ffe6ee', w, h)
      ctx.fillStyle = 'rgba(255,143,177,0.18)'
      const step = 70
      for (let y = 20; y < h; y += step)
        for (let x = ((y / step) % 2) * (step / 2) + 18; x < w; x += step) heartPath(ctx, x, y, 18)
      scallopEdge(ctx, w, h, '#fff', w <= 600 ? 18 : 24, '#ffb0c8')
    },
    photo: { radius: 22, border: 10, borderColor: '#ffffff', shadow: true },
    text: '#c2185b',
    font: 'serif',
    dateStyle: 'words',
    after(ctx, L) {
      doily(ctx, L.footer)
    },
    deco: (L) => [
      // Pinned on photo 1's top-left corner like a ribbon, not over the middle where faces are.
      {
        id: 'bow',
        x: (L.cells[0].x + L.cells[0].w * 0.06) / L.width,
        y: (L.cells[0].y + L.cells[0].w * 0.02) / L.height,
        size: isStrip(L) ? 0.34 : 0.2,
        rot: -18,
      },
      corner(L, 'heart-pink', 0.12, (L.footer.y + L.footer.h * 0.5) / L.height, 0.08, -14),
      corner(L, 'heart-pink', 0.88, (L.footer.y + L.footer.h * 0.5) / L.height, 0.07, 12),
    ],
  },
  {
    id: 'y2k',
    name: 'Cyber Angel',
    vibe: 'Y2K chrome & sparkles',
    swatch: 'linear-gradient(135deg,#d9c8ff,#a8d8ff,#ffd6f0)',
    bg(ctx, _L, w, h) {
      const g = ctx.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#e2d4ff')
      g.addColorStop(0.5, '#bfe0ff')
      g.addColorStop(1, '#ffd6f0')
      fill(ctx, g, w, h)
      const r = seeded(42)
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      for (let i = 0; i < (w * h) / 26000; i++) sparkle(ctx, r() * w, r() * h, 6 + r() * 14)
    },
    photo: { radius: 30, border: 8, borderColor: 'rgba(255,255,255,0.9)', shadow: true },
    text: '#5b3fd1',
    textStyle: 'chrome',
    font: 'script',
    dateStyle: 'stamp',
    after(ctx, L, dateText) {
      stampDates(ctx, L, dateText)
    },
    deco: (L) => [
      corner(L, 'sparkle', 0.1, (L.cells[0].y + 6) / L.height, 0.1, 0),
      corner(L, 'sparkle-blue', 0.9, (L.cells[L.cells.length - 1].y + L.cells[L.cells.length - 1].h - 10) / L.height, 0.09, 0),
      corner(L, 'butterfly', 0.86, (L.footer.y + L.footer.h * 0.45) / L.height, 0.1, 14),
    ],
  },
  {
    id: 'kawaii',
    name: 'Mochi Pop',
    vibe: 'kawaii purikura',
    swatch: 'radial-gradient(circle at 30% 30%,#ffc2d6 18%,transparent 19%) 0 0/16px 16px,#fff6c7',
    bg(ctx, _L, w, h) {
      fill(ctx, '#fff4c2', w, h)
      ctx.fillStyle = '#ffc2d6'
      const step = 46
      for (let y = 0; y < h + step; y += step)
        for (let x = ((y / step) % 2) * (step / 2); x < w + step; x += step) {
          ctx.beginPath()
          ctx.arc(x, y, 9, 0, Math.PI * 2)
          ctx.fill()
        }
    },
    photo: { radius: 34, border: 12, borderColor: '#ffffff', shadow: true },
    text: '#ff4f8b',
    font: 'round',
    dateStyle: 'dots',
    deco: (L) => [
      corner(L, 'star', 0.1, (L.cells[0].y + 4) / L.height, 0.1, -12),
      corner(L, 'heart', 0.9, (L.cells[0].y + L.cells[0].h - 10) / L.height, 0.09, 12),
      corner(L, 'bunny', 0.14, (L.footer.y + L.footer.h * 0.5) / L.height, 0.1, -8),
    ],
  },
  {
    id: 'film',
    name: 'Disposable',
    vibe: 'film strip & date stamp',
    swatch: 'repeating-linear-gradient(90deg,#111 0 6px,#2a2a2a 6px 9px)',
    bg(ctx, L, w, h) {
      fill(ctx, '#121212', w, h)
      ctx.fillStyle = '#f4efe6'
      const hole = isStrip(L) ? 14 : 22
      const gap = hole * 2.2
      const edge = (L.cells[0].x - hole) / 2
      for (let y = gap / 2; y < h - hole; y += gap) {
        ctx.beginPath()
        ctx.roundRect(edge, y, hole, hole * 1.3, 3)
        ctx.roundRect(w - edge - hole, y, hole, hole * 1.3, 3)
        ctx.fill()
      }
    },
    photo: { radius: 4, border: 0, borderColor: '#000' },
    text: '#f4efe6',
    font: 'pixel',
    dateStyle: 'stamp',
    after(ctx, L, dateText) {
      stampDates(ctx, L, dateText)
    },
  },
  {
    id: 'scrapbook',
    name: 'Scrapbook',
    vibe: 'diary pages & washi tape',
    swatch: 'repeating-linear-gradient(0deg,#f7efe1 0 9px,#e7dccb 9px 10px)',
    bg(ctx, _L, w, h) {
      fill(ctx, '#f8f0e1', w, h)
      ctx.strokeStyle = 'rgba(160,140,110,0.22)'
      ctx.lineWidth = 2
      for (let y = 36; y < h; y += 36) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      const r = seeded(7)
      ctx.fillStyle = 'rgba(150,120,90,0.06)'
      for (let i = 0; i < 400; i++) ctx.fillRect(r() * w, r() * h, 3, 3)
    },
    photo: { radius: 2, border: 14, borderColor: '#ffffff', shadow: true, tilt: 1.6 },
    text: '#6b4a3a',
    font: 'hand',
    dateStyle: 'words',
    after(ctx, L) {
      const tapes = ['rgba(255,182,193,0.75)', 'rgba(173,216,230,0.75)', 'rgba(255,230,150,0.8)', 'rgba(200,230,190,0.8)']
      L.cells.forEach((c: Rect, i: number) => {
        const tw = c.w * 0.3
        const th = Math.max(26, c.h * 0.08)
        ctx.save()
        ctx.translate(c.x + (i % 2 ? c.w * 0.82 : c.w * 0.18), c.y + 2)
        ctx.rotate(((i % 2 ? 1 : -1) * 12 * Math.PI) / 180)
        ctx.fillStyle = tapes[i % tapes.length]
        ctx.fillRect(-tw / 2, -th / 2, tw, th)
        ctx.fillStyle = 'rgba(255,255,255,0.25)'
        for (let x = -tw / 2; x < tw / 2; x += 14) ctx.fillRect(x, -th / 2, 6, th)
        ctx.restore()
      })
    },
    deco: (L) => [corner(L, 'daisy', 0.86, (L.footer.y + L.footer.h * 0.55) / L.height, 0.09, 10)],
  },
  {
    id: 'cherry',
    name: 'Cherry Picnic',
    vibe: 'red gingham & cherries',
    swatch: 'repeating-linear-gradient(0deg,rgba(226,40,72,.5) 0 8px,transparent 8px 16px),repeating-linear-gradient(90deg,rgba(226,40,72,.5) 0 8px,#fff 8px 16px)',
    bg(ctx, _L, w, h) {
      fill(ctx, '#ffffff', w, h)
      const s = 40
      ctx.fillStyle = 'rgba(226,40,72,0.42)'
      for (let x = 0; x < w; x += s * 2) ctx.fillRect(x, 0, s, h)
      for (let y = 0; y < h; y += s * 2) ctx.fillRect(0, y, w, s)
    },
    photo: { radius: 16, border: 12, borderColor: '#ffffff', shadow: true },
    text: '#b3122e',
    font: 'script',
    dateStyle: 'dots',
    after(ctx, L) {
      const f = L.footer
      ctx.fillStyle = '#fffaf5'
      ctx.beginPath()
      ctx.roundRect(f.x, f.y + f.h * 0.12, f.w, f.h * 0.72, 24)
      ctx.fill()
    },
    deco: (L) => [
      corner(L, 'cherry', 0.12, (L.footer.y + L.footer.h * 0.2) / L.height, 0.11, -12),
      corner(L, 'cherry', 0.9, (L.cells[0].y + 8) / L.height, 0.1, 16),
    ],
  },
  {
    id: 'cloud',
    name: 'Daydream',
    vibe: 'baby blue & clouds',
    swatch: 'linear-gradient(180deg,#a8d8ff,#e8f5ff)',
    bg(ctx, _L, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#a9d6ff')
      g.addColorStop(1, '#eaf6ff')
      fill(ctx, g, w, h)
      const r = seeded(11)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      for (let i = 0; i < (w * h) / 90000; i++) {
        const x = r() * w
        const y = r() * h
        const s = 26 + r() * 30
        ctx.beginPath()
        ctx.arc(x, y, s, 0, Math.PI * 2)
        ctx.arc(x + s, y - s * 0.4, s * 1.1, 0, Math.PI * 2)
        ctx.arc(x + s * 2, y, s * 0.9, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    photo: { radius: 26, border: 10, borderColor: '#ffffff', shadow: true },
    text: '#3a6fb0',
    font: 'round',
    dateStyle: 'dots',
    deco: (L) => [
      corner(L, 'cloud', 0.86, (L.cells[0].y + 4) / L.height, 0.13, 6),
      corner(L, 'rainbow', 0.14, (L.footer.y + L.footer.h * 0.5) / L.height, 0.12, -6),
    ],
  },
  {
    id: 'clean',
    name: 'Clean Girl',
    vibe: 'minimal & editorial',
    swatch: '#f7f3ee',
    bg(ctx, _L, w, h) {
      fill(ctx, '#f8f4ef', w, h)
    },
    photo: { radius: 0, border: 0, borderColor: '#fff' },
    text: '#2b2523',
    font: 'serif',
    dateStyle: 'dots',
  },
  {
    id: 'midnight',
    name: 'Starry Night',
    vibe: 'midnight & gold',
    swatch: 'radial-gradient(circle at 70% 30%,#fff 1px,transparent 2px) 0 0/10px 10px,#1d1838',
    bg(ctx, _L, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#191435')
      g.addColorStop(1, '#2d2050')
      fill(ctx, g, w, h)
      const r = seeded(3)
      for (let i = 0; i < (w * h) / 5000; i++) {
        ctx.fillStyle = `rgba(255,240,200,${0.3 + r() * 0.7})`
        ctx.beginPath()
        ctx.arc(r() * w, r() * h, 1 + r() * 2.5, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = 'rgba(255,224,150,0.9)'
      for (let i = 0; i < (w * h) / 120000; i++) sparkle(ctx, r() * w, r() * h, 8 + r() * 10)
    },
    photo: { radius: 14, border: 6, borderColor: '#e9c77b' },
    text: '#f3d48a',
    font: 'serif',
    dateStyle: 'words',
    deco: (L) => [corner(L, 'moon', 0.88, (L.footer.y + L.footer.h * 0.45) / L.height, 0.1, -10)],
  },
  {
    id: 'custom',
    name: 'Your color',
    vibe: 'pick any color',
    swatch: 'conic-gradient(#ff9ab8,#ffd27a,#b8ec9a,#a8d8ff,#c9b6ff,#ff9ab8)',
    bg(ctx, _L, w, h, custom) {
      fill(ctx, custom, w, h)
    },
    photo: { radius: 18, border: 0, borderColor: '#fff' },
    text: 'auto',
    font: 'round',
    dateStyle: 'dots',
  },
]

export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t])) as Record<string, Theme>

/** Pick readable ink for any background color. */
export function inkFor(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return l > 0.6 ? '#3a2630' : '#ffffff'
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function formatDate(d: Date, style: Theme['dateStyle']) {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(2)
  if (style === 'stamp') return `'${yy} ${mm} ${dd}`
  if (style === 'words') return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
  return `${mm}.${dd}.${yy}`
}
