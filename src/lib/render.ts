import { FONTS, THEME_MAP, formatDate, inkFor, type PlacedSticker, type FontKey, type PatternId } from './themes'
import { drawStroke, type Stroke } from './doodle'
import { LAYOUTS, isStripLayout, type Layout, type LayoutId, type Rect } from './layouts'
import { CENTER, makeCanvas, renderPhoto, type FilterId, type Focus } from './filters'
import { stickerCanvas } from './stickers'
import { BRAND } from '../config'
import { localDateStamp } from './export'

export interface Shot {
  id: string
  canvas: HTMLCanvasElement
  /** Which part of the photo to keep when a layout crops it (set via "reframe"). Default: centre. */
  focus?: Focus
  /** Small frames from the second before the flash, for moving strips. Camera shots only. */
  burst?: HTMLCanvasElement[]
}

export interface Design {
  layout: LayoutId
  theme: string
  customColor: string
  customColor2: string
  customPattern: PatternId
  filter: FilterId
  mirror: boolean
  caption: string
  font: FontKey | 'theme'
  showDate: boolean
  date: Date
  stickers: PlacedSticker[]
  strokes: Stroke[]
  showThemeDeco: boolean
  credit: boolean
}

const photoCache = new Map<string, HTMLCanvasElement>()

function cachedPhoto(shot: Shot, w: number, h: number, filter: FilterId, mirror: boolean, seed: number) {
  const f = shot.focus ?? CENTER
  const key = `${shot.id}|${filter}|${Math.round(w)}x${Math.round(h)}|${mirror ? 1 : 0}|${f.x.toFixed(3)},${f.y.toFixed(3)}`
  let c = photoCache.get(key)
  if (!c) {
    // Kept small on purpose: older iPhones cap total canvas memory (~256-384 MB) and silently draw
    // blank images past it. 16 covers 4 photos × preview + one export size without hoarding.
    if (photoCache.size >= 16) photoCache.delete(photoCache.keys().next().value!)
    c = renderPhoto(shot.canvas, w, h, filter, seed, mirror, f)
    photoCache.set(key, c)
  }
  return c
}

export function clearPhotoCache() {
  photoCache.clear()
}

function rounded(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.w, r.h, radius)
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, family: string, size: number, maxW: number) {
  let s = size
  ctx.font = `${weight} ${s}px ${family}`
  while (s > 12 && ctx.measureText(text).width > maxW) {
    s -= 2
    ctx.font = `${weight} ${s}px ${family}`
  }
  return s
}

export function themeDeco(design: Design, L: Layout): PlacedSticker[] {
  const t = THEME_MAP[design.theme]
  if (!design.showThemeDeco || !t?.deco) return []
  return t.deco(L).map((d, i) => {
    const s = { ...d, uid: `deco-${i}` }
    // Frames place caption decorations at the left and right of a footer below the photos. On the
    // sideways strip the caption is a column at the end, so put them above and below it instead.
    const byCaption = L.id === 'wide' && Math.abs(d.y - 0.5) < 0.3 && (d.x < 0.2 || d.x > 0.8)
    return byCaption ? { ...s, x: (L.footer.x + L.footer.w / 2) / L.width, y: d.x < 0.5 ? 0.17 : 0.85 } : s
  })
}

export function drawSticker(ctx: CanvasRenderingContext2D, s: PlacedSticker, W: number, H: number) {
  const c = stickerCanvas(s.id)
  if (!c) return
  const w = s.size * W
  const h = (w * c.height) / c.width
  ctx.save()
  ctx.translate(s.x * W, s.y * H)
  ctx.rotate((s.rot * Math.PI) / 180)
  ctx.drawImage(c, -w / 2, -h / 2, w, h)
  ctx.restore()
}

/**
 * Renders the finished strip. `scale` multiplies the 300 DPI print size
 * (scale 1 = exact print resolution). `includeStickers` is off for the live editor,
 * which shows the user stickers as draggable DOM elements on top.
 */
