import './navigation.js'
import { createCropper } from './crop.js'
import {
  clamp,
  convert,
  defaults,
  styles,
  paint,
  fitText,
  richText,
  dimensions,
  background,
} from './engine.js'
import { counter } from './metrics.mjs'
import { readPhoto } from './read.js'
const activity = counter('editor')

const $ = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)]
const source = $('source'),
  art = $('art'),
  dialog = $('dialog'),
  frame = $('frame'),
  viewer = $('viewer')
const sample = new Image()
sample.src = $('thumb').src
const icon = (i) => $('icons').content.children[i].cloneNode(true)
const on = (id, f) => ($(id).onclick = f)
const set = (el, value, attr = 'pressed') => {
  if (el.getAttribute('aria-' + attr) !== String(value))
    el.setAttribute('aria-' + attr, String(value))
}
const setText = (id, str) => ($(id).textContent = str)
const ranges = [
  ['width', 'Width', 24, 280],
  ['brightness', 'Brightness', -100, 100],
  ['contrast', 'Contrast', -100, 100],
  ['ratio', 'Cell width (%)', 40, 70],
  ['sharp', 'Sharpness', 0, 100],
]
const palette = {
  Ink: '#1b1c28',
  'Electric blue': '#4146ff',
  Violet: '#9251ee',
  Rose: '#f14688',
  Tangerine: '#ff763c',
  Jade: '#16b77c',
  'Original colors': 'source',
  'Custom color': 'custom',
}
let opt = { ...defaults },
  past = [],
  future = [],
  last = opt,
  grid,
  isSample = true,
  generation = 0,
  raf,
  toastTimer
let zoom = 100,
  px = 0,
  py = 0,
  dragging
let saved,
  format = 'png',
  alpha = false,
  fitted,
  custom = '#4146ff'
