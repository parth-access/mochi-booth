// Regenerates the favicon, app icons and link preview from the live site's own artwork.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/brand.mjs [baseUrl]
import { chromium } from 'playwright'
import fs from 'node:fs'
import { mochiSvg } from '../src/lib/mochi.ts'

const base = process.argv[2] ?? 'http://localhost:4173'
const face = mochiSvg({ flavour: 'rice', hat: 'strawberry', eyes: 'dot', mouth: 'cat' })
const icon = (r) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="#cf2f49"/><g transform="translate(260 430) scale(1.75)"><g fill="#5e0a1d" opacity=".6" transform="translate(22 10)"><path d="M-98,-34 C-104,-86 -78,-146 -14,-158 C52,-168 96,-120 101,-58 C104,-16 90,4 46,6 L-62,4 C-86,0 -96,-12 -98,-34 Z"/></g>${face}</g></svg>`
fs.writeFileSync('public/favicon.svg', icon(112))

const b = await chromium.launch()
const p = await b.newPage()
for (const [file, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  await p.setViewportSize({ width: size, height: size })
  await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${icon(0)}`)
  await p.screenshot({ path: `public/${file}` })
}
await p.setViewportSize({ width: 1200, height: 630 })
await p.goto(base)
await p.addStyleTag({ content: '.room{min-height:0!important}.room-dark,.room-eyes{display:none!important}.room .btn-soft{display:none!important}.mochi{animation:none!important}.room h1{font-size:84px!important}.room>svg{transform:translateY(15%)!important}' })
await p.waitForTimeout(2600)
await p.screenshot({ path: 'public/og.png' })
await b.close()
