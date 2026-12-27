import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { LAYOUTS, LAYOUT_ORDER, cellAspect } from '../lib/layouts'
import { FILTERS, renderPhoto } from '../lib/filters'
import { FONTS, PATTERNS, THEMES, type FontKey } from '../lib/themes'
import { STICKERS, makeImageSticker, makeWordSticker, stickerUrl, type StickerCategory, type StickerDef } from '../lib/stickers'
import { INKS, PENS, type PenId } from '../lib/doodle'
import { clearPhotoCache, renderDesign, type Design, type Shot } from '../lib/render'
import { placeSticker, refit, surprise } from '../lib/design'
import { useHistory, type History } from '../lib/useHistory'
import { fileToCanvas } from '../lib/camera'
import { buzz } from '../lib/fx'
import StickerLayer from './StickerLayer'
import DrawLayer from './DrawLayer'
import SaveSheet from './SaveSheet'
import Reframe from './Reframe'
import { PaperIcon } from './Booth'
import {
  ApertureIcon,
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  CameraIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CropIcon,
  DiceFiveIcon,
  FrameCornersIcon,
  ImagesIcon,
  PaintBrushIcon,
  StickerIcon,
  SwapIcon,
  TextAaIcon,
  UploadSimpleIcon,
} from '../icons'

interface Props {
  shots: Shot[]
  setShots: Dispatch<SetStateAction<Shot[]>>
  design: Design
  setDesign: Dispatch<SetStateAction<Design>>
  historyRef: RefObject<History<Design> | null>
  onRetake: (i: number) => void
  onRetakeAll: () => void
  onHome: () => void
}

type Tab = 'frame' | 'look' | 'stickers' | 'draw' | 'text' | 'photos'

const TABS: { id: Tab; label: string; icon: typeof CameraIcon }[] = [
  { id: 'frame', label: 'Frame', icon: FrameCornersIcon },
  { id: 'look', label: 'Look', icon: ApertureIcon },
  { id: 'stickers', label: 'Stickers', icon: StickerIcon },
  { id: 'draw', label: 'Draw', icon: PaintBrushIcon },
  { id: 'text', label: 'Text', icon: TextAaIcon },
  { id: 'photos', label: 'Photos', icon: ImagesIcon },
]
const CATS: [StickerCategory, string][] = [
  ['mochi', 'Mochi'],
  ['cute', 'Cute'],
  ['y2k', 'Y2K'],
  ['words', 'Words'],
  ['mine', 'Make one'],
]
const CAPTIONS = ['core memory', 'the crew', 'us <3', 'date night', 'xoxo', 'happy birthday!', 'never again', 'best day']
const LABELS: [string, string][] = [
  ['#ff5a7a', '#ffffff'],
  ['#fff5ec', '#2b0a13'],
  ['#2b0a13', '#ffb3c7'],
  ['#c0d664', '#2a330a'],
  ['#b49bf0', '#24124f'],
  ['#f0bd62', '#43270a'],
]

const icon = { size: 20, weight: 'bold' as const }

