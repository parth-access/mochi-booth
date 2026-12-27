import { useCallback, useEffect, useRef, useState } from 'react'
import Home from './components/Home'
import Booth from './components/Booth'
import Pick from './components/Pick'
import Studio from './components/Studio'
import { LAYOUTS, type LayoutId } from './lib/layouts'
import { prepareStickers } from './lib/stickers'
import type { Design, Shot } from './lib/render'
import { freshDesign } from './lib/design'
import { clearPhotoCache } from './lib/render'
import { mochiSvg } from './lib/mochi'
import type { FilterId } from './lib/filters'
import type { History } from './lib/useHistory'

type Screen = 'home' | 'booth' | 'pick' | 'studio'

const CANVAS_FONTS = [
  '400 20px "Mochiy Pop One"',
  '600 20px Fredoka',
  'italic 400 20px "Instrument Serif"',
  '700 20px Caveat',
  '400 20px Pacifico',
  '400 20px VT323',
]
const WAITING = mochiSvg({ flavour: 'rice', hat: 'strawberry', eyes: 'closed', mouth: 'smile' })

export default function App() {
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>('home')
  const [shots, setShots] = useState<Shot[]>([])
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null)
  const [design, setDesign] = useState<Design>(() => freshDesign('strip4'))
  const [note, setNote] = useState('')
  // Kept here so undo still works after a trip to the booth to retake one photo.
  const historyRef = useRef<History<Design> | null>(null)
  const layout = design.layout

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

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(''), 8000)
    return () => clearTimeout(t)
  }, [note])

  const startBooth = useCallback((id: LayoutId, theme?: string) => {
    historyRef.current = null
    setNote('')
    setShots([])
    setRetakeIndex(null)
    clearPhotoCache()
    setDesign((d) => ({
      ...freshDesign(id, theme ?? d.theme),
      filter: d.filter,
      customColor: d.customColor,
      customColor2: d.customColor2,
      customPattern: d.customPattern,
    }))
    setScreen('booth')
  }, [])

  const onShotsDone = (taken: Shot[], said = '') => {
    setNote(said)
    if (retakeIndex !== null) {
      setShots((prev) => prev.map((s, i) => (i === retakeIndex ? taken[0] : s)))
      setRetakeIndex(null)
      setScreen('studio')
      return
    }
    historyRef.current = null
    setShots(taken)
    setDesign((d) => ({ ...d, date: new Date() }))
    setScreen(taken.length > LAYOUTS[layout].shots ? 'pick' : 'studio')
  }

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
        <svg viewBox="-112 -216 224 226" className="h-28 w-28" dangerouslySetInnerHTML={{ __html: `<g class="mochi">${WAITING}</g>` }} />
      </div>
    )
  }

  if (screen === 'booth') {
    return (
      <Booth
        layout={LAYOUTS[layout]}
        design={design}
        retakeIndex={retakeIndex}
        onLayout={(id) => setDesign((d) => ({ ...d, layout: id }))}
        onFilter={(filter: FilterId) => setDesign((d) => ({ ...d, filter }))}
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

  const toast = note && (
    <button type="button" onClick={() => setNote('')} className="rise fixed inset-x-4 top-20 z-40 mx-auto w-fit max-w-md rounded-2xl bg-rice px-5 py-3 text-left font-bold text-azuki">
      <span role="status">{note}</span>
    </button>
  )

  if (screen === 'pick' && shots.length) {
    return (
      <>
        {toast}
        <Pick
          shots={shots}
          design={design}
          onAgain={() => startBooth(layout)}
          onDone={(ordered) => {
            setShots(ordered)
            setScreen('studio')
          }}
        />
      </>
    )
  }

  if (screen === 'studio' && shots.length) {
    return (
      <>
        {toast}
        <Studio
          historyRef={historyRef}
          shots={shots}
          setShots={setShots}
          design={design}
          setDesign={setDesign}
          onRetake={(i) => {
            setRetakeIndex(i)
            setScreen('booth')
          }}
          onRetakeAll={() => {
            if (confirm('Retake every photo? This strip and its decorations will be cleared.')) startBooth(layout)
          }}
          onHome={() => {
            if (confirm('Leave this strip? It will be cleared unless you saved it or put it on your shelf.')) {
              setShots([])
              clearPhotoCache()
              setScreen('home')
            }
          }}
        />
      </>
    )
  }

  return <Home layout={layout} onStart={startBooth} />
}
