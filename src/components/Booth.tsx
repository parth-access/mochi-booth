import { useCallback, useEffect, useRef, useState } from 'react'
import { cellAspect, type Layout } from '../lib/layouts'
import { useCamera, fileToCanvas, type CamStatus } from '../lib/camera'
import { beep, buzz, pickPoses, shutter, sparkleSound, unlockAudio } from '../lib/fx'
import type { Shot } from '../lib/render'

interface Props {
  layout: Layout
  count: number
  retakeIndex: number | null
  onDone: (shots: Shot[]) => void
  onExit: () => void
}

type Timer = 3 | 5 | 10

function usePref<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key)
      return s ? (JSON.parse(s) as T) : init
    } catch {
      return init
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      /* private mode */
    }
  }, [key, v])
  return [v, setV] as const
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let uid = 0

export default function Booth({ layout, count, retakeIndex, onDone, onExit }: Props) {
  const cam = useCamera()
  const [timer, setTimer] = usePref<Timer>('pb.timer', 3)
  const [sound, setSound] = usePref('pb.sound', true)
  const [posesOn, setPosesOn] = usePref('pb.poses', true)
  const [running, setRunning] = useState(false)
  const [n, setN] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  const [taken, setTaken] = useState<Shot[]>([])
  const [poses, setPoses] = useState<string[]>(() => pickPoses(count))
  const [finished, setFinished] = useState(false)
  // Set when the camera had no frame for a shot even after retrying; shown under the shutter.
  const [missed, setMissed] = useState<number | null>(null)
  // Each photo session gets an id. Stop, unmount, or a new session bumps it, so a sleeping
  // countdown from an older session sees it is no longer current and quits instead of resuming.
  const sessionRef = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const aspect = cellAspect(layout)
  const { start, stop, capture, status } = cam

  useEffect(() => {
    start('user')
    return () => {
      // Intentionally reads the live value: this is a counter, not a DOM node.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      sessionRef.current++
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const run = useCallback(async () => {
    if (running || status !== 'live') return
    unlockAudio()
    const id = ++sessionRef.current
    const cancelled = () => sessionRef.current !== id
    setRunning(true)
    setMissed(null)
    setTaken([])
    const got: Shot[] = []
    for (let i = 0; i < count; i++) {
      // The chosen timer gives the group time to get into place for photo 1; after that the
      // shots come quicker (max 3 s), like a real booth.
      const secs = i === 0 ? timer : Math.min(timer, 3)
      for (let t = secs; t > 0; t--) {
        if (cancelled()) return
        setN(t)
        if (sound) beep()
        await sleep(1000)
      }
      if (cancelled()) return
      setN(0)
      // The video can briefly have no frame (e.g. right after iOS resumes it). Retry for up to
      // ~1 s before giving up, and only flash once a photo was actually taken.
      let frame = capture()
      for (let k = 0; !frame && k < 10; k++) {
        await sleep(100)
        if (cancelled()) return
        frame = capture()
      }
      if (!frame) {
        setN(null)
        setRunning(false)
        setTaken([])
        setMissed(i + 1)
        return
      }
      if (sound) shutter()
      buzz(30)
      setFlash(true)
      setTimeout(() => setFlash(false), 380)
      got.push({ id: `s${Date.now()}-${uid++}`, canvas: frame })
      setTaken([...got])
      await sleep(i === count - 1 ? 500 : 900)
      if (cancelled()) return
    }
    setN(null)
    setRunning(false)
    if (got.length === count) {
      setFinished(true)
      if (sound) sparkleSound()
      await sleep(900)
      if (!cancelled()) onDone(got)
    }
  }, [running, status, count, timer, sound, capture, onDone])

  const cancel = () => {
    sessionRef.current++
    setFinished(false)
    setRunning(false)
    setN(null)
    setTaken([])
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !running && status === 'live') {
        const tag = (e.target as HTMLElement)?.tagName
        if (tag === 'BUTTON' || tag === 'INPUT') return
        e.preventDefault()
        run()
      }
      if (e.code === 'Escape' && running) cancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run, running, status])

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files).slice(0, count)
    const shots: Shot[] = []
    for (const f of list) {
      try {
        shots.push({ id: `u${Date.now()}-${uid++}`, canvas: await fileToCanvas(f) })
      } catch {
        /* skip unreadable file */
      }
    }
    if (!shots.length) return
    // Not enough photos? Repeat the last one so the layout is always full; they can retake later.
    while (shots.length < count) shots.push({ ...shots[shots.length - 1], id: `u${Date.now()}-${uid++}` })
    onDone(shots)
  }

  const mirrored = cam.facing === 'user'
  const currentIndex = Math.min(taken.length, count - 1)
  const title = retakeIndex !== null ? `retake photo ${retakeIndex + 1}` : `${count} ${count === 1 ? 'photo' : 'photos'} · ${layout.name}`

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between gap-2">
        <button type="button" className="btn-soft h-11 w-11 p-0" onClick={onExit} aria-label="Back">
          ←
        </button>
        <p className="font-serif text-2xl italic">{title}</p>
        <button
          type="button"
          className="btn-soft h-11 w-11 p-0"
          onClick={() => setSound(!sound)}
          aria-label={sound ? 'Mute sounds' : 'Turn sounds on'}
          aria-pressed={sound}
        >
          {sound ? '🔊' : '🔇'}
        </button>
      </header>

      <div className="mt-3 flex flex-1 flex-col items-center justify-center">
        <div
          className="relative overflow-hidden rounded-[28px] bg-cocoa ring-[6px] ring-white"
          style={{
            aspectRatio: String(aspect),
            width: `min(100%, calc((100dvh - 290px) * ${aspect}))`,
            boxShadow: '0 18px 50px -18px rgb(224 36 94 / .45)',
          }}
        >
          <video
            ref={cam.videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}
            playsInline
            muted
            autoPlay
            aria-label="Camera preview"
          />

          {status !== 'live' && <CameraState status={status} onRetry={() => start(cam.facing)} onUpload={() => fileRef.current?.click()} />}

          {/* pose prompt */}
          {posesOn && status === 'live' && !finished && (running || taken.length === 0) && (
            <div key={currentIndex} className="absolute inset-x-0 top-3 flex justify-center animate-rise">
              <span className="rounded-full bg-white/90 px-4 py-1.5 text-sm font-semibold shadow-soft">
                {running ? `pose ${currentIndex + 1}: ` : 'first pose: '}
                {poses[currentIndex]}
              </span>
            </div>
          )}

          {/* countdown */}
          <div aria-live="assertive" className="pointer-events-none absolute inset-0 grid place-items-center">
            {n !== null && n > 0 && (
              <span
                key={`${taken.length}-${n}`}
                className="animate-pop font-sans text-[9rem] leading-none font-semibold text-white"
                style={{ textShadow: '0 6px 0 rgb(224 36 94), 0 0 40px rgb(255 79 139 / .6)' }}
              >
                {n}
              </span>
            )}
            {finished && <span className="animate-pop text-7xl">✨</span>}
          </div>

          {/* flash */}
          <div
            className={`pointer-events-none absolute inset-0 bg-white transition-opacity ${flash ? 'opacity-100 duration-0' : 'opacity-0 duration-500'}`}
          />

          {count > 1 && running && (
            <span className="absolute right-3 bottom-3 rounded-full bg-cocoa/70 px-3 py-1 text-sm font-semibold text-white">
              {Math.min(taken.length + 1, count)} / {count}
            </span>
          )}
        </div>

        {/* thumbnails */}
        {count > 1 && (
          <div className="mt-4 flex gap-2" aria-label="Photos taken">
            {Array.from({ length: count }, (_, i) => (
              <Thumb key={i} shot={taken[i]} aspect={aspect} mirrored={mirrored} />
            ))}
          </div>
        )}
      </div>

      {/* controls */}
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="chip"
            onClick={() => setTimer(timer === 3 ? 5 : timer === 5 ? 10 : 3)}
            disabled={running}
            aria-label={`Timer ${timer} seconds. Tap to change.`}
          >
            ⏱ {timer}s
          </button>
          <button type="button" className="chip" aria-pressed={posesOn} onClick={() => setPosesOn(!posesOn)} disabled={running}>
            💡<span>poses</span>
          </button>
        </div>

        {running ? (
          <button
            type="button"
            onClick={cancel}
            className="grid h-20 w-20 place-items-center rounded-full bg-white text-sm font-semibold ring-4 ring-petal"
          >
            stop
          </button>
        ) : (
          <button
            type="button"
            onClick={run}
            disabled={status !== 'live' || finished}
            aria-label="Take photos"
            className="group grid h-20 w-20 place-items-center rounded-full bg-white ring-4 ring-berry transition active:scale-95 disabled:opacity-40"
          >
            <span className="grid h-[62px] w-[62px] place-items-center rounded-full bg-berry text-2xl text-white shadow-[inset_0_-4px_0_0_var(--color-cherry)] transition group-hover:scale-105">
              ♡
            </span>
          </button>
        )}

        <div className="flex items-center justify-end gap-2">
          <button type="button" className="chip" onClick={() => fileRef.current?.click()} disabled={running} aria-label="Upload photos instead">
            🖼<span className="hidden sm:inline">upload</span>
          </button>
          {cam.hasMultiple && (
            <button
              type="button"
              className="chip"
              onClick={() => start(cam.facing === 'user' ? 'environment' : 'user')}
              disabled={running}
              aria-label="Switch camera"
            >
              🔄
            </button>
          )}
        </div>
      </div>
      <p role="status" className={`mt-3 text-center text-xs ${missed !== null && !running ? 'font-semibold text-cherry' : 'text-mocha'}`}>
        {missed !== null && !running && status === 'live' ? (
          `the camera didn't catch photo ${missed}, so nothing was saved. Tap ♡ to take them again.`
        ) : status === 'live' && !running ? (
          <>
            tap ♡ to start{count > 1 ? ` — we'll take ${count} in a row` : ''} · groups: try the 10s timer
            {posesOn && (
              <button type="button" className="ml-1 underline" onClick={() => setPoses(pickPoses(count))}>
                shuffle poses
              </button>
            )}
          </>
        ) : (
          '🔒 the camera feed never leaves your device'
        )}
      </p>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple={count > 1}
        className="hidden"
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}

