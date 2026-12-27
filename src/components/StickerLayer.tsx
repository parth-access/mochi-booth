import { useRef } from 'react'
import type { PlacedSticker } from '../lib/themes'
import { stickerUrl } from '../lib/stickers'
import { ArrowClockwiseIcon, XIcon } from '../icons'

interface Props {
  stickers: PlacedSticker[]
  selected: string | null
  onSelect: (uid: string | null) => void
  onChange: (uid: string, patch: Partial<PlacedSticker>) => void
  onRemove: (uid: string) => void
  /** canvas width / height, so we can keep rotation math in true pixels */
  aspect: number
}

type Gesture =
  | { kind: 'drag'; uid: string; startX: number; startY: number; ox: number; oy: number }
  | { kind: 'handle'; uid: string; cx: number; cy: number; startDist: number; startAng: number; size: number; rot: number }
  | { kind: 'pinch'; uid: string; startDist: number; startAng: number; size: number; rot: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export default function StickerLayer({ stickers, selected, onSelect, onChange, onRemove, aspect }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture | null>(null)

  const rect = () => box.current!.getBoundingClientRect()

  const pinchInfo = () => {
    const [a, b] = [...pointers.current.values()]
    return { dist: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x) }
  }

  const onStickerDown = (e: React.PointerEvent, s: PlacedSticker) => {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    onSelect(s.uid)
    if (pointers.current.size === 2) {
      const p = pinchInfo()
      gesture.current = { kind: 'pinch', uid: s.uid, startDist: p.dist, startAng: p.ang, size: s.size, rot: s.rot }
    } else {
      gesture.current = { kind: 'drag', uid: s.uid, startX: e.clientX, startY: e.clientY, ox: s.x, oy: s.y }
    }
  }

  const onHandleDown = (e: React.PointerEvent, s: PlacedSticker) => {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const r = rect()
    const cx = r.left + s.x * r.width
    const cy = r.top + s.y * r.height
    gesture.current = {
      kind: 'handle',
      uid: s.uid,
      cx,
      cy,
      startDist: Math.hypot(e.clientX - cx, e.clientY - cy),
      startAng: Math.atan2(e.clientY - cy, e.clientX - cx),
      size: s.size,
      rot: s.rot,
    }
  }

  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g) return
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const r = rect()
    if (g.kind === 'drag') {
      onChange(g.uid, {
        x: clamp(g.ox + (e.clientX - g.startX) / r.width, 0, 1),
        y: clamp(g.oy + (e.clientY - g.startY) / r.height, 0, 1),
      })
    } else if (g.kind === 'handle') {
      const d = Math.hypot(e.clientX - g.cx, e.clientY - g.cy)
      const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx)
      onChange(g.uid, {
        size: clamp((g.size * d) / Math.max(1, g.startDist), 0.04, 1.4),
        rot: g.rot + ((a - g.startAng) * 180) / Math.PI,
      })
    } else if (g.kind === 'pinch' && pointers.current.size >= 2) {
      const p = pinchInfo()
      onChange(g.uid, {
        size: clamp((g.size * p.dist) / Math.max(1, g.startDist), 0.04, 1.4),
        rot: g.rot + ((p.ang - g.startAng) * 180) / Math.PI,
      })
    }
  }

  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0) gesture.current = null
    else if (gesture.current?.kind === 'pinch') {
      // one finger lifted: continue as a drag from here
      const s = stickers.find((x) => x.uid === gesture.current!.uid)
      const [p] = [...pointers.current.values()]
      if (s && p) gesture.current = { kind: 'drag', uid: s.uid, startX: p.x, startY: p.y, ox: s.x, oy: s.y }
    }
  }

  const onKey = (e: React.KeyboardEvent, s: PlacedSticker) => {
    const step = e.shiftKey ? 0.05 : 0.01
    const map: Record<string, Partial<PlacedSticker>> = {
      ArrowLeft: { x: clamp(s.x - step, 0, 1) },
      ArrowRight: { x: clamp(s.x + step, 0, 1) },
      ArrowUp: { y: clamp(s.y - step / aspect, 0, 1) },
      ArrowDown: { y: clamp(s.y + step / aspect, 0, 1) },
      '+': { size: clamp(s.size * 1.1, 0.04, 1.4) },
      '=': { size: clamp(s.size * 1.1, 0.04, 1.4) },
      '-': { size: clamp(s.size / 1.1, 0.04, 1.4) },
      ']': { rot: s.rot + 10 },
      '[': { rot: s.rot - 10 },
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      onRemove(s.uid)
    } else if (map[e.key]) {
      e.preventDefault()
      onChange(s.uid, map[e.key])
    }
  }

  return (
    <div
      ref={box}
      className="absolute inset-0 isolate"
      onPointerDown={(e) => {
        const g = gesture.current
        if (g && pointers.current.size === 1) {
          // second finger landed beside the sticker: pinch to resize / rotate
          box.current!.setPointerCapture(e.pointerId)
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const s = stickers.find((x) => x.uid === g.uid)
          if (s) {
            const p = pinchInfo()
            gesture.current = { kind: 'pinch', uid: s.uid, startDist: p.dist, startAng: p.ang, size: s.size, rot: s.rot }
          }
          return
        }
        onSelect(null)
      }}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {stickers.map((s) => {
        const on = s.uid === selected
        return (
          <div
            key={s.uid}
            className="absolute"
            style={{
              left: `${s.x * 100}%`,
              top: `${s.y * 100}%`,
              width: `${s.size * 100}%`,
              transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
              zIndex: on ? 20 : 10,
            }}
          >
            <button
              type="button"
              aria-label={`Sticker ${s.id}. Arrow keys move, plus and minus resize, brackets rotate, Delete removes.`}
              className={`block w-full touch-none rounded-lg ${on ? 'outline-2 outline-offset-2 outline-dashed outline-rice' : ''}`}
              onPointerDown={(e) => onStickerDown(e, s)}
              onFocus={() => onSelect(s.uid)}
              onKeyDown={(e) => onKey(e, s)}
            >
              <img src={stickerUrl(s.id)} alt="" draggable={false} className="pointer-events-none block w-full select-none" />
            </button>
            {on && (
              <>
                <button
                  type="button"
                  aria-label="Remove sticker"
                  className="absolute -top-4 -left-4 grid h-8 w-8 touch-none place-items-center rounded-full bg-azuki text-rice after:absolute after:-inset-1.5"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onRemove(s.uid)}
                >
                  <XIcon size={16} weight="bold" />
                </button>
                <span
                  aria-hidden
                  className="absolute -right-4 -bottom-4 grid h-8 w-8 cursor-nwse-resize touch-none place-items-center rounded-full bg-rice text-azuki after:absolute after:-inset-1.5"
                  onPointerDown={(e) => onHandleDown(e, s)}
                >
                  <ArrowClockwiseIcon size={18} weight="bold" />
                </span>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
