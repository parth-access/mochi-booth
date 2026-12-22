// Stickers are drawn as vector SVG (or canvas text for word stickers), then pre-rendered once
// into a "die-cut" canvas with a white outline + soft shadow. The same canvas is used in the
// editor preview and in the final export, so what you see is exactly what you download.

import { makeCanvas } from './filters'
import { SOLO, soloSticker } from './mochi'

export type StickerCategory = 'mochi' | 'cute' | 'y2k' | 'words' | 'mine'

interface SvgSticker {
  id: string
  name: string
  cat: StickerCategory
  svg: string
}

interface WordSticker {
  id: string
  name: string
  cat: 'words'
  text: string
  font: string
  bg: string
  fg: string
  rotate?: number
}

const star5 = (cx: number, cy: number, R: number, r: number) => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rad = i % 2 ? r : R
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`)
  }
  return pts.join(' ')
}

const HEART = 'M50 88 C22 68 6 50 10 31 C14 13 38 9 50 27 C62 9 86 13 90 31 C94 50 78 68 50 88 Z'
const SPARKLE = 'M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4 Z'

const SVG: SvgSticker[] = [
  ...SOLO.map((s) => ({ id: s.id, name: s.name, cat: 'mochi' as const, svg: soloSticker(s.m) })),
  {
    id: 'bow',
    name: 'Bow',
    cat: 'cute',
    svg: `
      <path d="M50 46 L34 88 L44 83 L50 92 L54 50 Z" fill="#ff9ab8" stroke="#e5678f" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M50 46 L66 88 L56 83 L50 92 L46 50 Z" fill="#ff9ab8" stroke="#e5678f" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M47 42 C30 16 4 18 6 38 C8 58 32 58 47 49 Z" fill="#ffb3c9" stroke="#e5678f" stroke-width="2.5"/>
      <path d="M53 42 C70 16 96 18 94 38 C92 58 68 58 53 49 Z" fill="#ffb3c9" stroke="#e5678f" stroke-width="2.5"/>
      <path d="M44 44 C32 34 20 32 15 38" fill="none" stroke="#e5678f" stroke-width="2" stroke-linecap="round" opacity=".6"/>
      <path d="M56 44 C68 34 80 32 85 38" fill="none" stroke="#e5678f" stroke-width="2" stroke-linecap="round" opacity=".6"/>
      <ellipse cx="50" cy="45" rx="8" ry="9.5" fill="#ff8fb0" stroke="#e5678f" stroke-width="2.5"/>
      <ellipse cx="24" cy="30" rx="6" ry="3" fill="#fff" opacity=".6" transform="rotate(-25 24 30)"/>`,
  },
  {
    id: 'heart',
    name: 'Heart',
    cat: 'cute',
    svg: `<path d="${HEART}" fill="#ff5c8a" stroke="#d93a6a" stroke-width="3"/>
      <ellipse cx="29" cy="30" rx="8" ry="5" fill="#fff" opacity=".7" transform="rotate(-35 29 30)"/>`,
  },
  {
    id: 'heart-pink',
    name: 'Pink heart',
    cat: 'cute',
    svg: `<path d="${HEART}" fill="#ffc2d6" stroke="#f28bb0" stroke-width="3"/>
      <ellipse cx="29" cy="30" rx="8" ry="5" fill="#fff" opacity=".8" transform="rotate(-35 29 30)"/>`,
  },
  {
    id: 'cherry',
    name: 'Cherries',
    cat: 'cute',
    svg: `
      <path d="M34 60 Q42 34 64 14" fill="none" stroke="#4f8a3a" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M66 56 Q62 36 64 14" fill="none" stroke="#4f8a3a" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M64 14 C74 6 88 10 90 18 C80 24 70 22 64 14 Z" fill="#7cc35e" stroke="#4f8a3a" stroke-width="2.5"/>
      <circle cx="32" cy="72" r="17" fill="#e8264a" stroke="#b5122f" stroke-width="2.5"/>
      <circle cx="67" cy="68" r="17" fill="#ff3b5c" stroke="#b5122f" stroke-width="2.5"/>
      <ellipse cx="25" cy="66" rx="5" ry="3" fill="#fff" opacity=".75" transform="rotate(-30 25 66)"/>
      <ellipse cx="60" cy="62" rx="5" ry="3" fill="#fff" opacity=".75" transform="rotate(-30 60 62)"/>`,
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    cat: 'cute',
    svg: `
      <path d="M50 94 C24 82 12 54 20 40 C28 27 72 27 80 40 C88 54 76 82 50 94 Z" fill="#ff4d6d" stroke="#c9184a" stroke-width="2.5"/>
      ${[
        [36, 46], [50, 44], [64, 46], [30, 60], [44, 58], [58, 58], [70, 60], [38, 72], [52, 72], [64, 72], [46, 84],
      ]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="2.8" fill="#ffe08a"/>`)
        .join('')}
      <polygon points="${star5(50, 30, 22, 9)}" fill="#6cbf4f" stroke="#3f7f2c" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="47.5" y="6" width="5" height="14" rx="2.5" fill="#3f7f2c"/>`,
  },
  {
    id: 'sparkle',
    name: 'Sparkle',
    cat: 'y2k',
    svg: `<path d="${SPARKLE}" fill="#fff6b0" stroke="#f2c94c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 26 C52 44 56 48 74 50 C56 52 52 56 50 74 C48 56 44 52 26 50 C44 48 48 44 50 26 Z" fill="#fff"/>`,
  },
  {
    id: 'sparkle-blue',
    name: 'Blue sparkle',
    cat: 'y2k',
    svg: `<path d="${SPARKLE}" fill="#bfe0ff" stroke="#6aa8f0" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 26 C52 44 56 48 74 50 C56 52 52 56 50 74 C48 56 44 52 26 50 C44 48 48 44 50 26 Z" fill="#fff"/>`,
  },
  {
    id: 'star',
    name: 'Star',
    cat: 'y2k',
    svg: `<polygon points="${star5(50, 53, 46, 20)}" fill="#ffd84d" stroke="#e0a800" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="38" cy="40" rx="6" ry="3.5" fill="#fff" opacity=".7" transform="rotate(-30 38 40)"/>`,
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    cat: 'y2k',
    svg: `
      <ellipse cx="30" cy="34" rx="22" ry="18" fill="#c9b6ff" stroke="#8a6fe0" stroke-width="2.5" transform="rotate(-25 30 34)"/>
      <ellipse cx="70" cy="34" rx="22" ry="18" fill="#c9b6ff" stroke="#8a6fe0" stroke-width="2.5" transform="rotate(25 70 34)"/>
      <ellipse cx="33" cy="66" rx="15" ry="13" fill="#a8d8ff" stroke="#5b9be0" stroke-width="2.5" transform="rotate(25 33 66)"/>
      <ellipse cx="67" cy="66" rx="15" ry="13" fill="#a8d8ff" stroke="#5b9be0" stroke-width="2.5" transform="rotate(-25 67 66)"/>
      <circle cx="28" cy="32" r="5" fill="#fff" opacity=".7"/><circle cx="72" cy="32" r="5" fill="#fff" opacity=".7"/>
      <rect x="46" y="28" width="8" height="50" rx="4" fill="#4a2f45"/>
      <path d="M48 30 Q40 14 34 12 M52 30 Q60 14 66 12" fill="none" stroke="#4a2f45" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  {
    id: 'daisy',
    name: 'Daisy',
    cat: 'cute',
    svg: `${Array.from(
      { length: 10 },
      (_, i) =>
        `<ellipse cx="50" cy="24" rx="9" ry="20" fill="#fff" stroke="#e8d8c8" stroke-width="2" transform="rotate(${i * 36} 50 50)"/>`,
    ).join('')}
      <circle cx="50" cy="50" r="13" fill="#ffd24d" stroke="#e8a900" stroke-width="2.5"/>`,
  },
  {
    id: 'cloud',
    name: 'Cloud',
    cat: 'cute',
    svg: `<path d="M24 74 C10 74 8 54 22 52 C20 36 40 28 50 40 C56 24 82 26 80 48 C94 48 94 74 78 74 Z" fill="#fff" stroke="#9cc9f5" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="40" cy="60" r="2.5" fill="#5a4a5a"/><circle cx="60" cy="60" r="2.5" fill="#5a4a5a"/>
      <path d="M46 65 Q50 69 54 65" fill="none" stroke="#5a4a5a" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="34" cy="65" rx="4" ry="2.5" fill="#ffb3c9"/><ellipse cx="66" cy="65" rx="4" ry="2.5" fill="#ffb3c9"/>`,
  },
  {
    id: 'crown',
    name: 'Crown',
    cat: 'y2k',
    svg: `<path d="M12 74 L8 30 L30 50 L50 18 L70 50 L92 30 L88 74 Z" fill="#ffd166" stroke="#d99a00" stroke-width="3" stroke-linejoin="round"/>
      <rect x="12" y="72" width="76" height="12" rx="3" fill="#ffc233" stroke="#d99a00" stroke-width="3"/>
      <circle cx="50" cy="56" r="6" fill="#ff5c8a"/><circle cx="30" cy="62" r="4.5" fill="#7cc4ff"/><circle cx="70" cy="62" r="4.5" fill="#7cc4ff"/>
      <circle cx="50" cy="18" r="4" fill="#fff"/><circle cx="8" cy="30" r="4" fill="#fff"/><circle cx="92" cy="30" r="4" fill="#fff"/>`,
  },
  {
    id: 'kiss',
    name: 'Kiss',
    cat: 'cute',
    svg: `<path d="M8 50 C22 30 38 28 50 40 C62 28 78 30 92 50 C72 54 28 54 8 50 Z" fill="#e0245e"/>
      <path d="M8 50 C26 84 74 84 92 50 C72 58 28 58 8 50 Z" fill="#ff3d7f"/>
      <ellipse cx="62" cy="64" rx="9" ry="3.5" fill="#fff" opacity=".45"/>`,
  },
  {
    id: 'smiley',
    name: 'Smiley',
    cat: 'y2k',
    svg: `<circle cx="50" cy="50" r="42" fill="#ffe14d" stroke="#e8b400" stroke-width="3"/>
      <ellipse cx="36" cy="40" rx="5" ry="8" fill="#3a2a2a"/><ellipse cx="64" cy="40" rx="5" ry="8" fill="#3a2a2a"/>
      <path d="M28 58 Q50 82 72 58" fill="none" stroke="#3a2a2a" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="26" cy="58" rx="6" ry="3.5" fill="#ff9ab8" opacity=".8"/><ellipse cx="74" cy="58" rx="6" ry="3.5" fill="#ff9ab8" opacity=".8"/>`,
  },
  {
    id: 'moon',
    name: 'Moon',
    cat: 'y2k',
    svg: `<path d="M62 8 A42 42 0 1 0 92 70 A34 34 0 1 1 62 8 Z" fill="#fff1a8" stroke="#e6c200" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="40" cy="70" r="2.5" fill="#5a4a3a"/><path d="M30 60 Q34 56 38 60" fill="none" stroke="#5a4a3a" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="34" cy="76" rx="4" ry="2.5" fill="#ffb3c9"/>`,
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    cat: 'cute',
    svg: `${[
      ['#ff9ab8', 40],
      ['#ffd27a', 32],
      ['#b8ec9a', 24],
      ['#a8d8ff', 16],
    ]
      .map(([c, r]) => `<path d="M${50 - +r} 70 A${r} ${r} 0 0 1 ${50 + +r} 70" fill="none" stroke="${c}" stroke-width="8"/>`)
      .join('')}
      <path d="M2 74 C2 62 18 60 20 66 C24 58 38 62 34 74 Z" fill="#fff" stroke="#cfe3f5" stroke-width="2.5"/>
      <path d="M66 74 C62 62 76 58 80 66 C82 60 98 62 98 74 Z" fill="#fff" stroke="#cfe3f5" stroke-width="2.5"/>`,
  },
  {
    id: 'camera',
    name: 'Camera',
    cat: 'y2k',
    svg: `<rect x="10" y="28" width="80" height="56" rx="12" fill="#ffc2d6" stroke="#e0719a" stroke-width="3"/>
      <rect x="22" y="20" width="22" height="12" rx="4" fill="#ffc2d6" stroke="#e0719a" stroke-width="3"/>
      <circle cx="50" cy="56" r="19" fill="#fff" stroke="#e0719a" stroke-width="3"/>
      <circle cx="50" cy="56" r="11" fill="#5b4a6b"/><circle cx="45" cy="51" r="3.5" fill="#fff"/>
      <circle cx="78" cy="38" r="3.5" fill="#fff6b0"/>`,
  },
  {
    id: 'bunny',
    name: 'Bunny',
    cat: 'cute',
    svg: `<ellipse cx="36" cy="28" rx="9" ry="24" fill="#fff" stroke="#e5c9d4" stroke-width="2.5" transform="rotate(-10 36 28)"/>
      <ellipse cx="64" cy="28" rx="9" ry="24" fill="#fff" stroke="#e5c9d4" stroke-width="2.5" transform="rotate(10 64 28)"/>
      <ellipse cx="36" cy="30" rx="4" ry="15" fill="#ffc2d6" transform="rotate(-10 36 30)"/>
      <ellipse cx="64" cy="30" rx="4" ry="15" fill="#ffc2d6" transform="rotate(10 64 30)"/>
      <ellipse cx="50" cy="66" rx="34" ry="28" fill="#fff" stroke="#e5c9d4" stroke-width="2.5"/>
      <circle cx="38" cy="62" r="3.5" fill="#3a2a2a"/><circle cx="62" cy="62" r="3.5" fill="#3a2a2a"/>
      <path d="M46 70 Q50 74 54 70" fill="none" stroke="#3a2a2a" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="30" cy="72" rx="5" ry="3" fill="#ffb3c9"/><ellipse cx="70" cy="72" rx="5" ry="3" fill="#ffb3c9"/>`,
  },
  {
    // Original drawing: a ginger tabby "mochi cat" with happy closed eyes and a smile.
    id: 'mochi-cat',
    name: 'Mochi cat',
    cat: 'cute',
    svg: `<path d="M20 44 Q18 18 26 12 Q36 22 42 30 Z" fill="#ffc48a" stroke="#c9733a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M80 44 Q82 18 74 12 Q64 22 58 30 Z" fill="#ffc48a" stroke="#c9733a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M26 20 Q30 26 34 30 M74 20 Q70 26 66 30" stroke="#ffb3c9" stroke-width="5" stroke-linecap="round"/>
      <path d="M50 26 C78 26 92 42 92 60 C92 80 74 90 50 90 C26 90 8 80 8 60 C8 42 22 26 50 26 Z" fill="#ffd6a8" stroke="#c9733a" stroke-width="3"/>
      <path d="M44 30 Q46 38 44 42 M50 29 L50 41 M56 30 Q54 38 56 42" stroke="#e8965a" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <path d="M28 58 Q34 52 40 58 M60 58 Q66 52 72 58" stroke="#5a3424" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M46 64 L54 64 L50 69 Z" fill="#ff7fa3" stroke="#ff7fa3" stroke-width="2" stroke-linejoin="round"/>
      <path d="M42 71 Q46 76 50 70 Q54 76 58 71" stroke="#5a3424" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <ellipse cx="25" cy="68" rx="7" ry="4" fill="#ff9fbb" opacity=".75"/><ellipse cx="75" cy="68" rx="7" ry="4" fill="#ff9fbb" opacity=".75"/>
      <path d="M4 62 L18 64 M6 72 L19 70 M96 62 L82 64 M94 72 L81 70" stroke="#c9733a" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    id: 'disco',
    name: 'Disco ball',
    cat: 'y2k',
    svg: `<circle cx="50" cy="54" r="38" fill="#d9dde8" stroke="#9aa3b8" stroke-width="3"/>
      ${Array.from({ length: 36 }, (_, i) => {
        const x = 18 + (i % 6) * 11
        const y = 22 + Math.floor(i / 6) * 11
        const inside = Math.hypot(x + 5 - 50, y + 5 - 54) < 34
        const shade = ['#ffffff', '#c3c9d9', '#eef1f7', '#aab2c6', '#ffd6e5', '#cfe6ff'][(i * 7) % 6]
        return inside ? `<rect x="${x}" y="${y}" width="9.5" height="9.5" rx="1.5" fill="${shade}"/>` : ''
      }).join('')}
      <rect x="47" y="4" width="6" height="12" fill="#9aa3b8"/>
      <path d="M80 22 L83 14 L86 22 L94 25 L86 28 L83 36 L80 28 L72 25 Z" fill="#fff"/>`,
  },
  {
    id: 'tulip',
    name: 'Tulip',
    cat: 'cute',
    svg: `<path d="M50 50 L50 94" stroke="#5fa845" stroke-width="5" stroke-linecap="round"/>
      <path d="M50 80 C36 78 26 66 28 56 C40 58 48 68 50 80 Z" fill="#7cc35e"/>
      <path d="M30 18 L40 30 L50 12 L60 30 L70 18 C74 40 66 56 50 56 C34 56 26 40 30 18 Z" fill="#ff8fb0" stroke="#e0628a" stroke-width="2.5" stroke-linejoin="round"/>`,
  },
  {
    id: 'lock',
    name: 'Heart lock',
    cat: 'y2k',
    svg: `<path d="M34 46 V32 a16 16 0 0 1 32 0 V46" fill="none" stroke="#c0c6d6" stroke-width="7"/>
      <path d="${HEART}" fill="#ffd166" stroke="#d99a00" stroke-width="3" transform="translate(5 14) scale(.9)"/>
      <circle cx="50" cy="58" r="5" fill="#8a5a00"/><rect x="48" y="60" width="4" height="10" fill="#8a5a00"/>`,
  },
]

