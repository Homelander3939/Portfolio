let baseline, copyLocale='all', group='Homepage', catalogue=[]
const copyEdits=new Map()
const readField=(obj,path)=>path.split('.').reduce((v,k)=>v[k],obj)
const groups=['Homepage','Navigation','About','Teaching','Education','Certifications','Consulting','Experience','Projects','Blog','Contact','Privacy','Search & sharing','Accessibility']
const names={
  first:'First name',last:'Last name',intro:'Introduction',role:'Role',coach:'Coaching title',interest:'Interest',
  aboutLead:'About heading',aboutBody:'About paragraph',contactHeading:'Contact heading',contactBody:'Contact message',
  available:'Availability',linkedIn:'LinkedIn profile URL',linkedInMessage:'LinkedIn message URL',alt:'Alternative text',
  url:'Live URL',blurb:'Short description',action:'My contribution',field:'Project type',tech:'Tools and methods',
  summaryNote:'Profile summary after the introduction',description:'Search description',text:'Responsibilities',title:'Title',
  ai:'AI',social:'Social link label',email:'Public email',rss:'RSS label'
}
const locationByKey={
  Homepage:'intro first last role coach interest available city coordinates viewProjects workWithMe downloadCV social',
  Navigation:'home projects experience about blog contact backToTop',
  Projects:'filterProjects liveSite visit desktop mobile problem contribution result tools nextProject walkthrough chooseView highlights',
  Experience:'workExperience earlierRoles',
  About:'aboutLead aboutBody aboutMe availabilityNote languages skills spokenLanguages',
  Teaching:'teaching teachingYears teachingYearsLabel courseHours courseHoursLabel universityTeaching',
  Education:'education training trainingList',
  Certifications:'certifications credentialsLabel',
  Blog:'rss agile ai product readArticle latest allArticles subscribe blogIntro updated topics moreArticles feedDescription',
  Contact:'contactHeading contactBody email linkedIn linkedInMessage messageLinkedIn profileLink copyEmail copied selected',
  'Search & sharing':'title description summaryNote alternateName blogDescription educationCredentials'
}
function describe(path) {
  const [root,index,key,item]=path.split('.')
  const label=k=>names[k]||k[0].toUpperCase()+k.slice(1).replace(/[A-Z]/g,m=>' '+m.toLowerCase())
  if(root==='projects')return ['Projects',baseline.en.projects[index].name,key==='highlights'?'What it includes '+(+item+1):label(key)]
  if(root==='privacy')return ['Privacy',index==='sections'?baseline.en.privacy.sections[key].title:'Privacy page',label(item||index)]
  if(root==='jobs')return ['Experience',baseline.en.jobs[index].company,label(key)]
  if(root==='education')return ['Education','Degree '+(+index+1),['Degree','University','Dates'][key]]
  if(root==='credentials')return ['Certifications',baseline.en.credentials[index][0],['Abbreviation','Name','Issuer'][key]]
  if(root==='skills')return ['About','Skills',baseline.en.skills[index].title+' · '+label(key)]
  if(root==='consulting'){
    if(!key)return ['Consulting','Consulting overview',label(index)]
    const heading=index==='ai'?'AI transformation':'Management transformation'
    return ['Consulting',heading,key==='deliverables'?'Service '+(+item+1):label(key)]
  }
  if(root==='categories')return ['Projects','Category filters',label(index)]
  const id=index||root
  for(const [prefix,project] of [['news','TechNewsList'],['booking','SmartBookly'],['game','Front Line']]){
    if(id.startsWith(prefix))return ['Projects',project+' walkthrough',label(id.slice(prefix.length))]
  }
  const section=Object.keys(locationByKey).find(name=>locationByKey[name].split(' ').includes(id))||'Accessibility'
  return [section,section,label(id)]
}
function collectFields(obj,path=''){
  for(const [key,value] of Object.entries(obj)){
    if(['id','slug','category'].includes(key))continue
    const id=path+key
    if(typeof value==='object')collectFields(value,id+'.')
    else {
      const [section,heading,label]=describe(id)
      catalogue.push({id,section,heading,label})
    }
  }
}
function clearCopy(){
  baseline=null
  catalogue=[]
  copyEdits.clear()
  $('#changes').close()
  $('#diff').replaceChildren()
  $('#find-copy').value=''
}
function updateCount(){
  $('#undo-all').disabled=$('#review').disabled=!copyEdits.size
  $('#review').textContent='Review changes'+(copyEdits.size?' ('+copyEdits.size+')':'')
}
function drawCopy(){
  if(!baseline)return
  const query=$('#find-copy').value.trim().toLowerCase()
  const container=$('#copy-fields')
  const nav=$('#groups')
  nav.replaceChildren()
  container.replaceChildren()
  for(const btn of document.querySelectorAll('[data-locales]'))pressed(btn,btn.dataset.locales===copyLocale)
  for(const name of groups){
    const btn=action(name,()=>{group=name;$('#find-copy').value='';drawCopy();window.scrollTo(0,0)})
    pressed(btn,!query&&group===name)
    nav.append(btn)
  }
  const blocks=new Map()
  const locales=copyLocale==='all'?Object.keys(portfolioAdmin.locales):[copyLocale]
  const value=path=>copyEdits.get(path)??readField(baseline,path)
  for(const field of catalogue) {
    const {id,heading,section,label}=field
    if(query?![heading,section,label,id,...locales.map(code=>value(code+'.'+id))].join(' ').toLowerCase().includes(query):section!==group) continue
    if(!blocks.has(heading)){
      const panel=el('section',undefined,'card stack')
      panel.append(el('h2',heading))
      blocks.set(heading,panel)
      container.append(panel)
    }
    const row=el('div',undefined,'copy-row')
    for(const code of locales){
      const path=code+'.'+id
      const wrap=el('label')
      const top=el('span',label,'row')
      top.append(el('small',code.toUpperCase()))
      const input=el('textarea')
      input.setAttribute('aria-label',label)
      input.name=path
      input.lang=code
      input.value=value(path)
      input.rows=Math.min(12,Math.max(1,Math.ceil(input.value.length/38)))
      input.required=true
      input.classList.toggle('changed',copyEdits.has(path))
      input.oninput=()=>{
        if(input.value.trim()===readField(baseline,path))copyEdits.delete(path)
        else copyEdits.set(path,input.value.trim())
        input.classList.toggle('changed',copyEdits.has(path))
        updateCount()
      }
      wrap.append(top,input)
      row.append(wrap)
    }
    blocks.get(heading).append(row)
  }
  if(!blocks.size)container.append(el('p','No fields match your search.'))
  updateCount()
}
async function openCopy(){
  if(!baseline) {
    baseline=await request('copy')
    collectFields(baseline.en)
  }
  drawCopy()
}
$('#find-copy').oninput=drawCopy
for(const btn of document.querySelectorAll('[data-locales]'))btn.onclick=()=>{copyLocale=btn.dataset.locales;drawCopy()}
$('#undo-all').onclick=()=>{
  if(!confirm('Discard all unpublished site edits?'))return
  copyEdits.clear()
  drawCopy()
}
$('#review').onclick=()=>{
  const diff=$('#diff')
  diff.replaceChildren()
  for(const [path,value] of copyEdits){
    const [,title,label]=describe(path.slice(3))
    const block=el('div')
    block.append(el('h3',title+' · '+label+' · '+path.slice(0,2).toUpperCase()),el('del',readField(baseline,path)),el('ins',value||'Required field is empty'))
    diff.append(block)
  }
  $('#publish-status').textContent='This updates public pages, feeds and text profiles. PDF and share image exports are separate.'
  $('#changes').showModal()
}
$('#cancel-copy').onclick=()=>$('#changes').close()
$('#copy-editor').onsubmit=event=>submit(event,async()=>{
  const copy=structuredClone(baseline)
  for(const [path,value] of copyEdits){
    const split=path.lastIndexOf('.')
    readField(copy,path.slice(0,split))[path.slice(split+1)]=value
  }
  const result=await request('copy',{copy,expected:baseline,confirmed:true})
  baseline=copy
  copyEdits.clear()
  $('#changes').close()
  drawCopy()
  adminStatus.textContent=result.commit?'Published '+result.commit.slice(0,7)+'. Production is deploying.':'No public changes.'
},$('#publish-status'))
