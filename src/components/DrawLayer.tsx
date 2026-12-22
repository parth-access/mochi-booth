import { useEffect, useRef } from 'react'
import { drawStroke, type Stroke } from '../lib/doodle'

interface Props {
  pen: Omit<Stroke, 'pts'>
  /** Changes whenever the strip underneath was redrawn, which means the finished stroke is on it. */
  drawn: number
  width: number
  height: number
  onStroke: (s: Stroke) => void
}

/** Catches the pen while the Draw tab is open. Finished strokes go into the design and the strip itself. */
export default function DrawLayer({ pen, drawn, width, height, onStroke }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pts = useRef<number[] | null>(null)
  const id = useRef<number | null>(null)

  useEffect(() => {
    if (!pts.current) ref.current?.getContext('2d')!.clearRect(0, 0, width, height)
  }, [drawn, width, height])

  const add = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect()
    const x = +((e.clientX - r.left) / r.width).toFixed(4)
    const y = +((e.clientY - r.top) / r.height).toFixed(4)
    const p = pts.current!
    // Skip jitter smaller than about half a pixel so long strokes stay light.
    if (p.length && Math.hypot((x - p[p.length - 2]) * r.width, (y - p[p.length - 1]) * r.height) < 1.2) return
    p.push(x, y)
  }
  const paint = () => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, width, height)
    drawStroke(ctx, { ...pen, pts: pts.current! }, width, height)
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
      aria-label="Drawing area. Draw with a finger, pen or mouse."
      className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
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
