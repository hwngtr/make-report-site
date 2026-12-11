#!/usr/bin/env node
/* Audit a built Distill-style report site with a headless browser.
 *
 *   node site_check.mjs --root WORKSPACE --out OUTDIR [--dist dist]
 *       [--brand WORD] [--min-reports N]
 *
 * Serves WORKSPACE/dist, then checks: the index lists at least N reports
 * (default 4), the title names --brand when given,
 * every report renders KaTeX and a figure, figures respond to their controls,
 * the theme toggles, nothing overflows at 320px, and the console is clean.
 * Screenshots and site_check.json land in OUTDIR. Exit 1 on any hard failure.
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
const out = resolve(arg('out', join(root, '.site-check')))
const dist = resolve(root, arg('dist', 'dist'))

/* A student may run under a throwaway HOME, so Playwright would look for its
   browsers in an empty cache. When the real cache exists, point at it first;
   otherwise leave the default alone (run `npx playwright install chromium`). */
const browserCache = join(homedir(), '.cache', 'ms-playwright')
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browserCache)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = browserCache
}

const loadPlaywright = async () => {
  try {
    return await import('playwright')
  } catch {
    const fallback = pathToFileURL(join(homedir(), 'node_modules', 'playwright', 'index.js')).href
    const mod = await import(fallback)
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
  const notes = {}
  const fail = (name, detail) => failures.push({ name, detail })

  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const consoleErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`))

  await page.goto(`${base}/#/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)

  notes.title = await page.title()
  notes.indexText = (await page.locator('body').innerText()).slice(0, 400)
  const brand = arg('brand', '')
  notes.branding = brand
    ? new RegExp(`\\b${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(notes.title + ' ' + notes.indexText)
    : notes.title.trim().length > 0
  if (!notes.branding) fail('branding', brand ? `title or index does not name ${brand}` : 'page has no title')

  const links = await page.locator('.index-link, .index-list a[href^="#/"]').evaluateAll(
    (nodes) => [...new Set(nodes.map((node) => node.getAttribute('href')).filter(Boolean))],
  )
  notes.reportLinks = links
  const minReports = Math.max(1, Number.parseInt(arg('min-reports', '4'), 10) || 4)
  if (links.length < minReports) fail('reports', `index lists ${links.length} report links, need ${minReports}`)

  const reports = []
  for (const href of links.slice(0, 6)) {
    await page.evaluate((hash) => { location.hash = hash }, href)
    await page.waitForTimeout(600)
    const report = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body
      const text = main.innerText
      return {
        h1: main.querySelector('h1')?.innerText?.trim() || '',
        katex: main.querySelectorAll('.katex').length,
        figures: main.querySelectorAll('figure-view').length,
        canvases: main.querySelectorAll('figure-view canvas').length,
        rawDollars: (text.match(/\$/g) || []).length,
        scrollWidth: document.documentElement.scrollWidth,
      }
    })
    report.href = href
    if (!report.h1) fail('report-title', `${href} has no h1`)
    if (report.katex < 3) fail('katex', `${href} renders ${report.katex} KaTeX nodes, need 3`)
    if (report.rawDollars > 0) fail('raw-math', `${href} shows ${report.rawDollars} literal $ characters`)
    if (report.canvases < 1) fail('figure', `${href} has no figure canvas`)

    let changed = false
    /* Pick the first figure that has a control, and compare that figure's own
       canvas. A compact FormulaPlot has no controls and must not be used. */
    const figures = page.locator('figure-view')
    for (let i = 0; i < await figures.count() && !changed; i += 1) {
      const figure = figures.nth(i)
      const canvas = figure.locator('canvas')
      if (!(await canvas.count())) continue
      const next = figure.locator('button[aria-label="Next frame"]')
      const slider = figure.locator('input[type="range"]')
      if (await next.count()) {
        const before = await canvas.first().evaluate((node) => node.toDataURL())
        await next.first().click()
        await page.waitForTimeout(450)
        const after = await canvas.first().evaluate((node) => node.toDataURL())
        changed = before !== after
      } else if (await slider.count()) {
        const before = await canvas.first().evaluate((node) => node.toDataURL())
        await slider.first().evaluate((node) => {
          node.value = node.max
          node.dispatchEvent(new Event('input', { bubbles: true }))
        })
        await page.waitForTimeout(350)
        const after = await canvas.first().evaluate((node) => node.toDataURL())
        changed = before !== after
      }
    }
    report.figureChanged = changed
    if (!changed) fail('figure-response', `${href} first figure does not change on interaction`)
    await page.screenshot({ path: join(out, `report-${reports.length + 1}-dark.png`), fullPage: false })
    reports.push(report)
  }
  notes.reports = reports

  await page.evaluate(() => { location.hash = '#/' })
  await page.waitForTimeout(400)
  const themeBefore = await page.evaluate(() => document.documentElement.dataset.theme || '')
  await page.locator('.theme-toggle, button[aria-label*="theme" i]').first().click()
  await page.waitForTimeout(400)
  const themeAfter = await page.evaluate(() => document.documentElement.dataset.theme || '')
  notes.theme = { before: themeBefore, after: themeAfter }
  if (!themeAfter || themeAfter === themeBefore) fail('theme', `toggle did not change data-theme (${themeBefore})`)
  await page.screenshot({ path: join(out, 'index-light.png') })

  const desktop = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }))
  notes.desktop = desktop

  const mobile = await context.newPage()
  await mobile.setViewportSize({ width: 320, height: 800 })
  await mobile.goto(`${base}/#/`, { waitUntil: 'networkidle' })
  await mobile.waitForTimeout(600)
  const narrow = await mobile.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }))
  notes.mobile = narrow
  if (narrow.scrollWidth > narrow.viewport + 1) {
    fail('overflow-320', `page is ${narrow.scrollWidth}px wide at 320px`)
  }
  await mobile.screenshot({ path: join(out, 'index-320.png'), fullPage: false })

  notes.consoleErrors = consoleErrors
  if (consoleErrors.length) fail('console', `${consoleErrors.length} console errors: ${consoleErrors[0]}`)

  await browser.close()
  server.closeAllConnections?.()
  server.close()

  const summary = { ok: failures.length === 0, failures, notes }
  await writeFile(join(out, 'site_check.json'), JSON.stringify(summary, null, 2))
  console.log(JSON.stringify({ ok: summary.ok, failures, reports: reports.map((r) => ({
    href: r.href, h1: r.h1.slice(0, 60), katex: r.katex, figures: r.figures, changed: r.figureChanged,
  })), theme: notes.theme, mobile: narrow.scrollWidth, consoleErrors: consoleErrors.length }, null, 2))
  process.exit(failures.length ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
