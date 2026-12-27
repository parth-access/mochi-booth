import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LAYOUTS, LAYOUT_ORDER, cellAspect, type Layout, type LayoutId } from '../lib/layouts'
import { useCamera, fileToCanvas, type CamStatus } from '../lib/camera'
import { beep, buzz, pickPoses, shutter, sparkleSound, unlockAudio } from '../lib/fx'
import { renderDesign, type Design, type Shot } from '../lib/render'
import { FILTERS, FILTER_MAP, renderPhoto, type FilterId } from '../lib/filters'
import { usePref } from '../lib/usePref'
import { mochiSvg } from '../lib/mochi'
import {
  ApertureIcon,
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CameraIcon,
  CameraRotateIcon,
  FilmStripIcon,
  HandPeaceIcon,
  ImagesIcon,
  LightbulbIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StackPlusIcon,
  TimerIcon,
} from '../icons'

interface Props {
  layout: Layout
  design: Design
  retakeIndex: number | null
  onLayout: (id: LayoutId) => void
  onFilter: (id: FilterId) => void
  /** `note` is something the visitor should know on the next screen, such as a photo that would not open. */
  onDone: (shots: Shot[], note?: string) => void
  onExit: () => void
}

type Timer = 3 | 5 | 10
type Panel = 'paper' | 'look' | 'timer' | 'extra' | null
const BURST = 10 // small frames kept per photo, for moving strips
const BURST_GAP = 110

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let uid = 0

