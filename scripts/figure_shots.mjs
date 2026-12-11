#!/usr/bin/env node
/* Capture every figure so a person (or a model that can read images) can
 * inspect the craft: one PNG per figure at 2x, plus each report at 320px.
 *
 *   node figure_shots.mjs --root WORKSPACE --out OUTDIR [--dist dist]
 *
 * Also reports figures whose canvas is wider than its plate. Exit 1 only for
 * a missing canvas or a plate overflow; the pictures are the point.
 */
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : fallback
}
const root = resolve(arg('root', '.'))
const out = resolve(arg('out', join(root, '.site-check', 'figures')))
const dist = resolve(root, arg('dist', 'dist'))
/* Same HOME logic as site_check.mjs: reuse the real browser cache when it
   exists, otherwise leave Playwright's own default in place. */
const browserCache = join(homedir(), '.cache', 'ms-playwright')
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browserCache)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = browserCache
}

const loadPlaywright = async () => {
  try {
    return await import('playwright')
  } catch {
    const mod = await import(pathToFileURL(join(homedir(), 'node_modules', 'playwright', 'index.js')).href)
    return mod.chromium ? mod : mod.default
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.wasm': 'application/wasm', '.map': 'application/json',
}

const serve = async () => {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0])
      let file = join(dist, url === '/' ? 'index.html' : url)
      try {
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
      } catch {
        file = join(dist, 'index.html')
      }
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' })
      res.end(body)
    } catch (error) {
      res.writeHead(404, { 'content-type': 'text/plain' })
      res.end(`not found: ${error.message}`)
    }
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { server, port: server.address().port }
}

const main = async () => {
  await mkdir(out, { recursive: true })
  const { chromium } = await loadPlaywright()
  const { server, port } = await serve()
  const base = `http://127.0.0.1:${port}`
  const browser = await chromium.launch({ timeout: 45000 })
  const failures = []
  const figures = []

  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  })
  const page = await desktop.newPage()
  await page.goto(`${base}/#/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)

  const links = await page.locator('.index-link, .index-list a[href^="#/"]').evaluateAll(
    (nodes) => [...new Set(nodes.map((node) => node.getAttribute('href')).filter(Boolean))],
  )

  for (let r = 0; r < links.length; r += 1) {
    await page.evaluate((hash) => { location.hash = hash }, links[r])
    await page.waitForTimeout(600)
    const count = await page.locator('figure-view').count()
    if (count === 0) failures.push({ name: 'no-figure', detail: `${links[r]} has no figure-view` })
    for (let f = 0; f < count; f += 1) {
      const figure = page.locator('figure-view').nth(f)
      await figure.scrollIntoViewIfNeeded()
      await page.waitForTimeout(350)
      const box = await figure.boundingBox()
      const overflow = await figure.evaluate((node) => {
        const canvas = node.querySelector('canvas')
        if (!canvas) return { canvas: false, overflow: 0 }
        const plate = canvas.parentElement ?? node
        return {
          canvas: true,
          overflow: Math.max(0, canvas.getBoundingClientRect().width - plate.getBoundingClientRect().width),
        }
      })
      const file = join(out, `r${r + 1}-f${f + 1}.png`)
      await figure.screenshot({ path: file })
      /* Also capture the last storyboard frame: labels that only collide once
         every step is shown never appear in the first-frame capture. */
      let lastFile = null
      const nextButton = figure.locator('button[aria-label="Next frame"]')
      if (await nextButton.count()) {
        const frameNumbers = async () => {
          const text = await figure.innerText().catch(() => '')
          const match = text.match(/(\d+)\s*\/\s*(\d+)/)
          return match ? { current: Number(match[1]), total: Number(match[2]) } : null
        }
        for (let step = 0; step < 12; step += 1) {
          const before = await frameNumbers()
          if (before && before.current >= before.total) break
          await nextButton.first().click()
          await page.waitForTimeout(350)
          const after = await frameNumbers()
          if (after && before && after.current === before.current) break
        }
        lastFile = join(out, `r${r + 1}-f${f + 1}-last.png`)
        await figure.scrollIntoViewIfNeeded()
        await page.waitForTimeout(250)
        await figure.screenshot({ path: lastFile })
      }
      const entry = { report: r + 1, figure: f + 1, href: links[r], file, lastFile, box, ...overflow }
      figures.push(entry)
      if (!overflow.canvas) failures.push({ name: 'no-canvas', detail: `${links[r]} figure ${f + 1} has no canvas` })
      if (overflow.overflow > 1) {
        failures.push({ name: 'plate-overflow', detail: `${links[r]} figure ${f + 1} canvas is ${overflow.overflow}px wider than its plate` })
      }
    }
  }

  /* A full-page 320px record of each report, with figures in layout. */
  const mobile = await browser.newContext({
    viewport: { width: 320, height: 800 },
    deviceScaleFactor: 2,
  })
  const narrow = await mobile.newPage()
  await narrow.goto(`${base}/#/`, { waitUntil: 'networkidle' })
  await narrow.waitForTimeout(600)
  for (let r = 0; r < links.length; r += 1) {
    await narrow.evaluate((hash) => { location.hash = hash }, links[r])
    await narrow.waitForTimeout(500)
    await narrow.screenshot({ path: join(out, `r${r + 1}-320.png`), fullPage: true })
  }

  await browser.close()
  server.closeAllConnections?.()
  server.close()

  const summary = { ok: failures.length === 0, failures, figures }
  await writeFile(join(out, 'figures.json'), JSON.stringify(summary, null, 2))
  console.log(JSON.stringify({
    ok: summary.ok,
    failures,
    count: figures.length,
    files: figures.map((figure) => figure.file),
  }, null, 2))
  process.exit(failures.length ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
