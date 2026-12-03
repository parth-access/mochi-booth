import { FONTS, THEME_MAP, formatDate, inkFor, type PlacedSticker, type FontKey } from './themes'
import { LAYOUTS, type Layout, type LayoutId, type Rect } from './layouts'
import { CENTER, makeCanvas, renderPhoto, type FilterId, type Focus } from './filters'
import { stickerCanvas } from './stickers'
import { BRAND } from '../config'
import { localDateStamp } from './export'

export interface Shot {
  id: string
  canvas: HTMLCanvasElement
  /** Which part of the photo to keep when a layout crops it (set via "reframe"). Default: centre. */
  focus?: Focus
}

export interface Design {
  layout: LayoutId
  theme: string
  customColor: string
  filter: FilterId
  mirror: boolean
  caption: string
  font: FontKey | 'theme'
  showDate: boolean
  date: Date
  stickers: PlacedSticker[]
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
  return t.deco(L).map((d, i) => ({ ...d, uid: `deco-${i}` }))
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
  const theme = THEME_MAP[design.theme] ?? THEME_MAP.coquette
  const W = L.width
  const H = L.height
  const out = makeCanvas(W * scale, H * scale)
  const ctx = out.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'

  theme.bg(ctx, L, W, H, design.customColor)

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
        ctx.shadowBlur = 16
        ctx.shadowOffsetY = 6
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
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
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
  const base = Math.min(f.w * 0.15, f.h * 0.36) * font.scale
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
      ctx.shadowBlur = size * 0.25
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
    ctx.fillText(dateText, cx, f.y + f.h * (caption ? 0.72 : 0.5))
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
    const scale = L.width <= 600 ? 2 : 1.5
    return { canvas: renderDesign(shots, design, scale), dpi: 300 * scale, filename: `${base}.png` }
  }
  if (kind === 'print2x6') {
    return { canvas: renderDesign(shots, design, 1), dpi: 300, filename: `${base}-2x6-print.png` }
  }
  if (kind === 'print4x6') {
    const W = 1200
    const H = 1800
    const c = makeCanvas(W, H)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    if (L.width <= 600) {
      const strip = renderDesign(shots, design, 1)
      ctx.drawImage(strip, 0, 0)
      ctx.drawImage(strip, 600, 0)
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'
      ctx.lineWidth = 2
      ctx.setLineDash([12, 12])
      ctx.beginPath()
      ctx.moveTo(600, 0)
      ctx.lineTo(600, H)
      ctx.stroke()
    } else {
      const img = renderDesign(shots, design, 1)
      const s = Math.min(W / img.width, H / img.height)
      ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s)
    }
    return { canvas: c, dpi: 300, filename: `${base}-4x6-print.png` }
  }
  // story 1080 x 1920
  const W = 1080
  const H = 1920
  const c = makeCanvas(W, H)
  const ctx = c.getContext('2d')!
  // Contrasting dotted-paper backdrop (the strip's own background blended in before), a 4° tilt and
  // a strip of washi tape. Top and bottom 250 px stay clear for Instagram's own UI.
  const dark = design.theme === 'film' || design.theme === 'midnight'
  ctx.fillStyle = dark ? '#2a1d24' : '#fff8f3'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = dark ? 'rgba(255,194,214,0.16)' : 'rgba(255,143,177,0.32)'
  for (let y = 18; y < H; y += 36)
    for (let x = 18; x < W; x += 36) {
      ctx.beginPath()
      ctx.arc(x, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  const img = renderDesign(shots, design, 2)
  const maxH = H - 2 * 290
  const maxW = W * 0.8
  const s = Math.min(maxW / img.width, maxH / img.height)
  const w = img.width * s
  const h = img.height * s
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.rotate((-4 * Math.PI) / 180)
  ctx.shadowColor = 'rgba(60,20,40,0.3)'
  ctx.shadowBlur = 44
  ctx.shadowOffsetY = 20
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  ctx.shadowColor = 'transparent'
  // washi tape across the top edge
  ctx.rotate((7 * Math.PI) / 180)
  ctx.fillStyle = 'rgba(255,194,214,0.82)'
  const tw = Math.min(260, w * 0.7)
  ctx.fillRect(-tw / 2, -h / 2 - 34, tw, 70)
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  for (let x = -tw / 2 + 14; x < tw / 2; x += 34) ctx.fillRect(x, -h / 2 - 34, 14, 70)
  ctx.restore()
  return { canvas: c, dpi: null, filename: `${base}-story.png` }
}
