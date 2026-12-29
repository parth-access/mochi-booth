import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LAYOUTS, cellAspect, isStripLayout } from '../lib/layouts'
import { THEME_MAP } from '../lib/themes'
import { renderDesign, renderExport, renderMoving, renderStory, type Design, type ExportKind, type Shot } from '../lib/render'
import {
  canShareFiles,
  canvasToPng,
  downloadBlob,
  framesAsFiles,
  localDateStamp,
  makeFramesZip,
  makeGif,
  movingGif,
  movingVideo,
  saveOrShare,
  shareFiles,
  toFile,
  videoType,
  type SaveResult,
} from '../lib/export'
import { sparkleSound } from '../lib/fx'
import { countSave } from '../lib/count'
import { keepStrip } from '../lib/shelf'
import { BRAND } from '../config'
import {
  BookmarkSimpleIcon,
  CheckIcon,
  DeviceMobileIcon,
  DownloadSimpleIcon,
  FilmReelIcon,
  GifIcon,
  ImagesIcon,
  PrinterIcon,
  ScissorsIcon,
  VideoCameraIcon,
  XIcon,
} from '../icons'

interface Props {
  shots: Shot[]
  design: Design
  onClose: () => void
}

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches

export default function SaveSheet({ shots, design, onClose }: Props) {
  const L = LAYOUTS[design.layout]
  const isStrip = isStripLayout(L)
  const [busy, setBusy] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [print, setPrint] = useState<{ url: string; w: string; h: string } | null>(null)
  const [progress, setProgress] = useState(0)
  const [kept, setKept] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const used = useMemo(() => shots.slice(0, L.shots), [shots, L.shots])
  const preview = useMemo(() => renderDesign(used, design, 0.6).toDataURL('image/jpeg', 0.9), [used, design])
  const touch = isTouch()
  const [prefix] = useState(() => `${BRAND.handle}-${localDateStamp()}`)
  // Set when Safari refused the share sheet because the export took too long after the tap.
  const [pending, setPending] = useState<{ files: File[]; msg: string; strip: boolean } | null>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      // Keep Tab inside the dialog; the studio is still mounted behind it.
      const all = [...(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
      const first = all[0]
      const last = all[all.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!print) return
    const t = setTimeout(() => window.print(), 250)
    const after = () => {
      URL.revokeObjectURL(print.url)
      setPrint(null)
    }
    window.addEventListener('afterprint', after)
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', after)
    }
  }, [print])

  const done = (msg: string) => {
    setToast(msg)
    sparkleSound()
    setTimeout(() => setToast(null), 2600)
  }

  const flash = (msg: string, ms = 2400) => {
    setToast(msg)
    setTimeout(() => setToast((t) => (t === msg ? null : t)), ms)
  }

  // `strip` is false for loose photos, which don't count as a saved strip.
  const handle = (res: SaveResult, files: File[], msg: string, strip = true) => {
    if (res === 'needs-tap') setPending({ files, msg, strip })
    else if (res !== 'cancelled') {
      if (strip) countSave()
      done(msg)
    }
  }

  const run = async (key: string, fn: () => Promise<void>) => {
    if (busy) {
      flash('Still making the last one')
      return
    }
    setPending(null)
    setBusy(key)
    try {
      await new Promise((r) => setTimeout(r, 30)) // let the spinner paint
      await fn()
    } catch (e) {
      console.error(e)
      setToast('That did not save. Try again.')
      setTimeout(() => setToast(null), 3000)
    } finally {
      setBusy(null)
    }
  }

  const saveKind = (kind: ExportKind, msg: string) =>
    run(kind, async () => {
      const r = renderExport(kind, used, design)
      const files = [toFile(await canvasToPng(r.canvas, r.dpi), r.filename)]
      handle(await saveOrShare(files, touch), files, msg)
    })

  const printKind = (kind: 'print4x6' | 'print2x6') =>
    run(kind + '-print', async () => {
      const r = renderExport(kind, used, design)
      const blob = await canvasToPng(r.canvas, r.dpi)
      const [w, h] = kind === 'print4x6' ? (L.width > L.height ? ['6in', '4in'] : ['4in', '6in']) : [`${L.inches.w}in`, `${L.inches.h}in`]
      setPrint({ url: URL.createObjectURL(blob), w, h })
    })

  const theme = THEME_MAP[design.theme]
  const gifBg = design.theme === 'custom' ? design.customColor : theme.id === 'film' ? '#121212' : '#cf2f49'

  const moves = used.some((s) => (s.burst?.length ?? 0) > 1)
  const video = videoType()
  const ext = video?.startsWith('video/mp4') ? 'mp4' : 'webm'
  const big = L.width > 600 && L.height > 600
  const noun = isStrip ? 'strip' : L.id === 'polaroid' ? 'polaroid' : 'print'

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="save-title" ref={dialogRef} className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-lit">
      <div aria-hidden className="fixed inset-0 bg-[radial-gradient(75%_80%_at_32%_50%,#e8485f,#cf2f49_52%,#8c1630)]" />
      <div className="relative mx-auto grid min-h-full max-w-[1400px] gap-x-16 gap-y-8 px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-10 lg:grid-cols-[1fr_30rem] lg:items-center">
        <button ref={closeRef} type="button" className="absolute top-4 right-4 z-10 grid h-12 w-12 place-items-center rounded-2xl bg-azuki text-rice" onClick={onClose} aria-label="Back to decorating">
          <XIcon size={22} weight="bold" />
        </button>

        <div className="flex justify-center pt-8 lg:pt-0">
          <img
            src={preview}
            alt={`Your finished ${noun}`}
            className="print-out border-[6px] border-rice max-h-[46dvh] max-w-full shadow-[18px_14px_0_rgb(70_4_20/0.55)] lg:max-h-[88dvh]"
          />
        </div>

        <div className="lg:py-10">
          <h2 id="save-title" className="text-4xl leading-tight sm:text-5xl">
            Take it home
          </h2>
          <button
            type="button"
            className="btn-mochi mt-6 w-full text-xl"
            disabled={!!busy}
            onClick={() => saveKind('png', touch ? 'Saved' : 'Downloaded')}
          >
            <DownloadSimpleIcon size={24} weight="bold" />
            {busy === 'png' ? 'Printing' : touch ? 'Save to photos' : `Download the ${noun}`}
          </button>

          <div className="mt-6 overflow-hidden rounded-3xl bg-azuki">
            {moves && video && (
              <Option
                icon={VideoCameraIcon}
                title="Moving story"
                sub={busy === 'video' ? `Recording, ${Math.round(progress * 100)}%` : `${ext.toUpperCase()} video where every photo plays`}
                busy={busy === 'video'}
                onClick={() =>
                  run('video', async () => {
                    setProgress(0)
                    const frames = await renderMoving(used, design, big ? 0.7 : 0.85)
                    if (!frames) throw new Error('No motion in these photos')
                    const blob = await movingVideo(frames.length, 1080, 1920, (k, c) => renderStory(frames[k], c), setProgress)
                    const files = [toFile(blob, `${prefix}-moving.${ext}`)]
                    handle(await saveOrShare(files, touch), files, 'Moving story saved')
                  })
                }
              />
            )}
            {moves && (
              <Option
                icon={GifIcon}
                title={`Moving ${noun}`}
                sub="A looping GIF for the group chat"
                busy={busy === 'moving'}
                onClick={() =>
                  run('moving', async () => {
                    const frames = await renderMoving(used, design, big ? 0.4 : 0.6)
                    if (!frames) throw new Error('No motion in these photos')
                    const files = [toFile(await movingGif(frames), `${prefix}-moving.gif`)]
                    handle(await saveOrShare(files, touch), files, `Moving ${noun} saved`)
                  })
                }
              />
            )}
            <Option icon={DeviceMobileIcon} title="Story" sub="1080 × 1920, on the red wall" busy={busy === 'story'} onClick={() => saveKind('story', 'Story saved')} />
            {used.length > 1 && (
              <Option
                icon={FilmReelIcon}
                title="Flipbook"
                sub="One photo after another, as a GIF"
                busy={busy === 'gif'}
                onClick={() =>
                  run('gif', async () => {
                    const files = [toFile(await makeGif(used, design.filter, design.mirror, cellAspect(L), gifBg), `${prefix}.gif`)]
                    handle(await saveOrShare(files, touch), files, 'Flipbook saved')
                  })
                }
              />
            )}
            <Option
              icon={ScissorsIcon}
              title="4×6 print file"
              sub={isStrip ? 'Two strips and a cut line, 300 DPI' : 'Ready for a photo lab, 300 DPI'}
              busy={busy === 'print4x6'}
              onClick={() => saveKind('print4x6', 'Print file saved')}
            />
            {isStrip && (
              <Option
                icon={ScissorsIcon}
                title={L.id === 'wide' ? '6×2 print file' : '2×6 print file'}
                sub="One strip at its exact size, 300 DPI"
                busy={busy === 'print2x6'}
                onClick={() => saveKind('print2x6', 'Print file saved')}
              />
            )}
            <Option icon={PrinterIcon} title="Print now" sub="A 4×6 sheet on your own printer" busy={busy === 'print4x6-print'} onClick={() => printKind('print4x6')} />
            <Option
              icon={ImagesIcon}
              title="Just the photos"
              sub="Each shot on its own, no frame"
              busy={busy === 'frames'}
              onClick={() =>
                run('frames', async () => {
                  if (touch) {
                    const files = await framesAsFiles(used, design.filter, design.mirror, prefix)
                    if (canShareFiles(files)) {
                      handle(await shareFiles(files), files, 'Photos saved', false)
                      return
                    }
                  }
                  downloadBlob(await makeFramesZip(used, design.filter, design.mirror, prefix), `${prefix}-photos.zip`)
                  done('Photos downloaded')
                })
              }
            />
            <Option
              icon={kept ? CheckIcon : BookmarkSimpleIcon}
              title={kept ? 'On your shelf' : 'Keep on my shelf'}
              sub={kept ? 'Find it on the home screen, on this device' : 'Stays in this browser, on this device'}
              busy={busy === 'keep'}
              disabled={kept}
              onClick={() =>
                run('keep', async () => {
                  const r = renderExport('png', used, design)
                  await keepStrip(await canvasToPng(r.canvas, r.dpi), r.canvas.width, r.canvas.height)
                  setKept(true)
                  done('It is on your shelf')
                })
              }
            />
          </div>
        </div>
      </div>

      {pending && (
        <div className="fixed inset-x-0 bottom-0 z-[60] flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            autoFocus
            className="btn-mochi rise w-full max-w-md text-xl"
            onClick={async () => {
              const p = pending
              setPending(null)
              const res = await shareFiles(p.files)
              if (p.strip && res !== 'cancelled') countSave()
              if (res === 'needs-tap') {
                // Refused even right after a fresh tap, so it isn't about timing (e.g. the page is
                // embedded somewhere that blocks sharing). Download instead of asking forever.
                p.files.forEach((f) => downloadBlob(f, f.name))
                done(p.msg)
              } else if (res !== 'cancelled') done(p.msg)
            }}
          >
            It’s ready. Tap to save
          </button>
        </div>
      )}

      {toast && (
        <div role="status" className="rise fixed inset-x-0 top-5 z-[60] mx-auto w-fit rounded-2xl bg-azuki px-6 py-3 text-lg font-extrabold text-rice">
          {toast}
        </div>
      )}

      {print &&
        createPortal(
          <div id="print-root" style={{ ['--print-w' as string]: print.w, ['--print-h' as string]: print.h }}>
            <style>{`@page { size: ${print.w} ${print.h}; margin: 0; }`}</style>
            <img src={print.url} alt="" />
          </div>,
          document.body,
        )}
    </div>
  )
}

function Option({
  icon: Icon,
  title,
  sub,
  busy,
  disabled = false,
  onClick,
}: {
  icon: typeof XIcon
  title: string
  sub: string
  busy: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy}
      className="flex min-h-[4.25rem] w-full items-center gap-4 px-5 py-2.5 text-left transition-colors not-first:border-t not-first:border-azuki-hi hover:bg-azuki-up focus-visible:-outline-offset-3 active:bg-azuki-hi"
    >
      <Icon size={26} weight="bold" className={busy ? 'animate-pulse' : ''} />
      <span className="min-w-0">
        <span className="block text-lg leading-tight font-extrabold">{busy ? 'Working on it' : title}</span>
        <span className="block text-sm text-husk">{sub}</span>
      </span>
    </button>
  )
}
