import { clamp } from './engine.js'

// The history stores pixel rectangles, never extra copies of the photo.
export function createCropper({ $, modal, dismiss, apply }) {
  const preview = $('fullPhoto'),
    board = $('cropBoard'),
    box = $('selection')
  let original,
    full,
    selection,
    ratio = 0,
    drag,
    current
  const controls = [...$('aspects').querySelectorAll('button')]
  const corners = [...box.querySelectorAll('[data-corner]')]

  function load(photo) {
    original?.close?.()
    original = photo
    full = {
      x: 0,
      y: 0,
      w: photo.naturalWidth || photo.width,
      h: photo.naturalHeight || photo.height,
    }
    current = undefined
    preview.width = 1
  }
  function draw(rect, canvas) {
    const scale = Math.min(1, 2400 / Math.max(rect.w, rect.h))
    canvas.width = Math.max(1, Math.round(rect.w * scale))
    canvas.height = Math.max(1, Math.round(rect.h * scale))
    canvas
      .getContext('2d')
      .drawImage(original, rect.x, rect.y, rect.w, rect.h, 0, 0, canvas.width, canvas.height)
  }
  function sync(crop) {
    if (!original || current === crop) return
    draw(crop || full, $('source'))
    current = crop
    $('crop').classList.toggle('cropped', !!crop)
    $('size').textContent = crop
      ? crop.w + ' × ' + crop.h + ' px · Cropped'
      : full.w + ' × ' + full.h + ' px'
  }
  function display() {
    const { x, y, w, h } = selection
    Object.assign(box.style, {
      left: (x / full.w) * 100 + '%',
      top: (y / full.h) * 100 + '%',
      width: (w / full.w) * 100 + '%',
      height: (h / full.h) * 100 + '%',
    })
    for (const [side, f] of Object.entries({
      l: x / full.w,
      t: y / full.h,
      r: (x + w) / full.w,
      b: (y + h) / full.h,
    }))
      board.style.setProperty('--' + side, f * 100 + '%')
    $('cropSize').textContent = w + ' × ' + h + ' px'
    for (const btn of controls)
      btn.setAttribute('aria-pressed', String(+btn.dataset.ratio === ratio))
    const valid = w <= h * 10 && h <= w * 10
    $('applyCrop').disabled = !valid
    $('cropHint').textContent = valid
      ? 'Drag inside to move. Resize from a corner or use the arrow keys.'
      : 'Choose a wider or taller frame between 1:10 and 10:1.'
  }
  function fitBoard() {
    if (!original || $('cropPanel').hidden) return
    const scale = Math.min($('cropArea').clientWidth / full.w, $('cropArea').clientHeight / full.h)
    board.style.width = full.w * scale + 'px'
    board.style.height = full.h * scale + 'px'
  }
  new ResizeObserver(fitBoard).observe($('cropArea'))
  function preset(next) {
    ratio = next
    if (ratio) {
      const w = Math.max(1, Math.round(Math.min(full.w, full.h * ratio)))
      const h = Math.max(1, Math.round(Math.min(full.h, full.w / ratio)))
      selection = { x: Math.round((full.w - w) / 2), y: Math.round((full.h - h) / 2), w, h }
    }
    display()
  }
  controls.forEach((btn) => (btn.onclick = () => preset(+btn.dataset.ratio)))
  $('crop').onclick = () => {
    if (!original) return
    drag = null
    ratio = 0
    selection = { ...(current || full) }
    draw(full, preview)
    modal('cropPanel', 'Crop original')
    fitBoard()
    display()
  }
  $('fullFrame').onclick = () => {
    selection = { ...full }
    preset(0)
  }
  $('cancelCrop').onclick = dismiss
  $('applyCrop').onclick = () => {
    const reset = selection.w === full.w && selection.h === full.h
    dismiss()
    apply(reset ? null : { ...selection })
  }

  function transform(start, corner, dx, dy) {
    if (!corner) {
      selection = {
        ...start,
        x: clamp(Math.round(start.x + dx), 0, full.w - start.w),
        y: clamp(Math.round(start.y + dy), 0, full.h - start.h),
      }
    } else {
      const east = corner.endsWith('e'),
        south = corner.startsWith('s')
      const anchorX = east ? start.x : start.x + start.w,
        anchorY = south ? start.y : start.y + start.h
      const maxW = east ? full.w - anchorX : anchorX,
        maxH = south ? full.h - anchorY : anchorY
      const min = Math.max(1, Math.round(Math.min(full.w, full.h) * 0.08))
      let w = clamp(start.w + (east ? dx : -dx), Math.min(maxW, min), maxW)
      let h = clamp(start.h + (south ? dy : -dy), Math.min(maxH, min), maxH)
      if (ratio) {
        const cap = Math.min(maxW, maxH * ratio)
        w = clamp(
          Math.abs(dx) >= Math.abs(dy) ? w : h * ratio,
          Math.min(cap, Math.max(min, min * ratio)),
          cap,
        )
        h = w / ratio
      }
      w = Math.max(1, Math.round(w))
      h = Math.max(1, Math.round(h))
      selection = { x: east ? anchorX : anchorX - w, y: south ? anchorY : anchorY - h, w, h }
    }
    display()
  }
  box.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    const bounds = board.getBoundingClientRect()
    drag = {
      id: e.pointerId,
      rect: selection,
      corner: e.target.dataset.corner,
      x: e.clientX,
      y: e.clientY,
      sx: full.w / bounds.width,
      sy: full.h / bounds.height,
    }
    box.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  box.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    transform(
      drag.rect,
      drag.corner,
      (e.clientX - drag.x) * drag.sx,
      (e.clientY - drag.y) * drag.sy,
    )
  }
  box.onlostpointercapture = box.onpointerup = () => {
    drag = null
  }
  const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
  for (const el of [box, ...corners])
    el.addEventListener('keydown', (e) => {
      if (!keys[e.key] || e.target !== el) return
      e.preventDefault()
      const [x, y] = keys[e.key],
        step = e.shiftKey ? 10 : 1
      transform(selection, el.dataset.corner, x * step, y * step)
    })
  return { load, sync }
}
