import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { LAYOUTS, LAYOUT_ORDER, cellAspect } from '../lib/layouts'
import { FILTERS, renderPhoto } from '../lib/filters'
import { FONTS, THEMES, type FontKey, type PlacedSticker } from '../lib/themes'
import { STICKERS, stickerUrl, type StickerCategory } from '../lib/stickers'
import { renderDesign, type Design, type Shot } from '../lib/render'
import { fileToCanvas } from '../lib/camera'
import { buzz } from '../lib/fx'
import StickerLayer from './StickerLayer'
import SaveSheet from './SaveSheet'
import Reframe from './Reframe'
import Logo from './Logo'

interface Props {
  shots: Shot[]
  setShots: Dispatch<SetStateAction<Shot[]>>
  design: Design
  setDesign: Dispatch<SetStateAction<Design>>
  onRetake: (i: number) => void
  onRetakeAll: () => void
  onHome: () => void
}

type Tab = 'frames' | 'filters' | 'stickers' | 'text' | 'photos'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'frames', label: 'Frames', icon: '🎀' },
  { id: 'filters', label: 'Filters', icon: '🍑' },
  { id: 'stickers', label: 'Stickers', icon: '⭐' },
  { id: 'text', label: 'Text', icon: '✍️' },
  { id: 'photos', label: 'Photos', icon: '📷' },
]

const CAPTIONS = ['besties ♡', 'core memory', 'girls night', 'us <3', 'happy birthday!', 'date night', 'xoxo', 'class of 2026']

let uid = 0

