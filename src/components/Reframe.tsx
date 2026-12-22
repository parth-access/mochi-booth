import { useEffect, useMemo, useRef, useState } from 'react'
import { CENTER, cropBox, renderPhoto, type Focus } from '../lib/filters'
import type { Shot } from '../lib/render'
import { ArrowsOutCardinalIcon } from '../icons'

interface Props {
  shot: Shot
  index: number
  /** width / height of the photo slot in the current layout */
  aspect: number
  mirror: boolean
  onSave: (focus: Focus) => void
  onClose: () => void
}

/**
 * Shows the whole photo with the part that fits the layout's slot highlighted. Drag the window (or
 * use arrow keys) to choose what stays in frame. Focus is stored in original-photo coordinates, so it
 * keeps working when the layout changes; when the preview is mirrored we flip x for the user.
 */
export default function Reframe({ shot, index, aspect, mirror, onSave, onClose }: Props) {
  const src = shot.canvas
  const [focus, setFocus] = useState<Focus>(shot.focus ?? CENTER)
  const boxRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ px: number; py: number; f: Focus } | null>(null)
  const url = useMemo(() => {
    const s = Math.min(1, 900 / Math.max(src.width, src.height))
    return renderPhoto(src, src.width * s, src.height * s, 'none', 1, mirror).toDataURL('image/jpeg', 0.85)
  }, [src, mirror])

  const { sx, sy, sw, sh } = cropBox(src.width, src.height, aspect, focus)
  const rw = sw / src.width
  const rh = sh / src.height
  const left = mirror ? 1 - sx / src.width - rw : sx / src.width
  const top = sy / src.height
  const movableX = rw < 0.999
  const movableY = rh < 0.999

  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  const nudge = (dx: number, dy: number) => setFocus((f) => ({ x: clamp(f.x + (mirror ? -dx : dx)), y: clamp(f.y + dy) }))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const onPointerDown = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, f: focus }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    const box = boxRef.current?.getBoundingClientRect()
    if (!d || !box) return
    // Moving the window by its full free travel (1 - rw of the photo) changes focus by 1.
    const dx = movableX ? (e.clientX - d.px) / (box.width * (1 - rw)) : 0
    const dy = movableY ? (e.clientY - d.py) / (box.height * (1 - rh)) : 0
    setFocus({ x: clamp(d.f.x + (mirror ? -dx : dx)), y: clamp(d.f.y + dy) })
  }
  const onPointerUp = () => (drag.current = null)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-azuki/80 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reframe-title"
        className="rise w-full max-w-xl rounded-t-[2rem] bg-azuki-up p-5 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[2rem]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="reframe-title" className="text-2xl">
          Reframe photo {index + 1}
        </h2>
        <p className="mt-1 text-husk">Drag the window until everyone fits.</p>

        <div className="mt-4 flex justify-center">
          <div ref={boxRef} className="relative touch-none overflow-hidden rounded-2xl select-none" style={{ aspectRatio: `${src.width} / ${src.height}`, width: `min(100%, calc(52dvh * ${src.width / src.height}))` }}>
            <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
            <div
              role="slider"
              tabIndex={0}
              aria-label={`Crop position for photo ${index + 1}. Use arrow keys to move.`}
              aria-valuetext={`${Math.round(focus.x * 100)}% across, ${Math.round(focus.y * 100)}% down`}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 0.2 : 0.05
                const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
                const m = map[e.key]
                if (m) {
                  e.preventDefault()
                  nudge(...m)
                }
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="absolute cursor-grab rounded-xl ring-4 ring-rice active:cursor-grabbing"
              style={{
                left: `${left * 100}%`,
                top: `${top * 100}%`,
                width: `${rw * 100}%`,
                height: `${rh * 100}%`,
                boxShadow: '0 0 0 9999px rgb(43 10 19 / .72)',
              }}
            >
              <span className="pointer-events-none absolute inset-0 grid place-items-center text-rice"><ArrowsOutCardinalIcon size={40} weight="bold" /></span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button type="button" className="btn-soft flex-1" onClick={() => setFocus(CENTER)}>
            Centre
          </button>
          <button type="button" className="btn-soft flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="opt flex-1"
            aria-pressed="true"
            onClick={() => {
              onSave(focus)
              onClose()
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
