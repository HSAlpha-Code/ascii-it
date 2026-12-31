const fs = require('node:fs'),
  crypto = require('node:crypto'),
  { buildSync } = require('esbuild')
const read = (name) => fs.readFileSync(name, 'utf8')
const data = (name) => fs.readFileSync(name).toString('base64')
const icons = require('lucide')
const { origin } = require('./seo.cjs')
const guides = require('./guides.cjs')
const define = { __HOST__: JSON.stringify(new URL(origin).hostname) }
function links(current) {
  return (
    '<div class="shortcuts">' +
    guides
      .filter((g) => g !== current)
      .map(
        (g) =>
          '<a href="' + g.slug + '.html">' + icon(g.icon) + g.name + icon('ArrowUpRight') + '</a>',
      )
      .join('') +
    '</div>'
  )
}
function icon(name) {
  const svg = icons[name]
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true">' +
    svg +
    '</svg>'
  )
}
const license = ['@fontsource-variable/inter', '@fontsource/ibm-plex-mono', 'lucide']
  .map((d) => d + '\n' + read('node_modules/' + d + '/LICENSE'))
  .join('\n')
const js = buildSync({
  entryPoints: ['editor.js'],
  define,
  minify: true,
  write: false,
  bundle: true,
  target: 'es2022',
  charset: 'utf8',
}).outputFiles[0].text
const hash = crypto.createHash('sha256').update(js).digest('base64')
const fonts = [
  ['Inter', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal'],
  ['Plex', '600', '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal'],
]
  .map(
    ([name, w, f]) =>
      '@font-face{font-family:' +
      name +
      ';font-weight:' +
      w +
      ';src:url(data:font/woff2;base64,' +
      data('node_modules/' + f + '.woff2') +
      ') format("woff2")}',
  )
  .join('')
const { seo, writeFiles } = require('./seo.cjs')
const config = JSON.parse(read('ads.json'))
const logo = read('cat.svg')
const masthead = read('masthead.html')
const html = read('editor.html')
  .replace('{seo}', seo('editor'))
  .replace('{collector}', origin + '/count')
  .replace(
    '{terms}',
    () =>
      '<p>Updated December 31, 2026</p>' +
      read('terms.html').replace(
        '<a href="privacy.html">privacy notice</a>',
        'privacy notice in this editor',
      ),
  )
  .replace(
    '{privacy}',
    () =>
      '<p>Updated December 31, 2026</p>' +
      read('privacy.html').replace('{advertising}', advertisingNotice(config.enabled)),
  )
  .replaceAll(/\{icon:(\w+)\}/g, (_, k) => icon(k))
  .replace('{masthead}', () => masthead)
  .replace('{navcss}', () => read('navigation.css'))
  .replace('{favicon}', encodeURIComponent(logo))
  .replace('{hash}', hash)
  .replace('{fonts}', fonts)
  .replace('{css}', () => read('style.css') + read('crop.css'))
  .replace('{photo}', data('kitten.jpg'))
  .replace('{notices}', () => license.replaceAll('<', '&lt;'))
  .replace('{script}', () => js)
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/ASCII-IT.html', html)
const demo = buildSync({
  entryPoints: ['home.js'],
  define,
  minify: true,
  write: false,
  bundle: true,
  target: 'es2022',
  charset: 'utf8',
}).outputFiles[0].text
const demoHash = crypto.createHash('sha256').update(demo).digest('base64')
function advertisingNotice(enabled) {
  return enabled
    ? '<p>The ASCII IT homepage uses Google AdSense. Google and its partners may use cookies, IP addresses and other device identifiers for ad delivery, personalization and measurement, depending on your settings and region. The editor has no ad tags. Read <a href="https://policies.google.com/technologies/partner-sites" rel="noreferrer">how Google uses data</a> and review <a href="https://myadcenter.google.com/" rel="noreferrer">your Google ad settings</a>.</p>'
    : '<p>Advertising is currently disabled. No ad network is contacted.</p>'
}
function homepage({ publisher, slot, enabled }) {
  if (publisher && !/^ca-pub-\d{16}$/.test(publisher))
    throw Error('Expected an AdSense publisher ID starting with ca-pub- and 16 digits.')
  if (slot && !/^\d{1,20}$/.test(slot)) throw Error('Use a numeric AdSense display slot ID.')
  if (typeof enabled !== 'boolean' || (enabled && (!slot || !publisher)))
    throw Error('Check ads.json. Both IDs are needed to enable ads.')
  let template = read('home.html').replace('{seo}', seo(''))
  let ad = ''
  const notice = advertisingNotice(enabled)
  if (publisher)
    template = template.replace(
      '</head>',
      '<meta name="google-adsense-account" content="' + publisher + '"></head>',
    )
  if (enabled) {
    // Only the public information page can load Google scripts. The editor always keeps its strict CSP.
    template = template.replace(
      /<meta http-equiv="Content-Security-Policy"[^>]+>/,
      '<meta name="referrer" content="strict-origin-when-cross-origin">',
    )
    ad = `<aside class="adspace" aria-label="Advertisements">
   Advertisements
   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}" crossorigin="anonymous"></script>
   <ins class="adsbygoogle" data-ad-client="${publisher}" data-ad-slot="${slot}"></ins>
   <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
  </aside>`
  }
  return template
    .replace('{collector}', origin + '/count')
    .replace('{linksCss}', () => read('links.css'))
    .replace('{links}', () => links())
    .replaceAll(/\{icon:(\w+)\}/g, (_, k) => icon(k))
    .replace('{masthead}', () => masthead)
    .replace('{navcss}', () => read('navigation.css'))
    .replace('{favicon}', encodeURIComponent(logo))
    .replace('{hash}', demoHash)
    .replace('{fonts}', fonts)
    .replace('{photo}', data('kitten.jpg'))
    .replace('{notices}', () => license.replaceAll('<', '&lt;'))
    .replace('{script}', () => demo)
    .replace('{ad}', () => ad)
    .replace('{advertising}', () => notice)
}
const home = homepage(config)
fs.mkdirSync('dist/public', { recursive: true })
fs.writeFileSync('dist/public/index.html', home)
fs.writeFileSync('dist/public/editor.html', html)
if (config.publisher)
  fs.writeFileSync(
    'dist/public/ads.txt',
    'google.com, ' + config.publisher.slice(3) + ', DIRECT, f08c47fec0942fa0\n',
  )
else fs.rmSync('dist/public/ads.txt', { force: true })
writeFiles('dist/public')
const navScript = buildSync({
  entryPoints: ['navigation.js'],
  define,
  minify: true,
  write: false,
  bundle: true,
}).outputFiles[0].text
const navHash = crypto.createHash('sha256').update(navScript).digest('base64')
for (const [page, title] of [
  ['terms', 'Terms and conditions'],
  ['privacy', 'Privacy notice'],
]) {
  const policy = read('policy-shell.html')
    .replace('{seo}', seo(page))
    .replace('{title}', title)
    .replace('{body}', () => read(page + '.html'))
    .replace('{advertising}', advertisingNotice(config.enabled))
    .replaceAll(/\{icon:(\w+)\}/g, (_, k) => icon(k))
    .replace('{masthead}', () => masthead)
    .replace('{navcss}', () => read('navigation.css'))
    .replace('{favicon}', encodeURIComponent(logo))
    .replace('{hash}', navHash)
    .replace('{fonts}', fonts)
    .replace('{script}', () => navScript)
  fs.writeFileSync('dist/public/' + page + '.html', policy)
}
const guideJS = buildSync({
  entryPoints: ['guide.js'],
  define,
  bundle: true,
  minify: true,
  charset: 'utf8',
  write: false,
  target: 'es2022',
}).outputFiles[0].text
for (const guide of guides) {
  const params = {
    ...guide,
    iconName: guide.icon,
    seo: seo(guide.slug),
    collector: origin + '/count',
    fonts,
    css: read('guide.css'),
    linksCss: read('links.css'),
    links: links(guide),
    navcss: read('navigation.css'),
    masthead,
    favicon: encodeURIComponent(logo),
    photo: data('kitten.jpg'),
    hash: crypto.createHash('sha256').update(guideJS).digest('base64'),
    script: guideJS,
    actionIcon: icon(guide.id === 'png' ? 'Download' : 'Copy'),
    ink:
      guide.id === 'png' ? '<label>Ink<input type="color" id="ink" value="#4146ff"></label>' : '',
    steps: guide.steps.map(([a, b]) => '<li><h3>' + a + '</h3><p>' + b + '</p></li>').join(''),
  }
  const doc = read('guide.html')
    .replace(/\{(\w+)\}/g, (_, key) => params[key])
    .replaceAll(/\{icon:(\w+)\}/g, (_, name) => icon(name))
  fs.writeFileSync('dist/public/' + guide.slug + '.html', doc)
}
module.exports = { homepage }
