
let report, reportRevision=0
const daysAgo = n=>day(new Date(Date.now()-n*86400000))
function clearReports() {
  reportRevision++
  report=null
  $('#traffic-result').replaceChildren()
}
function preset(days) {
  range.elements.from.value = daysAgo(days-1)
  range.elements.to.value = daysAgo(0)
}
preset(30)
for (const button of document.querySelectorAll('[data-days]')) {
  button.onclick=()=>{preset(Number(button.dataset.days)); range.requestSubmit()}
}
range.onsubmit=event=>submit(event,renderTraffic)
const formatDay = iso=>new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const share = (n,base)=>base?Math.round(n*100/base)+'%':'—'
const palette=['#ff905c','#65d7c5','#98a6ff','#e6ba63']
function panel(title,extra=''){
  const host=el('section',undefined,'card '+extra)
  const row=el('header',undefined,'row')
  row.append(el('h2',title))
  host.append(row)
  return host
}
function metric(title,value,hint,key,i) {
  const card=el('div',undefined,'card metric')
  const symbol=icon(key)
  symbol.style.color=palette[i]
  const line=el('div',undefined,'row')
  line.append(el('span',title),symbol)
  card.append(line,el('strong',number(value)),el('small',hint))
  return card
}
function comparison(key) {
  const prev=report.previous?.[key]
  const diff=report[key]-prev
  if(!prev || !report.firstView || report.firstView>daysAgo(Math.floor((Date.now()-Date.parse(report.from))/86400000)+report.days.length)) {
    const count=report.days.filter(d=>d.views).length
    return key==='views'?number(count)+(count===1?' day':' days')+' with visits':'Distinct browser IDs'
  }
  return (diff>0?'+':'')+Math.round(100*diff/prev)+'% vs preceding period'
}
function svgNode(tag,attrs) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value)
  return node
}
function legend(text,color) {
  const label=el('span',text,'legend')
  const dot=el('i')
  dot.style.backgroundColor=color
  label.prepend(dot)
  return label
}
function trend() {
  const hourly=report.days.length===1
  const data=hourly?report.hours:report.days
  const block=panel(hourly?'Hourly traffic':'Daily traffic','trend')
  const legends=el('div',undefined,'actions')
  legends.append(legend('Page views',palette[0]),legend('Unique visitors',palette[1]))
  block.firstChild.append(legends)
  const plot=el('div',undefined,'plot')
  const tooltip=el('div',undefined,'tooltip')
  tooltip.hidden=true
  const svg=svgNode('svg',{viewBox:'0 0 720 208',preserveAspectRatio:'none','aria-hidden':'true'})
  const max=Math.max(1,Math.ceil(Math.max(...data.map(d=>d.views))/4))*4
  const x=i=>data.length===1?360:720*i/(data.length-1)
  const y=n=>208-208*n/max
  for(let i=0;i<=4;i++) {
    const mark=el('span',number(max*i/4),'axis')
    mark.style.top=(100-25*i)+'%'
    plot.append(mark)
    svg.append(svgNode('line',{x1:0,y1:i*52,x2:720,y2:i*52,stroke:'#323840','stroke-dasharray':'4 4'}))
  }
  const label=d=>hourly?d.name+':00':formatDay(d.date)
  const ticks=Math.min(5,data.length)
  for(let i=0;i<ticks;i++) {
    const index=Math.round((data.length-1)*i/Math.max(1,ticks-1))
    const mark=el('span',label(data[index]),'tick')
    mark.style.left=x(index)/7.2+'%'
    mark.style.transform='translateX(-'+(i/(ticks-1)*100)+'%)'
    plot.append(mark)
  }
  for(const [k,key] of ['views','visitors'].entries()) {
    const gradient=svgNode('linearGradient',{id:'fade'+k,x1:0,x2:0,y1:0,y2:1})
    for(const offset of [0,1]) gradient.append(svgNode('stop',{offset,'stop-color':palette[k],'stop-opacity':offset?0.02:0.34}))
    const d=data.map((row,i)=>(i?'L':'M')+x(i)+' '+y(row[key])).join(' ')
    svg.append(gradient,svgNode('path',{d:d+' L720 208 L0 208 Z',fill:'url(#fade'+k+')'}),
      svgNode('path',{d,stroke:palette[k],fill:'none','stroke-width':k?2:3,'stroke-dasharray':k?'5 4':'none','vector-effect':'non-scaling-stroke'}))
    if(data.length<100) data.forEach((row,i)=>{
      if(row[key])svg.append(svgNode('circle',{cx:x(i),cy:y(row[key]),r:k?3:5,fill:palette[k]}))
    })
  }
  let index=data.length-1
  const cross=svgNode('line',{y1:0,y2:208,stroke:'#a8adb6',opacity:0})
  svg.append(cross)
  const display=()=>{
    const row=data[index]
    cross.setAttribute('x1',x(index)); cross.setAttribute('x2',x(index)); cross.setAttribute('opacity',1)
    tooltip.replaceChildren(el('strong',label(row)+' UTC'),legend(number(row.views)+' views',palette[0]),legend(number(row.visitors)+' unique',palette[1]))
    plot.setAttribute('aria-valuenow',index)
    plot.setAttribute('aria-valuetext',tooltip.innerText||tooltip.textContent)
    tooltip.style.left='clamp(70px,'+x(index)/7.2+'%,100% - 70px)'
    tooltip.hidden=false
  }
  plot.tabIndex=0
  plot.setAttribute('role','slider')
  plot.setAttribute('aria-label','Explore traffic in UTC')
  plot.setAttribute('aria-valuemin','0')
  plot.setAttribute('aria-valuemax',data.length-1)
  plot.setAttribute('aria-valuenow',index)
  plot.onpointermove=plot.onclick=event=>{
    const rect=plot.getBoundingClientRect()
    index=Math.max(0,Math.min(data.length-1,Math.round((event.clientX-rect.left)/rect.width*(data.length-1))))
    display()
  }
  plot.onfocus=display
  plot.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    index=e.key==='Home'?0:e.key==='End'?data.length-1:Math.max(0,Math.min(data.length-1,index+(e.key==='ArrowLeft'?-1:1)))
    display()
  }
  plot.onpointerleave=plot.onblur=()=>{tooltip.hidden=true;cross.setAttribute('opacity',0)}
  plot.append(svg,tooltip)
  if(!report.views)plot.append(el('span','No visits recorded for this period','empty-plot'))
  block.append(plot)
  return block
}
function ring(title,rows) {
  const block=panel(title,'ring-card')
  const circle=el('div',undefined,'ring')
  const svg=svgNode('svg',{viewBox:'0 0 120 120','aria-hidden':'true'})
  const arc={cx:60,cy:60,r:52,fill:'none','stroke-width':11,pathLength:100}
  svg.append(svgNode('circle',{...arc,stroke:'#30343c'}))
  let pct=0
  const list=el('div',undefined,'ring-list')
  rows.forEach((item,i)=>{
    const amount=item.views*100/report.views
    svg.append(svgNode('circle',{...arc,stroke:palette[i],'stroke-dasharray':Math.max(.1,amount-(rows.length>1?1:0))+' 100','stroke-dashoffset':-pct}))
    pct+=amount
    const row=el('div',undefined,'row')
    row.append(legend(item.name,palette[i]),el('span',number(item.views)+'  ·  '+share(item.views,report.views)))
    list.append(row)
  })
  circle.append(svg,el('strong',number(report.views)),el('small','views'))
  if(!rows.length)list.append(el('small','No visits in this period'))
  block.append(circle,list)
  return block
}
function ranking(title,rows,format=s=>s,total=report.views) {
  const block=panel(title,'rank')
  if(!rows.length)block.append(el('p','No visits in this period.'))
  for(const {name,views,visitors} of rows) {
    const line=el('div')
    const row=el('div',undefined,'row')
    row.append(el('span',format(name)),el('small',number(views)+' views · '+number(visitors)+' unique'))
    const meter=el('progress')
    meter.max=total
    meter.value=views
    meter.setAttribute('aria-label',format(name))
    line.append(row,meter)
    block.append(line)
  }
  return block
}
// Every published post, also those without reads, plus deleted posts that still have some.
function blogReads(posts,data,year,deep) {
  const block=panel('Blog post reads','reads')
  const counts=source=>new Map(source.articles.map(row=>[row.name,row]))
  const current=counts(data), yearly=year&&counts(year)
  const titles=new Map(posts.map(post=>['/blog/'+post.slug+'/',post.title]))
  const rows=[...new Set([...titles.keys(),...current.keys(),...(yearly?yearly.keys():[])])].map(name=>({
    title:titles.get(name)||name,views:current.get(name)?.views||0,visitors:current.get(name)?.visitors||0,
    year:yearly?yearly.get(name)?.views||0:null
  })).sort((a,b)=>b.views-a.views||b.year-a.year||a.title.localeCompare(b.title))
  const total=rows.reduce((sum,row)=>sum+row.views,0)
  if(!deep)block.firstChild.append(action('All posts →',()=>showSection('analytics').catch(fail),'text'))
  if(!rows.length){
    block.append(el('p','No published posts yet.'))
    return block
  }
  const table=el('table'), head=table.createTHead().insertRow(), body=table.createTBody()
  for(const title of ['Post','Reads','Readers','Share','12 months']) {
    const cell=el('th',title)
    cell.scope='col'
    head.append(cell)
  }
  for(const row of deep?rows:rows.slice(0,5)) {
    const line=body.insertRow()
    for(const value of [row.title,number(row.views),number(row.visitors),share(row.views,total),row.year===null?'—':number(row.year)]) line.insertCell().textContent=value
  }
  block.append(table,el('small','A read is one opening of the post, in any language. Reads, Readers and Share follow the dates chosen above.'))
  return block
}
// One name for all the addresses, apps and link tags of a site. The first match counts.
const sourceNames=[
  ['Gmail',/^mail\.google\.com$|^com\.google\.android\.gm$/],
  ['Gemini',/^gemini(\.google\.com)?$/],
  ['Google',/(^|\.)google\.(com|[a-z]{2}|com?\.[a-z]{2})$|^com\.google\.android\.googlequicksearchbox$|^google$/],
  ['LinkedIn',/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin\.android$|^linkedin$/],
  ['Facebook',/(^|\.)(facebook|messenger|fb)\.com$|^fb\.me$|^com\.facebook\.|^(facebook|fb|messenger)$/],
  ['Instagram',/(^|\.)instagram\.com$|^com\.instagram\.android$|^(instagram|ig)$/],
  ['X (Twitter)',/(^|\.)(twitter|x)\.com$|^t\.co$|^(twitter|x)$/],
  ['YouTube',/(^|\.)youtube\.com$|^youtu\.be$|^youtube$/],
  ['Telegram',/(^|\.)telegram\.org$|^t\.me$|^org\.telegram\.|^telegram$/],
  ['WhatsApp',/(^|\.)whatsapp\.com$|^wa\.me$|^com\.whatsapp$|^whatsapp$/],
  ['TikTok',/(^|\.)tiktok\.com$|^tiktok$/],
  ['Reddit',/(^|\.)reddit\.com$|^reddit$/],
  ['GitHub',/(^|\.)github\.com$|^github$/],
  ['Bing',/(^|\.)bing\.com$|^bing$/],
  ['DuckDuckGo',/(^|\.)duckduckgo\.com$|^duckduckgo$/],
  ['Yahoo',/(^|\.)yahoo\.com$|^yahoo$/],
  ['Yandex',/(^|\.)yandex\.[a-z]+$|^yandex$/],
  ['ChatGPT',/(^|\.)(chatgpt|openai)\.com$|^chatgpt$/],
  ['Claude',/(^|\.)claude\.ai$|^claude$/],
  ['Perplexity',/(^|\.)perplexity\.ai$|^perplexity$/],
  ['CV',/^cv$/],
  ['Email',/^email$/],
  ['Direct link or unknown',/^direct$/]
]
function visitSources(rows,deep) {
  const block=panel('Where visitors come from','rank sources')
  const totals=new Map(['Google','LinkedIn','Facebook'].map(name=>[name,0]))
  let inside=0
  for(const {name,views} of rows) {
    if(!name){inside+=views;continue}
    const host=name.toLowerCase()
    const source=sourceNames.find(([,pattern])=>pattern.test(host))?.[0]||host.replace(/^www\./,'')
    totals.set(source,(totals.get(source)||0)+views)
  }
  const list=[...totals].sort((a,b)=>b[1]-a[1])
  const total=list.reduce((sum,[,visits])=>sum+visits,0)
  if(!deep)block.firstChild.append(action('All sources →',()=>showSection('analytics').catch(fail),'text'))
  for(const [name,visits] of deep?list:list.slice(0,8)) {
    const line=el('div'), row=el('div',undefined,'row'), meter=el('progress')
    row.append(el('span',name),el('small',number(visits)+(visits===1?' visit':' visits')+' · '+share(visits,total)))
    meter.max=Math.max(1,total)
    meter.value=visits
    meter.setAttribute('aria-label',name)
    line.append(row,meter)
    block.append(line)
  }
  block.append(el('small','A visit is an arrival from outside this site. '+number(inside)+' other page views were clicks between your own pages, or direct visits from before December 24, 2026.'))
  return block
}
// Links that already carry the tag which visitSources() reads.
const shareTargets={LinkedIn:'linkedin',Facebook:'facebook',X:'x',Telegram:'telegram',WhatsApp:'whatsapp',Email:'email',CV:'cv'}
function shareLinks(posts) {
  const block=panel('Share links','share')
  const page=el('select'), language=el('select'), link=el('input')
  page.setAttribute('aria-label','Page to share')
  language.setAttribute('aria-label','Language to share')
  link.setAttribute('aria-label','Link to share')
  link.readOnly=true
  link.hidden=true
  page.append(new Option('Home page',''),...posts.map(post=>new Option(post.title,post.slug)))
  const urls=()=>posts.find(post=>post.slug===page.value)?.urls||
    Object.fromEntries(Object.entries(portfolioAdmin.locales).map(([code,{prefix}])=>[code,portfolioAdmin.site+prefix]))
  const status=el('small','Choose a page, then where you will post it. The link is copied and the visits are counted under that name.')
  status.setAttribute('role','status')
  page.onchange=()=>{
    const chosen=language.value
    language.replaceChildren(...Object.keys(urls()).map(code=>new Option(portfolioAdmin.locales[code].label,code)))
    if(urls()[chosen])language.value=chosen
    link.hidden=true
  }
  language.onchange=()=>{link.hidden=true}
  page.onchange()
  const targets=el('div',undefined,'actions')
  for(const [name,tag] of Object.entries(shareTargets)) targets.append(action(name,async()=>{
    const url=new URL(urls()[language.value])
    url.searchParams.set('utm_source',tag)
    link.value=url.href
    link.hidden=false
    try { await navigator.clipboard.writeText(link.value); status.textContent=name+' link copied. Paste it into your post.' }
    catch { link.select(); status.textContent='Copy the selected '+name+' link.' }
  }))
  const choices=el('div',undefined,'actions')
  choices.append(page,language)
  block.append(choices,targets,link,status)
  return block
}
const contactNames={cv_download:'CV downloads',linkedin_click:'LinkedIn clicks',email_click:'Email clicks'}
function contactClicks(rows) {
  const block=panel('Contact clicks','rank')
  const most=Math.max(1,...rows.map(row=>row.clicks))
  for(const {name,clicks,visitors} of rows) {
    const line=el('div'), row=el('div',undefined,'row'), meter=el('progress')
    row.append(el('span',contactNames[name]||name),el('small',number(clicks)+' clicks · '+number(visitors)+' unique'))
    meter.max=most
    meter.value=clicks
    meter.setAttribute('aria-label',contactNames[name]||name)
    line.append(row,meter)
    block.append(line)
  }
  return block
}
const countryNames=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'})
function countryName(code) {
  return code?(countryNames.of(code)||code)+' ('+code+')':'Unknown'
}
function countryRanking(rows,deep) {
  const block=ranking('Visitor countries',deep?rows:rows.slice(0,5),countryName)
  const button=deep?action('Export countries CSV',()=>exportCountries(rows),'text'):
    action('All countries →',()=>showSection('analytics').catch(fail),'text')
  block.firstChild.append(button)
  block.append(el('small','Country is estimated from the hosting provider’s location data. Earlier visits or unavailable locations appear as Unknown.'))
  return block
}
function exportCountries(rows) {
  const csv=['Country code,Country,Page views,Unique visitors',...rows.map(row=>
    [row.name||'', '"'+countryName(row.name).replaceAll('"','""')+'"',row.views,row.visitors].join(','))]
  const link=el('a')
  link.href=URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv'}))
  link.download='portfolio-countries-'+report.from+'-'+report.to+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function dailyTable(){
  const details=el('details',undefined,'card')
  const table=el('table')
  const head=table.createTHead().insertRow()
  for(const title of ['UTC date','Page views','Unique visitors']) head.append(el('th',title))
  const body=table.createTBody()
  for(const d of [...report.days].reverse()) {
    const tr=body.insertRow()
    for(const value of [d.date,d.views,d.visitors]) tr.insertCell().textContent=value
  }
  details.append(el('summary','Daily totals · '+report.days.length+' days'),table)
  return details
}
async function renderTraffic() {
  const revision=++reportRevision
  const host=$('#traffic-result')
  const params=new URLSearchParams(new FormData(range))
  const yearParams=new URLSearchParams({from:daysAgo(365),to:daysAgo(0)})
  const [data,state,year]=await Promise.all([request('analytics?'+params),loadArticles(),
    request('analytics?'+yearParams).catch(()=>null)])
  if(revision!==reportRevision||!session)return
  report=data
  const deep=active==='analytics'
  for(const button of document.querySelectorAll('[data-days]')) pressed(button,report.to===daysAgo(0)&&report.days.length===Number(button.dataset.days))
  const stats=el('div',undefined,'metrics')
  stats.append(metric('Page views',data.views,comparison('views'),'eye',0),metric('Unique visitors',data.visitors,comparison('visitors'),'visitors',1))
  if(deep){
    stats.append(metric('Views per visitor',data.visitors?+(data.views/data.visitors).toFixed(2):0,'Across this period','layers',2),
      metric('Article views',data.articles.reduce((sum,row)=>sum+row.views,0),'All languages','book',3))
  } else {
    stats.append(metric('Published articles',state.published.length,state.published.filter(p=>Object.keys(portfolioAdmin.locales).every(code=>p.titles[code])).length+' in all languages','book',2),
      metric('Drafts',state.drafts.length,state.drafts.length?'Awaiting review':'All caught up','write',3))
  }
  const charts=el('div',undefined,'charts')
  charts.append(trend(),ring('Devices',data.devices))
  const info=el('small','UTC · Unique visitors count distinct browser IDs.'+(data.firstView?' Earliest recorded visit '+data.firstView+'.':''))
  host.replaceChildren(stats,charts,info)
  if(deep){
    const grid=el('div',undefined,'reports')
    grid.append(blogReads(state.published,data,year,true))
    grid.append(visitSources(data.sources,true))
    if(data.clicks)grid.append(contactClicks(data.clicks))
    grid.append(countryRanking(data.countries||[],true),ranking('Pages',data.pages),
      ranking('Referral domains',data.sources,name=>name==='direct'?'Direct link or unknown':name||'Inside the site or earlier direct visits'),ranking('Browsers',data.browsers),
      ring('Page languages',data.languages),dailyTable())
    host.append(grid)
  } else {
    host.append(blogReads(state.published,data,year,false))
    host.append(visitSources(data.sources,false),shareLinks(state.published))
    if(data.clicks)host.append(contactClicks(data.clicks))
    host.append(countryRanking(data.countries||[],false))
    const recent=panel('Latest articles','latest')
    recent.firstChild.append(action('All articles →',()=>showSection('articles').catch(fail),'text'))
    recent.append(articleList(libraryRows(state).slice(0,5)))
    host.append(recent)
  }
}
$('#backup').onclick=()=>request('backup').then(data=>{
  const link=el('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  link.download='portfolio-backup-'+data.created.slice(0,10)+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  adminStatus.textContent='Backup saved. Keep the file private.'
}).catch(fail)
$('#export').onclick=()=>{
  if(!report)return
  const csv=['UTC date,Page views,Unique visitors',...report.days.map(d=>[d.date,d.views,d.visitors].join(','))]
  const link=el('a')
  link.href=URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv'}))
  link.download='portfolio-'+report.from+'-'+report.to+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
