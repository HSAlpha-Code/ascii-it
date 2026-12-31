import './navigation.js'
import { counter } from './metrics.mjs'
counter('home')
import { convert, defaults, paint } from './engine.js'
const image = document.getElementById('photo'),
  canvas = document.getElementById('demo')
const buttons = Array.from(document.querySelectorAll('.buttons button'))
const inks = ['#4146ff', '#161724', '#873dff', '#eb476d']
function select(index) {
  const style = buttons[index].textContent
  const grid = convert(image, {
    ...defaults,
    style,
    color: inks[index],
    width: [115, 83, 60, 95][index],
  })
  paint(canvas, grid, 1600)
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}
Promise.all([image.decode(), document.fonts.load('600 16px Plex')]).then(() => {
  select(0)
  buttons.forEach((b, i) => (b.onclick = () => select(i)))
})
document.querySelector('a.local').addEventListener('click', () => {
  document.getElementById('privacy').open = true
})
