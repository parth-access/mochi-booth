// Pixel-level filters. We don't use ctx.filter because iOS Safari ignores it on canvas,
// so everything is done by hand and looks identical on every browser.

export type FilterId = 'none' | 'peach' | 'purikura' | 'disposable' | 'bw' | 'y2k' | 'vintage' | 'dreamy' | 'flash' | 'cherry' | 'vhs' | 'digi'

interface FilterParams {
  brightness?: number // -255..255 added
  contrast?: number // multiplier, 1 = none
  saturation?: number // multiplier, 1 = none
  warmth?: number // + makes red up / blue down
  tint?: [number, number, number, number] // r,g,b,amount 0..1
  fade?: number // lift blacks 0..80
  grain?: number // 0..40
  gray?: boolean
  sepia?: boolean
  soft?: number // glow 0..1
  vignette?: number // 0..1
  leak?: boolean
  /** Two-ink print: shadows take the first colour, highlights the second. */
  duo?: [[number, number, number], [number, number, number]]
  /** Slide red and blue apart by this fraction of the width (VHS bleed). */
  shift?: number
  scan?: number // scan line strength 0..1
}

export interface FilterDef {
  id: FilterId
  name: string
  /** Close match for the live camera preview. The saved photo always uses `params`. */
  css: string
  params: FilterParams
}

export const FILTERS: FilterDef[] = [
  { id: 'none', name: 'Natural', css: 'none', params: {} },
  {
    id: 'peach',
    name: 'Peachy',
    css: 'brightness(1.06) contrast(.95) saturate(1.1) sepia(.12)',
    params: { brightness: 10, contrast: 0.95, saturation: 1.05, warmth: 14, tint: [255, 170, 160, 0.08], fade: 10, soft: 0.18 },
  },
  {
    id: 'purikura',
    name: 'Purikura',
    css: 'brightness(1.22) contrast(.86) saturate(1.1)',
    params: { brightness: 22, contrast: 0.88, saturation: 1.08, tint: [255, 182, 214, 0.12], fade: 12, soft: 0.42 },
  },
  {
    id: 'disposable',
    name: 'Disposable',
    css: 'contrast(1.12) saturate(.95) sepia(.22)',
    params: { brightness: 4, contrast: 1.12, saturation: 0.92, warmth: 16, fade: 22, grain: 22, vignette: 0.45, leak: true },
  },
  { id: 'bw', name: 'B&W Film', css: 'grayscale(1) contrast(1.2)', params: { gray: true, contrast: 1.22, brightness: 6, fade: 10, grain: 18, vignette: 0.3 } },
  {
    id: 'y2k',
    name: 'Y2K',
    css: 'brightness(1.1) contrast(1.06) saturate(1.3) hue-rotate(-8deg)',
    params: { brightness: 10, contrast: 1.06, saturation: 1.25, warmth: -12, tint: [170, 190, 255, 0.1], soft: 0.25 },
  },
  { id: 'vintage', name: 'Vintage', css: 'sepia(.75) contrast(.92) brightness(1.05)', params: { sepia: true, contrast: 0.96, fade: 30, grain: 16, vignette: 0.4 } },
  {
    id: 'dreamy',
    name: 'Dreamy',
    css: 'brightness(1.2) contrast(.84) saturate(.95) hue-rotate(6deg)',
    params: { brightness: 18, contrast: 0.9, saturation: 0.95, tint: [214, 196, 255, 0.14], fade: 16, soft: 0.5 },
  },
  {
    id: 'flash',
    name: 'Party flash',
    css: 'brightness(1.12) contrast(1.32) saturate(1.12)',
    params: { brightness: 16, contrast: 1.34, saturation: 1.12, warmth: 4, grain: 14, vignette: 0.62 },
  },
  {
    id: 'cherry',
    name: 'Cherry ink',
    css: 'grayscale(1) contrast(1.15) sepia(1) hue-rotate(-50deg) saturate(3.6)',
    params: { contrast: 1.18, brightness: 6, grain: 16, duo: [[70, 6, 28], [255, 214, 214]] },
  },
  {
    id: 'vhs',
    name: 'VHS',
    css: 'saturate(1.45) contrast(1.05) brightness(1.04)',
    params: { saturation: 1.4, contrast: 1.04, fade: 14, grain: 20, shift: 0.008, scan: 0.16 },
  },
  {
    id: 'digi',
    name: 'Digicam',
    css: 'contrast(1.16) saturate(1.18) hue-rotate(6deg) brightness(1.06)',
    params: { brightness: 10, contrast: 1.18, saturation: 1.15, warmth: -8, tint: [150, 230, 200, 0.06], grain: 24, vignette: 0.2 },
  },
]

export const FILTER_MAP = Object.fromEntries(FILTERS.map((f) => [f.id, f])) as Record<FilterId, FilterDef>

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v)

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export interface Focus {
  x: number
  y: number
}
export const CENTER: Focus = { x: 0.5, y: 0.5 }

