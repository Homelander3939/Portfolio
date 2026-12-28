// Progressive enhancements. All navigation, language links and work are in the HTML.
const nav = document.querySelector('#nav')
const menu = document.querySelector('.menu')
const themeSwitch = document.querySelector('.theme-switch')
const browserThemeColor = document.querySelector('meta[name="theme-color"]')
function applyTheme(light) {
  if (light) document.documentElement.dataset.theme = 'light'
  else delete document.documentElement.dataset.theme
  themeSwitch.setAttribute('aria-checked', String(light))
  themeSwitch.title = light ? themeSwitch.dataset.dark : themeSwitch.dataset.light
  browserThemeColor.content = light ? '#fcf9f5' : '#0a0a0b'
}
if (themeSwitch) {
  applyTheme(document.documentElement.dataset.theme === 'light')
  themeSwitch.hidden = false
  themeSwitch.addEventListener('click', () => {
    const light = themeSwitch.getAttribute('aria-checked') === 'false'
    applyTheme(light)
    try { localStorage.setItem('portfolio-theme', light ? 'light' : 'dark') } catch { /* Keep the current page usable. */ }
  })
  window.addEventListener('storage', event => {
    if (event.key === 'portfolio-theme' && event.storageArea === localStorage) applyTheme(event.newValue === 'light')
  })
}
const apiEndpoint = document.querySelector('meta[name="portfolio-api"]')?.content
const siteRoot = document.querySelector('meta[name="portfolio-root"]')?.content
let report = ()=>{}
if (apiEndpoint && siteRoot && location.href.startsWith(siteRoot) &&
    navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
  report = (route,details)=>{
    try {
      const idKey = 'portfolio-visitor-v1'
      const stored = JSON.parse(localStorage.getItem(idKey)||'null')
      const current = stored?.expires>Date.now() ? stored : {
        id:crypto.randomUUID(),expires:Date.now()+90*86400000
      }
      localStorage.setItem(idKey,JSON.stringify(current))
      void fetch(new URL(route,apiEndpoint),{
        method:'POST',body:JSON.stringify({visitor:current.id,path:location.pathname,...details}),
        credentials:'omit',keepalive:true
      }).catch(()=>{})
    } catch { /* The portfolio stays usable if storage is disabled. */ }
  }
  // Apps often hide the referring site, so a utm_source tag or the platform's own link tag names it instead.
  const visitSource = ()=>{
    const params = new URLSearchParams(location.search)
    const tag = params.get('utm_source') || ''
    if (/^[a-z0-9.-]{1,60}$/i.test(tag)) return tag.toLowerCase()
    if (document.referrer) return new URL(document.referrer).hostname
    const tags = {gclid:'google.com',li_fat_id:'linkedin.com',fbclid:'facebook.com',igshid:'instagram.com',igsh:'instagram.com',twclid:'x.com',ttclid:'tiktok.com'}
    return tags[Object.keys(tags).find(key=>params.has(key))] || 'direct'
  }
  const trackVisit = ()=>report('view',{referrer:visitSource()})
  if (document.prerendering) document.addEventListener('prerenderingchange',trackVisit,{once:true})
  else trackVisit()
}
const year = document.querySelector('[data-year]')
if (year) year.textContent = String(Math.max(2026,new Date().getFullYear()))
// Count contact clicks in the dashboard and in Google Analytics, where Cloudflare Zaraz applies the visitor's cookie choice.
document.addEventListener('click', event => {
  const target = event.target.closest?.('a[href],[data-copy]')
  const href = target?.getAttribute('href') || ''
  const contact = /\/Anania-Devsurashvili-CV-[A-Z]{2}\.pdf$/.test(href) ? 'cv_download'
    : /^https:\/\/(?:www\.)?linkedin\.com\//.test(href) ? 'linkedin_click'
    : href.startsWith('mailto:') || target?.matches('[data-copy]') ? 'email_click' : ''
  if (!contact) return
  report('click',{contact})
  Promise.resolve(globalThis.zaraz?.track?.(contact)).catch(()=>{})
})
// Make directory URLs work when the site is opened directly from disk.
if (location.protocol === 'file:') {
  for (const link of document.links) {
    if (link.protocol === 'file:' && link.pathname.endsWith('/')) link.pathname += 'index.html'
  }
}
const mobile = matchMedia('(max-width: 1100px)')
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

  const entries = [...nav.querySelectorAll('a[href^="#"]')].map(link=>[link,document.querySelector(link.hash)])
  let queued = false
  function highlight() {
    const atBottom = scrollY>0 && document.documentElement.scrollHeight-scrollY-innerHeight<=2
    const active = atBottom ? entries.at(-1)
      : entries.filter(([, section]) => section.getBoundingClientRect().top <= innerHeight * 0.34).at(-1) || entries[0]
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
  for (const switcher of document.querySelectorAll('.lang a')) {
    switcher.addEventListener('click', () => {
      const current = nav.querySelector('[aria-current]').hash
      const hash = location.hash
      const onConsulting = current === '#consulting' && /^#consulting-(?:ai|management)$/.test(hash)
      switcher.hash = current === '#home' ? '' : onConsulting ? hash : current
    })
  }
}

