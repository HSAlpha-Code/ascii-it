export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
export const styles = {
  Classic: ' .:;-+*xoOX%#MW@',
  Blocks: ' ░▒▓█',
  Dots: ' ⠂⠒⠖⠶⠷⣿',
  Binary: ' 01',
}
export const defaults = {
  style: 'Classic',
  width: 128,
  contrast: 16,
  brightness: 0,
  color: '#4146ff',
  invert: false,
  ramp: '',
  dither: false,
  ratio: 54,
  sharp: 35,
}
const raster = document.createElement('canvas'),
  ctx = raster.getContext('2d', { willReadFrequently: true })
export function gridSize(source, opt, width = opt.width) {
  const aspect = source.width / source.height
  const ratio = opt.ratio / 100
  const cols = Math.min(width, Math.floor((640 * aspect) / ratio))
  return { cols, rows: Math.max(1, Math.round((cols * ratio) / aspect)), aspect }
}
// Ordered thresholds keep marks stable when settings change.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export function convert(source, opt, width = opt.width) {
  const { cols, rows, aspect } = gridSize(source, opt, width)
  const ramp = opt.ramp || styles[opt.style],
    n = ramp.length - 1
  const dots = !opt.ramp && opt.style === 'Dots',
    binary = !opt.ramp && opt.style === 'Binary'
  const sx = dots ? 2 : 1,
    sy = dots ? 4 : 1
  const w = cols * sx,
    h = rows * sy
  raster.width = w
  raster.height = h
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const light = new Float32Array(w * h)
  for (let i = 0; i < light.length; i++) {
    const p = i * 4
    light[i] = (0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2]) / 255
  }
  const contrast = Math.pow(2, opt.contrast / 88),
    brighten = opt.brightness / 125
  const tint = opt.color === 'source',
    colors = tint ? [] : null,
    lines = [],
    tones = new Float32Array(cols * rows)
  const sharp = opt.sharp / 100
  const masks = [1, 8, 2, 16, 4, 32, 64, 128]
  for (let y = 0; y < rows; y++) {
    let line = ''
    for (let x = 0; x < cols; x++) {
      let t = 0,
        r = 0,
        g = 0,
        b = 0,
        bits = 0,
        opaque = false
      for (let k = 0; k < sx * sy; k++) {
        const u = x * sx + (k % sx),
          v = y * sy + Math.floor(k / sx),
          i = v * w + u,
          p = i * 4
        const l = light[i],
          neighbors =
            ((u ? light[i - 1] : l) +
              (u < w - 1 ? light[i + 1] : l) +
              (v ? light[i - w] : l) +
              (v < h - 1 ? light[i + w] : l)) /
            4
        const ink = (0.5 - l + sharp * (neighbors - l) * 2.2) * contrast + 0.5 - brighten
        const amount = (clamp(opt.invert ? 1 - ink : ink) * pixels[p + 3]) / 255
        t += amount
        opaque = opaque || pixels[p + 3] > 0
        if (tint) {
          r += pixels[p]
          g += pixels[p + 1]
          b += pixels[p + 2]
        }
        if (
          dots &&
          amount > 0 &&
          amount >
            (bayer[(v % 4) * 4 + (u % 4)] + 0.5) / 16 +
              (opt.dither ? (((x * 7 + y * 3) % 5) - 2) * 0.075 : 0)
        )
          bits |= masks[k]
      }
      const count = sx * sy
      t /= count
      const d = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16
      const noise = opt.dither ? d - 0.5 : 0
      const idx = clamp(Math.round(t * n + noise), 0, n)
      let char = ramp[idx]
      if (dots) char = bits ? String.fromCharCode(0x2800 + bits) : ' '
      if (binary)
        char =
          t < 0.05 || t < d * (opt.dither ? 1 : 0.78)
            ? ' '
            : (x * 113 + y * 31 + x * y * 17) % 23 < 11
              ? '0'
              : '1'
      if (!opaque) char = ' '
      if (tint) colors.push('rgb(' + [r, g, b].map((c) => Math.round(c / count)).join(',') + ')')
      line += char
      tones[y * cols + x] = t
    }
    lines.push(line)
  }
  return {
    cols,
    rows,
    aspect,
    lines,
    tones,
    colors,
    ink: opt.color,
    invert: opt.invert,
    style: opt.ramp ? 'Custom' : opt.style,
  }
}
export function dimensions(grid, long) {
  const a = grid.aspect
  return [Math.round(Math.min(long, long * a)), Math.round(Math.min(long, long / a))]
}
export function background(grid) {
  if (grid.colors) return grid.invert ? '#141521' : '#ffffff'
  const c = [1, 3, 5].map((i) => parseInt(grid.ink.slice(i, i + 2), 16))
  return 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2] > 174 ? '#141521' : '#ffffff'
}
// Rasterize each distinct glyph once per font and ink, including its shadow weight.
// Cached tiles contain isolated letters only. Photo pixels never enter the cache.
const atlas = document.createElement('canvas')
const unit = 40,
  high = 76,
  stride = 44,
  row = 80