const WORDS: WordSticker[] = [
  { id: 'w-xoxo', name: 'xoxo', cat: 'words', text: 'xoxo', font: "italic 400 64px 'Instrument Serif'", bg: '#ffd6e5', fg: '#d6336c', rotate: -6 },
  { id: 'w-bestie', name: 'bestie', cat: 'words', text: 'bestie ♡', font: "600 54px 'Fredoka'", bg: '#fff1a8', fg: '#7a4b00', rotate: 4 },
  { id: 'w-core', name: 'core memory', cat: 'words', text: 'core memory', font: "700 56px 'Caveat'", bg: '#cfe6ff', fg: '#2b5da8', rotate: -3 },
  { id: 'w-slay', name: 'slay', cat: 'words', text: 'slay', font: "400 58px 'Pacifico'", bg: '#ff5c8a', fg: '#ffffff', rotate: 6 },
  { id: 'w-cutie', name: 'cutie', cat: 'words', text: 'cutie', font: "600 56px 'Fredoka'", bg: '#e4d7ff', fg: '#6b46c1', rotate: -4 },
  { id: 'w-pookie', name: 'pookie', cat: 'words', text: 'pookie', font: "400 56px 'Pacifico'", bg: '#ffffff', fg: '#ff5c8a', rotate: 3 },
  { id: 'w-gn', name: 'girls night', cat: 'words', text: 'girls night', font: "italic 400 60px 'Instrument Serif'", bg: '#2b1d2e', fg: '#ffc2d6', rotate: -2 },
  { id: 'w-mc', name: 'main character', cat: 'words', text: 'main character', font: "700 50px 'Caveat'", bg: '#ffe4cc', fg: '#a0462b', rotate: 2 },
  { id: 'w-bff', name: 'besties 4ever', cat: 'words', text: 'besties 4ever', font: "600 44px 'Fredoka'", bg: '#c7f0d8', fg: '#1f7a4c', rotate: -5 },
  { id: 'w-hi', name: 'hiii', cat: 'words', text: 'hiii :)', font: "400 60px 'VT323'", bg: '#000000', fg: '#ff9a3d', rotate: 4 },
]

