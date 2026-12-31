import './navigation.js'
import { counter } from './metrics.mjs'
import { convert, defaults, fitText, paint, dimensions } from './engine.js'
import { readPhoto } from './read.js'

const $ = (id) => document.getElementById(id)
const tool = document.body.dataset.tool,
  activity = counter(tool)
const photo = $('photo'),
  png = tool === 'png',
  chat = tool === 'discord'
const pre = document.querySelector('pre'),
  canvas = document.querySelector('canvas')
const status = (message) => ($('status').textContent = message)
let source,
  fitted,
  grid,
  ticket = 0

function resize() {
  if (!fitted) return
  const { cols, rows } = fitted.g
  const box = $('preview')
  const px = Math.min(
    (box.clientWidth - 30) / (cols * 0.603),
    (box.clientHeight - 28) / (rows * 1.11),
  )
  pre.style.fontSize = px + 'px'
}
new ResizeObserver(resize).observe($('preview'))
function render() {
  if (!source) return
  $('manual').hidden = true
  $('manual').value = ''
  status('')
  $('reset').hidden = source === photo
  const width = Number($('width').value)
  $('columns').value = width
  if (png) {
    grid = convert(source, { ...defaults, width, color: $('ink').value })
    paint(canvas, grid, 1024, true)
    canvas.hidden = false
    pre.hidden = true
    $('size').textContent = dimensions(grid, 2560).join(' × ') + ' px · Transparent background'
  } else {
    fitted = fitText(source, { ...defaults, width }, chat ? 'chat' : tool, width, chat ? 2000 : 0)
    pre.textContent = fitted.raw
    resize()
    $('size').textContent =
      fitted.g.cols +
      ' columns · ' +
      fitted.count.toLocaleString('en-US') +
      (chat ? ' / 2,000 characters' : ' characters') +
      (fitted.g.cols < width ? ' · Auto-fit' : '')
  }
  $('action').disabled = false
  if (source !== photo) activity.converted()
}
function use(image) {
  source?.close?.()
  source = image
  render()
}
async function select(file) {
  if (!file) return
  const current = ++ticket
  try {
    const image = await readPhoto(file)
    if (current === ticket) use(image)
    else image.close()
  } catch (error) {
    if (current === ticket) status(error.message)
  }
}
$('open').onclick = () => $('file').click()
$('file').onchange = (e) => {
  select(e.target.files[0])
  e.target.value = ''
}
document.addEventListener('dragover', (e) => e.preventDefault())
document.addEventListener('drop', (e) => {
  e.preventDefault()
  select(e.dataTransfer.files[0])
})
document.addEventListener('paste', (e) =>
  select([...e.clipboardData.files].find((f) => f.type.startsWith('image/'))),
)
$('width').oninput = render
if (png) $('ink').oninput = render
$('reset').onclick = () => {
  ++ticket
  use(photo)
}
$('action').onclick = async () => {
  const real = source !== photo
  if (png) {
    const out = document.createElement('canvas')
    paint(out, grid, 2560, true)
    status('Preparing PNG…')
    $('action').disabled = true
    out.toBlob((blob) => {
      $('action').disabled = false
      if (!blob) return status('Could not save the PNG. Try the full editor.')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'ascii-it-transparent.png'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      if (real) activity.output('png')
      status('PNG download started')
    })
  } else {
    const result = fitted
    try {
      await navigator.clipboard.writeText(result.text)
      if (real) activity.output(tool === 'terminal' ? 'plain' : 'fitted')
      status('Copied to clipboard')
    } catch {
      if (result !== fitted) return
      status('Automatic copy blocked. Copy the selected text below.')
      $('manual').hidden = false
      $('manual').value = result.text
      $('manual').select()
    }
  }
}
Promise.all([photo.decode(), document.fonts.load('600 14px Plex')]).then(() => {
  if (!source) use(photo)
  else render()
})
