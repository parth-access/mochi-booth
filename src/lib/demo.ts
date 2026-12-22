// Sample "photos" for the home screen: the mochi crowd, caught by the flash. No real people.
import { makeCanvas } from './filters'
import { POSE_COUNT, photoSvg } from './mochi'
import type { Shot } from './render'

let cached: Promise<Shot[]> | null = null

function raster(pose: number, w: number, h: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = makeCanvas(w, h)
      c.getContext('2d')!.drawImage(img, 0, 0, w, h)
      resolve(c)
    }
    img.onerror = reject
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(photoSvg(pose, w, h))
  })
}

export function demoShots(): Promise<Shot[]> {
  cached ??= Promise.all(
    Array.from({ length: 6 }, async (_, i) => {
      const pose = i % POSE_COUNT
      return { id: `demo-${i}`, canvas: await raster(pose, 760, 640), focus: { x: i > 3 ? 0.9 : 0.32, y: 1 } }
    }),
  )
  return cached
}