export interface StickerDef {
  id: string
  name: string
  cat: StickerCategory
  /** Width / height of the pre-rendered image. */
  aspect: number
}

export const STICKERS: StickerDef[] = [
  ...SVG.map((s) => ({ id: s.id, name: s.name, cat: s.cat, aspect: 1 })),
  ...WORDS.map((w) => ({ id: w.id, name: w.name, cat: w.cat, aspect: 1 })),
]

const cache = new Map<string, { canvas: HTMLCanvasElement; url: string }>()

const RES = 320 // px for the sticker body; enough for 300 DPI prints at typical sizes

function loadSvg(svg: string): Promise<HTMLImageElement> {
  const full = `<svg xmlns="http://www.w3.org/2000/svg" width="${RES}" height="${RES}" viewBox="0 0 100 100">${svg}</svg>`
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(full)
  })
}

function drawWord(w: WordSticker): HTMLCanvasElement {
  const measure = makeCanvas(10, 10).getContext('2d')!
  measure.font = w.font
  const tw = measure.measureText(w.text).width
  const padX = 34
  const h = 104
  const bw = tw + padX * 2
  const rot = ((w.rotate ?? 0) * Math.PI) / 180
  const side = Math.ceil(Math.abs(bw * Math.cos(rot)) + Math.abs(h * Math.sin(rot))) + 8
  const sideH = Math.ceil(Math.abs(bw * Math.sin(rot)) + Math.abs(h * Math.cos(rot))) + 8
  const c = makeCanvas(side, sideH)
  const ctx = c.getContext('2d')!
  ctx.translate(side / 2, sideH / 2)
  ctx.rotate(rot)
  ctx.fillStyle = w.bg
  ctx.beginPath()
  ctx.roundRect(-bw / 2, -h / 2, bw, h, h / 2)
  ctx.fill()
  ctx.font = w.font
  ctx.fillStyle = w.fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(w.text, 0, 4)
  return c
}

