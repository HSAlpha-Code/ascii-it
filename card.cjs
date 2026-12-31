const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.goto(pathToFileURL(path.resolve('dist/public/index.html')).href)
    await page.waitForFunction(() => document.querySelector('.buttons button').onclick)
    await page.evaluate(async () => {
      const logo = document.querySelector('.wordmark'),
        canvas = document.querySelector('#demo'),
        scene = document.querySelector('.landscape')
      const label = document.createElement('h1')
      label.innerHTML = 'Your photos,<br><span>typed out.</span>'
      const p = document.createElement('p')
      p.textContent = 'Free image to ASCII art generator'
      document.body.replaceChildren(logo, canvas, label, p, scene)
      await document.fonts.ready
    })
    await page.addStyleTag({
      content: `
   body{position:relative;height:630px;background:white}
   .wordmark,h1,p,#demo,.landscape{position:absolute}
   .wordmark{width:262px;left:70px;top:80px}
   h1{left:65px;top:181px;font-size:94px}
   p{left:70px;top:410px;font-size:27px;font-weight:510;letter-spacing:-1px}
   .landscape{left:68px;top:510px;width:494px;height:68px;--mist:#b7bfff;--ridge:#8993fa;color:var(--mist);padding:0;background:none}
   .sprites{display:none}
   #demo{margin:0;top:44px;right:0;width:545px;height:545px}
  `,
    })
    await page.screenshot({ path: 'share.png' })
  } finally {
    await browser.close()
  }
})()
