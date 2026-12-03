import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LAYOUTS, cellAspect } from '../lib/layouts'
import { THEME_MAP } from '../lib/themes'
import { renderDesign, renderExport, type Design, type ExportKind, type Shot } from '../lib/render'
import {
  canShareFiles,
  canvasToPng,
  downloadBlob,
  framesAsFiles,
  localDateStamp,
  makeFramesZip,
  makeGif,
  saveOrShare,
  shareFiles,
  toFile,
  type SaveResult,
} from '../lib/export'
import { sparkleSound } from '../lib/fx'
import { BRAND } from '../config'

interface Props {
  shots: Shot[]
  design: Design
  onClose: () => void
}

const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches

export default function SaveSheet({ shots, design, onClose }: Props) {
  const L = LAYOUTS[design.layout]
  const isStrip = L.width <= 600
  const [busy, setBusy] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [print, setPrint] = useState<{ url: string; w: string; h: string } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const used = useMemo(() => shots.slice(0, L.shots), [shots, L.shots])
  const preview = useMemo(() => renderDesign(used, design, 0.6).toDataURL('image/jpeg', 0.9), [used, design])
  const touch = isTouch()
  const [prefix] = useState(() => `${BRAND.handle}-${localDateStamp()}`)
  // Set when Safari refused the share sheet because the export took too long after the tap.
  const [pending, setPending] = useState<{ files: File[]; msg: string } | null>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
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

  const handle = (res: SaveResult, files: File[], msg: string) => {
    if (res === 'needs-tap') setPending({ files, msg })
    else if (res !== 'cancelled') done(msg)
  }

  const run = async (key: string, fn: () => Promise<void>) => {
    if (busy) {
      flash('one sec — still making the last one ✨')
      return
    }
    setPending(null)
    setBusy(key)
    try {
      await new Promise((r) => setTimeout(r, 30)) // let the spinner paint
      await fn()
    } catch (e) {
      console.error(e)
      setToast('oops, that didn’t work — try again?')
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
      const [w, h] = kind === 'print4x6' ? ['4in', '6in'] : [`${L.inches.w}in`, `${L.inches.h}in`]
      setPrint({ url: URL.createObjectURL(blob), w, h })
    })

  const theme = THEME_MAP[design.theme]
  const gifBg = design.theme === 'custom' ? design.customColor : theme.id === 'film' ? '#121212' : '#ffffff'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-cocoa/40 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-title"
        className="max-h-[92dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[32px] bg-cream p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="font-hand text-xl text-berry">it’s giving main character ✨</p>
            <h2 id="save-title" className="font-serif text-4xl italic">
              save your {isStrip ? 'strip' : L.id === 'grid4' ? 'grid' : 'polaroid'}
            </h2>
          </div>
          <button ref={closeRef} type="button" className="btn-soft h-10 w-10 p-0" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="my-4 flex justify-center">
          <img
            src={preview}
            alt="Your finished photo strip"
            className="max-h-[34dvh] rounded-md shadow-[0_20px_40px_-18px_rgb(90_30_60/.5)]"
            style={{ transform: 'rotate(-2deg)' }}
          />
        </div>

        <button
          type="button"
          className="btn-primary w-full py-4 text-lg"
          disabled={!!busy}
          onClick={() => saveKind('png', touch ? 'saved! go post it 💌' : 'downloaded! go post it 💌')}
        >
          {busy === 'png' ? 'making it pretty…' : touch ? '💾 save to photos' : '⬇️ download HD'}
        </button>
        <p className="mt-1.5 text-center text-xs text-mocha">
          {isStrip ? '1200 × 3600 px' : L.id === 'grid4' ? '1800 × 2700 px' : '1800 × 2160 px'} · PNG · no watermark
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Option
            icon="📱"
            title="story size"
            sub="9:16 for IG & TikTok"
            busy={busy === 'story'}
            onClick={() => saveKind('story', 'story-ready! 📲')}
          />
          <Option
            icon="🎞️"
            title="GIF"
            sub="looping mini movie"
            busy={busy === 'gif'}
            onClick={() =>
              run('gif', async () => {
                const files = [toFile(await makeGif(used, design.filter, design.mirror, cellAspect(L), gifBg), `${prefix}.gif`)]
                handle(await saveOrShare(files, touch), files, 'gif saved! 🎞️')
              })
            }
          />
          <Option
            icon="🖨️"
            title="4×6 print"
            sub={isStrip ? '2 strips + cut line' : 'photo-lab ready'}
            busy={busy === 'print4x6'}
            onClick={() => saveKind('print4x6', '4×6 print file saved 🖨️')}
          />
          {isStrip ? (
            <Option icon="✂️" title="2×6 print" sub="exact size, 300 DPI" busy={busy === 'print2x6'} onClick={() => saveKind('print2x6', '2×6 print file saved ✂️')} />
          ) : (
            <Option icon="🖨️" title="print now" sub="send to a printer" busy={busy === 'print4x6-print'} onClick={() => printKind('print4x6')} />
          )}
          <Option
            icon="🖼️"
            title="single photos"
            sub="full-res originals"
            busy={busy === 'frames'}
            onClick={() =>
              run('frames', async () => {
                if (touch) {
                  const files = await framesAsFiles(used, design.filter, design.mirror, prefix)
                  if (canShareFiles(files)) {
                    handle(await shareFiles(files), files, 'photos saved! 📸')
                    return
                  }
                }
                downloadBlob(await makeFramesZip(used, design.filter, design.mirror, prefix), `${prefix}-photos.zip`)
                done('photos downloaded! 📸')
              })
            }
          />
          {isStrip && (
            <Option icon="🖨️" title="print now" sub="4×6 sheet" busy={busy === 'print4x6-print'} onClick={() => printKind('print4x6')} />
          )}
        </div>

        <p className="mt-4 rounded-2xl bg-white/70 p-3 text-center text-xs text-mocha ring-2 ring-blush">
          🔒 your photos were made right here on your device and never uploaded anywhere. Close the tab and they’re gone.
        </p>
      </div>

      {pending && (
        <div className="fixed inset-x-0 bottom-0 z-[60] flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            autoFocus
            className="btn-primary w-full max-w-md animate-pop py-4 text-lg"
            onClick={async () => {
              const p = pending
              setPending(null)
              const res = await shareFiles(p.files)
              if (res === 'needs-tap') {
                // Refused even right after a fresh tap, so it isn't about timing (e.g. the page is
                // embedded somewhere that blocks sharing). Download instead of asking forever.
                p.files.forEach((f) => downloadBlob(f, f.name))
                done(p.msg)
              } else if (res !== 'cancelled') done(p.msg)
            }}
          >
            ✨ it’s ready — tap to save
          </button>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed top-5 left-1/2 z-[60] -translate-x-1/2 animate-pop rounded-full bg-cocoa px-5 py-3 font-semibold text-white shadow-lg">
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

function Option({ icon, title, sub, busy, onClick }: { icon: string; title: string; sub: string; busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-2xl bg-white p-2.5 text-left ring-2 ring-blush transition hover:ring-petal active:scale-[0.98]"
    >
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blush text-xl ${busy ? 'animate-wiggle [animation-iteration-count:infinite]' : ''}`}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">{busy ? 'working…' : title}</span>
        <span className="block text-xs leading-snug text-mocha">{sub}</span>
      </span>
    </button>
  )
}