/** Adds the white die-cut border and a soft shadow around any transparent image. */
function dieCut(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const border = Math.round(Math.max(w, h) * 0.035) + 4
  const pad = border + 14
  const out = makeCanvas(w + pad * 2, h + pad * 2)
  const ctx = out.getContext('2d')!
  const sil = makeCanvas(w, h)
  const sctx = sil.getContext('2d')!
  sctx.drawImage(src, 0, 0, w, h)
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = '#ffffff'
  sctx.fillRect(0, 0, w, h)
  // shadow pass
  ctx.save()
  ctx.shadowColor = 'rgba(80, 30, 50, 0.22)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 5
  ctx.drawImage(sil, pad, pad)
  ctx.restore()
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ctx.drawImage(sil, pad + Math.cos(a) * border, pad + Math.sin(a) * border)
  }
  ctx.drawImage(src, pad, pad, w, h)
  return out
}

export async function prepareStickers(): Promise<void> {
  if (cache.size) return
  await Promise.all([
    ...SVG.map(async (s) => {
      const img = await loadSvg(s.svg)
      const c = dieCut(img, RES, RES)
      cache.set(s.id, { canvas: c, url: c.toDataURL('image/png') })
    }),
    ...WORDS.map(async (w) => {
      const body = drawWord(w)
      const c = dieCut(body, body.width, body.height)
      cache.set(w.id, { canvas: c, url: c.toDataURL('image/png') })
    }),
  ])
  for (const s of STICKERS) {
    const c = cache.get(s.id)
    if (c) s.aspect = c.canvas.width / c.canvas.height
  }
}

