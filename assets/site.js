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
  let timer
  function syncClock() {
    clearInterval(timer)
    if (document.hidden) return
    updateTime()
    timer = setInterval(updateTime, 1000)
  }
  document.addEventListener('visibilitychange', syncClock)
  syncClock()
}

const filters = document.querySelector('.filters')
if (filters) {
  const items = document.querySelectorAll('[data-group]')
  filters.hidden = false
  filters.addEventListener('click', event => {
    const selected = event.target.closest('[data-filter]')
    if (!selected) return
    for (const button of filters.children) button.setAttribute('aria-pressed', String(button === selected))
    for (const item of items) {
      item.hidden = selected.dataset.filter !== 'all' && item.dataset.group !== selected.dataset.filter
      if (!item.hidden && !reduceMotion.matches) {
        item.animate([{opacity:0.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})
      }
    }
  })

  const entries = Array.from(nav.children, link => [link, document.querySelector(link.hash)])
  let queued = false
  function highlight() {
    const active = entries.filter(([, section]) => section.getBoundingClientRect().top <= innerHeight * 0.34).at(-1) || entries[0]
    if (!active[0].hasAttribute('aria-current')) {
      for (const [link] of entries) {
        if (active[0] === link) link.setAttribute('aria-current','location')
        else link.removeAttribute('aria-current')
      }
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
    const section = document.querySelector('#contact').getBoundingClientRect().top < innerHeight / 2 ? '#contact' : nav.querySelector('[aria-current]').hash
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

// Preserve native clicks, text selection and focus on every input device.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
let detachPointer
function syncPointer() {
  detachPointer?.()
  if (reduceMotion.matches || !finePointer.matches) return
  const orb = document.createElement('div')
  orb.className = 'pointer-orb'
  orb.setAttribute('aria-hidden','true')
  document.body.append(orb)
  const events = new AbortController()
  const options = { passive:true, signal:events.signal }
  let x, y, targetX, targetY, frame, lastTime
  function draw(time) {
    const alpha = 1 - Math.exp(-Math.max(0,Math.min(64,time - lastTime)) / 58)
    lastTime = time
    x += (targetX - x) * alpha
    y += (targetY - y) * alpha
    const settled = Math.abs(targetX-x) + Math.abs(targetY-y) < .35
    if (settled) { x = targetX; y = targetY }
    orb.style.transform = `translate3d(${x}px,${y}px,0)`
    frame = settled ? 0 : requestAnimationFrame(draw)
  }
  function hide() {
    cancelAnimationFrame(frame)
    frame = 0
    x = undefined
    orb.classList.remove('visible')
  }
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return hide()
    targetX = e.clientX
    targetY = e.clientY
    if (x === undefined) {
      x = targetX
      y = targetY
      orb.classList.add('visible')
    }
    if (!frame) {
      lastTime = performance.now()
      frame = requestAnimationFrame(draw)
    }
  }, options)
  document.addEventListener('pointerover',e=>{
    orb.classList.toggle('active', Boolean(e.target.closest('a,button,summary')))
  },options)
  document.documentElement.addEventListener('pointerleave',hide,options)
  document.addEventListener('visibilitychange',hide,options)
  window.addEventListener('blur',hide,options)
  window.addEventListener('keydown',hide,options)
  detachPointer = () => {
    events.abort()
    hide()
    orb.remove()
  }
}
syncPointer()
finePointer.addEventListener('change',syncPointer)
reduceMotion.addEventListener('change',syncPointer)

if (!reduceMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal.unobserve(entry.target)
      entry.target.classList.add('revealed')
    }
  })
  document.querySelectorAll('.section-top,.project,.position,.highlights,.story section,.foot-main').forEach(item=>reveal.observe(item))
}

function showDetails() {
  if (location.hash === '#impact' || location.hash === '#expertise') {
    const panel = document.querySelector(location.hash)
    if (panel) panel.open = true
  }
}
showDetails()
window.addEventListener('hashchange',showDetails)