export default function Studio({ shots, setShots, design, setDesign, onRetake, onRetakeAll, onHome }: Props) {
  const [tab, setTab] = useState<Tab>('frames')
  const [selected, setSelected] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [cat, setCat] = useState<StickerCategory>('cute')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const L = LAYOUTS[design.layout]
  const aspect = L.width / L.height
  const update = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }))

  // Render everything except the draggable stickers into the preview canvas.
  const { stickers: _ignored, ...rest } = design
  const renderKey = JSON.stringify({ ...rest, date: design.date.toDateString(), shots: shots.map((s) => [s.id, s.focus]) })
  const [reframing, setReframing] = useState<number | null>(null)
  const [layoutHint, setLayoutHint] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const c = canvasRef.current
      if (!c) return
      const img = renderDesign(shots, { ...design, stickers: [] }, 1, false)
      c.width = img.width
      c.height = img.height
      c.getContext('2d')!.drawImage(img, 0, 0)
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey])

  const addSticker = (id: string) => {
    const strip = L.width <= 600
    const word = id.startsWith('w-')
    // Land new stickers where faces and the caption aren't: the caption area's side corners, or hugging
    // a photo's corner. Word stickers sit across the gap between two photos. Users can drag them after.
    const r = Math.random()
    const side = Math.random() < 0.5
    const cell = L.cells[Math.floor(Math.random() * L.cells.length)]
    let pos: { x: number; y: number }
    if (word) {
      const k = Math.floor(Math.random() * Math.max(1, L.cells.length - 1))
      const a = L.cells[k]
      const b = L.cells[Math.min(k + 1, L.cells.length - 1)]
      const gapY = b === a ? a.y + a.h : (a.y + a.h + b.y) / 2
      pos = { x: 0.5 + (Math.random() - 0.5) * 0.2, y: gapY / L.height }
    } else if (r < 0.35) {
      pos = { x: side ? 0.15 : 0.85, y: (L.footer.y + L.footer.h * (0.25 + Math.random() * 0.5)) / L.height }
    } else {
      pos = {
        x: (side ? cell.x + cell.w * 0.06 : cell.x + cell.w * 0.94) / L.width,
        y: (cell.y + cell.h * (Math.random() < 0.5 ? 0.12 : 0.88)) / L.height,
      }
    }
    const s: PlacedSticker = {
      uid: `st${uid++}`,
      id,
      ...pos,
      size: id.startsWith('w-') ? (strip ? 0.62 : 0.34) : strip ? 0.34 : 0.18,
      rot: Math.round((Math.random() - 0.5) * 30),
    }
    update({ stickers: [...design.stickers, s] })
    setSelected(s.uid)
    buzz(10)
  }

  const filterThumbs = useMemo(() => {
    const src = shots[0].canvas
    const a = cellAspect(L)
    return Object.fromEntries(
      FILTERS.map((f) => [f.id, renderPhoto(src, 112, 112 / Math.min(1.4, Math.max(0.75, a)), f.id, 7, design.mirror).toDataURL('image/jpeg', 0.8)]),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shots[0].id, design.mirror, design.layout])

  const layoutsAvailable = LAYOUT_ORDER.filter((id) => LAYOUTS[id].shots <= shots.length)

  return (
    <div className="mx-auto flex h-dvh max-w-6xl flex-col overflow-hidden md:flex-row md:gap-6 md:px-6 md:py-5">
      {/* preview */}
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 px-4 pt-3 md:px-0 md:pt-0">
          <button type="button" className="btn-soft h-11 px-3.5 py-0 text-sm" onClick={onHome} aria-label="Start over">
            ← start over
          </button>
          <div className="hidden md:block">
            <Logo small />
          </div>
          <button type="button" className="btn-primary h-11 py-0 md:hidden" onClick={() => setSaving(true)}>
            save ♡
          </button>
        </header>

        <div
          className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-3 md:py-6"
          style={{ containerType: 'size' }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null)
          }}
        >
          <div className="relative" style={{ aspectRatio: String(aspect), width: `min(100cqw - 2rem, (100cqh - 1.5rem) * ${aspect})` }}>
            <canvas
              ref={canvasRef}
              className="block h-full w-full rounded-md animate-develop"
              style={{ boxShadow: '0 24px 50px -20px rgb(90 30 60 / .45)' }}
              role="img"
              aria-label="Your photo strip preview"
            />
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
          </div>
        </div>
        {selected && (
          <p className="-mt-2 mb-2 text-center text-xs text-mocha">drag to move · pull ↻ (or pinch) to resize & rotate · ✕ to remove</p>
        )}
      </div>

      {/* controls */}
      <aside className="z-30 flex shrink-0 flex-col rounded-t-[28px] bg-white/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] ring-2 ring-blush backdrop-blur md:static md:w-[400px] md:rounded-[28px] md:pb-4 md:shadow-soft">
        <nav className="relative z-10 flex gap-1 overflow-x-auto rounded-t-[28px] bg-white px-3 pt-3 pb-2 no-scrollbar" role="tablist" aria-label="Decorate">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id)
                setSelected(null)
              }}
              className={`flex min-w-[64px] flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-2 text-xs font-semibold transition ${
                tab === t.id ? 'bg-blush text-cherry' : 'text-mocha hover:bg-cream'
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {t.icon}
              </span>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="h-[34dvh] overflow-y-auto px-4 pt-3 pb-2 md:h-auto md:flex-1" role="tabpanel">
          {tab === 'frames' && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 md:grid-cols-4">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={design.theme === t.id}
                    onClick={() => {
                      update({ theme: t.id })
                      setSelected(null)
                    }}
                    className="group flex flex-col items-center gap-1 text-center"
                    title={t.vibe}
                  >
                    <span
                      className={`block aspect-[3/4] w-full rounded-xl ring-2 transition ${
                        design.theme === t.id ? 'ring-3 ring-berry' : 'ring-blush group-hover:ring-petal'
                      }`}
                      style={{ background: t.id === 'custom' ? `${design.customColor}` : t.swatch }}
                    >
                      {t.id === 'custom' && <span className="grid h-full place-items-center text-xl">🎨</span>}
                    </span>
                    <span className="text-[11px] leading-tight font-medium">{t.name}</span>
                  </button>
                ))}
              </div>
              {design.theme === 'custom' && (
                <label className="flex items-center gap-3 rounded-2xl bg-cream p-3 text-sm font-medium">
                  <input
                    type="color"
                    value={design.customColor}
                    onChange={(e) => update({ customColor: e.target.value })}
                    className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  pick your background color
                </label>
              )}
              <Toggle label="frame decorations (bows, sparkles…)" on={design.showThemeDeco} set={(v) => update({ showThemeDeco: v })} />
              {layoutsAvailable.length > 1 && (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-mocha uppercase">layout</p>
                  <div className="flex flex-wrap gap-2">
                    {layoutsAvailable.map((id) => (
                      <button
                        key={id}
                        type="button"
                        className="chip"
                        aria-pressed={design.layout === id}
                        onClick={() => {
                          if (id !== design.layout && Math.abs(cellAspect(LAYOUTS[id]) - cellAspect(L)) > 0.15) setLayoutHint(true)
                          update({ layout: id })
                        }}
                      >
                        {LAYOUTS[id].name}
                      </button>
                    ))}
                  </div>
                  {layoutHint && (
                    <p className="mt-2 text-xs text-mocha">
                      this layout crops photos differently —{' '}
                      <button type="button" className="font-semibold text-berry underline" onClick={() => setTab('photos')}>
                        reframe them in Photos
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'filters' && (
            <div className="grid grid-cols-4 gap-2.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={design.filter === f.id}
                  onClick={() => update({ filter: f.id })}
                  className="flex flex-col items-center gap-1"
                >
                  <img
                    src={filterThumbs[f.id]}
                    alt=""
                    className={`aspect-square w-full rounded-xl object-cover ring-2 transition ${
                      design.filter === f.id ? 'ring-3 ring-berry' : 'ring-blush'
                    }`}
                  />
                  <span className="text-[11px] font-medium">
                    {f.emoji} {f.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === 'stickers' && (
            <div>
              <div className="mb-3 flex gap-2">
                {(
                  [
                    ['cute', '🍒 cute'],
                    ['y2k', '💿 y2k'],
                    ['words', '💬 words'],
                  ] as [StickerCategory, string][]
                ).map(([c, label]) => (
                  <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                    {label}
                  </button>
                ))}
                {design.stickers.length > 0 && (
                  <button type="button" className="ml-auto text-xs text-mocha underline" onClick={() => update({ stickers: [] })}>
                    clear all
                  </button>
                )}
              </div>
              <div className={`grid gap-2 ${cat === 'words' ? 'grid-cols-2' : 'grid-cols-5'}`}>
                {STICKERS.filter((s) => s.cat === cat).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSticker(s.id)}
                    className="grid place-items-center rounded-2xl bg-cream p-1.5 transition hover:bg-blush active:scale-90"
                    aria-label={`Add ${s.name} sticker`}
                  >
                    <img src={stickerUrl(s.id)} alt="" className={cat === 'words' ? 'h-12 object-contain' : 'aspect-square w-full'} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'text' && (
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-mocha uppercase">caption</span>
                <input
                  type="text"
                  value={design.caption}
                  maxLength={32}
                  placeholder="write something cute…"
                  onChange={(e) => update({ caption: e.target.value })}
                  className="w-full rounded-2xl bg-cream px-4 py-3 text-base ring-2 ring-blush outline-none focus:ring-berry"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CAPTIONS.map((c) => (
                  <button key={c} type="button" className="chip py-1.5 text-xs" onClick={() => update({ caption: c })}>
                    {c}
                  </button>
                ))}
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-semibold tracking-wide text-mocha uppercase">font</span>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="chip" aria-pressed={design.font === 'theme'} onClick={() => update({ font: 'theme' })}>
                    ✨ match frame
                  </button>
                  {(Object.keys(FONTS) as FontKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className="chip"
                      aria-pressed={design.font === k}
                      onClick={() => update({ font: k })}
                      style={{ fontFamily: FONTS[k].css, fontStyle: k === 'serif' ? 'italic' : undefined }}
                    >
                      {FONTS[k].label}
                    </button>
                  ))}
                </div>
              </div>
              <Toggle label="show the date" on={design.showDate} set={(v) => update({ showDate: v })} />
              {design.showDate && (
                <label className="flex items-center justify-between gap-3 text-sm font-medium">
                  date
                  <input
                    type="date"
                    value={toInputDate(design.date)}
                    onChange={(e) => {
                      const [y, m, d] = e.target.value.split('-').map(Number)
                      if (y && m && d) update({ date: new Date(y, m - 1, d) })
                    }}
                    className="rounded-xl bg-cream px-3 py-2 ring-2 ring-blush"
                  />
                </label>
              )}
              <Toggle label="tiny ♡ credit at the bottom (optional, thank you!)" on={design.credit} set={(v) => update({ credit: v })} />
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {shots.map((s, i) => (
                  <PhotoTile
                    key={s.id}
                    shot={s}
                    index={i}
                    mirror={design.mirror}
                    inUse={i < L.shots}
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
                      const canvas = await fileToCanvas(file)
                      setShots((prev) => prev.map((p, k) => (k === i ? { id: `r${Date.now()}`, canvas } : p)))
                    }}
                    count={shots.length}
                  />
                ))}
              </div>
              <Toggle label="mirror photos (selfie view)" on={design.mirror} set={(v) => update({ mirror: v })} />
              <button type="button" className="btn-soft w-full" onClick={onRetakeAll}>
                🔁 retake all photos
              </button>
            </div>
          )}
        </div>

        <div className="hidden px-4 pt-2 md:block">
          <button type="button" className="btn-primary w-full py-4 text-lg" onClick={() => setSaving(true)}>
            save my strip ♡
          </button>
          <p className="mt-2 text-center text-xs text-mocha">🔒 made on your device · nothing is uploaded</p>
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

function toInputDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-medium">
      {label}
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-berry' : 'bg-blush'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} />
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
  const url = useMemo(() => renderPhoto(shot.canvas, 160, 160, 'none', 1, mirror, shot.focus).toDataURL('image/jpeg', 0.8), [shot, mirror])
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <div className={`flex flex-col gap-1 ${inUse ? '' : 'opacity-50'}`}>
      <div className="relative">
        <img src={url} alt={`Photo ${index + 1}`} className="aspect-square w-full rounded-xl object-cover ring-2 ring-blush" />
        <span className="absolute top-1 left-1 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-bold">{index + 1}</span>
      </div>
      <div className="flex gap-1">
        <button type="button" className="flex-1 rounded-full bg-blush py-1 text-[11px] font-semibold" onClick={onRetake} aria-label={`Retake photo ${index + 1}`}>
          retake
        </button>
        <button
          type="button"
          className="flex-1 rounded-full bg-blush py-1 text-[11px] font-semibold"
          onClick={onReframe}
          disabled={!inUse}
          aria-label={`Reframe photo ${index + 1}`}
        >
          ✥ crop
        </button>
      </div>
      <div className="flex justify-between text-[11px]">
        <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className="px-1 disabled:opacity-30" aria-label={`Move photo ${index + 1} earlier`}>
          ◀
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="underline" aria-label={`Replace photo ${index + 1} from gallery`}>
          swap
        </button>
        <button
          type="button"
          disabled={index === count - 1}
          onClick={() => onMove(1)}
          className="px-1 disabled:opacity-30"
          aria-label={`Move photo ${index + 1} later`}
        >
          ▶
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onReplace(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}