function Thumb({ shot, aspect, mirrored }: { shot?: Shot; aspect: number; mirrored: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c || !shot) return
    const w = 120
    const h = Math.round(w / aspect)
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')!
    const src = shot.canvas
    const sr = src.width / src.height
    let sw = src.width
    let sh = src.height
    if (sr > aspect) sw = sh * aspect
    else sh = sw / aspect
    ctx.save()
    if (mirrored) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h)
    ctx.restore()
  }, [shot, aspect, mirrored])
  return (
    <div className="overflow-hidden rounded-xl bg-white/70 ring-2 ring-petal" style={{ width: 56, aspectRatio: String(aspect) }}>
      {shot ? <canvas ref={ref} className="h-full w-full animate-develop" /> : <div className="grid h-full place-items-center text-petal">♡</div>}
    </div>
  )
}

function CameraState({ status, onRetry, onUpload }: { status: CamStatus; onRetry: () => void; onUpload: () => void }) {
  if (status === 'idle' || status === 'starting')
    return (
      <div className="absolute inset-0 grid place-items-center bg-blush text-center">
        <div>
          <div className="animate-wiggle text-5xl [animation-iteration-count:infinite]">📷</div>
          <p className="mt-2 font-semibold">waking up the camera…</p>
          <p className="text-sm text-mocha">tap “Allow” if your browser asks</p>
        </div>
      </div>
    )
  const ua = navigator.userAgent
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document)
  const isAndroid = /Android/.test(ua)
  const copy: Record<string, [string, string]> = {
    denied: [
      'camera is blocked 🥺',
      isIOS
        ? 'Tap “aA” in the address bar → Website Settings → Camera → Allow, then try again.'
        : isAndroid
          ? 'Tap the 🔒 / ⓘ next to the address → Permissions → Camera → Allow, then try again.'
          : 'Click the camera icon in the address bar, choose “Allow”, then try again.',
    ],
    notfound: ['no camera found', 'Plug in a webcam, or upload photos from your gallery instead.'],
    busy: ['camera is busy', 'Another app (Zoom, FaceTime, another tab) is using it. Close that and try again.'],
    insecure: ['needs a secure link', 'Cameras only work on https:// pages. Open the https version of this site.'],
    unsupported: ['this browser can’t use the camera', 'Try Safari on iPhone or Chrome on Android/desktop — or upload photos.'],
    error: ['something went wonky', 'Try again, or upload photos from your gallery instead.'],
  }
  const [title, body] = copy[status] ?? copy.error
  return (
    <div role="alert" className="absolute inset-0 grid place-items-center overflow-auto bg-blush p-5 text-center">
      <div className="max-w-xs">
        <p className="font-serif text-3xl italic">{title}</p>
        <p className="mt-2 text-sm text-mocha">{body}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {status !== 'notfound' && status !== 'insecure' && status !== 'unsupported' && (
            <button type="button" className="btn-primary py-2.5" onClick={onRetry}>
              try again
            </button>
          )}
          <button type="button" className="btn-soft py-2.5" onClick={onUpload}>
            upload photos
          </button>
        </div>
      </div>
    </div>
  )
}
