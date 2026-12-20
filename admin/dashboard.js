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
let copyBaseline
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
  copyBaseline = undefined
  clearToken()
  portfolioEditor.clear()
  for (const id of ['traffic-result','keys','copy-fields']) document.getElementById(id).replaceChildren()
  signIn.hidden = false
  signOut.hidden = true
  dashboard.hidden = true
}
async function request(path,data,method=data?'POST':'GET') {
  const headers = {}
  if (session) headers.Authorization = 'Bearer '+session
  if (data) headers['Content-Type'] = 'application/json'
  const response = await fetch(new URL(path,apiRoot),{method,headers,credentials:'omit',
    body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(120000)})
  if (response.status===204) return
  if (response.ok && response.headers.get('content-type')?.startsWith('image/')) return response.blob()
  const result = await response.json()
  if (response.status===401 && path!=='login') {
    reset()
    loginStatus.textContent = 'Session expired. Sign in again.'
  }
  if (!response.ok) throw Error(result.error||'Request failed.')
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
  try { await request('logout',{}) } finally { reset(); loginStatus.textContent='Signed out.' }
}

const day = date=>date.toISOString().slice(0,10)
range.elements.from.value = day(new Date(Date.now()-29*86400000))
range.elements.to.value = day(new Date())
const number = value=>Number(value).toLocaleString()
function table(headers,rows) {
  const element = el('table')
  const head = element.createTHead().insertRow()
  for (const title of headers) {
    const th = el('th',title)
    th.scope = 'col'
    head.append(th)
  }
  const body = element.createTBody()
  for (const row of rows) {
    const tr = body.insertRow()
    row.forEach(value=>tr.insertCell().textContent=value)
  }
  const scroll = el('div',undefined,'table-wrap')
  scroll.append(element)
  return scroll
}
async function renderTraffic(values) {
  const report = await request('analytics?'+new URLSearchParams(values))
  const host = document.querySelector('#traffic-result')
  const totals = el('div',undefined,'totals')
  for (const [label,count] of [['Page views',report.views],['Unique visitors',report.visitors]]) {
    const card = el('div',undefined,'stats-card')
    card.append(el('p',label),el('strong',number(count)))
    totals.append(card)
  }
  const daily = el('section',undefined,'report-block')
  daily.append(el('h3','Daily traffic'))
  const chart = el('div',undefined,'chart')
  const displayed = report.days.slice(-31)
  const max = Math.max(1,...displayed.map(item=>item.views))
  for (const entry of displayed) {
    const row = el('div',undefined,'chart-row')
    const meter = el('meter')
    meter.max=max
    meter.value=entry.views
    meter.setAttribute('aria-label',entry.date+' page views')
    row.append(el('span',entry.date),meter,el('span',number(entry.views)+' views · '+number(entry.visitors)+' unique'))
    chart.append(row)
  }
  daily.append(chart)
  if(report.days.length>31) daily.append(el('p','Chart shows the last 31 days of the selected period.'))
  const dates = el('details')
  dates.append(el('summary','View all dates'),table(['UTC date','Views','Unique'],
    report.days.map(item=>[item.date,number(item.views),number(item.visitors)])))
  daily.append(dates)
  const breakdown = el('div',undefined,'breakdowns')
  for (const [title,rows,fallback] of [['Top pages',report.pages,'/'],['Referral domains',report.sources,'Direct or unknown'],['Devices',report.devices,'Unknown']]) {
    const block = el('section',undefined,'report-block')
    block.append(el('h3',title),rows.length?table(['Name','Views','Unique'],rows.map(item=>[
      item.name||fallback,number(item.views),number(item.visitors)
    ])):el('p','No traffic in this period.'))
    breakdown.append(block)
  }
  host.replaceChildren(totals,daily,breakdown)
}
range.onsubmit = event=>submit(event,renderTraffic)

const copyLabels = {
  intro:'Homepage introduction',aboutLead:'About heading',aboutBody:'About paragraph',
  contactHeading:'Contact heading',contactBody:'Contact message'
}
async function renderCopy() {
  copyBaseline = await request('copy')
  const columns = document.querySelector('#copy-fields')
  columns.replaceChildren()
  for (const [lang,text] of [['en','English'],['ka','ქართული']]) {
    const fieldset = el('fieldset')
    fieldset.append(el('legend',text))
    for (const [key,label] of Object.entries(copyLabels)) {
      const wrapper = el('label',label)
      const input = el('textarea')
      input.name = lang+'.'+key
      input.rows = key.endsWith('Body')?4:2
      input.lang = lang
      input.value = copyBaseline[lang][key]
      input.required = true
      wrapper.append(input)
      fieldset.append(wrapper)
    }
    columns.append(fieldset)
  }
}
document.querySelector('#copy-editor').onsubmit = event=>{
  if (!confirm('Publish this site copy to GitHub Pages?')) return event.preventDefault()
  return submit(event,async values=>{
    const copy = Object.fromEntries(['en','ka'].map(lang=>[lang,Object.fromEntries(Object.keys(copyLabels)
      .map(key=>[key,values.get(lang+'.'+key)]))]))
    const result = await request('copy',{copy,expected:copyBaseline,confirmed:true})
    copyBaseline = copy
    return result.commit?'Pushed '+result.commit.slice(0,7)+'. GitHub Pages is deploying.':'This copy is already published.'
  })
}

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

async function showSection(name) {
  if (active==='agent-tools' && name!==active) clearToken()
  active = name
  adminStatus.textContent = ''
  for (const button of dashboard.querySelectorAll('[data-section]')) {
    const selected = button.dataset.section===name
    button.setAttribute('aria-pressed',String(selected))
    document.getElementById(button.dataset.section).hidden = !selected
  }
  if (name==='overview') await renderTraffic(new FormData(range))
  if (name==='articles') await portfolioEditor.initialize()
  if (name==='site-copy' && !copyBaseline) await renderCopy()
  if (name==='agent-tools') await renderKeys()
}
for (const button of dashboard.querySelectorAll('[data-section]')) {
  button.onclick=()=>showSection(button.dataset.section).catch(error=>{adminStatus.textContent=error.message})
}
