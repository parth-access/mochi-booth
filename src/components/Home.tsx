import { useEffect, useRef, useState } from 'react'
import { DownloadSimpleIcon } from '../icons'
import { TrashIcon } from '../icons'
import { BRAND } from '../config'
import { LAYOUTS, LAYOUT_ORDER, type LayoutId } from '../lib/layouts'
import { THEMES } from '../lib/themes'
import { demoShots } from '../lib/demo'
import { clearPhotoCache, renderDesign, type Shot } from '../lib/render'
import { freshDesign } from '../lib/design'
import { unlockAudio } from '../lib/fx'
import { crowdSvg } from '../lib/mochi'
import { dropStrip, keptStrips, type Kept } from '../lib/shelf'
import { downloadBlob, localDateStamp } from '../lib/export'
import Room from './Room'

interface Props {
  layout: LayoutId
  onStart: (layout: LayoutId, theme?: string) => void
}

const PAPER_FRAME: Record<LayoutId, [string, string]> = {
  strip4: ['house', 'all of us'],
  strip3: ['noir', 'xoxo'],
  grid4: ['matcha', 'cafe day'],
  six: ['checker', 'the crew'],
  duo: ['cherry', 'us two'],
  wide: ['film', 'roll one'],
  polaroid: ['clean', 'just this'],
}