let mine = 0
function register(name: string, body: HTMLCanvasElement): StickerDef {
  const c = dieCut(body, body.width, body.height)
  const def: StickerDef = { id: `mine-${mine++}`, name, cat: 'mine', aspect: c.width / c.height }
  cache.set(def.id, { canvas: c, url: c.toDataURL('image/png') })
  return def
}

/** A word sticker the visitor typed. */
export function makeWordSticker(text: string, font: string, bg: string, fg: string) {
  return register(text, drawWord({ id: '', name: text, cat: 'words', text, font, bg, fg, rotate: -3 }))
}

/** Turns any picture into a die-cut sticker. Transparent PNGs keep their outline. */
export function makeImageSticker(src: HTMLCanvasElement) {
  const s = Math.min(1, 420 / Math.max(src.width, src.height))
  const c = makeCanvas(src.width * s, src.height * s)
  const ctx = c.getContext('2d')!
  ctx.beginPath()
  ctx.roundRect(0, 0, c.width, c.height, 18)
  ctx.clip()
  ctx.drawImage(src, 0, 0, c.width, c.height)
  return register('Your picture', c)
}

export function stickerCanvas(id: string) {
  return cache.get(id)?.canvas
}

export function stickerUrl(id: string) {
  return cache.get(id)?.url
}
