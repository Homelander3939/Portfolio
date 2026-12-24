const dashboard = document.querySelector('#workspace')
const signIn = document.querySelector('#sign-in')
const signOut = document.querySelector('#logout')
const adminStatus = document.querySelector('#dashboard-status')
const loginStatus = document.querySelector('#login-notice')
const range = document.querySelector('#date-range')
if (window.top!==window.self) throw Error('Open Portfolio admin in its own tab.')
signIn.hidden = false
const apiRoot = new URL(portfolioAdmin.api)
document.querySelector('#api-address').textContent = apiRoot.href
let session
let active = 'overview'

const el = (tag,value,className)=>{
  const element = document.createElement(tag)
  if (value!==undefined) element.textContent = value
  if (className) element.className = className
  return element
}
function clearToken() {
  document.querySelector('#token-output').value = ''
  document.querySelector('#issued-key').hidden = true
}
function reset() {
  session = undefined
  clearCopy(); clearArticles(); clearReports()
  clearToken()

  for (const id of ['traffic-result','keys','copy-fields']) document.getElementById(id).replaceChildren()
  signIn.hidden = false
  signOut.hidden = true
  dashboard.hidden = true
}
async function request(path,data,method=data?'POST':'GET') {
  const headers = {}
  const currentSession=session
  if (session) headers.Authorization = 'Bearer '+session
  const binary = data instanceof Blob
  if (data) headers['Content-Type'] = binary?data.type:'application/json'
  const response = await fetch(new URL(path,apiRoot),{method,headers,credentials:'omit',
    body:binary?data:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(120000)})
  if (currentSession && session!==currentSession) throw Error('Session ended.')
  if (response.status===204) return
  if (response.ok && /^(image|video)\//.test(response.headers.get('content-type')||'')) return response.blob()
  const result = await response.json().catch(()=>null)
  if (response.status===401 && path!=='login') {
    reset()
    loginStatus.textContent = 'Session expired. Sign in again.'
  }
  if (!response.ok) throw Error(result?.error||'Request failed (HTTP '+response.status+').')
  return result
}
globalThis.portfolioRequest = request

async function submit(event,action,status=adminStatus) {
  event.preventDefault()
  const button = event.submitter || event.currentTarget.querySelector('button')
  button.disabled = true
  status.textContent = 'Working…'
  try {
    const message = await action(new FormData(event.currentTarget))
    status.textContent = message||''
  } catch(error) { status.textContent = error.message }
  finally { button.disabled = false }
}

document.querySelector('#login').onsubmit = event=>submit(event,async values=>{
  const result = await request('login',Object.fromEntries(values))
  session = result.token
  event.target.reset()
  dashboard.hidden = false
  signOut.hidden = false
  signIn.hidden = true
  await showSection('overview').catch(error=>{adminStatus.textContent=error.message})
},loginStatus)
signOut.onclick = async()=>{
  if (hasChanges() && !confirm('Discard unsaved changes and sign out?')) return
  try { await request('logout',{}) } finally { reset(); loginStatus.textContent='Signed out.' }
}

const day = date=>date.toISOString().slice(0,10)
async function renderKeys() {
  const rows = await request('keys')
  const host = document.querySelector('#keys')
  if (!rows.length) return host.replaceChildren(el('p','No active API keys.'))
  const list = el('ul',undefined,'key-list')
  for (const row of rows) {
    const item = el('li')
    const details = el('div')
    details.append(el('strong',row.label),el('p',row.scope+' · Expires '+day(new Date(row.expires*1000))))
    const revoke = el('button','Revoke')
    revoke.onclick = async()=>{
      if (!confirm('Revoke the key for '+row.label+'?')) return
      try { await request('keys?id='+row.id,undefined,'DELETE'); clearToken(); await renderKeys() }
      catch(error) { adminStatus.textContent=error.message }
    }
    item.append(details,revoke)
    list.append(item)
  }
  host.replaceChildren(list)
}
document.querySelector('#new-key').onsubmit = event=>submit(event,async values=>{
  const result = await request('keys',{label:values.get('label'),scope:values.get('scope'),days:Number(values.get('days'))})
  document.querySelector('#token-output').value = result.token
  document.querySelector('#issued-key').hidden = false
  await renderKeys()
  return 'Token created. Save it in the agent’s secret settings now.'
})
document.querySelector('#copy-token').onclick = async()=>{
  try {
    await navigator.clipboard.writeText(document.querySelector('#token-output').value)
    adminStatus.textContent = 'API token copied.'
  } catch { document.querySelector('#token-output').select() }
}


const $ = selector=>document.querySelector(selector)
const icons = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  chart:'M3 3v18h18 M7 16v-4m6 4V5m6 11V9',
  book:'M4 4a2 2 0 012-2h14v20H6a2 2 0 01-2-2z M4 18h16 M8 7h8 M8 11h5',
  write:'M14 5l5 5M4 16L17 3a2 2 0 013 0l1 1a2 2 0 010 3L8 20l-5 1z',
  layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  key:'M14 14a6 6 0 116-10 6 6 0 01-6 10zM12 12l-9 9v-4l6-6M17 7h.1',
  logout:'M9 3H3v18h6M8 12h13m-5-5 5 5-5 5',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12z M15 12a3 3 0 11-6 0 3 3 0 016 0',
  visitors:'M14 8a4 4 0 11-8 0 4 4 0 018 0 M2 21a8 7 0 0116 0M17 5q6 4 0 7m2 3q3 2 3 6',
  plus:'M12 5v14M5 12h14', arrow:'M4 12h16m-7-7 7 7-7 7',
  download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  save:'M3 3h14l4 4v14H3z M7 3v6h9V3 M7 21v-8h10v8',
  refresh:'M20 7a9 9 0 10.5 9M20 2v6h-6'
}
function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path = document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',icons[key])
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  svg.classList.add('icon')
  svg.append(path)
  return svg
}
for (const btn of document.querySelectorAll('[data-icon]')) btn.prepend(icon(btn.dataset.icon))
function action(text,onClick,style) {
  const button=el('button',text,style)
  button.type='button'
  button.onclick=onClick
  return button
}
const number = value=>Number(value).toLocaleString('en')
function pressed(button,value) { button.setAttribute('aria-pressed',String(value)) }
function fail(error) { adminStatus.textContent=error.message }
function hasChanges() { return writing || copyEdits.size>0 }
addEventListener('beforeunload',event=>{
  if (hasChanges()) { event.preventDefault(); event.returnValue=true }
})
const permission=$('#new-key [name=scope]')
function updateGuide() {
  const actions=permission.value==='analytics:read'
    ? 'Call portfolio_read_analytics with an inclusive UTC date range. Report page views, distinct browser IDs for the entire period, the leading articles and referral sources. Do not sum daily unique counts.'
    : 'Use portfolio_list_posts to check slugs and covers. For a new article, use portfolio_save_draft with mode create and supply both English and Georgian editions when available. For edits, read the article and call portfolio_update_draft with only the changed fields. Omit the cover to keep it. Check both editions with portfolio_preview_draft. Use portfolio_delete_draft with the saved revision and confirmation to remove a private draft. '+
      (permission.value==='blog:publish'?'Obtain my approval for the exact preview. Pass its revision to portfolio_publish_post and set confirmed to true.':'Send me the draft slug for review. Leave publishing to me.')
  $('#agent-instructions').textContent='Use the Portfolio MCP server from this checkout via node tools/blog-mcp.mjs. Use PORTFOLIO_API_URL='+apiRoot.href+' and the secret PORTFOLIO_API_TOKEN from your environment. Stop if the secret is missing. '+actions
}
permission.onchange=updateGuide
updateGuide()
$('#copy-guide').onclick=async()=>{
  try { await navigator.clipboard.writeText($('#agent-instructions').textContent);adminStatus.textContent='Agent instructions copied without credentials.' }
  catch { adminStatus.textContent='Select the instructions and copy them manually.' }
}
const sections = {overview:'Dashboard',analytics:'Analytics',articles:'Articles',writer:'Article editor','site-copy':'Site copy','agent-tools':'API keys & guide'}
async function showSection(name) {
  if (active==='agent-tools' && name!==active) clearToken()
  active = name
  adminStatus.textContent = ''
  $('#crumb').textContent=sections[name]
  for (const btn of dashboard.querySelectorAll('[data-section]')) pressed(btn,btn.dataset.section===name)
  pressed($('#new'),name==='writer'&&!source)
  if(name==='writer'&&source)pressed($('[data-section=articles]'),true)
  for (const id of Object.keys(sections)) {
    if(id!=='analytics') $('#'+id).hidden = id!==name && !(id==='overview'&&name==='analytics')
  }
  window.scrollTo(0,0)
  if (name==='overview'||name==='analytics') {
    $('#report-title').textContent=sections[name]
    $('#export').hidden=$('#backup').hidden=name!=='analytics'
    $('#create').hidden=name==='analytics'
    await renderTraffic()
  }
  if (name==='articles') await refreshLibrary()
  if (name==='site-copy') await openCopy()
  if (name==='agent-tools') await renderKeys()
}
for (const btn of dashboard.querySelectorAll('[data-section]')) {
  btn.onclick=()=>showSection(btn.dataset.section).catch(fail)
}