atlas.width = stride * 16
atlas.height = row * 16
const pen = atlas.getContext('2d')
const cache = new Map()
let cacheKey = ''
function tile(ch, t, style, ink) {
  const key = style + ink
  if (cacheKey !== key) {
    cache.clear()
    cacheKey = key
    pen.clearRect(0, 0, atlas.width, atlas.height)
    pen.strokeStyle = pen.fillStyle = ink
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.lineJoin = 'round'
    pen.font = '600 66px Plex, monospace'
  }
  const weight = style === 'Classic' ? Math.round(t * 32) : 0
  const id = ch + weight
  if (cache.has(id)) return cache.get(id)
  const i = cache.size,
    u = (i % 16) * stride + 2,
    v = Math.floor(i / 16) * row + 2
  if (style === 'Dots') {
    const mask = ch.charCodeAt(0) - 0x2800
    const bits = [1, 8, 2, 16, 4, 32, 64, 128]
    pen.beginPath()
    for (let j = 0; j < 8; j++)
      if (mask & bits[j]) {
        const x = u + ((j % 2) + 0.5) * 20,
          y = v + (Math.floor(j / 2) + 0.5) * 19
        pen.moveTo(x, y)
        pen.arc(x, y, 8.2, 0, 2 * Math.PI)
      }
    pen.fill()
  } else {
    pen.save()
    pen.translate(u + unit / 2, v + high * 0.535)
    pen.scale(1, (high * 1.22) / 66)
    if (weight > 14) {
      pen.lineWidth = 66 * (weight / 32 - 0.45) * 0.145
      pen.strokeText(ch, 0, 0)
    }
    pen.fillText(ch, 0, 0)
    pen.restore()
  }
  const coords = [u, v]
  cache.set(id, coords)
  return coords
}
export function paint(canvas, grid, long, transparent = true) {
  const [w, h] = dimensions(grid, long)
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d'),
    dx = w / grid.cols,
    dy = h / grid.rows
  const ink = grid.colors ? '#000' : grid.ink
  c.fillStyle = ink
  const blocks = grid.style === 'Blocks'
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const ch = grid.lines[y][x]
      if (ch === ' ') continue
      const i = y * grid.cols + x,
        t = grid.tones[i]
      if (blocks) {
        c.globalAlpha = styles.Blocks.indexOf(ch) / 4
        c.fillRect(x * dx, y * dy, dx * 0.96, dy * 0.97)
      } else {
        const [u, v] = tile(ch, t, grid.style, ink)
        c.globalAlpha =
          grid.style === 'Classic' || grid.style === 'Binary' ? clamp(0.28 + t * 0.8) : 1
        c.drawImage(atlas, u, v, unit, high, x * dx, y * dy, dx, dy)
      }
    }
  }
  c.globalAlpha = 1
  if (grid.colors) {
    raster.width = grid.cols
    raster.height = grid.rows
    for (let y = 0; y < grid.rows; y++)
      for (let x = 0; x < grid.cols; x++) {
        ctx.fillStyle = grid.colors[y * grid.cols + x]
        ctx.fillRect(x, y, 1, 1)
      }
    c.globalCompositeOperation = 'source-in'
    c.imageSmoothingEnabled = false
    c.drawImage(raster, 0, 0, w, h)
  }
  if (!transparent) {
    c.globalCompositeOperation = 'destination-over'
    c.fillStyle = background(grid)
    c.fillRect(0, 0, w, h)
  }
  c.globalCompositeOperation = 'source-over'
}
export function fitText(source, opt, target, max, limit) {
  const fenced = target === 'chat' || target === 'github'
  // Some chat clients only understand three backticks. Avoid closing the fence with user glyphs.
  const config =
    target === 'chat' ? { ...opt, ramp: opt.ramp.replaceAll(String.fromCharCode(96), "'") } : opt
  for (let width = Math.min(max, opt.width); width >= 8; width--) {
    const { cols, rows } = gridSize(source, config, width)
    if (limit && rows * (cols + 1) - 1 + (fenced ? 8 : 0) > limit) continue
    const g = convert(source, config, width),
      raw = g.lines.join('\n')
    const length =
      target === 'github'
        ? (raw.match(/\x60+/g) || []).reduce((m, s) => Math.max(m, s.length + 1), 3)
        : 3
    const fence = String.fromCharCode(96).repeat(length)
    const text = fenced ? fence + '\n' + raw + '\n' + fence : raw
    const count = text.length + (/Win/.test(navigator.platform) ? rows - 1 + (fenced ? 2 : 0) : 0)
    if (!limit || count <= limit) return { g, text, raw, count }
  }
  return null
}
export const escapeHtml = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function richText(g) {
  const text = g.colors
    ? g.lines
        .map((line, y) =>
          Array.from(line, (ch, x) =>
            ch === ' '
              ? ' '
              : '<span style="color:' +
                g.colors[y * g.cols + x] +
                '">' +
                escapeHtml(ch) +
                '</span>',
          ).join(''),
        )
        .join('\n')
    : escapeHtml(g.lines.join('\n'))
  const height = ((g.cols * 0.6) / g.rows / g.aspect).toFixed(4)
  return (
    '<pre style="white-space:pre;display:inline-block;overflow-wrap:normal;word-break:normal;letter-spacing:0;font:600 12px/' +
    height +
    ' monospace;font-variant-ligatures:none;background:' +
    background(g) +
    ';color:' +
    (g.colors ? '#000' : g.ink) +
    ';padding:1em">' +
    text +
    '</pre>'
  )
}
