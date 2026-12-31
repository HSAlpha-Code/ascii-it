const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { origin } = require('./seo.cjs')
const guides = require('./guides.cjs')
const sharp = require('sharp')

async function checkWorker() {
  const { default: worker } = await import('./worker.mjs')
  const db = new (require('node:sqlite').DatabaseSync)(':memory:')
  db.exec(fs.readFileSync('schema.sql', 'utf8'))
  const env = {
    COUNTS: {
      prepare: (sql) => ({ bind: (...args) => ({ run: () => db.prepare(sql).run(...args) }) }),
    },
  }
  const submit = async (extra = {}, body, method = 'POST') =>
    (
      await worker.fetch(
        new Request(origin + '/count', {
          method,
          body,
          headers: { Origin: origin, 'X-Tool': 'editor', 'X-Action': 'view', ...extra },
        }),
        env,
      )
    ).status
  assert.equal(await submit({ Origin: 'https://example.com' }), 403)
  assert.equal(await submit({}, undefined, 'GET'), 405)
  assert.equal(await submit({}, 'secret'), 400)
  assert.equal(await submit({ 'X-Action': 'other' }), 400)
  assert.equal(await submit({ 'X-Tool': 'home', 'X-Action': 'png' }), 400)
  assert.equal(await submit({ 'Sec-GPC': '1' }), 204)
  assert.equal(await submit({ DNT: '1' }), 204)
  assert.equal(await submit(), 204)
  assert.equal(await submit({}, ''), 204)
  assert.deepEqual(
    db
      .prepare('SELECT page,metric,total FROM daily_counts')
      .all()
      .map((r) => ({ ...r })),
    [{ page: 'editor', metric: 'view', total: 2 }],
  )
  db.close()
}
async function main() {
  await checkWorker()
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  )
  try {
    const p = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] })
    p.setDefaultTimeout(6500)
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 120))
    })
    await p.route(/^https?:/, (route) => {
      const r = route.request(),
        url = new URL(r.url())
      if (url.origin === origin && url.pathname === '/count') {
        requests.push(r)
        return route.fulfill({ status: 204 })
      }
      if (url.origin !== origin || !r.isNavigationRequest()) {
        errors.push('Unexpected request to ' + url.origin + url.pathname)
        return route.abort()
      }
      return route.fulfill({ path: 'dist/public/' + (url.pathname.slice(1) || 'index') + '.html' })
    })
    const file = {
      name: 'private-name.png',
      mimeType: 'image/png',
      buffer: await sharp('kitten.jpg').resize(200, 280, { fit: 'fill' }).png().toBuffer(),
    }
    async function check(tool, expected) {
      for (let n = 0; n < 25 && requests.length < expected.length; n++) await p.waitForTimeout(40)
      await p.waitForTimeout(100)
      for (const r of requests) {
        const h = r.headers()
        assert.equal(r.url(), origin + '/count')
        assert.equal(h['x-tool'], tool)
        assert(!h.cookie && !h.referer)
        assert.equal(r.method(), 'POST')
        assert.equal(r.postData(), null)
        assert(!JSON.stringify(h).includes('private-name'))
      }
      assert.deepEqual(
        requests
          .splice(0)
          .map((r) => r.headers()['x-action'])
          .sort(),
        expected.sort(),
      )
    }
    await p.goto(origin)
    assert.equal(await p.locator('.shortcuts a').count(), guides.length)
    await check('home', ['view'])
    for (const { slug, id } of guides) {
      await p.goto(origin + '/' + slug)
      await p.waitForSelector('#action:enabled')
      for (const width of [320, 390, 820, 1280]) {
        await p.setViewportSize({ width, height: 800 })
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      }
      if (id !== 'png') {
        await p.click('#action')
        await p.waitForFunction(() => document.querySelector('#status').textContent)
      }
      await check(id, ['view'])
      await p.setInputFiles('#file', file)
      await p.waitForSelector('#reset:visible')
      await p.fill('#width', id === 'png' ? '88' : '80')
      const action = id === 'png' ? 'png' : id === 'terminal' ? 'plain' : 'fitted'
      if (id === 'png') {
        const [download] = await Promise.all([
          p.waitForEvent('download', { timeout: 20000 }),
          p.click('#action'),
        ])
        const img = sharp(await download.path())
        assert.equal((await img.metadata()).height, 2560)
        assert.equal((await img.stats()).isOpaque, false)
      } else {
        await p.click('#action')
        await p.waitForFunction(() =>
          document.querySelector('#status').textContent.includes('Copied'),
        )
        const text = await p.evaluate(() => navigator.clipboard.readText())
        assert.equal(text.startsWith(String.fromCharCode(96).repeat(3)), id !== 'terminal')
        if (id === 'discord') assert(text.length <= 2000)
      }
      await check(id, ['converted', 'exported', action])
      if (id !== 'png') {
        await p.click('#action')
        await check(id, [action])
      }
      await p.click('#reset')
      if (id !== 'png') await p.click('#action')
      await check(id, [])
    }
    await p.goto(origin + '/editor')
    await p.waitForFunction(() => document.querySelector('#dimensions').textContent)
    await p.click('#copy')
    await p.click('#plain')
    await check('editor', ['view'])
    await p.setInputFiles('#input', file)
    await p.waitForFunction(
      () => document.querySelector('#filename').textContent === 'private-name.png',
    )
    await p.click('#copy')
    await p.click('#smart')
    await p.click('#fitCopy')
    await p.click('#copy')
    await p.click('#plain')
    await check('editor', ['converted', 'exported', 'fitted', 'plain'])
    await p.evaluate(() => {
      navigator.clipboard.writeText = async () => {
        throw Error('blocked')
      }
    })
    await p.click('#copy')
    await p.click('#plain')
    await p.waitForSelector('#manual:visible')
    await check('editor', [])
    for (const name of ['globalPrivacyControl', 'doNotTrack']) {
      await p.addInitScript((k) => {
        Object.defineProperty(navigator, 'globalPrivacyControl', {
          configurable: true,
          value: k === 'globalPrivacyControl',
        })
        Object.defineProperty(navigator, 'doNotTrack', {
          configurable: true,
          value: k === 'doNotTrack' ? '1' : null,
        })
      }, name)
      await p.goto(origin + '/' + guides[0].slug)
      await p.waitForSelector('#action:enabled')
      await p.setInputFiles('#file', file)
      await p.waitForSelector('#reset:visible')
      await p.click('#action')
      await check('discord', [])
    }
    assert.deepEqual(errors, [])
    console.log('Counters, input privacy, opt-outs and all four tools OK')
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