export function renderDesign(shots: Shot[], design: Design, scale = 1, includeUserStickers = true): HTMLCanvasElement {
  const L = LAYOUTS[design.layout]
  const theme = THEME_MAP[design.theme] ?? THEME_MAP.house
  const W = L.width
  const H = L.height
  const out = makeCanvas(W * scale, H * scale)
  const ctx = out.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'

  theme.bg(ctx, L, W, H, { color: design.customColor, color2: design.customColor2, pattern: design.customPattern })

  const ph = theme.photo
  L.cells.forEach((cell, i) => {
    const shot = shots[i]
    ctx.save()
    if (ph.tilt) {
      const a = (((i % 2 ? 1 : -1) * ph.tilt) * Math.PI) / 180
      ctx.translate(cell.x + cell.w / 2, cell.y + cell.h / 2)
      ctx.rotate(a)
      ctx.translate(-(cell.x + cell.w / 2), -(cell.y + cell.h / 2))
    }
    const outer: Rect = { x: cell.x, y: cell.y, w: cell.w, h: cell.h }
    if (ph.border || ph.shadow) {
      ctx.save()
      if (ph.shadow) {
        ctx.shadowColor = 'rgba(90,40,60,0.18)'
        // Canvas shadows ignore ctx.scale, so size them by hand or thumbnails and prints disagree.
        ctx.shadowBlur = 16 * scale
        ctx.shadowOffsetY = 6 * scale
      }
      ctx.fillStyle = ph.border ? ph.borderColor : 'rgba(0,0,0,0)'
      rounded(ctx, outer, ph.radius + ph.border * 0.6)
      ctx.fill()
      ctx.restore()
    }
    const inner: Rect = { x: cell.x + ph.border, y: cell.y + ph.border, w: cell.w - ph.border * 2, h: cell.h - ph.border * 2 }
    ctx.save()
    rounded(ctx, inner, ph.radius)
    ctx.clip()
    if (shot) {
      const img = cachedPhoto(shot, inner.w * scale, inner.h * scale, design.filter, design.mirror, i * 101 + 7)
      ctx.drawImage(img, inner.x, inner.y, inner.w, inner.h)
    } else {
      // not taken yet: still dark
      ctx.fillStyle = '#2b0a13'
      ctx.fillRect(inner.x, inner.y, inner.w, inner.h)
    }
    ctx.restore()
    ctx.restore()
  })

  const dateText = formatDate(design.date, theme.dateStyle)
  if (theme.after) {
    ctx.save()
    theme.after(ctx, L, design.showDate ? dateText : '')
    ctx.restore()
  }

  if (design.theme === 'custom' && design.customPattern !== 'plain' && (design.caption.trim() || design.showDate)) {
    ctx.fillStyle = design.customColor
    ctx.beginPath()
    ctx.roundRect(L.footer.x, L.footer.y + L.footer.h * 0.14, L.footer.w, L.footer.h * 0.68, 28)
    ctx.fill()
  }

  // caption + date
  const f = L.footer
  const ink = theme.text === 'auto' ? inkFor(design.customColor) : theme.text
  const fontKey: FontKey = design.font === 'theme' ? theme.font : design.font
  const font = FONTS[fontKey]
  const caption = design.caption.trim()
  const showFooterDate = design.showDate && theme.dateStyle !== 'stamp'
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const cx = f.x + f.w / 2
  const base = (L.id === 'wide' ? f.w * 0.24 : Math.min(f.w * 0.15, f.h * 0.36)) * font.scale
  if (caption) {
    const size = fitFont(ctx, caption, font.weight, font.css, base, f.w * 0.8)
    const cy = f.y + f.h * (showFooterDate ? 0.4 : 0.5)
    if (theme.textStyle === 'chrome') {
      // Y2K chrome: silver gradient fill with a coloured outline and a soft glow
      const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(0.45, '#b8c6db')
      g.addColorStop(0.55, '#8e9bb5')
      g.addColorStop(1, '#ffffff')
      ctx.save()
      ctx.lineJoin = 'round'
      ctx.lineWidth = size * 0.14
      ctx.strokeStyle = ink
      ctx.shadowColor = 'rgba(255,255,255,0.9)'
      ctx.shadowBlur = size * 0.25 * scale
      ctx.strokeText(caption, cx, cy)
      ctx.shadowBlur = 0
      ctx.fillStyle = g
      ctx.fillText(caption, cx, cy)
      ctx.restore()
    } else ctx.fillText(caption, cx, cy)
  }
  if (showFooterDate) {
    const ds = caption ? base * 0.42 : base * 0.6
    const dateFont = fontKey === 'pixel' ? FONTS.pixel : fontKey === 'serif' ? FONTS.serif : FONTS.round
    ctx.globalAlpha = 0.85
    fitFont(ctx, dateText, dateFont.weight, dateFont.css, ds, f.w * 0.8)
    ctx.fillText(dateText, cx, f.y + f.h * (caption ? (L.id === 'wide' ? 0.54 : 0.68) : 0.5))
    ctx.globalAlpha = 1
  }
  if (design.credit) {
    ctx.globalAlpha = 0.55
    ctx.font = `600 ${Math.round(f.w * 0.035)}px ${FONTS.round.css}`
    ctx.fillText(`♡ ${BRAND.name}`, cx, f.y + f.h * 0.93)
    ctx.globalAlpha = 1
  }

  for (const s of themeDeco(design, L)) drawSticker(ctx, s, W, H)
  if (includeUserStickers) for (const s of design.stickers) drawSticker(ctx, s, W, H)
  for (const s of design.strokes) drawStroke(ctx, s, W, H)
  return out
}

