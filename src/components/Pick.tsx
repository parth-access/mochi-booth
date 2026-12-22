import { useEffect, useMemo, useRef, useState } from 'react'
import { LAYOUTS, cellAspect } from '../lib/layouts'
import { renderPhoto } from '../lib/filters'
import { renderDesign, type Design, type Shot } from '../lib/render'
import { buzz } from '../lib/fx'

interface Props {
  shots: Shot[]
  design: Design
  onDone: (ordered: Shot[]) => void
  onAgain: () => void
}

/** More photos than the paper holds: tap favourites in the order they should print. */
export default function Pick({ shots, design, onDone, onAgain }: Props) {
  const L = LAYOUTS[design.layout]
  const [chosen, setChosen] = useState<string[]>([])
  const canvas = useRef<HTMLCanvasElement>(null)
  const a = cellAspect(L)
  const urls = useMemo(
    () => Object.fromEntries(shots.map((s) => [s.id, renderPhoto(s.canvas, 420, 420 / a, design.filter, 7, design.mirror).toDataURL('image/jpeg', 0.85)])),
    [shots, a, design.filter, design.mirror],
  )
  const picked = chosen.map((id) => shots.find((s) => s.id === id)!)
  const left = L.shots - chosen.length

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const img = renderDesign(picked, design, 0.6)
    c.width = img.width
    c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen])

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1500px] flex-col gap-6 px-4 pt-6 pb-32 sm:px-10 lg:grid lg:grid-cols-[1fr_auto] lg:gap-14 lg:pb-10">
      <div className="afterglow" />
      <div>
        <h1 className="text-3xl leading-tight sm:text-5xl">Keep the best {L.shots}</h1>
        <p className="mt-2 text-lg text-husk">Tap them in the order they should print. The rest stay as spares.</p>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {shots.map((s, i) => {
            const at = chosen.indexOf(s.id)
            const on = at >= 0
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className="tile w-full disabled:opacity-35"
                  aria-pressed={on}
                  aria-label={on ? `Photo ${i + 1}, printing in place ${at + 1}. Tap to take it out.` : `Photo ${i + 1}`}
                  disabled={!on && left === 0}
                  onClick={() => {
                    buzz(10)
                    setChosen((c) => (on ? c.filter((x) => x !== s.id) : [...c, s.id]))
                  }}
                >
                  <img src={urls[s.id]} alt="" className="block w-full" style={{ aspectRatio: String(a) }} />
                  {on && <span className="absolute top-2 left-2 grid h-10 w-10 place-items-center rounded-2xl bg-rice font-pop text-lg text-azuki">{at + 1}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="lg:sticky lg:top-8 lg:self-start">
        <canvas ref={canvas} role="img" aria-label="Your strip so far" className="mx-auto hidden max-h-[74dvh] max-w-[34vw] shadow-[10px_8px_0_rgb(16_1_6/0.5)] lg:block" />
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 bg-azuki px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:mt-7 lg:flex-col lg:p-0">
          <button type="button" className="btn-mochi flex-1" disabled={left > 0} onClick={() => onDone([...picked, ...shots.filter((s) => !chosen.includes(s.id))])}>
            {left > 0 ? `Pick ${left} more` : 'Print these'}
          </button>
          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              if (confirm('Shoot again? These photos will be cleared.')) onAgain()
            }}
          >
            Shoot again
          </button>
        </div>
      </div>
    </div>
  )
}
