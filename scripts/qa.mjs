// End-to-end smoke test with a fake camera. Usage:
//   npm run build && npx vite preview --port 4173 &
//   node scripts/qa.mjs [baseUrl] [outDir] [fakeVideo.y4m]
// Produces screenshots of every screen on a phone and a laptop viewport, and checks exports.
import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const base = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'docs/screenshots'
const video = process.argv[4]
fs.mkdirSync(out, { recursive: true })

const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
if (video) args.push(`--use-file-for-fake-video-capture=${video}`)

const problems = []
const log = (...a) => console.log('•', ...a)

async function flow(browser, name, ctxOpts) {
  const ctx = await browser.newContext({ ...ctxOpts, permissions: ['camera'], acceptDownloads: true })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => problems.push(`[${name}] pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`[${name}] console: ${m.text()}`))
  await page.goto(base)
  await page.getByRole('button', { name: /start the booth/i }).waitFor()
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(out, `${name}-1-home.png`) })

  await page.getByRole('button', { name: /start the booth/i }).click()
  await page.getByRole('button', { name: 'Take photos' }).waitFor()
  await page.waitForFunction(() => document.querySelector('video')?.videoWidth > 0, null, { timeout: 15000 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(out, `${name}-2-booth.png`) })

  await page.getByRole('button', { name: 'Take photos' }).click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(out, `${name}-3-countdown.png`) })
  await page.getByRole('tab', { name: /frames/i }).waitFor({ timeout: 40000 })
  await page.waitForTimeout(1300)
  await page.screenshot({ path: path.join(out, `${name}-4-studio.png`) })

  // decorate
  await page.getByRole('tab', { name: /stickers/i }).click()
  await page.getByRole('button', { name: 'Add Bow sticker' }).click()
  await page.getByRole('button', { name: 'Add Cherries sticker' }).click()
  await page.getByRole('tab', { name: /filters/i }).click()
  await page.getByRole('button', { name: /Purikura/ }).click()
  await page.getByRole('tab', { name: /text/i }).click()
  await page.getByPlaceholder(/write something cute/).fill('besties ♡')
  await page.getByRole('tab', { name: /frames/i }).click()
  await page.getByRole('button', { name: 'Cyber Angel' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(out, `${name}-5-decorated.png`) })

  // reframe: switch to the grid (tall slots), then drag photo 1's crop window and check the preview changes
  await page.getByRole('button', { name: 'Coquette', exact: true }).click()
  await page.getByRole('button', { name: 'Grid', exact: true }).click()
  await page.getByRole('button', { name: /reframe them in photos/i }).click()
  await page.waitForTimeout(500)
  const before = await page.evaluate(() => document.querySelector('canvas')?.toDataURL())
  await page.getByRole('button', { name: 'Reframe photo 1' }).click()
  const win = page.getByRole('slider', { name: /crop position/i })
  const b = await win.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2 + 200, b.y + b.height / 2, { steps: 5 })
  await page.mouse.up()
  await page.screenshot({ path: path.join(out, `${name}-7-reframe.png`) })
  await page.getByRole('button', { name: 'done', exact: true }).click()
  await page.waitForTimeout(600)
  const after = await page.evaluate(() => document.querySelector('canvas')?.toDataURL())
  if (before === after) problems.push(`[${name}] reframe did not change the preview`)
  else log(name, 'reframe changed the crop ✓')
  await page.screenshot({ path: path.join(out, `${name}-8-reframed.png`) })
  await page.getByRole('tab', { name: /frames/i }).click()

  for (const theme of ['Disposable', 'Scrapbook', 'Cherry Picnic', 'Mochi Pop', 'Daydream', 'Starry Night', 'Clean Girl', 'Coquette']) {
    await page.getByRole('button', { name: theme, exact: true }).click()
    await page.waitForTimeout(250)
    await page.screenshot({ path: path.join(out, `${name}-theme-${theme.toLowerCase().replace(/\s+/g, '-')}.png`) })
  }

  // save sheet
  const saveBtn = page.getByRole('button', { name: /save/i }).filter({ visible: true }).first()
  await saveBtn.click()
  await page.getByRole('dialog').waitFor()
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(out, `${name}-6-save.png`) })

  if (!ctxOpts.hasTouch) {
    for (const [label, file] of [
      [/download HD/i, 'export-strip.png'],
      [/story size/i, 'export-story.png'],
      [/4×6 print/i, 'export-4x6.png'],
      [/GIF/, 'export.gif'],
    ]) {
      const dl = page.waitForEvent('download', { timeout: 20000 })
      await page.getByRole('dialog').getByRole('button', { name: label }).first().click()
      const d = await dl
      const p = path.join(out, file)
      await d.saveAs(p)
      log(name, 'downloaded', file, fs.statSync(p).size, 'bytes')
    }
  }
  await ctx.close()
}

async function deniedFlow(browser, name, ctxOpts) {
  const ctx = await browser.newContext({ ...ctxOpts })
  const page = await ctx.newPage()
  await page.goto(base)
  await page.getByRole('button', { name: /start the booth/i }).click()
  await page.getByRole('alert').waitFor({ timeout: 15000 })
  await page.screenshot({ path: path.join(out, `${name}-camera-blocked.png`) })
  await ctx.close()
}

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const laptop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }

const browser = await chromium.launch({ args })
await flow(browser, 'phone', phone)
await flow(browser, 'laptop', laptop)
await browser.close()

const blocked = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--deny-permission-prompts'] })
await deniedFlow(blocked, 'phone', phone).catch((e) => problems.push('denied flow: ' + e.message))
await blocked.close()

if (process.env.WEBKIT) {
  const wk = await webkit.launch()
  const ctx = await wk.newContext({ ...phone })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => problems.push(`[webkit] pageerror: ${e.message}`))
  await page.goto(base)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(out, `webkit-home.png`) })
  await ctx.close()
  await wk.close()
}

console.log(problems.length ? `\nPROBLEMS:\n${problems.join('\n')}` : '\nno console errors 🎉')
