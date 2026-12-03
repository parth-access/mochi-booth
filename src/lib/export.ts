import { GIFEncoder, quantize, applyPalette } from 'gifenc'
import { zipSync } from 'fflate'
import { makeCanvas, renderPhoto, type FilterId } from './filters'
import type { Shot } from './render'

// ---------- PNG with real DPI metadata (so printers know it's 2x6" / 4x6") ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function withDpi(png: Uint8Array, dpi: number): Uint8Array {
  // PNG = 8-byte signature, then IHDR (8 + 13 + 4 = 25 bytes). Insert pHYs right after it.
  const ppm = Math.round(dpi / 0.0254)
  const chunk = new Uint8Array(21)
  const dv = new DataView(chunk.buffer)
  dv.setUint32(0, 9)
  chunk.set([0x70, 0x48, 0x59, 0x73], 4) // "pHYs"
  dv.setUint32(8, ppm)
  dv.setUint32(12, ppm)
  chunk[16] = 1 // unit: metre
  dv.setUint32(17, crc32(chunk.subarray(4, 17)))
  const at = 8 + 25
  const out = new Uint8Array(png.length + chunk.length)
  out.set(png.subarray(0, at), 0)
  out.set(chunk, at)
  out.set(png.subarray(at), at + chunk.length)
  return out
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), type, quality),
  )
}

export async function canvasToPng(canvas: HTMLCanvasElement, dpi: number | null): Promise<Blob> {
  const blob = await canvasToBlob(canvas)
  if (!dpi) return blob
  const bytes = new Uint8Array(await blob.arrayBuffer())
  return new Blob([withDpi(bytes, dpi) as BlobPart], { type: 'image/png' })
}

// ---------- saving ----------

/** YYYY-MM-DD in the user's own timezone (toISOString is UTC, so it was off by a day at night in India). */
export function localDateStamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function canShareFiles(files: File[]) {
  try {
    return typeof navigator.share === 'function' && !!navigator.canShare?.({ files })
  } catch {
    return false
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled' | 'needs-tap'

/**
 * Opens the native share sheet when possible (best on phones: "Save Image" → Photos), else downloads.
 * Safari only allows share() shortly after a tap. Big exports can take longer than that, so when it
 * refuses with NotAllowedError we return 'needs-tap' and the UI shows a "tap to save" button, which
 * calls shareFiles() again with a fresh tap.
 */
export async function shareFiles(files: File[]): Promise<SaveResult> {
  try {
    await navigator.share({ files })
    return 'shared'
  } catch (e) {
    const name = (e as DOMException).name
    if (name === 'AbortError') return 'cancelled'
    if (name === 'NotAllowedError') return 'needs-tap'
    files.forEach((f) => downloadBlob(f, f.name))
    return 'downloaded'
  }
}

export async function saveOrShare(files: File[], preferShare: boolean): Promise<SaveResult> {
  if (preferShare && canShareFiles(files)) return shareFiles(files)
  files.forEach((f) => downloadBlob(f, f.name))
  return 'downloaded'
}

export const toFile = (blob: Blob, filename: string) => new File([blob], filename, { type: blob.type })

// ---------- GIF ----------

export async function makeGif(shots: Shot[], filter: FilterId, mirror: boolean, aspect: number, bg: string): Promise<Blob> {
  const W = 600
  const H = Math.round(W / Math.max(0.6, Math.min(1.6, aspect)))
  const pad = 24
  const gif = GIFEncoder()
  const frame = makeCanvas(W, H)
  const ctx = frame.getContext('2d', { willReadFrequently: true })!
  for (let i = 0; i < shots.length; i++) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    const p = renderPhoto(shots[i].canvas, W - pad * 2, H - pad * 2, filter, i * 101 + 7, mirror, shots[i].focus)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 20)
    ctx.clip()
    ctx.drawImage(p, pad, pad)
    ctx.restore()
    const { data } = ctx.getImageData(0, 0, W, H)
    const palette = quantize(data, 256)
    const index = applyPalette(data, palette)
    gif.writeFrame(index, W, H, { palette, delay: 550, repeat: 0 })
    await new Promise((r) => setTimeout(r, 0)) // keep the UI responsive
  }
  gif.finish()
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' })
}

// ---------- individual photos ----------

export async function makeFramesZip(shots: Shot[], filter: FilterId, mirror: boolean, prefix: string): Promise<Blob> {
  const files: Record<string, Uint8Array> = {}
  for (let i = 0; i < shots.length; i++) {
    const src = shots[i].canvas
    const c = renderPhoto(src, src.width, src.height, filter, i * 101 + 7, mirror)
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95)
    files[`${prefix}-photo-${i + 1}.jpg`] = new Uint8Array(await blob.arrayBuffer())
  }
  const zipped = zipSync(files, { level: 0 })
  return new Blob([zipped as BlobPart], { type: 'application/zip' })
}

export async function framesAsFiles(shots: Shot[], filter: FilterId, mirror: boolean, prefix: string): Promise<File[]> {
  const out: File[] = []
  for (let i = 0; i < shots.length; i++) {
    const src = shots[i].canvas
    const c = renderPhoto(src, src.width, src.height, filter, i * 101 + 7, mirror)
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95)
    out.push(new File([blob], `${prefix}-photo-${i + 1}.jpg`, { type: 'image/jpeg' }))
  }
  return out
}
