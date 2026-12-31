const landscape = document.querySelector('.landscape')
let end
landscape.addEventListener('click', () => {
  clearTimeout(end)
  landscape.classList.remove('leap')
  void landscape.offsetWidth
  landscape.classList.add('leap')
  end = setTimeout(() => landscape.classList.remove('leap'), 1230)
})
