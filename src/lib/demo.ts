// Illustrated placeholder "photos" for the landing page preview (no stock photos of faces needed).
import { makeCanvas } from './filters'
import type { Shot } from './render'

const SCENES: [string, string, string][] = [
  ['#ffd6e5', '#ffb3c9', '🫶'],
  ['#e4d7ff', '#c9b6ff', '😘'],
  ['#fff1b5', '#ffd27a', '✌️'],
  ['#cde7ff', '#a8d8ff', '🥹'],
]

export function demoShots(): Shot[] {
  return SCENES.map(([a, b, emoji], i) => {
    const c = makeCanvas(800, 600)
    const ctx = c.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 800, 600)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 800, 600)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    for (let k = 0; k < 14; k++) {
      ctx.beginPath()
      ctx.arc(((k * 137 + i * 61) % 800) + 10, ((k * 89 + i * 47) % 600) + 10, 10 + ((k * 7) % 18), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.font = '300px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, 400, 320)
    return { id: `demo-${i}`, canvas: c }
  })
}
