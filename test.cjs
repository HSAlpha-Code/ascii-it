const { chromium } = require('playwright'),
  { pathToFileURL } = require('url'),
  fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict'),
  sharp = require('sharp')
const launchOpts = { headless: true }
const local = process.env.CHROMIUM_PATH || ''
if (fs.existsSync(local)) launchOpts.executablePath = local
;(async () => {
  const browser = await chromium.launch(launchOpts)
  try {
    const ctx = await browser.newContext({
      permissions: ['clipboard-read', 'clipboard-write'],
      acceptDownloads: true,
      viewport: { width: 1366, height: 768 },
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(4000)
    const errors = [],
      requests = []
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 130))
    })
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url())
    })
    const click = (id) => page.locator('#' + id).click(),
      text = (id) => page.locator('#' + id).innerText(),
      fill = (id, val) => page.locator('#' + id).fill(String(val)),
      shot = (name) => page.screenshot({ path: name + '.png' })
    await ctx.setOffline(true)
    await page.goto(pathToFileURL(path.resolve('dist/ASCII-IT.html')).href)
    await page.waitForFunction(() => document.querySelector('#dimensions').textContent)
    console.log(await text('dimensions'))
    const dim = await text('dimensions')
    assert((await page.title()).startsWith('ASCII IT'))
    await page.locator('.landscape').focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('.tally:not(:empty)')
    assert.equal(await page.locator('.tally').textContent(), '×01')
    await click('privacy')
    assert(await page.isVisible('#safety'))
    await page.keyboard.press('Escape')
    await click('guide')
    assert(await page.isVisible('#help'))
    await click('close')
    await click('original')
    assert(await page.isVisible('#source'))
    await click('ascii')
    await click('plus')
    assert.equal(await text('zoom'), '125%')
    await click('zoom')
    await click('expand')
    await page.keyboard.press('Escape')
    await click('copy')
    await shot('menu')
    await click('smart')
    await shot('fit')
    const read = async () =>
      (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')
    await click('fitCopy')
    await page.waitForTimeout(150)
    const chat = await read()
    assert((await page.evaluate(() => navigator.clipboard.readText())).length <= 2000)
    assert(
      chat.startsWith('\x60\x60\x60\n') && chat.endsWith('\n\x60\x60\x60') && chat.length <= 2000,
    )
    console.log('Fitted', chat.length)
    await click('copy')
    await click('smart')
    await page.selectOption('#target', 'github')
    await fill('cols', 48)
    await fill('limit', 750)
    await click('fitCopy')
    await page.waitForTimeout(120)
    const md = await read()
    assert(
      md.startsWith('\x60\x60\x60') &&
        md.length <= 750 &&
        md.split('\n').every((s) => s.length <= 48),
    )
    await click('copy')
    await click('smart')
    await page.selectOption('#target', 'terminal')
    await click('fitCopy')
    await page.waitForTimeout(120)
    assert((await read()).split('\n')[0].length === 79)
    await click('copy')
    await click('smart')
    await page.selectOption('#target', 'chat')
    await click('close')
    await click('copy')
    await click('plain')
    await page.waitForTimeout(150)
    const original = await read()
    assert(original.length > 5000)
    assert(original.split('\n').every((l) => l.length === Number(dim.split(' ')[0])))
    await click('copy')
    await click('rich')
    await page.waitForTimeout(200)
    assert(
      (await page.evaluate(async () => (await navigator.clipboard.read())[0].types)).includes(
        'text/html',
      ),
    )
    await click('copy')
    await click('image')
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Image copied'),
    )
    assert(
      (await page.evaluate(async () => (await navigator.clipboard.read())[0].types)).includes(
        'image/png',
      ),
    )
    console.log('Clipboard formats OK')
    await click('export')
    await shot('save')
    const download = async (type) => {
      await page.locator('[data-type=' + type + ']').click()
      const [dl] = await Promise.all([page.waitForEvent('download'), click('download')])
      return fs.readFileSync(await dl.path())
    }
    const output = await download('png'),
      meta = await sharp(output).metadata()
    assert(meta.width === 2560 && !meta.exif)
    await click('export')
    await click('alpha')
    await page.selectOption('#scale', '1280')
    const transparent = await download('png')
    assert((await sharp(transparent).stats()).isOpaque === false)
    await click('export')
    const txt = await download('txt')
    assert.equal(txt.toString(), original)
    await click('original')
    await click('crop')
    const grip = page.locator('[data-corner=se]')
    const bounds = await grip.boundingBox()
    await page.mouse.move(bounds.x + 16, bounds.y + 16)
    await page.mouse.down()
    await page.mouse.move(bounds.x - 34, bounds.y - 23, { steps: 4 })
    await page.mouse.up()
    assert(!(await text('cropSize')).startsWith('1254 × 1254'))
    await click('cancelCrop')
    assert(await page.isVisible('#source'))
    assert.equal(await text('dimensions'), dim)
    await click('crop')
    await page.getByRole('button', { name: '16:9' }).click()
    await page.locator('#selection').press('ArrowDown')
    await click('applyCrop')
    await page.waitForFunction(
      () => document.getElementById('dimensions').textContent === '128 × 39 chars',
    )
    await click('export')
    const cropped = await sharp(await download('png')).metadata()
    assert.equal(cropped.width, 1280)
    assert(Math.abs(cropped.height - 720) <= 1)
    await click('export')
    assert.equal((await download('txt')).toString().split('\n').length, 39)
    await click('undo')
    await page.waitForFunction((d) => document.getElementById('dimensions').textContent === d, dim)
    await click('redo')
    await page.waitForFunction(
      () => document.getElementById('dimensions').textContent === '128 × 39 chars',
    )
    await click('crop')
    await click('fullFrame')
    await click('applyCrop')
    await click('export')
    assert.equal((await download('txt')).toString(), original)
    await click('readTerms')
    assert(await page.isVisible('#termsText'))
    await click('close')
    await click('readPrivacy')
    assert(await page.isVisible('#privacyText'))
    await click('close')
    console.log('Crop, restore, dimensions, undo, offline policies OK')
    await click('advanced')
    await fill('ramp', ' <script>&')
    await click('apply')
    await click('export')
    const html = await download('html')
    assert(!html.toString().includes('<script>') && html.toString().includes('&lt;'))
    console.log('Verified PNG, transparent PNG, TXT, escaped HTML')
    await click('reset')
    await click('advanced')
    await click('dither')
    await click('back')
    await page.waitForTimeout(150)
    await click('advanced')
    assert.equal(await page.getAttribute('#dither', 'aria-checked'), 'false')
    await click('close')
    await fill('num-width', 90)
    await page.keyboard.press('Enter')
    await click('undo')
    await page.waitForTimeout(180)
    assert.equal(await text('dimensions'), dim)
    await click('redo')
    await page.waitForTimeout(180)
    assert((await text('dimensions')).startsWith('90 '))
    for (const s of ['Blocks', 'Dots', 'Binary', 'Classic']) {
      await page.locator('[data-style=' + s + ']').click()
      await click('copy')
      await click('plain')
      await page.waitForTimeout(80)
      const result = await read()
      assert({ Blocks: /█/, Dots: /[⠀-⣿]/, Binary: /[01]/, Classic: /@/ }[s].test(result))
    }
    await click('reset')
    await page.locator('.rainbow').click()
    await click('theme')
    await page.waitForTimeout(230)
    await shot('dark')
    await click('theme')
    await click('invert')
    await click('reset')
    await page.setInputFiles('#input', {
      name: 'x.png',
      mimeType: 'image/png',
      buffer: Buffer.from('<svg/>'),
    })
    await page.waitForTimeout(100)
    assert((await text('toast')).includes('valid'))
    const bomb = Buffer.alloc(32)
    bomb.write('89504e470d0a1a0a', 'hex')
    bomb.write('IHDR', 12)
    bomb.writeUInt32BE(13000, 16)
    bomb.writeUInt32BE(13000, 20)
    await page.setInputFiles('#input', { name: 'huge.png', mimeType: 'image/png', buffer: bomb })
    await page.waitForTimeout(100)
    assert((await text('toast')).includes('50 MP'))
    for (const format of ['png', 'jpeg', 'webp']) {
      const buffer = await sharp('kitten.jpg').resize(400, 260)[format]().toBuffer()
      await page.setInputFiles('#input', {
        name: 'private.' + format,
        mimeType: 'image/' + format,
        buffer,
      })
      await page.waitForFunction(
        (f) => document.getElementById('filename').textContent === f,
        'private.' + format,
      )
      assert.equal(await text('size'), '400 × 260 px')
      await click('remove')
      assert.equal(await text('filename'), 'kitten.jpg')
    }
    for (const evt of ['drop', 'paste']) {
      await page.evaluate(async (evt) => {
        const c = document.createElement('canvas')
        c.width = 64
        c.height = 96
        const file = new File([await new Promise((resolve) => c.toBlob(resolve))], evt + '.png', {
          type: 'image/png',
        })
        const dt = new DataTransfer()
        dt.items.add(file)
        document.dispatchEvent(
          evt === 'drop'
            ? new DragEvent('drop', { dataTransfer: dt })
            : new ClipboardEvent('paste', { clipboardData: dt }),
        )
      }, evt)
      await page.waitForFunction(
        (f) => document.getElementById('filename').textContent === f,
        evt + '.png',
      )
      await click('remove')
    }
    console.log('File selection, drag/drop, paste, reset, styles and history OK')
    for (const [width, height] of [
      [1600, 1000],
      [1366, 768],
      [1280, 720],
      [1024, 768],
      [912, 740],
      [820, 1180],
      [641, 832],
      [390, 844],
      [320, 690],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(120)
      const state = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
        document.getElementById('export').getBoundingClientRect().bottom,
      ])
      console.log(width, height, ...state)
      assert(state[0] <= width && state[2] <= height)
      if (width === 390) {
        await click('copy')
        await click('smart')
        await shot('mfit')
        await click('close')
      }
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(550)
    await page.screenshot({ path: 'final.png' })
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await click('copy')
    await click('plain')
    assert(await page.isVisible('#manualText'))
    await click('close')
    await click('copy')
    await click('image')
    assert(await page.isVisible('#save'))
    console.log('No page errors or network requests. Clipboard fallback OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
