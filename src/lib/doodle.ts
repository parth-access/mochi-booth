// Purikura-style pens. Strokes are stored as fractions of the strip, so they stay sharp at print size.

export type PenId = 'outline' | 'marker' | 'glow' | 'pearl'
export const PENS: { id: PenId; name: string }[] = [
  { id: 'outline', name: 'Sticker' },
  { id: 'marker', name: 'Marker' },
  { id: 'glow', name: 'Glow' },
  { id: 'pearl', name: 'Pearls' },
]
export const INKS = ['#ff5a7a', '#ffb3c7', '#f0bd62', '#c0d664', '#94d6e6', '#b49bf0', '#ffffff', '#2b0a13']

export interface Stroke {
  pen: PenId
  color: string
  /** Line width as a fraction of the strip's short side. */
  size: number
  /** x0, y0, x1, y1, ... as fractions of width and height. */
  pts: number[]
}

function trace(ctx: CanvasRenderingContext2D, p: number[], W: number, H: number) {
  ctx.beginPath()
  ctx.moveTo(p[0] * W, p[1] * H)
  if (p.length === 2) ctx.lineTo(p[0] * W + 0.1, p[1] * H)
  for (let i = 2; i < p.length - 2; i += 2) {
    const x = p[i] * W
    const y = p[i + 1] * H
    ctx.quadraticCurveTo(x, y, (x + p[i + 2] * W) / 2, (y + p[i + 3] * H) / 2)
  }
  if (p.length > 2) ctx.lineTo(p[p.length - 2] * W, p[p.length - 1] * H)
}

export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, W: number, H: number) {
  if (s.pts.length < 2) return
  const w = s.size * Math.min(W, H)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const line = (color: string, width: number, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = width
    trace(ctx, s.pts, W, H)
    ctx.stroke()
  }
  if (s.pen === 'marker') line(s.color, w)
  else if (s.pen === 'outline') {
    line(s.color === '#ffffff' ? '#ff5a7a' : '#ffffff', w * 1.9)
    line(s.color, w)
  } else if (s.pen === 'glow') {
    // Stacked see-through widths instead of shadowBlur, which ignores canvas scale and would print differently.
    line(s.color, w * 3.2, 0.12)
    line(s.color, w * 2.3, 0.2)
    line(s.color, w * 1.5, 0.45)
    line('#ffffff', w * 0.7)
  } else {
    const gap = w * 1.25
    let carry = 0
    const bead = (x: number, y: number) => {
      ctx.fillStyle = s.color
      ctx.beginPath()
      ctx.arc(x, y, w * 0.56, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.beginPath()
      ctx.arc(x - w * 0.17, y - w * 0.19, w * 0.16, 0, Math.PI * 2)
      ctx.fill()
    }
    bead(s.pts[0] * W, s.pts[1] * H)
    for (let i = 2; i < s.pts.length; i += 2) {
      const x0 = s.pts[i - 2] * W
      const y0 = s.pts[i - 1] * H
      const dx = s.pts[i] * W - x0
      const dy = s.pts[i + 1] * H - y0
      const len = Math.hypot(dx, dy)
      let at = gap - carry
      while (at <= len) {
        bead(x0 + (dx * at) / len, y0 + (dy * at) / len)
        at += gap
      }
      carry = len - (at - gap)
    }
  }
  ctx.restore()
}
