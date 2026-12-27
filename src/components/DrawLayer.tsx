import { useCallback, useEffect, useRef } from 'react'
import { drawStroke, type Stroke } from '../lib/doodle'
import { makeCanvas } from '../lib/filters'

interface Props {
  /** The Draw tab is open. Otherwise the drawing only shows, and touches go to the stickers below. */
  active: boolean
  strokes: Stroke[]
  pen: Omit<Stroke, 'pts'>
  width: number
  height: number
  onStroke: (s: Stroke) => void
}

/** The drawing, on top of the photos and stickers just as it prints. Catches the pen while `active`. */
export default function DrawLayer({ active, strokes, pen, width, height, onStroke }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  /** Finished strokes, painted once, so following the pen stays fast on a busy strip. */
  const done = useRef<HTMLCanvasElement | null>(null)
  const pts = useRef<number[] | null>(null)
  const id = useRef<number | null>(null)

  const paint = useCallback(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, width, height)
    if (done.current) ctx.drawImage(done.current, 0, 0)
    if (pts.current) drawStroke(ctx, { ...pen, pts: pts.current }, width, height)
  }, [pen, width, height])

  useEffect(() => {
    done.current = null
    if (strokes.length) {
      done.current = makeCanvas(width, height)
      const ctx = done.current.getContext('2d')!
      for (const s of strokes) drawStroke(ctx, s, width, height)
    }
    paint()
    // `paint` also changes with the pen, which does not touch finished strokes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, width, height])

  const add = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect()
    const x = +((e.clientX - r.left) / r.width).toFixed(4)
    const y = +((e.clientY - r.top) / r.height).toFixed(4)
    const p = pts.current!
    // Skip jitter smaller than about half a pixel so long strokes stay light.
    if (p.length && Math.hypot((x - p[p.length - 2]) * r.width, (y - p[p.length - 1]) * r.height) < 1.2) return
    p.push(x, y)
  }
  const end = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current || !pts.current) return
    const p = pts.current
    pts.current = null
    id.current = null
    if (p.length) onStroke({ ...pen, pts: p })
  }

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      aria-hidden={!active}
      aria-label="Drawing area. Draw with a finger, pen or mouse."
      className={`absolute inset-0 h-full w-full ${active ? 'cursor-crosshair touch-none' : 'pointer-events-none'}`}
      onPointerDown={(e) => {
        if (id.current !== null) return
        e.currentTarget.setPointerCapture(e.pointerId)
        id.current = e.pointerId
        pts.current = []
        add(e)
        paint()
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== id.current || !pts.current) return
        const all = e.nativeEvent.getCoalescedEvents?.() ?? []
        ;(all.length ? all : [e]).forEach(add)
        paint()
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  )
}