// ---------- export variants ----------

export type ExportKind = 'png' | 'story' | 'print4x6' | 'print2x6'

export interface ExportResult {
  canvas: HTMLCanvasElement
  dpi: number | null
  filename: string
}

export function renderExport(kind: ExportKind, shots: Shot[], design: Design): ExportResult {
  const L = LAYOUTS[design.layout]
  const base = `${BRAND.handle}-${localDateStamp()}`
  if (kind === 'png') {
    const scale = isStripLayout(L) ? 2 : 1.5
    return { canvas: renderDesign(shots, design, scale), dpi: 300 * scale, filename: `${base}.png` }
  }
  if (kind === 'print2x6') {
    return { canvas: renderDesign(shots, design, 1), dpi: 300, filename: `${base}-2x6-print.png` }
  }
  if (kind === 'print4x6') {
    // The sideways strip prints on a landscape sheet, two rows; everything else is portrait.
    const side = L.width > L.height
    const W = side ? 1800 : 1200
    const H = side ? 1200 : 1800
    const c = makeCanvas(W, H)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    if (isStripLayout(L)) {
      const strip = renderDesign(shots, design, 1)
      ctx.drawImage(strip, 0, 0)
      ctx.drawImage(strip, side ? 0 : 600, side ? 600 : 0)
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'
      ctx.lineWidth = 2
      ctx.setLineDash([12, 12])
      ctx.beginPath()
      ctx.moveTo(side ? 0 : 600, side ? 600 : 0)
      ctx.lineTo(side ? W : 600, side ? 600 : H)
      ctx.stroke()
    } else {
      const img = renderDesign(shots, design, 1)
      const s = Math.min(W / img.width, H / img.height)
      ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s)
    }
    return { canvas: c, dpi: 300, filename: `${base}-4x6-print.png` }
  }
  // Every layout is shrunk to fit a story even at scale 1, so drawing it bigger only costs memory and time.
  return { canvas: renderStory(renderDesign(shots, design, 1)), dpi: null, filename: `${base}-story.png` }
}

/**
 * 1080×1920 backdrop: the strip taped to our red wall, caught by the flash, with a hard shadow.
 * The top and bottom 250 px stay clear for Instagram's own buttons.
 */
export function renderStory(img: HTMLCanvasElement, into?: HTMLCanvasElement) {
  const W = 1080
  const H = 1920
  const c = into ?? makeCanvas(W, H)
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(W * 0.46, H * 0.44, 0, W * 0.46, H * 0.44, H * 0.62)
  g.addColorStop(0, '#e8485f')
  g.addColorStop(0.45, '#cf2f49')
  g.addColorStop(1, '#5e0f23')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const s = Math.min((W * 0.82) / img.width, (H - 2 * 280) / img.height)
  const w = img.width * s
  const h = img.height * s
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.rotate((-3 * Math.PI) / 180)
  ctx.fillStyle = 'rgba(70,4,20,0.55)'
  // A paper border, so frames as red as the wall still read as a print.
  const b = 12
  ctx.fillRect(-w / 2 - b + 26, -h / 2 - b + 18, w + b * 2, h + b * 2)
  ctx.fillStyle = '#fff5ec'
  ctx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  ctx.restore()
  return c
}

/**
 * Every frame of a moving strip: each photo slot plays the second before its flash, out and back.
 * Returns null when no photo has motion (uploads). Frame 0 is the start, and callers play the list
 * forwards then backwards.
 */
export async function renderMoving(shots: Shot[], design: Design, scale: number): Promise<HTMLCanvasElement[] | null> {
  const n = Math.min(...shots.map((s) => s.burst?.length || Infinity))
  if (!Number.isFinite(n) || n < 2) return null
  const out: HTMLCanvasElement[] = []
  for (let k = 0; k < n; k++) {
    const at = shots.map((s) => (s.burst?.length ? { id: `${s.id}~${k}`, canvas: s.burst[k], focus: s.focus } : s))
    out.push(renderDesign(at, design, scale))
    await new Promise((r) => setTimeout(r, 0))
  }
  clearPhotoCache()
  return out
}