/** The part of a srcW×srcH photo that fills a box of aspect `tr`, positioned by `focus`. */
export function cropBox(srcW: number, srcH: number, tr: number, focus: Focus = CENTER) {
  let sw = srcW
  let sh = srcH
  if (srcW / srcH > tr) sw = srcH * tr
  else sh = srcW / tr
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  return { sx: (srcW - sw) * clamp(focus.x), sy: (srcH - sh) * clamp(focus.y), sw, sh }
}

/**
 * Crop `src` to cover a w×h box, apply a filter and return a new canvas.
 * `mirror` flips horizontally (selfie mode). `focus` picks which part of the photo the crop keeps
 * (0..1 on each axis of the original photo; 0.5/0.5 = centre).
 */
export function renderPhoto(
  src: HTMLCanvasElement,
  w: number,
  h: number,
  filterId: FilterId,
  seed = 7,
  mirror = false,
  focus: Focus = CENTER,
): HTMLCanvasElement {
  w = Math.round(w)
  h = Math.round(h)
  const out = makeCanvas(w, h)
  const ctx = out.getContext('2d', { willReadFrequently: true })!
  const { sx, sy, sw, sh } = cropBox(src.width, src.height, w / h, focus)
  ctx.imageSmoothingQuality = 'high'
  ctx.save()
  if (mirror) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h)
  ctx.restore()

  const p = FILTER_MAP[filterId]?.params ?? {}
  if (filterId === 'none') return out

  let blur: HTMLCanvasElement | null = null
  if (p.soft) {
    const small = makeCanvas(w / 12, h / 12)
    small.getContext('2d')!.drawImage(out, 0, 0, small.width, small.height)
    blur = makeCanvas(w, h)
    const bctx = blur.getContext('2d')!
    bctx.imageSmoothingQuality = 'high'
    bctx.drawImage(small, 0, 0, w, h)
  }

  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const rand = rng(seed)
  const br = p.brightness ?? 0
  const ct = p.contrast ?? 1
  const sat = p.saturation ?? 1
  const warm = p.warmth ?? 0
  const fade = p.fade ?? 0
  const grain = p.grain ?? 0
  const tint = p.tint
  const duo = p.duo
  // Channel bleed reads neighbours, so it needs the untouched pixels.
  const from = p.shift ? new Uint8ClampedArray(d) : null
  const off = p.shift ? Math.max(1, Math.round(p.shift * w)) : 0
  const lineH = Math.max(2, Math.round(h / 180))
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i]
    let g = d[i + 1]
    let b = d[i + 2]
    if (from) {
      const x = (i >> 2) % w
      r = from[i - Math.min(x, off) * 4]
      b = from[i + 2 + Math.min(w - 1 - x, off) * 4]
    }
    if (p.gray || p.sepia) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b
      if (p.sepia) {
        r = l * 1.07 + 18
        g = l * 0.95 + 8
        b = l * 0.78
      } else {
        r = g = b = l
      }
    }
    r += br
    g += br
    b += br
    r = (r - 128) * ct + 128
    g = (g - 128) * ct + 128
    b = (b - 128) * ct + 128
    if (sat !== 1) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b
      r = l + (r - l) * sat
      g = l + (g - l) * sat
      b = l + (b - l) * sat
    }
    r += warm
    b -= warm
    if (tint) {
      const a = tint[3]
      r = r * (1 - a) + tint[0] * a
      g = g * (1 - a) + tint[1] * a
      b = b * (1 - a) + tint[2] * a
    }
    if (duo) {
      const l = clamp(0.299 * r + 0.587 * g + 0.114 * b) / 255
      r = duo[0][0] + (duo[1][0] - duo[0][0]) * l
      g = duo[0][1] + (duo[1][1] - duo[0][1]) * l
      b = duo[0][2] + (duo[1][2] - duo[0][2]) * l
    }
    if (p.scan && ((((i >> 2) / w) | 0) / lineH) % 2 < 1) {
      r *= 1 - p.scan
      g *= 1 - p.scan
      b *= 1 - p.scan
    }
    if (fade) {
      const k = 1 - fade / 255
      r = r * k + fade
      g = g * k + fade
      b = b * k + fade
    }
    if (grain) {
      const n = (rand() - 0.5) * grain
      r += n
      g += n
      b += n
    }
    d[i] = clamp(r)
    d[i + 1] = clamp(g)
    d[i + 2] = clamp(b)
  }
  ctx.putImageData(img, 0, 0)

  if (blur && p.soft) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = p.soft
    ctx.drawImage(blur, 0, 0)
    ctx.restore()
  }
  if (p.leak) {
    const g = ctx.createRadialGradient(w * 0.05, h * 0.1, 0, w * 0.05, h * 0.1, Math.max(w, h) * 0.6)
    g.addColorStop(0, 'rgba(255,150,60,0.45)')
    g.addColorStop(0.5, 'rgba(255,90,60,0.12)')
    g.addColorStop(1, 'rgba(255,90,60,0)')
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
  if (p.vignette) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, `rgba(20,10,10,${p.vignette})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  return out
}