export default function Booth({ layout, design, retakeIndex, onLayout, onFilter, onDone, onExit }: Props) {
  const cam = useCamera()
  const [timer, setTimer] = usePref<Timer>('pb.timer', 3)
  const [sound, setSound] = usePref('pb.sound', true)
  const [posesOn, setPosesOn] = usePref('pb.poses', true)
  const [light, setLight] = usePref('pb.light', false)
  const [extra, setExtra] = usePref('pb.extra', 0)
  const [panel, setPanel] = useState<Panel>(null)
  const retaking = retakeIndex !== null
  const count = retaking ? 1 : layout.shots + extra
  const [running, setRunning] = useState(false)
  const [n, setN] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  const [taken, setTaken] = useState<Shot[]>([])
  const [poses, setPoses] = useState<string[]>(() => pickPoses(10))
  const [finished, setFinished] = useState(false)
  // Set when the camera had no frame for a shot even after retrying; shown under the shutter.
  const [missed, setMissed] = useState<number | null>(null)
  const [opening, setOpening] = useState(false)
  const [uploadError, setUploadError] = useState('')
  // Each photo session gets an id. Stop, unmount, or a new session bumps it, so a sleeping
  // countdown from an older session sees it is no longer current and quits instead of resuming.
  const sessionRef = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const burstRef = useRef<HTMLCanvasElement[]>([])
  const aspect = cellAspect(layout)
  const { start, stop, capture, peek, status } = cam
  const live = status === 'live'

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

  // While counting down, remember the last second or so as small frames.
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => {
      const f = peek()
      if (!f) return
      burstRef.current.push(f)
      if (burstRef.current.length > BURST) burstRef.current.shift()
    }, BURST_GAP)
    return () => clearInterval(t)
  }, [running, peek])

  const run = useCallback(async () => {
    if (running || opening || !live) return
    unlockAudio()
    const id = ++sessionRef.current
    const cancelled = () => sessionRef.current !== id
    setPanel(null)
    setRunning(true)
    setMissed(null)
    setUploadError('')
    setTaken([])
    burstRef.current = []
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
      const burst = burstRef.current
      burstRef.current = []
      // The screen is the flash: go white first, give the light a moment to reach everyone, then shoot.
      setFlash(true)
      await sleep(170)
      // The video can briefly have no frame (e.g. right after iOS resumes it). Retry for up to
      // ~1 s before giving up.
      let frame = capture()
      for (let k = 0; !frame && k < 10; k++) {
        await sleep(100)
        if (cancelled()) break
        frame = capture()
      }
      if (cancelled()) {
        setFlash(false)
        return
      }
      if (!frame) {
        setFlash(false)
        setN(null)
        setRunning(false)
        setTaken([])
        setMissed(i + 1)
        return
      }
      if (sound) shutter()
      buzz(30)
      setTimeout(() => setFlash(false), 90)
      got.push({ id: `s${Date.now()}-${uid++}`, canvas: frame, burst })
      setTaken([...got])
      await sleep(i === count - 1 ? 500 : 1000)
      if (cancelled()) return
    }
    setN(null)
    setRunning(false)
    setFinished(true)
    if (sound) sparkleSound()
    await sleep(700)
    if (!cancelled()) onDone(got)
  }, [running, opening, live, count, timer, sound, capture, onDone])

  const cancel = () => {
    sessionRef.current++
    setFinished(false)
    setRunning(false)
    setFlash(false)
    setN(null)
    setTaken([])
  }

  // The camera stopped partway through: end the session so its message shows instead of black photos.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- reacting to the camera, an outside system
    if (running && !live) cancel()
  }, [running, live])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !running && live) {
        const tag = (e.target as HTMLElement)?.tagName
        if (tag === 'BUTTON' || tag === 'INPUT') return
        e.preventDefault()
        run()
      }
      if (e.code === 'Escape') {
        if (running) cancel()
        else setPanel(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run, running, live])

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const list = Array.from(files).slice(0, retaking ? 1 : layout.shots + 4)
    const shots: Shot[] = []
    // Same counter as the countdown: leaving the booth or choosing files again makes this one stale.
    const id = ++sessionRef.current
    setOpening(true)
    setUploadError('')
    setMissed(null)
    for (const f of list) {
      const canvas = await fileToCanvas(f).catch(() => null)
      if (sessionRef.current !== id) return
      if (canvas) shots.push({ id: `u${Date.now()}-${uid++}`, canvas })
    }
    setOpening(false)
    const bad = list.length - shots.length
    if (!shots.length) {
      setUploadError(`${bad === 1 ? 'That file' : 'Those files'} could not be opened as ${bad === 1 ? 'a photo' : 'photos'}. Try a JPG or PNG.`)
      return
    }
    // Not enough photos? Repeat the last one so the layout is always full; they can swap later.
    const need = retaking ? 1 : layout.shots
    const repeated = shots.length < need
    while (shots.length < need) shots.push({ ...shots[shots.length - 1], id: `u${Date.now()}-${uid++}` })
    const lost = `${bad} ${bad === 1 ? 'photo' : 'photos'} could not be opened`
    onDone(shots, bad ? (repeated ? `${lost}, so another one is repeated. You can swap it in Photos.` : `${lost} and ${bad === 1 ? 'was' : 'were'} left out.`) : undefined)
  }

  const mirrored = cam.facing === 'user'
  const at = Math.min(taken.length, count - 1)
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p))
  const idle = !running && !finished && !opening
  const icon = { size: 20, weight: 'bold' as const }

  return (
    <div data-lit={light} className="min-h-dvh bg-(--ground) text-(--ink) transition-colors duration-300">
      <div className="mx-auto flex h-dvh max-w-[1500px] flex-col px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-5">
        <header className="flex items-center justify-between gap-2">
          <button type="button" className="btn-soft h-11 w-11 p-0" onClick={onExit} aria-label={retaking ? 'Back to your strip' : 'Leave the booth'}>
            <ArrowLeftIcon {...icon} />
          </button>
          <h1 className="text-center text-lg sm:text-2xl">{retaking ? `Retake photo ${retakeIndex + 1}` : running ? `${Math.min(taken.length + 1, count)} of ${count}` : `${count} ${count === 1 ? 'photo' : 'photos'}, one take`}</h1>
          <button type="button" className="btn-soft h-11 w-11 p-0" onClick={() => setSound(!sound)} aria-label="Sound" aria-pressed={sound}>
            {sound ? <SpeakerHighIcon {...icon} /> : <SpeakerSlashIcon {...icon} />}
          </button>
        </header>

        <div className="mt-3 flex min-h-0 flex-1 items-center justify-center gap-10" style={{ containerType: 'size' }}>
          <div
            className="relative overflow-hidden rounded-[1.6rem] bg-azuki-up text-rice"
            style={live ? { aspectRatio: String(aspect), width: `min(100cqw, 100cqh * ${aspect}, 1080px)` } : { width: 'min(100cqw, 720px)', height: 'min(100cqh, 30rem)' }}
          >
            <video
              ref={cam.videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ transform: mirrored ? 'scaleX(-1)' : undefined, filter: FILTER_MAP[design.filter].css }}
              playsInline
              muted
              autoPlay
              aria-label="Camera preview"
            />
            {!live && <CameraState status={status} onRetry={() => start(cam.facing)} onUpload={() => fileRef.current?.click()} />}

            {posesOn && live && !finished && (
              <div className="absolute inset-x-3 top-3 flex justify-center">
                <button
                  key={at}
                  type="button"
                  disabled={running}
                  onClick={() => setPoses(pickPoses(10))}
                  aria-label={`Pose idea: ${poses[at]}. Tap for another.`}
                  className="rise flex max-w-full items-center gap-2 rounded-2xl bg-azuki/85 px-4 py-2 text-base font-extrabold sm:text-xl"
                >
                  {poses[at]}
                  {!running && <ArrowsClockwiseIcon size={18} weight="bold" className="shrink-0" />}
                </button>
              </div>
            )}

            <div aria-live="assertive" className="pointer-events-none absolute inset-0 grid place-items-center">
              {n !== null && n > 0 && (
                <span
                  key={`${taken.length}-${n}`}
                  className="count font-pop leading-none text-rice"
                  style={{ fontSize: 'min(62cqh, 52cqw, 24rem)', textShadow: '0.05em 0.045em 0 rgb(140 22 48 / .85)' }}
                >
                  {n}
                </span>
              )}
            </div>
          </div>

          {!retaking && <LiveStrip layout={layout} design={design} taken={taken} mirrored={mirrored} />}
        </div>

        <div className="lg:hidden">{count > 1 && <Slots count={count} taken={taken} aspect={aspect} mirrored={mirrored} />}</div>

        {/* one tray, whichever setting is open */}
        {idle && panel && (
          <div className="rise no-scrollbar mt-3 flex justify-start gap-2 overflow-x-auto p-1 sm:justify-center" role="group" aria-label={{ paper: 'Paper', look: 'Look', timer: 'Timer', extra: 'Extra shots' }[panel]}>
            {panel === 'paper' &&
              LAYOUT_ORDER.map((id) => (
                <button key={id} type="button" className="opt" aria-pressed={layout.id === id} onClick={() => onLayout(id)}>
                  <PaperIcon id={id} />
                  {LAYOUTS[id].name}
                </button>
              ))}
            {panel === 'look' &&
              FILTERS.map((f) => (
                <button key={f.id} type="button" className="opt" aria-pressed={design.filter === f.id} onClick={() => onFilter(f.id)}>
                  {f.name}
                </button>
              ))}
            {panel === 'timer' &&
              ([3, 5, 10] as Timer[]).map((t) => (
                <button key={t} type="button" className="opt" aria-pressed={timer === t} onClick={() => setTimer(t)}>
                  {t} seconds
                </button>
              ))}
            {panel === 'extra' &&
              [0, 2, 4].map((x) => (
                <button key={x} type="button" className="opt" aria-pressed={extra === x} onClick={() => setExtra(x)}>
                  {x ? `${x} extra` : 'None'}
                </button>
              ))}
          </div>
        )}

        <div className={`no-scrollbar mt-3 flex gap-2 overflow-x-auto p-1 sm:justify-center ${idle ? '' : 'invisible'}`}>
          {!retaking && (
            <button type="button" className="opt" aria-expanded={panel === 'paper'} onClick={() => toggle('paper')}>
              <FilmStripIcon {...icon} />
              {layout.name}
            </button>
          )}
          <button type="button" className="opt" aria-expanded={panel === 'look'} onClick={() => toggle('look')}>
            <ApertureIcon {...icon} />
            {FILTER_MAP[design.filter].name}
          </button>
          <button type="button" className="opt" aria-expanded={panel === 'timer'} onClick={() => toggle('timer')}>
            <TimerIcon {...icon} />
            {timer}s
          </button>
          {!retaking && (
            <button type="button" className="opt" aria-expanded={panel === 'extra'} onClick={() => toggle('extra')}>
              <StackPlusIcon {...icon} />
              {extra ? `+${extra} extra` : 'Extra shots'}
            </button>
          )}
          <button type="button" className="opt" aria-pressed={light} onClick={() => setLight(!light)}>
            <LightbulbIcon {...icon} />
            Screen light
          </button>
          <button type="button" className="opt" aria-pressed={posesOn} onClick={() => setPosesOn(!posesOn)}>
            <HandPeaceIcon {...icon} />
            Pose ideas
          </button>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex justify-end sm:justify-end">
            <button type="button" className="btn-soft" onClick={() => fileRef.current?.click()} disabled={!idle}>
              <ImagesIcon {...icon} />
              Upload
            </button>
          </div>
          {running ? (
            <button type="button" onClick={cancel} className="btn-soft h-[5.25rem] w-28 rounded-[2rem] text-lg">
              Stop
            </button>
          ) : (
            <button type="button" onClick={run} disabled={!live || finished || opening} aria-label="Take photos" className="btn-mochi h-[5.25rem] w-28 p-0">
              <CameraIcon size={38} weight="fill" />
            </button>
          )}
          <div className="flex">
            {cam.hasMultiple && (
              <button type="button" className="btn-soft" onClick={() => start(cam.facing === 'user' ? 'environment' : 'user')} disabled={!idle}>
                <CameraRotateIcon {...icon} />
                Flip
              </button>
            )}
          </div>
        </div>
        <p role="status" className={`mt-2 min-h-5 text-center text-sm ${(missed !== null && idle) || uploadError ? 'font-extrabold text-(--ink)' : 'text-(--soft)'}`}>
          {opening
            ? 'Opening your photos'
            : uploadError
              ? uploadError
              : missed !== null && idle && live
                ? `The camera missed photo ${missed}, so nothing was saved. Press the shutter to go again.`
                : live && idle
                  ? panel === 'extra'
                    ? `Take more than you need, then keep the best ${layout.shots}.`
                    : count > 1
                      ? `Press the shutter once. It takes all ${count}.`
                      : 'Press the shutter.'
                  : running
                    ? 'Look at the camera, not the screen.'
                    : ''}
        </p>
      </div>

      <div aria-hidden className={`pointer-events-none fixed inset-0 z-50 bg-white transition-opacity ease-out ${flash ? 'opacity-100 duration-75' : 'opacity-0 duration-700'}`} />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple={!retaking}
        className="hidden"
        aria-label="Upload photos"
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}