export default function Studio({ shots, setShots, design, setDesign, historyRef, onRetake, onRetakeAll, onHome }: Props) {
  const [tab, setTab] = useState<Tab>('frame')
  const [selected, setSelected] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reframing, setReframing] = useState<number | null>(null)
  const [layoutHint, setLayoutHint] = useState(false)
  const [pen, setPen] = useState<{ pen: PenId; color: string; size: number }>({ pen: 'outline', color: INKS[0], size: 0.03 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { undo, redo, canUndo, canRedo } = useHistory(design, setDesign, historyRef)
  const L = LAYOUTS[design.layout]
  const aspect = L.width / L.height
  const update = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }))

  // Render everything except the draggable stickers, and the drawing that goes over them.
  const { stickers: _live, strokes: _ink, ...rest } = design
  const renderKey = JSON.stringify({ ...rest, date: design.date.toDateString(), shots: shots.map((s) => [s.id, s.focus]) })
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const c = canvasRef.current
      if (!c) return
      const img = renderDesign(shots, { ...design, stickers: [], strokes: [] }, 1, false)
      c.width = img.width
      c.height = img.height
      c.getContext('2d')!.drawImage(img, 0, 0)
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement)?.tagName === 'INPUT') return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const addSticker = (id: string) => {
    const s = placeSticker(id, design.layout, design.stickers)
    setDesign((d) => ({ ...d, stickers: [...d.stickers, s] }))
    setSelected(s.uid)
    buzz(10)
  }

  return (
    <div className="mx-auto flex h-dvh max-w-[1600px] flex-col overflow-hidden lg:flex-row">
      <div className="afterglow" />
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex items-center gap-2 px-3 pt-3 sm:px-6 sm:pt-5">
          <button type="button" className="btn-soft h-11 w-11 p-0" onClick={onHome} aria-label="Leave this strip">
            <ArrowLeftIcon {...icon} />
          </button>
          <div className="flex flex-1 items-center justify-center gap-2">
            <button type="button" className="btn-soft h-11 w-11 p-0" onClick={undo} disabled={!canUndo} aria-label="Undo">
              <ArrowCounterClockwiseIcon {...icon} />
            </button>
            <button type="button" className="btn-soft h-11 w-11 p-0" onClick={redo} disabled={!canRedo} aria-label="Redo">
              <ArrowClockwiseIcon {...icon} />
            </button>
            <button
              type="button"
              className="btn-soft h-11"
              aria-label="Surprise me: a random frame, look and stickers"
              onClick={() => {
                setSelected(null)
                setDesign(surprise)
                buzz(10)
              }}
            >
              <DiceFiveIcon {...icon} />
              <span className="hidden sm:inline">Surprise me</span>
            </button>
          </div>
          <button type="button" className="opt lg:hidden" aria-pressed="true" onClick={() => setSaving(true)}>
            Save
          </button>
        </header>

        <div
          className="relative flex min-h-0 flex-1 items-center justify-center py-4"
          style={{ containerType: 'size' }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null)
          }}
        >
          <div className="relative" style={{ aspectRatio: String(aspect), width: `min(100cqw - 2.5rem, (100cqh - 2rem) * ${aspect})` }}>
            <canvas ref={canvasRef} className="block h-full w-full shadow-[12px_10px_0_rgb(16_1_6/0.5)]" role="img" aria-label="Your strip" />
            <StickerLayer
              stickers={design.stickers}
              selected={selected}
              aspect={aspect}
              onSelect={setSelected}
              onChange={(id, patch) => setDesign((d) => ({ ...d, stickers: d.stickers.map((s) => (s.uid === id ? { ...s, ...patch } : s)) }))}
              onRemove={(id) => {
                setDesign((d) => ({ ...d, stickers: d.stickers.filter((s) => s.uid !== id) }))
                setSelected(null)
              }}
            />
            <DrawLayer
              active={tab === 'draw'}
              strokes={design.strokes}
              pen={pen}
              width={L.width}
              height={L.height}
              onStroke={(s) => setDesign((d) => ({ ...d, strokes: [...d.strokes, s] }))}
            />
          </div>
        </div>
      </div>

      <aside className="z-10 flex shrink-0 flex-col bg-azuki-up pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:w-[460px] lg:pb-6">
        <div className="order-2 grid grid-cols-6 gap-1 px-2 pt-1 lg:order-none lg:px-5 lg:pt-5" role="tablist" aria-label="Decorate">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-controls="tray"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id)
                setSelected(null)
              }}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[0.8rem] font-bold transition-colors hover:bg-azuki-hi aria-selected:bg-rice aria-selected:text-azuki"
            >
              <t.icon size={22} weight={tab === t.id ? 'fill' : 'bold'} />
              {t.label}
            </button>
          ))}
        </div>

        <div id="tray" className="h-[31dvh] overflow-y-auto overscroll-contain px-4 py-4 lg:h-auto lg:flex-1 lg:px-6 lg:py-6" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'frame' && (
            <FrameTab
              shots={shots}
              design={design}
              update={update}
              hint={layoutHint}
              onLayout={(id) => {
                if (Math.abs(cellAspect(LAYOUTS[id]) - cellAspect(L)) > 0.15) setLayoutHint(true)
                setDesign((d) => refit(d, id))
              }}
              onPhotos={() => setTab('photos')}
            />
          )}
          {tab === 'look' && <LookTab shot={shots[0]} design={design} update={update} />}
          {tab === 'stickers' && <StickerTab design={design} onAdd={addSticker} onClear={() => update({ stickers: [] })} />}

          {tab === 'draw' && (
            <div className="space-y-5">
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Pen">
                {PENS.map((p) => (
                  <button key={p.id} type="button" className="opt px-1" aria-pressed={pen.pen === p.id} onClick={() => setPen((x) => ({ ...x, pen: p.id }))}>
                    {p.name}
                  </button>
                ))}
              </div>
              <Swatches label="Pen colour" value={pen.color} onChange={(color) => setPen((x) => ({ ...x, color }))} />
              <label className="flex items-center gap-4 font-bold">
                Size
                <input type="range" min={0.012} max={0.09} step={0.002} value={pen.size} onChange={(e) => setPen((x) => ({ ...x, size: +e.target.value }))} className="h-11 flex-1 accent-sakura" />
              </label>
              <div className="flex items-center gap-3">
                <button type="button" className="btn-soft" disabled={!design.strokes.length} onClick={() => update({ strokes: [] })}>
                  Clear drawing
                </button>
                <p className="text-sm text-husk">Draw straight onto the strip.</p>
              </div>
            </div>
          )}

          {tab === 'text' && (
            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 block font-bold">Caption</span>
                <input type="text" value={design.caption} maxLength={32} placeholder="core memory" onChange={(e) => update({ caption: e.target.value })} className="field" />
              </label>
              <div className="flex flex-wrap gap-2">
                {CAPTIONS.map((c) => (
                  <button key={c} type="button" className="opt" aria-pressed={design.caption === c} onClick={() => update({ caption: c })}>
                    {c}
                  </button>
                ))}
              </div>
              <Group label="Lettering">
                <button type="button" className="opt" aria-pressed={design.font === 'theme'} onClick={() => update({ font: 'theme' })}>
                  Match the frame
                </button>
                {(Object.keys(FONTS) as FontKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="opt text-lg"
                    aria-pressed={design.font === k}
                    onClick={() => update({ font: k })}
                    style={{ fontFamily: FONTS[k].css, fontStyle: k === 'serif' ? 'italic' : undefined, fontWeight: k === 'hand' ? 700 : 400 }}
                  >
                    {FONTS[k].label}
                  </button>
                ))}
              </Group>
              <Toggle label="Date" on={design.showDate} set={(v) => update({ showDate: v })} />
              {design.showDate && (
                <DateField value={design.date} onChange={(date) => update({ date })} />
              )}
              <Toggle label="Small mochi booth credit" on={design.credit} set={(v) => update({ credit: v })} />
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-5">
              <ul className="grid grid-cols-2 gap-x-3 gap-y-5">
                {shots.map((s, i) => (
                  <PhotoTile
                    key={s.id}
                    shot={s}
                    index={i}
                    mirror={design.mirror}
                    inUse={i < L.shots}
                    count={shots.length}
                    onRetake={() => onRetake(i)}
                    onReframe={() => setReframing(i)}
                    onMove={(dir) =>
                      setShots((prev) => {
                        const j = i + dir
                        if (j < 0 || j >= prev.length) return prev
                        const next = [...prev]
                        ;[next[i], next[j]] = [next[j], next[i]]
                        return next
                      })
                    }
                    onReplace={async (file) => {
                      try {
                        const canvas = await fileToCanvas(file)
                        setShots((prev) => prev.map((p, k) => (k === i ? { id: `r${Date.now()}`, canvas } : p)))
                      } catch {
                        alert('That file could not be opened as a photo. Try a JPG or PNG.')
                      }
                    }}
                  />
                ))}
              </ul>
              <Toggle label="Mirror photos, like a selfie" on={design.mirror} set={(v) => update({ mirror: v })} />
              <button type="button" className="btn-soft w-full" onClick={onRetakeAll}>
                <CameraIcon {...icon} />
                Retake everything
              </button>
            </div>
          )}
        </div>

        <div className="hidden px-6 pt-4 lg:block">
          <button type="button" className="btn-mochi w-full text-xl" onClick={() => setSaving(true)}>
            Save it
          </button>
        </div>
      </aside>

      {saving && <SaveSheet shots={shots} design={design} onClose={() => setSaving(false)} />}
      {reframing !== null && shots[reframing] && (
        <Reframe
          shot={shots[reframing]}
          index={reframing}
          aspect={cellAspect(L)}
          mirror={design.mirror}
          onSave={(focus) => {
            const i = reframing
            setShots((prev) => prev.map((p, k) => (k === i ? { ...p, focus } : p)))
          }}
          onClose={() => setReframing(null)}
        />
      )}
    </div>
  )
}

