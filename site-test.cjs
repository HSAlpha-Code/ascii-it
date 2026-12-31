const { homepage } = require('./build.cjs')
const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict')
const { pathToFileURL } = require('url'),
  path = require('path')
const config = { publisher: 'ca-pub-0000000000000000', slot: '0000000000', enabled: true }
assert.throws(() => homepage({ ...config, slot: '' }))
assert.throws(() => homepage({ ...config, publisher: 'abc' }))
const enabled = homepage(config),
  disabled = homepage({ publisher: '', slot: '', enabled: false })
assert(!disabled.includes('googlesyndication') && !disabled.includes('<ins class="adsbygoogle"'))
const editor = fs.readFileSync('dist/public/editor.html', 'utf8')
assert(!editor.includes('adsbygoogle') && !editor.includes('googlesyndication'))
assert.equal(editor, fs.readFileSync('dist/ASCII-IT.html', 'utf8'))
assert(
  !/\bPRO\b|checkout|one payment|\$9/i.test(
    (disabled + editor).replace(/[a-zA-Z0-9+/]{120,}/g, ''),
  ),
)
const exe = process.env.CHROMIUM_PATH || ''
;(async () => {
  const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {})
  try {
    const page = await browser.newPage()
    const requests = [],
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (route) => {
      const url = route.request().url()
      if (url.startsWith('https://pagead2.googlesyndication.com/')) {
        requests.push(url)
        return route.fulfill({
          contentType: 'text/javascript',
          body: '// Local mock. No live ad request.',
        })
      }
      if (url.startsWith('http')) return route.abort()
      return route.continue()
    })
    const { pages, origin } = require('./seo.cjs')
    const xml = fs.readFileSync('dist/public/sitemap.xml', 'utf8')
    for (const key of Object.keys(pages)) {
      const url = origin + '/' + key
      assert(xml.includes('<loc>' + url + '</loc>'))
      await page.goto(pathToFileURL(path.resolve('dist/public/' + (key || 'index') + '.html')).href)
      assert.equal(await page.locator('[rel=canonical]').getAttribute('href'), url)
      assert.equal(
        JSON.parse(await page.locator('[type="application/ld+json"]').textContent()).url,
        url,
      )
      assert.equal(
        await page.locator('[property="og:image"]').getAttribute('content'),
        origin + '/share.png',
      )
      assert.equal(await page.locator('meta[name="description"]').count(), 1)
    }
    await page.goto('about:blank')
    await page.setContent(enabled)
    await page.waitForFunction(() => document.querySelector('button[aria-pressed]')?.onclick)
    assert.equal(requests.length, 1)
    assert.equal(await page.locator('.adsbygoogle').count(), 1)
    assert.equal(await page.evaluate(() => window.adsbygoogle.length), 1)
    for (const width of [320, 390, 690, 820, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      const box = await page.locator('.adsbygoogle').boundingBox(),
        cta = await page.locator('.cta').boundingBox()
      assert(box.height === (width <= 510 ? 50 : width <= 740 ? 60 : 90))
      assert(box.width <= width && box.y > cta.y + cta.height + 160)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
    const local = pathToFileURL(path.resolve('dist/public/index.html')).href
    await page.setContent(disabled)
    await page.goto(local)
    await page.waitForFunction(() => document.querySelector('button[aria-pressed]')?.onclick)
    for (const v of ['Dots', 'Blocks', 'Binary', 'Classic']) {
      await page.getByRole('button', { name: v }).click()
      assert.equal(await page.locator('button[aria-pressed=true]').innerText(), v)
    }
    assert.equal(await page.locator('.wordmark').getAttribute('aria-label'), 'ASCII IT')
    await page.locator('.landscape').click()
    assert(await page.locator('.landscape.leap').isVisible())
    await page.locator('a.local').click()
    assert(await page.locator('details#privacy').evaluate((el) => el.open))
    await page.locator('nav a[href="#tutorial"]').click()
    assert(page.url().endsWith('#tutorial'))
    await page.locator('.cta').click()
    await page.waitForFunction(() => document.getElementById('dimensions')?.textContent)
    assert(page.url().endsWith('/editor.html'))
    assert.deepEqual(errors, [])
    console.log('Home demo, CTA, isolated editor and one mocked banner across five widths OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