export function PaperIcon({ id }: { id: LayoutId }) {
  const L = LAYOUTS[id]
  const k = 22 / Math.max(L.width, L.height)
  return (
    <svg aria-hidden width={Math.max(9, L.width * k)} height={Math.max(9, L.height * k)} viewBox={`0 0 ${L.width} ${L.height}`}>
      <rect width={L.width} height={L.height} rx={L.width * 0.04} fill="currentColor" opacity=".35" />
      {L.cells.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} fill="currentColor" />
      ))}
    </svg>
  )
}

/** The real strip, filling in as you shoot (wide screens only; phones get the row of slots). */
function LiveStrip({ layout, design, taken, mirrored }: { layout: Layout; design: Design; taken: Shot[]; mirrored: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const shown = taken.slice(0, layout.shots)
  const key = `${layout.id}|${design.theme}|${design.filter}|${mirrored}|${shown.map((s) => s.id).join()}`
  useEffect(() => {
    const c = ref.current
    if (!c || !window.matchMedia('(min-width: 1024px)').matches) return
    const small = shown.map((s) => ({ ...s, id: `live-${s.id}` }))
    // Same way round as the preview, so nobody's pose jumps sides between the two.
    const img = renderDesign(small, { ...design, mirror: mirrored }, 0.5)
    c.width = img.width
    c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const a = layout.width / layout.height
  return (
    <div className="hidden shrink-0 lg:block">
      <canvas
        ref={ref}
        role="img"
        aria-label={`Your strip so far, ${shown.length} of ${layout.shots} photos`}
        className="block rotate-1 shadow-[10px_8px_0_rgb(16_1_6/0.5)]"
        style={{ aspectRatio: String(a), width: `min(20cqw, 94cqh * ${a})` }}
      />
    </div>
  )
}

function Slots({ count, taken, aspect, mirrored }: { count: number; taken: Shot[]; aspect: number; mirrored: boolean }) {
  return (
    <ol className="mt-3 flex justify-center gap-1.5" aria-label={`${taken.length} of ${count} photos taken`}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-lg bg-(--control)" style={{ height: 44, aspectRatio: String(aspect) }}>
          {taken[i] && <Thumb shot={taken[i]} aspect={aspect} mirrored={mirrored} />}
        </li>
      ))}
    </ol>
  )
}

