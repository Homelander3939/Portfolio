// Progressive enhancements. All navigation, language links and work are in the HTML.
const nav = document.querySelector('#nav')
const menu = document.querySelector('.menu')
const language = document.documentElement.lang
// Make directory URLs work when the site is opened directly from disk.
if (location.protocol === 'file:') {
  for (const link of document.links) {
    if (link.protocol === 'file:' && link.pathname.endsWith('/')) link.pathname += 'index.html'
  }
}
const ka = language === 'ka'
const mobile = matchMedia('(max-width: 850px)')
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.hidden = false
menu.addEventListener('click', event => {
  const open = !nav.classList.contains('open')
  showMenu(open)
  if (open && event.detail === 0) nav.querySelector('a').focus()
})
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false)
    menu.focus()
  }
})
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) showMenu(false)
})
mobile.addEventListener('change', () => showMenu(false))
document.documentElement.classList.add('js')

const clock = document.querySelector('[data-clock]')
if (clock) {
  const localTime = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Tbilisi', hour:'2-digit', minute:'2-digit', second:'2-digit' })
  function updateTime() { clock.textContent = localTime.format(new Date()) }
  clock.hidden = false
  updateTime()
  setInterval(updateTime, 1000)
}

const filters = document.querySelector('.filters')
if (filters) {
  const items = document.querySelectorAll('[data-group]')
  filters.hidden = false
  filters.addEventListener('click', event => {
    const selected = event.target.closest('[data-filter]')
    if (!selected) return
    for (const button of filters.children) button.setAttribute('aria-pressed', String(button === selected))
    for (const item of items) item.hidden = selected.dataset.filter !== 'all' && item.dataset.group !== selected.dataset.filter
  })

  const entries = Array.from(nav.children, link => [link, document.querySelector(link.hash)])
  let queued = false
  function highlight() {
    const active = entries.filter(([, section]) => section.getBoundingClientRect().top <= innerHeight * 0.34).at(-1) || entries[0]
    for (const [link] of entries) {
      if (active[0] === link) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
    queued = false
  }
  window.addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(highlight)
    queued = true
  }, {passive:true})
  highlight()
  const switcher = document.querySelector('.lang a')
  switcher.addEventListener('click', () => {
    const section = nav.querySelector('[aria-current]').hash
    switcher.hash = section === '#home' ? '' : section
  })
}

const copy = document.querySelector('[data-copy]')
if (navigator.clipboard && copy) {
  const label = copy.querySelector('span')
  const original = label.textContent
  let reset
  copy.hidden = false
  copy.addEventListener('click', async () => {
    clearTimeout(reset)
    try {
      await navigator.clipboard.writeText(copy.dataset.copy)
      label.textContent = ka ? 'დაკოპირდა' : 'Copied'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(document.querySelector('.email'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      label.textContent = ka ? 'მონიშნულია' : 'Email selected'
    }
    reset = setTimeout(() => { label.textContent = original }, 2600)
  })
}
