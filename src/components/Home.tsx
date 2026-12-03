import { useMemo, useState } from 'react'
import { BRAND } from '../config'
import { LAYOUTS, LAYOUT_ORDER, type LayoutId } from '../lib/layouts'
import { demoShots } from '../lib/demo'
import { renderDesign } from '../lib/render'
import { freshDesign } from '../lib/design'
import { unlockAudio } from '../lib/fx'
import Logo from './Logo'

function LayoutIcon({ id }: { id: LayoutId }) {
  const box = 'rounded-[3px] bg-petal'
  if (id === 'strip4' || id === 'strip3')
    return (
      <div className="flex h-14 w-5 flex-col gap-0.5 rounded-md bg-white p-0.5 ring-2 ring-petal">
        {Array.from({ length: id === 'strip4' ? 4 : 3 }, (_, i) => (
          <div key={i} className={`${box} flex-1`} />
        ))}
        <div className="h-1.5" />
      </div>
    )
  if (id === 'grid4')
    return (
      <div className="grid h-14 w-10 grid-cols-2 grid-rows-[1fr_1fr_6px] gap-0.5 rounded-md bg-white p-0.5 ring-2 ring-petal">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={box} />
        ))}
      </div>
    )
  return (
    <div className="flex h-14 w-12 flex-col rounded-md bg-white p-1 pb-3 ring-2 ring-petal">
      <div className={`${box} flex-1`} />
    </div>
  )
}

export default function Home({ initialLayout, onStart }: { initialLayout: LayoutId; onStart: (l: LayoutId) => void }) {
  const [layout, setLayout] = useState<LayoutId>(initialLayout)

  const previews = useMemo(() => {
    const shots = demoShots()
    const a = renderDesign(shots, { ...freshDesign('strip4', 'coquette'), caption: 'besties ♡' }, 0.5).toDataURL()
    const b = renderDesign(shots, { ...freshDesign('strip4', 'film'), caption: 'core memory', filter: 'disposable' }, 0.5).toDataURL()
    const c = renderDesign(shots, { ...freshDesign('strip3', 'y2k'), caption: 'xoxo' }, 0.5).toDataURL()
    return [a, b, c]
  }, [])

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 pb-10">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-mocha ring-2 ring-blush">free · no sign-up</span>
      </header>

      <main className="grid flex-1 items-center gap-4 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <section className="order-2 md:order-1">
          <p className="font-hand text-2xl text-berry">say cheese, bestie ♡</p>
          <h1 className="mt-1 font-serif text-[2.6rem] leading-[0.95] tracking-tight text-cocoa italic sm:text-7xl">
            the cutest photobooth
            <br />
            <span className="text-berry">on the internet</span>
          </h1>
          <p className="mt-3 max-w-md text-base text-mocha sm:text-lg">
            Snap a photo strip with your besties, decorate it with frames, stickers and filters, then save it in full HD.
          </p>

          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-semibold tracking-wide text-mocha uppercase">pick a layout</legend>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {LAYOUT_ORDER.map((id) => {
                const L = LAYOUTS[id]
                const on = layout === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setLayout(id)}
                    className={`flex flex-col items-center gap-2 rounded-2xl p-2.5 text-center transition sm:p-3 ${
                      on ? 'bg-white ring-3 ring-berry shadow-soft' : 'bg-white/60 ring-2 ring-blush hover:bg-white'
                    }`}
                  >
                    <LayoutIcon id={id} />
                    <span className="text-[13px] leading-tight font-semibold">{L.name}</span>
                    <span className="hidden text-[11px] leading-tight text-mocha sm:block">{L.blurb}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <button
            type="button"
            className="btn-primary mt-6 w-full py-4 text-lg sm:w-auto sm:px-10"
            onClick={() => {
              unlockAudio()
              onStart(layout)
            }}
          >
            📸 start the booth
          </button>

          <ul className="mt-5 flex flex-wrap gap-2 text-sm text-mocha">
            <li className="rounded-full bg-white/80 px-3 py-1 ring-2 ring-blush">🔒 photos never leave your device</li>
            <li className="rounded-full bg-white/80 px-3 py-1 ring-2 ring-blush">🚫 no watermark</li>
            <li className="rounded-full bg-white/80 px-3 py-1 ring-2 ring-blush">🖨️ print-ready 2×6 & 4×6</li>
          </ul>
        </section>

        <section aria-hidden className="relative order-1 flex h-[230px] items-center justify-center sm:h-[380px] md:order-2 md:h-[520px]">
          <img
            src={previews[1]}
            alt=""
            className="absolute h-[88%] -translate-x-[70%] animate-float drop-shadow-xl"
            style={{ ['--r' as string]: '-9deg', animationDelay: '-2s' }}
          />
          <img
            src={previews[2]}
            alt=""
            className="absolute h-[84%] translate-x-[70%] animate-float drop-shadow-xl"
            style={{ ['--r' as string]: '8deg', animationDelay: '-4s' }}
          />
          <img src={previews[0]} alt="" className="relative h-full animate-float drop-shadow-2xl" style={{ ['--r' as string]: '-2deg' }} />
        </section>
      </main>

      <section className="mt-12 grid gap-3 sm:grid-cols-3">
        {[
          ['1', 'strike a pose', 'Countdown, flash, and pose ideas so your group never freezes.'],
          ['2', 'make it cute', 'Coquette, Y2K, film, scrapbook frames, 30+ stickers, 8 filters.'],
          ['3', 'save & post', 'HD strip, Story size, GIF, or a print-ready 4×6 sheet.'],
        ].map(([n, t, d]) => (
          <div key={n} className="card p-5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-butter font-semibold">{n}</div>
            <h2 className="mt-3 font-serif text-2xl italic">{t}</h2>
            <p className="mt-1 text-mocha">{d}</p>
          </div>
        ))}
      </section>

      <footer className="mt-10 text-center text-sm text-mocha">
        made with ♡ · {BRAND.name} runs entirely in your browser. Nothing is uploaded, ever.
      </footer>
    </div>
  )
}