function Thumb({ shot, aspect, mirrored }: { shot: Shot; aspect: number; mirrored: boolean }) {
  const url = useMemo(() => renderPhoto(shot.canvas, 110 * aspect, 110, 'none', 1, mirrored).toDataURL('image/jpeg', 0.8), [shot, aspect, mirrored])
  return <img src={url} alt="" className="h-full w-full" />
}

const ASLEEP = mochiSvg({ flavour: 'sakura', hat: 'leaf', eyes: 'closed', mouth: 'smile' })
const SHY = mochiSvg({ flavour: 'soda', eyes: 'side', mouth: 'flat', arms: 'cheeks' })

function CameraState({ status, onRetry, onUpload }: { status: CamStatus; onRetry: () => void; onUpload: () => void }) {
  if (status === 'idle' || status === 'starting')
    return (
      <div className="absolute inset-0 grid place-items-center bg-azuki-up p-5 text-center">
        <div>
          <svg aria-hidden viewBox="-112 -170 224 182" className="mx-auto h-24" dangerouslySetInnerHTML={{ __html: `<g class="mochi">${ASLEEP}</g>` }} />
          <p className="mt-4 text-xl font-extrabold">Waking the camera up</p>
          <p className="mt-1 text-husk">If your browser asks, choose Allow.</p>
        </div>
      </div>
    )
  const ua = navigator.userAgent
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document)
  const isAndroid = /Android/.test(ua)
  const copy: Record<string, [string, string]> = {
    denied: [
      'The camera is blocked',
      isIOS
        ? 'Tap the page settings button in the address bar, open Website Settings, set Camera to Allow, then try again.'
        : isAndroid
          ? 'Tap the icon beside the address, open Permissions, allow Camera, then try again.'
          : 'Click the camera icon in the address bar, choose Allow, then try again.',
    ],
    notfound: ['No camera here', 'Plug in a webcam, or upload photos you already have.'],
    busy: ['Something else has the camera', 'Close the other app or tab that is using it, then try again.'],
    lost: ['The camera stopped', 'It was unplugged, or something else took it over. Try again, or upload photos you already have.'],
    insecure: ['This link is not secure', 'Cameras only work on https pages. Open the https version of this site.'],
    unsupported: ['This browser has no camera access', 'Open the page in Safari or Chrome, or upload photos you already have.'],
    error: ['The camera did not start', 'Try again, or upload photos you already have.'],
  }
  const [title, body] = copy[status] ?? copy.error
  return (
    <div role="alert" className="absolute inset-0 overflow-auto bg-azuki-up text-center">
      <div className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center p-5">
        <svg aria-hidden viewBox="-112 -170 224 182" className="h-16 shrink-0 sm:h-24" dangerouslySetInnerHTML={{ __html: SHY }} />
        <p className="mt-3 font-pop text-xl sm:text-2xl">{title}</p>
        <p className="mt-2 text-sm leading-relaxed text-husk sm:text-base">{body}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {status !== 'notfound' && status !== 'insecure' && status !== 'unsupported' && (
            <button type="button" className="opt" aria-pressed="true" onClick={onRetry}>
              Try again
            </button>
          )}
          <button type="button" className="btn-soft" onClick={onUpload}>
            Upload photos
          </button>
        </div>
      </div>
    </div>
  )
}