function toast(str) {
  clearTimeout(toastTimer)
  document.querySelector(dialog.open ? 'dialog' : 'body').append($('toast'))
  $('toast').hidden = false
  setText('toast', str)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3700)
}
function closeMenu() {
  $('copies').hidden = true
  set($('copy'), false, 'expanded')
}
function modal(id, title) {
  closeMenu()
  for (const section of all('dialog>section')) section.hidden = section.id !== id
  setText('heading', title)
  $('toast').hidden = true
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function showOriginal(v) {
  source.hidden = !v
  art.hidden = v
  set($('original'), v)
  set($('ascii'), !v)
}
function layout() {
  if (!grid) return
  const mobile = viewer.clientWidth < 540,
    h = viewer.clientHeight,
    w = viewer.clientWidth
  const height =
    (Math.min(
      h -
        (mobile ? 106 : viewer.clientWidth < 1040 && grid.aspect <= 1 && h < w * 0.77 ? 102 : 130),
      (w - (mobile ? 32 : 82)) / grid.aspect,
    ) *
      zoom) /
    100
  const width = height * grid.aspect
  px = clamp(px, -Math.max(0, (width - w) / 2 + 20), Math.max(0, (width - w) / 2 + 20))
  py = clamp(py, -Math.max(0, (height - h) / 2 + 56), Math.max(0, (height - h) / 2 + 56))
  Object.assign(frame.style, {
    width: width + 'px',
    height: height + 'px',
    marginLeft: px + 'px',
    marginTop: py + 'px',
  })
  viewer.style.cursor = zoom > 100 ? 'grab' : 'default'
  viewer.style.touchAction = zoom > 100 ? 'none' : 'auto'
  setText('zoom', zoom + '%')
  $('minus').disabled = zoom <= 25
  $('plus').disabled = zoom >= 500
}
function magnify(z) {
  zoom = clamp(z, 25, 500)
  if (zoom <= 100) px = py = 0
  layout()
}
function expand() {
  const v = document.body.classList.toggle('expanded')
  $('expand').title = v ? 'Exit expanded view' : 'Expand preview'
  $('expand').ariaLabel = $('expand').title
  document.querySelector('header').inert = document.querySelector('aside').inert = v
  $('preview').scrollIntoView({ block: 'nearest' })
  layout()
}
on('minus', () => magnify(zoom - 25))
on('zoom', () => magnify(100))
on('plus', () => magnify(zoom + 25))
on('original', () => showOriginal(true))
on('ascii', () => showOriginal(false))
on('expand', expand)
new ResizeObserver(layout).observe(viewer)
viewer.onpointerdown = (e) => {
  if (zoom <= 100) return
  viewer.setPointerCapture(e.pointerId)
  dragging = [e.clientX - px, e.clientY - py]
}
viewer.onpointermove = (e) => {
  if (dragging) {
    px = e.clientX - dragging[0]
    py = e.clientY - dragging[1]
    layout()
  }
}
viewer.onlostpointercapture = viewer.onpointerup = () => (dragging = null)

function render() {
  cancelAnimationFrame(raf)
  grid = convert(source, opt)
  const long = Math.min(2800, Math.max(1536, grid.cols * 10, grid.rows * 18))
  paint(art, grid, long)
  const bg = background(grid)
  art.style.background =
    bg === '#ffffff' && !document.body.classList.contains('dark') ? 'transparent' : bg
  setText('dimensions', grid.cols + ' × ' + grid.rows + ' chars')
  $('dimensions').title =
    grid.cols < opt.width ? 'Limited to 640 rows for this image shape' : 'Columns × rows'
  layout()
}
const cropper = createCropper({
  $,
  modal,
  dismiss,
  apply: (crop) => {
    update({ crop })
    magnify(100)
  },
})
on('readTerms', () => modal('termsText', 'Terms and conditions'))
on('readPrivacy', () => modal('privacyText', 'Privacy notice'))
function sync() {
  cropper.sync(opt.crop || null)
  for (const [key, , min, max] of ranges) {
    $(key).value = $('num-' + key).value = opt[key]
    $(key).style.setProperty('--p', ((opt[key] - min) / (max - min)) * 100 + '%')
  }
  for (const el of all('#presets button')) set(el, el.dataset.style === opt.style && !opt.ramp)
  for (const el of all('#colors button')) {
    const value = el.dataset.value
    const active =
      value === opt.color || (value === 'custom' && !Object.values(palette).includes(opt.color))
    set(el, active)
    el.replaceChildren()
    if (active || value === 'custom') el.append(icon(active ? 5 : 6))
    if (value === 'custom') {
      el.style.setProperty('--c', active ? opt.color : 'var(--card)')
      el.style.color = active
        ? background({ ink: opt.color }) === '#ffffff'
          ? 'white'
          : 'black'
        : ''
    }
  }
  $('customColor').value = opt.color === 'source' ? custom : opt.color
  setText('ink', opt.color === 'source' ? 'Original' : opt.color)
  for (const id of ['dither', 'invert']) set($(id), opt[id], 'checked')
  $('undo').disabled = !past.length
  $('redo').disabled = !future.length
}

function commit() {
  if (JSON.stringify(last) !== JSON.stringify(opt)) {
    past.push(last)
    if (past.length > 60) past.shift()
    future = []
    last = opt
  }
}
function update(patch, done = true) {
  opt = { ...opt, ...patch }
  if (done) commit()
  sync()
  showOriginal(false)
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(render)
}
function history(from, to) {
  if (!from.length) return
  to.push(opt)
  last = opt = from.pop()
  update({})
}
on('undo', () => history(past, future))
on('redo', () => history(future, past))
on('reset', () => {
  update({ ...defaults, crop: null })
  magnify(100)
  toast('Settings reset')
})
on('invert', () => update({ invert: !opt.invert }))
on('ink', () => $('customColor').click())
$('customColor').oninput = (e) => {
  custom = e.target.value
  update({ color: custom }, false)
}
$('customColor').onchange = () => {
  commit()
  sync()
}
ranges.forEach(([key, title, min, max], i) => {
  const wrap = document.createElement('div')
  wrap.className = 'control'
  const row = document.createElement('div')
  row.className = 'row'
  const label = document.createElement('label')
  label.htmlFor = key
  label.append(icon(i), title)
  const num = document.createElement('input'),
    range = document.createElement('input')
  num.id = 'num-' + key
  num.type = 'number'
  num.ariaLabel = title + ' value'
  range.id = key
  range.type = 'range'
  range.min = num.min = min
  range.max = num.max = max
  const setter = (value, done) => update({ [key]: value }, done && i < 3)
  num.onchange = () =>
    setter(num.value === '' ? opt[key] : clamp(Math.round(+num.value), min, max), true)
  num.onkeydown = (e) => {
    if (e.key === 'Enter') num.blur()
  }
  range.oninput = () => setter(+range.value, false)
  range.onchange = () => setter(+range.value, true)
  row.append(label, num)
  wrap.append(row, range)
  $(i < 3 ? 'ranges' : 'extraRanges').append(wrap)
})
for (const [name, value] of Object.entries(palette)) {
  const b = document.createElement('button')
  b.title = name
  b.ariaLabel = name
  b.dataset.value = value
  if (value === 'source') b.className = 'rainbow'
  else if (value === 'custom') b.className = 'picker'
  else b.style.setProperty('--c', value)
  b.onclick = () => (value === 'custom' ? $('customColor').click() : update({ color: value }))
  $('colors').append(b)
}
// A shaded globe rendered with the same four engines as the main canvas.
const orb = document.createElement('canvas')
orb.width = orb.height = 200
const oc = orb.getContext('2d')
const grad = oc.createRadialGradient(56, 43, 0, 76, 71, 134)
grad.addColorStop(0, '#fdfdfd')
grad.addColorStop(0.62, '#666')
grad.addColorStop(1, 'black')
oc.fillStyle = grad
oc.beginPath()
oc.arc(100, 100, 99, 0, Math.PI * 2)
oc.fill()
for (const style of Object.keys(styles)) {
  const b = document.createElement('button'),
    c = document.createElement('canvas')
  b.dataset.style = style
  b.append(c, style)
  b.onclick = () => update({ style, ramp: '' })
  $('presets').append(b)
}
function orbs() {
  for (const b of all('#presets button')) {
    const style = b.dataset.style
    const color =
      b.ariaPressed === 'true'
        ? document.body.classList.contains('dark')
          ? '#a7abff'
          : '#4146ff'
        : document.body.classList.contains('dark')
          ? '#bcc0d9'
          : '#292b42'
    const g = convert(orb, {
      ...defaults,
      style,
      color,
      contrast: 0,
      width: { Classic: 23, Blocks: 14, Dots: 10, Binary: 16 }[style],
    })
    paint(b.firstChild, g, 210)
  }
}
new MutationObserver(orbs).observe($('presets'), {
  subtree: true,
  attributes: true,
  attributeFilter: ['aria-pressed'],
})
on('theme', () => {
  const dark = document.body.classList.toggle('dark')
  $('theme').title = $('theme').ariaLabel = dark ? 'Light mode' : 'Dark mode'
  orbs()
  render()
})
on('guide', () => modal('help', 'Quick guide'))
on('privacy', () => modal('safety', 'Private by design'))
on('close', () => dismiss())
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss()
  }
}
on('advanced', () => {
  saved = opt
  $('ramp').value = opt.ramp
  modal('extra', 'Advanced settings')
})
on('dither', () => update({ dither: !opt.dither }, false))
on('back', () => dismiss())
on('apply', () => {
  const ramp = $('ramp').value
  if (ramp && (ramp.length < 2 || /[^ -~]/.test(ramp) || new Set(ramp).size < 2)) {
    toast('Use at least two distinct printable ASCII characters.')
    return
  }
  saved = null
  update({ ramp })
  dismiss()
})
dialog.oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
function dismiss() {
  dialog.close()
  $('fullPhoto').width = 1
  if (saved) {
    const previous = saved
    saved = null
    update(previous)
  }
  fitted = null
  $('pasteArt').textContent = $('miniText').textContent = $('manualText').value = ''
  $('mini').width = 1
}
function useImage(img, name, example) {
  if (dialog.open) dismiss()
  closeMenu()
  const w = img.naturalWidth || img.width,
    h = img.naturalHeight || img.height
  cropper.load(img)
  opt = { ...opt, crop: null }
  const small = document.createElement('canvas')
  small.width = small.height = 110
  const d = Math.min(w, h)
  small.getContext('2d').drawImage(img, (w - d) / 2, (h - d) / 2, d, d, 0, 0, 110, 110)
  $('thumb').src = small.toDataURL()
  isSample = example
  $('remove').hidden = example
  setText('filename', name)
  setText('size', w + ' × ' + h + ' px')
  if (example) opt = { ...defaults }
  past = []
  future = []
  last = opt
  zoom = 100
  px = py = 0
  sync()
  showOriginal(false)
  render()
  if (!example) activity.converted()
}
async function handle(file) {
  if (!file) return
  const ticket = ++generation
  try {
    const bmp = await readPhoto(file)
    if (ticket === generation)
      useImage(bmp, file.name.replace(/[\u202A-\u202E\u2066-\u2069]/g, '') || 'image', false)
    else bmp.close()
  } catch (e) {
    if (ticket === generation) toast(e.message)
  }
}
on('remove', () => {
  generation++
  useImage(sample, 'kitten.jpg', true)
  toast('Image removed')
})
on('pick', () => $('input').click())
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' && e.target === $('copy')) {
    e.preventDefault()
    if ($('copies').hidden) $('copy').click()
    $('smart').focus()
  }
})
$('input').onchange = (e) => {
  handle(e.target.files[0])
  e.target.value = ''
}
document.addEventListener('paste', (e) => {
  if (dialog.open) return
  const f = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
  if (f) {
    e.preventDefault()
    handle(f)
  }
})
let depth = 0
document.ondragenter = (e) => {
  e.preventDefault()
  if (!dialog.open && e.dataTransfer.types.includes('Files')) {
    depth++
    $('drag').hidden = false
  }
}
document.ondragover = (e) => e.preventDefault()
document.ondragleave = () => {
  if (--depth <= 0) {
    depth = 0
    $('drag').hidden = true
  }
}
document.ondrop = (e) => {
  e.preventDefault()
  depth = 0
  $('drag').hidden = true
  if (!dialog.open) handle(e.dataTransfer.files[0])
}
if (/Mac|iPhone|iPad/.test(navigator.platform)) setText('shortcut', '⌘ V')
document.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (e.key === 'Escape') {
    if (!$('copies').hidden) {
      closeMenu()
      $('copy').focus()
    } else if (document.body.classList.contains('expanded')) expand()
  }
  if (e.target.tagName === 'INPUT') return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    $(e.shiftKey ? 'redo' : 'undo').click()
  }
})
on('copy', () => {
  if (!$('copies').hidden) {
    closeMenu()
    return
  }
  render()
  $('copies').hidden = false
  set($('copy'), true, 'expanded')
})
document.addEventListener('click', (e) => {
  if (!e.target.closest('.copywrap')) closeMenu()
})
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.copywrap')) closeMenu()
})
async function copyText(text, markup, adjusted = false) {
  const real = !isSample
  closeMenu()
  try {
    if (markup)
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([markup], { type: 'text/html' }),
        }),
      ])
    else await navigator.clipboard.writeText(text)
    if (real) activity.output(markup ? 'formatted' : adjusted ? 'fitted' : 'plain')
    dismiss()
    toast(
      markup
        ? 'Formatted text copied'
        : adjusted
          ? 'Fitted text copied'
          : 'Text copied · Paste in a monospace font',
    )
  } catch {
    modal('manual', 'Copy text')
    $('manualText').value = text
    $('manualText').focus()
    $('manualText').select()
  }
}
on('plain', () => copyText(grid.lines.join('\n')))
on('rich', () => copyText(grid.lines.join('\n'), richText(grid)))
function png(size, transparent) {
  const out = document.createElement('canvas')
  paint(out, grid, size, transparent)
  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(Error('PNG encoding failed'))), 'image/png'),
  )
}
on('image', async () => {
  const real = !isSample
  closeMenu()
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(2560, false) })])
    if (real) activity.output('image')
    toast('Image copied · Spacing preserved')
  } catch {
    openExport('png')
    toast('Clipboard unavailable. Download the PNG instead.')
  }
})
function showText(id, text, g) {
  const el = $(id),
    box = el.parentElement
  el.textContent = text
  const lineHeight = (g.cols * 0.6) / g.aspect / g.rows
  el.style.fontSize =
    Math.min(
      (box.clientWidth - 24) / (g.cols * 0.61),
      (box.clientHeight - 24) / g.rows / lineHeight,
      20,
    ) + 'px'
  el.style.lineHeight = lineHeight
}
function stats(id, a, b) {
  const left = document.createElement('span'),
    right = document.createElement('span')
  left.textContent = a
  right.textContent = b
  $(id).replaceChildren(left, right)
}
const count = (n) => n.toLocaleString('en-US')
function fit() {
  const target = $('target').value,
    max = +$('cols').value,
    limit = +$('limit').value
  const valid = $('cols').value && $('cols').validity.valid && $('limit').validity.valid
  fitted = valid ? fitText(source, opt, target, max, limit) : null
  $('fitCopy').disabled = !fitted
  if (!fitted) {
    setText('pasteArt', '')
    setText('counts', valid ? 'Too little room for this image' : 'Check the limits')
    setText(
      'advice',
      'Use 8–320 columns and at least 100 characters, or leave the character limit empty.',
    )
    return
  }
  const { g, text, raw } = fitted
  showText('pasteArt', raw, g)
  stats(
    'counts',
    g.cols + ' × ' + g.rows + ' chars',
    count(fitted.count) + (limit ? ' / ' + count(limit) : '') + ' characters',
  )
  const hint =
    target === 'chat'
      ? 'Includes a code block. Try 36 columns on narrow screens.'
      : target === 'github'
        ? 'Markdown fences are included in the count.'
        : 'Use a monospace font with wrapping turned off.'
  setText(
    'advice',
    hint +
      (target === 'chat' && opt.ramp.includes(String.fromCharCode(96))
        ? ' Backticks become apostrophes to protect the code block.'
        : '') +
      (g.style === 'Blocks' || g.style === 'Dots' ? ' This style needs Unicode support.' : ''),
  )
}
$('target').onchange = () => {
  const [cols, limit] = {
    chat: [60, 2000],
    github: [80, ''],
    terminal: [79, ''],
    custom: [grid.cols, ''],
  }[$('target').value]
  $('cols').value = cols
  $('limit').value = limit
  fit()
}
$('cols').oninput = $('limit').oninput = fit
function openFit() {
  modal('fit', 'Fit for paste')
  fit()
}
on('smart', openFit)
on('tryFit', openFit)
on('fitCopy', () => {
  if (fitted) copyText(fitted.text, null, true)
})
function showExport() {
  for (const b of all('#formats button')) set(b, b.dataset.type === format)
  const isPng = format === 'png',
    txt = format === 'txt'
  $('pngOpts').hidden = !isPng
  $('mini').hidden = txt
  $('miniText').hidden = !txt
  const size = +$('scale').value
  const text = grid.lines.join('\n')
  if (txt) showText('miniText', text, grid)
  else paint($('mini'), grid, 1050, isPng && alpha)
  stats(
    'exportInfo',
    isPng ? dimensions(grid, size).join(' × ') + ' px' : grid.cols + ' × ' + grid.rows + ' chars',
    isPng ? (alpha ? 'Transparent' : 'Solid background') : count(text.length) + ' characters',
  )
  setText(
    'exportAdvice',
    isPng
      ? 'Keeps color and spacing in any app.'
      : txt
        ? 'UTF-8 plain text. Open in a monospace font with line wrapping off.'
        : 'Selectable text with embedded styles. Open in a browser. Font rendering varies by device.',
  )
  setText('downloadLabel', 'Download ' + format.toUpperCase())
}
function openExport(type) {
  format = type
  render()
  modal('save', 'Export artwork')
  showExport()
}
on('export', () => openExport('png'))
$('download').lastElementChild.id = 'downloadLabel'
for (const b of all('#formats button'))
  b.onclick = () => {
    format = b.dataset.type
    showExport()
  }