const copy = document.querySelector('[data-copy]')
const demoControls = document.querySelector('[data-demo-controls]')
if (demoControls) {
  const buttons = [...demoControls.querySelectorAll('[data-demo-view]')]
  const panels = [...document.querySelectorAll('[data-demo-frame]')]
  function selectDemo(index) {
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
    panels.forEach((panel,i)=>{ panel.hidden = i!==index })
  }
  buttons.forEach((button,index)=>button.addEventListener('click',()=>selectDemo(index)))
  selectDemo(0)
  demoControls.hidden = false
}

if (navigator.clipboard && copy) {
  const label = copy.querySelector('span')
  const original = label.textContent
  let reset
  copy.hidden = false
  copy.addEventListener('click', async () => {
    clearTimeout(reset)
    try {
      await navigator.clipboard.writeText(copy.dataset.copy)
      label.textContent = copy.dataset.copied
    } catch {
      const range = document.createRange()
      range.selectNodeContents(document.querySelector('.email'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      label.textContent = copy.dataset.selected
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

// Leave the photo and orange disc fixed. Only the fine lines and their markers move.
const portrait = document.querySelector('.portrait')
if (portrait && portrait.animate && 'IntersectionObserver' in window) {
  const control = portrait.querySelector('.motion')
  const pauseLabel = control.getAttribute('aria-label')
  const tracks = []
  let visible = false, paused = false, hovering = false, frame = 0, speed = 1.5
  function track(selector, frames, seconds, options = {}) {
    const animation = portrait.querySelector(selector).animate(frames, {
      duration: seconds * 1000, iterations: Infinity, ...options
    })
    animation.updatePlaybackRate(speed)
    tracks.push(animation)
  }
  // Percentage translations keep each point on its ellipse at every breakpoint.
  // Sample once, then let the browser interpolate transforms without layout reads.
  function path(start, direction) {
    return Array.from({length:97}, (_, i) => {
      const angle = start + direction * Math.PI * 2 * i / 96
      return {transform:`translate(${50*Math.cos(angle)}%,${50*Math.sin(angle)}%)`}
    })
  }
  function start() {
    const swing = {direction:'alternate',easing:'ease-in-out',iterationStart:.5}
    track('.orbit-near',{transform:['rotate(-41deg)','rotate(-17deg)']},15,swing)
    track('.orbit-far',{transform:['rotate(53deg)','rotate(29deg)']},19,swing)
    track('.orbit-near i',path(7*Math.PI/6,1),36)
    track('.orbit-far i',path(-.2,-1),49)
    track('.arc',{transform:['rotate(0deg)','rotate(360deg)']},75)
    track('.ticks',{transform:['rotate(0deg)','rotate(-360deg)']},180)
  }
  function sync() {
    cancelAnimationFrame(frame)
    control.hidden = reduceMotion.matches
    if (reduceMotion.matches) {
      for (const animation of tracks.splice(0)) animation.cancel()
      speed = 1.5
      return
    }
    if (!visible || document.hidden || paused) {
      for (const animation of tracks) animation.pause()
      return
    }
    if (!tracks.length) start()
    for (const animation of tracks) if (animation.playState === 'paused') animation.play()
    // Change playback speed without restarting the orbit on pointer entry or exit.
    const target = hovering && finePointer.matches ? 7.5 : 1.5
    if (speed === target) return
    const from = speed, since = performance.now(), duration = target > from ? 420 : 760
    function ease(now) {
      const t = Math.min(1,Math.max(0,(now - since)/duration))
      speed = from + (target - from) * t*t*(3 - 2*t)
      for (const animation of tracks) animation.updatePlaybackRate(speed)
      if (t < 1) frame = requestAnimationFrame(ease)
    }
    frame = requestAnimationFrame(ease)
  }
  portrait.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') { hovering = true; sync() }
  })
  portrait.addEventListener('pointerleave', () => { hovering = false; sync() })
  control.addEventListener('click', () => {
    paused = !paused
    control.classList.toggle('paused',paused)
    control.setAttribute('aria-label',paused ? control.dataset.resume : pauseLabel)
    sync()
  })
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }).observe(portrait)
  document.addEventListener('visibilitychange',sync)
  reduceMotion.addEventListener('change',sync)
  finePointer.addEventListener('change',sync)
}

if (!reduceMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal.unobserve(entry.target)
      entry.target.classList.add('revealed')
    }
  })
  document.querySelectorAll('.section-top,.project,.position,.teaching,.profile-details,.offer-card,.service-detail>div,.formats article,.steps li,.story section,.foot-main').forEach(item=>reveal.observe(item))
}

function showDetails() {
  if (location.hash === '#impact' || location.hash === '#expertise') {
    const panel = document.querySelector(location.hash)
    if (panel) panel.open = true
  }
}
showDetails()
window.addEventListener('hashchange',showDetails)
