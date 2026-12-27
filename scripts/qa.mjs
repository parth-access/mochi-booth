// End-to-end check with a fake camera. Usage:
//   npm run build && npx vite preview --port 4173 &
//   ONLY=phone|laptop (optional, run both at once in two shells to halve the wait)
//   node scripts/qa.mjs [baseUrl] [outDir] [fakeVideo.y4m|.mjpeg]
// Walks every screen on a phone and a laptop, saves screenshots, and checks each export.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const base = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'qa-out'
const video = process.argv[4]
fs.mkdirSync(out, { recursive: true })

const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
if (video) args.push(`--use-file-for-fake-video-capture=${video}`)

const problems = []
const log = (...a) => console.log('•', ...a)

async function flow(browser, name, ctxOpts) {
  const ctx = await browser.newContext({ ...ctxOpts, permissions: ['camera'], acceptDownloads: true })
  const page = await ctx.newPage()
  const outside = new Set()
  page.on('pageerror', (e) => problems.push(`[${name}] pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`[${name}] console: ${m.text()}`))
  page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && outside.add(r.url()))
  page.on('dialog', (d) => d.accept())
  const snap = (id, o) => page.screenshot({ path: path.join(out, `${name}-${id}.png`), ...o })
  const button = (n, o) => page.getByRole('button', { name: n, ...o })
  const noSideScroll = async (where) => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (over > 0) problems.push(`[${name}] ${where} scrolls sideways by ${over}px`)
  }
  const strip = () => page.evaluate(() => [...document.querySelectorAll('canvas[aria-label="Your strip"], canvas[aria-label^="Drawing area"]')].map((c) => c.toDataURL()).join())

  await page.goto(base)
  await button('Open the booth').first().waitFor()
  await page.waitForTimeout(950)
  await snap('1a-home-flash')
  await page.waitForTimeout(3500)
  await snap('1-home')
  await noSideScroll('home')
  await snap('1b-home-full', { fullPage: true })

  await button('Open the booth').first().click()
  await page.waitForFunction(() => document.querySelector('video')?.videoWidth > 0, null, { timeout: 15000 })
  await page.waitForTimeout(500)
  await snap('2-booth')
  await button(/Extra shots/).click()
  await button('2 extra', { exact: true }).click()
  await button('Screen light').click()
  await page.waitForTimeout(400)
  await snap('2b-booth-light')
  await button('Screen light').click()
  await button('Natural', { exact: true }).click()
  await snap('2c-booth-looks')
  await noSideScroll('booth')

  await button('Take photos').click()
  await page.waitForTimeout(1500)
  await snap('3-countdown')
  await page.waitForTimeout(9000)
  await snap('3b-midway')
  await page.getByRole('heading', { name: /Keep the best 4/ }).waitFor({ timeout: 40000 })
  await page.waitForTimeout(1200)
  for (const n of [6, 2, 4]) await button(`Photo ${n}`, { exact: true }).click()
  await snap('4-pick')
  await noSideScroll('pick')
  await button('Photo 1', { exact: true }).click()
  await button('Print these').click()

  await page.getByRole('tab', { name: 'Frame' }).waitFor()
  await page.waitForTimeout(1800)
  await snap('5-studio')
  await noSideScroll('studio')

  await page.getByRole('tab', { name: 'Stickers' }).click()
  await button('Add Ube mochi sticker').click()
  await button('Make one').click()
  await page.getByLabel('Words for your sticker').fill('mochi szn')
  await button('Add', { exact: true }).click()
  await page.waitForTimeout(200)
  await snap('5b-stickers')

  await page.getByRole('tab', { name: 'Draw' }).click()
  const before = await strip()
  const b = await page.getByLabel(/Drawing area/).boundingBox()
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.3)
  await page.mouse.down()
  for (let i = 0; i <= 24; i++) await page.mouse.move(b.x + b.width * (0.2 + i * 0.025), b.y + b.height * (0.3 + Math.sin(i / 2.5) * 0.04))
  await page.mouse.up()
  await page.waitForTimeout(500)
  const inked = await strip()
  if (before === inked) problems.push(`[${name}] drawing did not reach the strip`)
  await snap('5c-draw')
  await button('Undo').click()
  await page.waitForTimeout(400)
  if ((await strip()) !== before) problems.push(`[${name}] undo did not remove the stroke`)
  await button('Redo').click()
  await page.waitForTimeout(400)
  if ((await strip()) !== inked) problems.push(`[${name}] redo did not restore the stroke`)
  else log(name, 'draw, undo, redo')

  await page.getByRole('tab', { name: 'Look' }).click()
  await page.waitForTimeout(300)
  await button('Party flash', { exact: true }).click()
  await snap('5d-looks')
  await page.getByRole('tab', { name: 'Text' }).click()
  await page.getByLabel('Caption').fill('core memory')
  await snap('5e-text')

  // reframe: the grid crops tall, so moving the crop must change the strip
  await page.getByRole('tab', { name: 'Frame' }).click()
  await button('Grid', { exact: true }).click()
  await button(/Reframe them in Photos/).click()
  await page.waitForTimeout(500)
  await snap('5f-photos')
  const uncropped = await strip()
  await button('Reframe photo 1').click()
  await page.getByRole('slider', { name: /crop position/i }).focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight')
  await snap('5g-reframe')
  await button('Done', { exact: true }).click()
  await page.waitForTimeout(600)
  if (uncropped === (await strip())) problems.push(`[${name}] reframe did not change the strip`)
  await page.getByRole('tab', { name: 'Frame' }).click()
  await button('Classic strip', { exact: true }).click()
  await page.waitForTimeout(400)

  if (!ctxOpts.hasTouch) {
    const names = await page.locator('#tray button[aria-label*=": "]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')))
    for (const n of names) {
      await button(n, { exact: true }).click()
      await page.waitForTimeout(220)
      await page.locator('canvas[aria-label="Your strip"]').screenshot({ path: path.join(out, `frame-${n.split(':')[0].toLowerCase().replace(/\s+/g, '-')}.png`) })
    }
    await button(/^Azuki Flash/).click()
  }

  await button(ctxOpts.hasTouch ? 'Save' : 'Save it', { exact: true }).click()
  const sheet = page.getByRole('dialog')
  await sheet.waitFor()
  await page.waitForTimeout(1400)
  await snap('6-save')

  if (!ctxOpts.hasTouch) {
    for (const [label, file] of [
      [/Download the strip/, 'export-strip.png'],
      [/Moving story/, 'export-moving.webm'],
      [/Moving strip/, 'export-moving.gif'],
      [/^Story/, 'export-story.png'],
      [/Flipbook/, 'export-flipbook.gif'],
      [/4×6 print file/, 'export-4x6.png'],
      [/2×6 print file/, 'export-2x6.png'],
      [/Just the photos/, 'export-photos.zip'],
    ]) {
      const dl = page.waitForEvent('download', { timeout: 60000 })
      await sheet.getByRole('button', { name: label }).first().click()
      const d = await dl
      const p = path.join(out, file)
      await d.saveAs(p)
      log(name, d.suggestedFilename(), Math.round(fs.statSync(p).size / 1024), 'KB')
      await page.waitForTimeout(150)
    }
  }
  await sheet.getByRole('button', { name: /Keep on my shelf/ }).click()
  await sheet.getByRole('button', { name: /On your shelf/ }).waitFor({ timeout: 15000 })
  await button('Back to decorating').click()
  await button('Leave this strip').click()
  await page.getByRole('heading', { name: 'Your shelf' }).waitFor({ timeout: 8000 })
  await page.getByRole('heading', { name: 'Your shelf' }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await snap('7-shelf')
  if (outside.size) problems.push(`[${name}] requests left the site: ${[...outside].join(', ')}`)
  else log(name, 'no requests to other sites')
  await ctx.close()
}

async function deniedFlow(browser, name, ctxOpts) {
  const ctx = await browser.newContext({ ...ctxOpts })
  const page = await ctx.newPage()
  await page.goto(base)
  await page.getByRole('button', { name: 'Open the booth' }).first().click()
  await page.getByRole('alert').waitFor({ timeout: 15000 })
  await page.screenshot({ path: path.join(out, `${name}-camera-blocked.png`) })
  await ctx.close()
}

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const laptop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
const only = process.env.ONLY

const browser = await chromium.launch({ args })
if (only !== 'laptop') await flow(browser, 'phone', phone).catch((e) => problems.push(`[phone] stopped: ${e.message}`))
if (only !== 'phone') await flow(browser, 'laptop', laptop).catch((e) => problems.push(`[laptop] stopped: ${e.message}`))
await browser.close()

if (!only) {
const blocked = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--deny-permission-prompts'] })
await deniedFlow(blocked, 'phone', phone).catch((e) => problems.push('denied flow: ' + e.message))
await blocked.close()
}

console.log(problems.length ? `\nPROBLEMS:\n${problems.join('\n')}` : '\nNo problems found')
process.exitCode = problems.length ? 1 : 0
