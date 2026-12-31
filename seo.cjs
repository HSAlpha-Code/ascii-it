const fs = require('node:fs')
const origin = 'https://ascii-it.hemantsharma-devs.workers.dev'
const pages = {
  '': [
    'ASCII IT · Free Image to ASCII Art Generator',
    'Convert a photo to ASCII art for free. Crop it, choose a style and fit your text for Discord or GitHub. Save as PNG, TXT or HTML. Your image stays on your device.',
  ],
  editor: [
    'ASCII IT · Image to ASCII Editor',
    'Crop and convert JPG, PNG and WebP images to text art in your browser. Adjust characters, color and contrast, then copy or download your ASCII art.',
  ],
  terms: [
    'Terms and Conditions · ASCII IT',
    'Read the terms for using ASCII IT online or offline, including rights to your photos, artwork and exports.',
  ],
  privacy: [
    'Privacy Notice · ASCII IT',
    'Learn how ASCII IT processes photos locally, what stays on your device and how website hosting and advertising work.',
  ],
}
const guides = require('./guides.cjs')
for (const guide of guides) pages[guide.slug] = [guide.title + ' · ASCII IT', guide.description]
function seo(key) {
  const app = key === 'editor' || guides.some((g) => g.slug === key)
  const [title, description] = pages[key],
    url = origin + '/' + key,
    image = origin + '/share.png'
  const card = 'ASCII IT pixel lettering and a kitten drawn with blue ASCII characters'
  const schema = {
    '@context': 'https://schema.org',
    '@type': app ? 'WebApplication' : 'WebPage',
    name: key === 'editor' ? 'ASCII IT' : title,
    url,
    description,
    image,
    inLanguage: 'en',
    isAccessibleForFree: true,
  }
  if (app)
    Object.assign(schema, {
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any',
      browserRequirements: 'JavaScript and Canvas',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    })
  if (!key)
    schema.mainEntity = {
      '@type': 'WebApplication',
      name: 'ASCII IT',
      url: origin + '/editor',
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
    }
  return `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#4146ff">
<meta property="og:site_name" content="ASCII IT">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${card}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${card}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>`
}
function writeFiles(dir) {
  const urls = Object.keys(pages)
    .map((key) => '  <url><loc>' + origin + '/' + key + '</loc></url>')
    .join('\n')
  fs.writeFileSync(
    dir + '/sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls +
      '\n</urlset>\n',
  )
  fs.writeFileSync(
    dir + '/robots.txt',
    'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n',
  )
  fs.copyFileSync('cat.svg', dir + '/favicon.svg')
  fs.copyFileSync('_headers', dir + '/_headers')
  if (fs.existsSync('share.png')) fs.copyFileSync('share.png', dir + '/share.png')
}
module.exports = { origin, pages, seo, writeFiles }
