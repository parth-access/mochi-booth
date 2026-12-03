import { useCallback, useEffect, useState } from 'react'
import Home from './components/Home'
import Booth from './components/Booth'
import Studio from './components/Studio'
import { LAYOUTS, type LayoutId } from './lib/layouts'
import { prepareStickers } from './lib/stickers'
import type { Design, Shot } from './lib/render'
import { freshDesign } from './lib/design'
import { clearPhotoCache } from './lib/render'

type Screen = 'home' | 'booth' | 'studio'

const CANVAS_FONTS = [
  '400 20px Fredoka',
  '600 20px Fredoka',
  'italic 400 20px "Instrument Serif"',
  '700 20px Caveat',
  '400 20px Pacifico',
  '400 20px VT323',
]

export default function App() {
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>('home')
  const [layout, setLayout] = useState<LayoutId>('strip4')
  const [shots, setShots] = useState<Shot[]>([])
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null)
  const [design, setDesign] = useState<Design>(() => freshDesign('strip4'))

  useEffect(() => {
    let alive = true
    const fonts = Promise.all(CANVAS_FONTS.map((f) => document.fonts.load(f).catch(() => null)))
    const timeout = new Promise((r) => setTimeout(r, 2500))
    Promise.race([fonts, timeout])
      .then(() => prepareStickers())
      .catch(() => {})
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  // Don't lose a strip to an accidental refresh / swipe-back.
  useEffect(() => {
    if (!shots.length) return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [shots.length])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const startBooth = useCallback((id: LayoutId) => {
    setLayout(id)
    setShots([])
    setRetakeIndex(null)
    clearPhotoCache()
    setDesign((d) => ({ ...freshDesign(id, d.theme), customColor: d.customColor }))
    setScreen('booth')
  }, [])

  const onShotsDone = useCallback(
    (taken: Shot[]) => {
      if (retakeIndex !== null) {
        setShots((prev) => prev.map((s, i) => (i === retakeIndex ? taken[0] : s)))
        setRetakeIndex(null)
      } else {
        setShots(taken)
        setDesign((d) => ({ ...d, layout, date: new Date() }))
      }
      setScreen('studio')
    },
    [retakeIndex, layout],
  )

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="animate-pulse text-4xl" aria-label="Loading">
          🎀
        </div>
      </div>
    )
  }

  if (screen === 'booth') {
    return (
      <Booth
        layout={LAYOUTS[retakeIndex !== null ? design.layout : layout]}
        count={retakeIndex !== null ? 1 : LAYOUTS[layout].shots}
        retakeIndex={retakeIndex}
        onDone={onShotsDone}
        onExit={() => {
          if (retakeIndex !== null) {
            setRetakeIndex(null)
            setScreen('studio')
          } else setScreen('home')
        }}
      />
    )
  }

  if (screen === 'studio' && shots.length) {
    return (
      <Studio
        shots={shots}
        setShots={setShots}
        design={design}
        setDesign={setDesign}
        onRetake={(i) => {
          setRetakeIndex(i)
          setScreen('booth')
        }}
        onRetakeAll={() => startBooth(design.layout)}
        onHome={() => {
          if (confirm('Start over? Your current strip will be cleared.')) {
            setShots([])
            setScreen('home')
          }
        }}
      />
    )
  }

  return <Home initialLayout={layout} onStart={startBooth} />
}