$('scale').onchange = showExport
on('alpha', () => {
  alpha = !alpha
  set($('alpha'), alpha, 'checked')
  showExport()
})
on('download', async () => {
  const ext = format,
    real = !isSample
  try {
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;"><title>ASCII IT artwork</title><body>'
    const blob =
      ext === 'png'
        ? await png(+$('scale').value, alpha)
        : ext === 'txt'
          ? new Blob([grid.lines.join('\n')], { type: 'text/plain;charset=utf-8' })
          : new Blob([html, richText(grid), '</body></html>'], { type: 'text/html;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'ascii-it-' + grid.cols + 'x' + grid.rows + '.' + ext
    document.body.append(link)
    link.click()
    if (real) activity.output(ext)
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    dismiss()
    toast(ext.toUpperCase() + ' export ready')
  } catch {
    toast('Export failed. Try a smaller resolution.')
  }
})
window.addEventListener('resize', () => {
  if (!dialog.open) return
  if (!$('fit').hidden) fit()
  else if (!$('save').hidden) showExport()
})
Promise.all([
  sample.decode(),
  document.fonts.load('600 16px Plex'),
  document.fonts.load('500 14px Inter'),
]).then(() => {
  if (isSample) useImage(sample, 'kitten.jpg', true)
  orbs()
})