function FrameTab({
  shots,
  design,
  update,
  hint,
  onLayout,
  onPhotos,
}: {
  shots: Shot[]
  design: Design
  update: (p: Partial<Design>) => void
  hint: boolean
  onLayout: (id: (typeof LAYOUT_ORDER)[number]) => void
  onPhotos: () => void
}) {
  const L = LAYOUTS[design.layout]
  // Every frame is shown wearing the visitor's own first photo.
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const key = `${design.layout}|${design.filter}|${design.mirror}|${shots.map((s) => s.id).join()}`
  useEffect(() => {
    let alive = true
    const s = 220 / Math.max(L.width, L.height * 0.75)
    const small = shots.slice(0, L.shots).map((x) => {
      const k = 240 / Math.max(x.canvas.width, x.canvas.height)
      return { ...x, id: `th-${x.id}`, canvas: renderPhoto(x.canvas, x.canvas.width * k, x.canvas.height * k, 'none') }
    })
    ;(async () => {
      for (const t of THEMES) {
        if (!alive) return
        if (t.id !== 'custom') {
          const url = renderDesign(small, { ...design, theme: t.id, stickers: [], strokes: [], caption: '', showDate: false }, s).toDataURL('image/jpeg', 0.85)
          setThumbs((p) => ({ ...p, [t.id]: url }))
        }
        await new Promise((r) => setTimeout(r, 12))
      }
    })()
    return () => {
      alive = false
      clearPhotoCache()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const fits = LAYOUT_ORDER.filter((id) => LAYOUTS[id].shots <= shots.length)
  const wide = L.width > L.height

  return (
    <div className="space-y-6">
      <div className={`grid gap-x-3 gap-y-4 ${wide ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {THEMES.map((t) => (
          <div key={t.id} className="text-center">
            <button type="button" aria-pressed={design.theme === t.id} aria-label={`${t.name}: ${t.vibe}`} onClick={() => update({ theme: t.id })} className="tile w-full">
              <span className="block w-full overflow-hidden" style={{ aspectRatio: wide ? '3' : '0.75' }}>
                {t.id === 'custom' ? (
                  <span className="grid h-full place-items-center" style={{ background: `linear-gradient(135deg, ${design.customColor} 50%, ${design.customColor2} 50%)` }} />
                ) : (
                  thumbs[t.id] && <img src={thumbs[t.id]} alt="" className="w-full" />
                )}
              </span>
            </button>
            <span aria-hidden className="mt-2 block text-[0.8rem] leading-tight font-bold">
              {t.name}
            </span>
          </div>
        ))}
      </div>
      {design.theme === 'custom' && (
        <div className="space-y-4">
          <div className="flex gap-3">
            {(['customColor', 'customColor2'] as const).map((k, i) => (
              <label key={k} className="flex flex-1 items-center gap-3 font-bold">
                <input type="color" value={design[k]} onChange={(e) => update({ [k]: e.target.value })} className="h-12 w-16 cursor-pointer rounded-xl bg-azuki-hi p-1" />
                {i ? 'Pattern' : 'Paper'}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {PATTERNS.map((p) => (
              <button key={p.id} type="button" className="opt" aria-pressed={design.customPattern === p.id} onClick={() => update({ customPattern: p.id })}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {fits.length > 1 && (
        <Group label="Paper">
          {fits.map((id) => (
            <button key={id} type="button" className="opt" aria-pressed={design.layout === id} onClick={() => onLayout(id)}>
              <PaperIcon id={id} />
              {LAYOUTS[id].name}
            </button>
          ))}
        </Group>
      )}
      {hint && (
        <p className="text-sm text-husk">
          This paper crops photos differently.{' '}
          <button type="button" className="font-bold text-rice underline underline-offset-4" onClick={onPhotos}>
            Reframe them in Photos
          </button>
        </p>
      )}
      <Toggle label="Frame decorations" on={design.showThemeDeco} set={(v) => update({ showThemeDeco: v })} />
    </div>
  )
}

function LookTab({ shot, design, update }: { shot: Shot; design: Design; update: (p: Partial<Design>) => void }) {
  const thumbs = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, renderPhoto(shot.canvas, 220, 176, f.id, 7, design.mirror, shot.focus).toDataURL('image/jpeg', 0.8)])),
    [shot, design.mirror],
  )
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-4">
      {FILTERS.map((f) => (
        <div key={f.id} className="text-center">
          <button type="button" aria-label={f.name} aria-pressed={design.filter === f.id} onClick={() => update({ filter: f.id })} className="tile w-full">
            <img src={thumbs[f.id]} alt="" className="block aspect-[5/4] w-full" />
          </button>
          <span aria-hidden className="mt-2 block text-sm font-bold">
            {f.name}
          </span>
        </div>
      ))}
    </div>
  )
}

// Stickers people made this visit. Lives outside the component so it survives a retake.
const made: StickerDef[] = []

function StickerTab({ design, onAdd, onClear }: { design: Design; onAdd: (id: string) => void; onClear: () => void }) {
  const [cat, setCat] = useState<StickerCategory>('mochi')
  const [text, setText] = useState('')
  const [label, setLabel] = useState(0)
  const [, bump] = useState(0)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const keep = (s: StickerDef) => {
    made.unshift(s)
    onAdd(s.id)
    bump((n) => n + 1)
  }
  const list = cat === 'mine' ? made : STICKERS.filter((s) => s.cat === cat)
  const wide = cat === 'words'
  return (
    <div>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
        {CATS.map(([c, name]) => (
          <button key={c} type="button" className="opt" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {name}
          </button>
        ))}
        {design.stickers.length > 0 && (
          <button type="button" className="shrink-0 px-3 text-sm font-bold text-husk underline underline-offset-4" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>
      {cat === 'mine' && (
        <form
          className="mb-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            const t = text.trim()
            if (!t) return
            const [bg, fg] = LABELS[label]
            keep(makeWordSticker(t, "400 48px 'Mochiy Pop One'", bg, fg))
            setText('')
          }}
        >
          <div className="flex gap-2">
            <input type="text" className="field" value={text} maxLength={18} placeholder="your words" aria-label="Words for your sticker" onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="opt" aria-pressed="true" disabled={!text.trim()}>
              Add
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sticker colours">
            {LABELS.map(([bg, fg], i) => (
              <button key={bg} type="button" aria-pressed={label === i} aria-label={`Colour ${i + 1}`} onClick={() => setLabel(i)} className="tile h-11 w-11 border-2 border-husk/40 font-pop" style={{ background: bg, color: fg }}>
                a
              </button>
            ))}
          </div>
          <button type="button" className="btn-soft w-full" onClick={() => file.current?.click()}>
            <UploadSimpleIcon {...icon} />
            Turn a picture into a sticker
          </button>
          {error && (
            <p role="alert" className="text-sm font-bold text-sakura">
              {error}
            </p>
          )}
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Picture for a sticker"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                keep(makeImageSticker(await fileToCanvas(f)))
                setError('')
              } catch {
                setError('That file could not be opened. Try a PNG or JPG.')
              }
            }}
          />
        </form>
      )}
      <div className={`grid gap-2 ${wide ? 'grid-cols-2' : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-4'}`}>
        {list.map((s) => (
          <button key={s.id} type="button" onClick={() => onAdd(s.id)} className="grid place-items-center rounded-2xl bg-azuki-hi p-2 transition hover:brightness-125 active:scale-90" aria-label={`Add ${s.name} sticker`}>
            <img src={stickerUrl(s.id)} alt="" className={wide ? 'h-12 object-contain' : 'aspect-square w-full object-contain'} />
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-husk">Drag to move. Pinch, or pull the round handle, to resize and turn.</p>
    </div>
  )
}

function Swatches({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 max-lg:justify-between max-lg:gap-1" role="group" aria-label={label}>
      {INKS.map((c) => (
        <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={value === c} onClick={() => onChange(c)} className="tile h-9 w-9 border-2 border-husk/40" style={{ background: c, borderRadius: '50%' }} />
      ))}
      <label className="relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full" style={{ background: 'conic-gradient(#ff5a7a,#f0bd62,#c0d664,#94d6e6,#b49bf0,#ff5a7a)' }}>
        <span className="sr-only">Any colour</span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
    </div>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 font-bold">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

/** Typing a year passes through 0002, 0020 and 0202, so hold what is typed and only pass on whole years. */
function DateField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      type="date"
      aria-label="Date on the strip"
      value={draft ?? toInputDate(value)}
      onChange={(e) => {
        setDraft(e.target.value)
        const [y, m, d] = e.target.value.split('-').map(Number)
        if (y >= 1000 && y <= 9999 && m && d) onChange(new Date(y, m - 1, d))
      }}
      onBlur={() => setDraft(null)}
      className="field"
    />
  )
}

function toInputDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-bold">
      {label}
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-rice' : 'bg-azuki-hi'}`}>
        <span className={`absolute top-1 left-1 h-6 w-6 rounded-full transition-transform ${on ? 'translate-x-6 bg-lit' : 'bg-husk'}`} />
      </span>
    </button>
  )
}

function PhotoTile({
  shot,
  index,
  mirror,
  inUse,
  count,
  onRetake,
  onReframe,
  onMove,
  onReplace,
}: {
  shot: Shot
  index: number
  mirror: boolean
  inUse: boolean
  count: number
  onRetake: () => void
  onReframe: () => void
  onMove: (dir: -1 | 1) => void
  onReplace: (f: File) => void
}) {
  const url = useMemo(() => renderPhoto(shot.canvas, 320, 240, 'none', 1, mirror, shot.focus).toDataURL('image/jpeg', 0.8), [shot, mirror])
  const fileRef = useRef<HTMLInputElement>(null)
  const n = index + 1
  const small = 'btn-soft h-11 min-w-0 flex-1 rounded-xl p-0'
  return (
    <li>
      <div className="relative">
        <img src={url} alt={`Photo ${n}`} className={`aspect-[4/3] w-full rounded-xl ${inUse ? '' : 'opacity-45'}`} />
        <span className="absolute top-2 left-2 rounded-xl bg-rice px-2.5 py-1 text-sm font-extrabold text-azuki">{inUse ? n : 'spare'}</span>
      </div>
      <div className="mt-2 flex gap-1.5">
        <button type="button" className={small} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move photo ${n} earlier`}>
          <CaretLeftIcon {...icon} />
        </button>
        <button type="button" className={small} onClick={onReframe} disabled={!inUse} aria-label={`Reframe photo ${n}`}>
          <CropIcon {...icon} />
        </button>
        <button type="button" className={small} onClick={onRetake} aria-label={`Retake photo ${n}`}>
          <CameraIcon {...icon} />
        </button>
        <button type="button" className={small} onClick={() => fileRef.current?.click()} aria-label={`Replace photo ${n} from your gallery`}>
          <SwapIcon {...icon} />
        </button>
        <button type="button" className={small} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move photo ${n} later`}>
          <CaretRightIcon {...icon} />
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Replacement for photo ${n}`}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onReplace(f)
          e.target.value = ''
        }}
      />
    </li>
  )
}