export default function Home({ layout, onStart }: Props) {
  const [samples, setSamples] = useState<Shot[] | null>(null)
  const [papers, setPapers] = useState<Record<string, string>>({})
  const [frames, setFrames] = useState<Record<string, string>>({})

  const papersRef = useRef<HTMLElement>(null)
  const framesRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let alive = true
    // The prints below the fold are drawn once someone scrolls to them.
    const watchers: IntersectionObserver[] = []
    const reached = (section: HTMLElement, early: string) =>
      new Promise<void>((resolve) => {
        const io = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return
            io.disconnect()
            resolve()
          },
          { rootMargin: early },
        )
        io.observe(section)
        watchers.push(io)
      })
    // The papers start right under the first screen, so only an actual scroll counts.
    const atPapers = reached(papersRef.current!, '0px 0px -20px')
    const atFrames = reached(framesRef.current!, '300px 0px')
    demoShots().then(async (shots) => {
      if (!alive) return
      setSamples(shots)
      await atPapers
      // One print at a time, so scrolling stays smooth.
      const wait = () => new Promise((r) => setTimeout(r, 40))
      for (const id of LAYOUT_ORDER) {
        if (!alive) return
        const [theme, caption] = PAPER_FRAME[id]
        const url = renderDesign(shots, { ...freshDesign(id, theme), caption }, 0.32).toDataURL('image/jpeg', 0.9)
        setPapers((p) => ({ ...p, [id]: url }))
        await wait()
      }
      await atFrames
      for (const t of THEMES) {
        if (!alive) return
        const url = renderDesign(shots.slice(1), { ...freshDesign('strip3', t.id), caption: t.id === 'custom' ? 'yours' : t.name.toLowerCase() }, 0.6).toDataURL('image/jpeg', 0.88)
        setFrames((p) => ({ ...p, [t.id]: url }))
        await wait()
      }
      clearPhotoCache()
    })
    return () => {
      alive = false
      watchers.forEach((io) => io.disconnect())
    }
  }, [])

  const go = (id: LayoutId, theme?: string) => {
    unlockAudio()
    onStart(id, theme)
  }

  return (
    <main>
      <Room samples={samples} onStart={() => go(layout)} />
      <Shelf />

      <section ref={papersRef} className="px-5 pt-20 pb-24 sm:px-10 sm:pt-28 sm:pb-32">
        <h2 className="text-4xl leading-tight sm:text-6xl">Pick your paper</h2>
        <p className="mt-5 max-w-xl text-lg text-husk">Drawn to scale. Every one prints at its real size, and tapping one opens the booth with it loaded.</p>
        <ul className="no-scrollbar -mx-5 mt-10 flex items-end gap-6 overflow-x-auto px-5 pb-4 [--in:42px] sm:-mx-10 sm:px-10 xl:justify-between xl:[--in:clamp(38px,3.05vw,58px)]">
          {LAYOUT_ORDER.map((id) => {
            const L = LAYOUTS[id]
            return (
              <li key={id} className="shrink-0">
                <button type="button" onClick={() => go(id)} className="group block text-left">
                  <span
                    className="block origin-bottom bg-azuki-up shadow-[7px_6px_0_rgb(16_1_6/0.55)] transition duration-300 ease-flash group-hover:-translate-y-2 group-hover:-rotate-1"
                    style={{ width: `calc(${L.inches.w} * var(--in))`, height: `calc(${L.inches.h} * var(--in))` }}
                  >
                    {papers[id] && <img src={papers[id]} alt="" className="h-full w-full" />}
                  </span>
                  <span className="mt-4 block text-base leading-tight font-extrabold">{L.name}</span>
                  <span className="block text-sm whitespace-nowrap text-husk">{L.blurb}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section ref={framesRef} className="overflow-hidden bg-lit pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="px-5 sm:px-10">
          <h2 className="text-4xl leading-tight sm:text-6xl">Then dress it up</h2>
          <p className="mt-5 max-w-2xl text-lg font-bold">
            {THEMES.length - 1} frames, plus one you build from two colours and a pattern. Swap them after you shoot, then add stickers and draw all over it.
          </p>
        </div>
        <ul className="no-scrollbar mt-10 flex gap-5 overflow-x-auto px-5 pt-2 pb-6 sm:px-10">
          {THEMES.map((t) => (
            <li key={t.id} className="w-[136px] shrink-0 sm:w-[172px]">
              <button type="button" onClick={() => go('strip3', t.id)} className="group block w-full text-left" aria-label={`Start with the ${t.name} frame`}>
                <span className="block aspect-[1/3] w-full bg-lit-deep shadow-[9px_7px_0_rgb(94_10_29/0.6)] transition duration-300 ease-flash group-hover:-translate-y-2 group-hover:rotate-1">
                  {frames[t.id] && <img src={frames[t.id]} alt="" className="h-full w-full" />}
                </span>
                <span className="mt-4 block leading-tight font-extrabold">{t.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-x-20 gap-y-12 px-5 pt-20 pb-24 sm:px-10 sm:pt-32 sm:pb-36 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h2 className="text-4xl leading-tight sm:text-6xl">Nobody else sees them</h2>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-husk">
            Your photos never leave your device. The camera, the frames and the print files all run right here in your browser. The site only counts visits and saved strips, never who. Close the tab and the photos are gone, unless you keep a strip on your shelf.
          </p>
        </div>
        <dl className="space-y-7 self-end text-lg leading-relaxed text-husk">
          <div>
            <dt className="text-xl font-extrabold text-rice">Strips that move</dt>
            <dd>The booth saves the second before each flash, so you can export a strip where every photo plays.</dd>
          </div>
          <div>
            <dt className="text-xl font-extrabold text-rice">Extra shots</dt>
            <dd>Take up to four more than you need and pick the ones where nobody blinked.</dd>
          </div>
          <div>
            <dt className="text-xl font-extrabold text-rice">Real print files</dt>
            <dd>300 DPI, two strips to a 4×6 sheet with a cut line, ready for any photo lab. No watermark.</dd>
          </div>
        </dl>
      </section>

      <footer className="relative isolate overflow-hidden bg-lit">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_50%_60%,#e8485f,#cf2f49_55%,#8c1630)]" />
        <div className="px-5 pt-20 text-center sm:pt-28">
          <h2 className="text-5xl leading-none sm:text-8xl">Your turn</h2>
          <button type="button" className="btn-mochi mt-8 px-10 text-xl" onClick={() => go(layout)}>
            Open the booth
          </button>
        </div>
        <svg aria-hidden viewBox="0 250 1600 650" preserveAspectRatio="xMidYMax slice" className="mt-14 block h-[300px] w-full overflow-visible sm:mt-20 sm:h-[440px]" dangerouslySetInnerHTML={{ __html: crowdSvg(2) }} />
        <p className="absolute inset-x-0 bottom-0 bg-azuki px-5 py-3 text-center text-sm text-husk">{BRAND.name} runs in your browser. No account, no photo uploads, no cookies.</p>
      </footer>
    </main>
  )
}

/** Strips kept on this device. Hidden until there is one. */
function Shelf() {
  const [kept, setKept] = useState<{ k: Kept; url: string }[]>([])
  const urls = useRef<string[]>([])
  useEffect(() => {
    let alive = true
    keptStrips().then((list) => {
      if (!alive) return
      const next = list.map((k) => ({ k, url: URL.createObjectURL(k.blob) }))
      urls.current = next.map((n) => n.url)
      setKept(next)
    })
    return () => {
      alive = false
      urls.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])
  if (!kept.length) return null
  return (
    <section className="px-5 pt-20 sm:px-10 sm:pt-28">
      <h2 className="text-4xl leading-tight sm:text-6xl">Your shelf</h2>
      <p className="mt-5 text-lg text-husk">Kept in this browser, on this device only.</p>
      <ul className="no-scrollbar -mx-5 mt-8 flex items-end gap-6 overflow-x-auto px-5 pb-4 sm:-mx-10 sm:px-10">
        {kept.map(({ k, url }) => {
          const day = new Date(k.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
          return (
            <li key={k.id} className="shrink-0">
              <img src={url} alt={`Strip from ${day}`} className="h-64 w-auto shadow-[7px_6px_0_rgb(16_1_6/0.55)]" />
              <div className="mt-3 flex items-center gap-1">
                <span className="mr-2 text-sm whitespace-nowrap text-husk">{day}</span>
                <button type="button" className="btn-soft h-11 w-11 p-0" aria-label={`Download the strip from ${day}`} onClick={() => downloadBlob(k.blob, `${BRAND.handle}-${localDateStamp(new Date(k.at))}.png`)}>
                  <DownloadSimpleIcon size={20} weight="bold" />
                </button>
                <button
                  type="button"
                  className="btn-soft h-11 w-11 p-0"
                  aria-label={`Delete the strip from ${day}`}
                  onClick={async () => {
                    if (!confirm('Delete this strip from your shelf? This cannot be undone.')) return
                    await dropStrip(k.id)
                    setKept((l) => l.filter((x) => x.k.id !== k.id))
                  }}
                >
                  <TrashIcon size={20} weight="bold" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
