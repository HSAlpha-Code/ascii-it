const field = document.querySelector('.landscape')
const cat = field.querySelector('.mascot')
const score = field.querySelector('.tally')
const announcer = document.querySelector('.chase-status')
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
let position = 50
let target
let points = 0
let moving = false
let rewardTimer

// Percent positions keep both sprites on the path through a resize or rotation.
const place = (n) => n + '%'
function spawn() {
  // Leave room at the edges for the trees and keep the star clear of the cat.
  const left = 21,
    right = 79
  const gap = Math.max(20, Math.min(27, 5600 / field.clientWidth))
  const canLeft = position - gap >= left
  const canRight = position + gap <= right
  const goLeft = canLeft && (!canRight || Math.random() < 0.5)
  const min = goLeft ? left : position + gap
  const max = goLeft ? position - gap : right
  target = min + Math.random() * (max - min)
  field.style.setProperty('--goal', place(target))
  const side = goLeft ? 'left' : 'right'
  field.dataset.side = side
  field.setAttribute(
    'aria-label',
    'Star chase. Star on the ' +
      side +
      '. Use the left and right arrow keys or press Enter to jump. Stars collected ' +
      points +
      '.',
  )
  if (points) announcer.textContent = points + ' collected. Next star on the ' + side + '.'
}

function collect() {
  points++
  score.textContent = '×' + String(points).padStart(2, '0')
  field.style.setProperty('--caught', place(position))
  field.classList.add('caught')
  field.classList.toggle('bonus', points % 5 === 0)
  clearTimeout(rewardTimer)
  rewardTimer = setTimeout(() => field.classList.remove('caught', 'bonus'), 530)
  spawn()
}

async function move(direction) {
  if (moving) return
  moving = true
  field.classList.remove('caught', 'bonus', 'missed')
  const hit = direction === Math.sign(target - position)
  const step = Math.min(7, 2600 / field.clientWidth)
  const end = hit ? target : position + step * direction
  const distance = (Math.abs(end - position) * field.clientWidth) / 100
  const duration = hit ? Math.round(Math.min(560, 245 + distance * 0.56)) : 280
  const height = Math.min(field.clientHeight * 0.29, hit ? 13 + distance * 0.024 : 7)
  cat.style.setProperty('--facing', direction)
  if (!quiet.matches && cat.animate) {
    // Compress, leap along an arc, then absorb the landing. A miss hops back.
    const frames = []
    const pose = (t, x, y, sx = 1, sy = 1) =>
      frames.push({
        offset: t,
        left: place(x),
        transform: 'translateY(' + -y + 'px) scale(' + direction * sx + ',' + sy + ')',
      })
    pose(0, position, 0)
    pose(0.12, position, 0, 1.1, 0.78)
    // Run up to distant stars with shorter bounds before the final jump.
    const bounds = hit ? Math.min(3, Math.ceil(distance / 155)) : 1
    for (let jump = 0; jump < bounds; jump++) {
      const last = jump === bounds - 1
      for (let i = 0; i <= 12; i++) {
        if (jump && !i) continue
        const k = i / 12,
          progress = (jump + k) / bounds,
          arc = 4 * k * (1 - k)
        const x = position + (end - position) * (hit ? progress : arc)
        pose(
          0.18 + 0.68 * progress,
          x,
          arc * (last ? height : height * 0.47),
          1 + 0.13 * arc,
          0.86 + 0.12 * arc,
        )
      }
    }
    pose(0.91, hit ? end : position, 0, 1.12, 0.76)
    pose(1, hit ? end : position, 0)
    field.classList.add('leap')
    try {
      await cat.animate(frames, { duration }).finished
    } catch {
      // If an animation is interrupted, still settle the move and unlock input.
    } finally {
      field.classList.remove('leap')
    }
  }
  if (hit) {
    position = end
    cat.style.left = place(position)
    collect()
  } else {
    announcer.textContent = 'Try the ' + field.dataset.side + ' side.'
    cat.style.setProperty('--facing', -direction)
    field.classList.add('missed')
    setTimeout(() => field.classList.remove('missed'), 320)
  }
  moving = false
}
field.addEventListener('click', (e) => {
  const bounds = cat.getBoundingClientRect()
  const delta = e.clientX - (bounds.left + bounds.width / 2)
  // Native button activation and taps directly on the cat follow the star.
  const direct = e.detail === 0 || Math.abs(delta) < bounds.width * 0.35
  move(direct ? Math.sign(target - position) : Math.sign(delta))
})
field.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  if (!e.repeat) move(e.key === 'ArrowLeft' ? -1 : 1)
})
spawn()
cat.style.setProperty('--facing', Math.sign(target - position))
