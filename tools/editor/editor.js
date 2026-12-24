import { locales } from './locales.mjs'

const form = document.querySelector('#editor')
const fields = form.elements
const notice = document.querySelector('#notice')
const preview = document.querySelector('#preview')
const editions = {}
const hosted = globalThis.portfolioAdmin
let publishedVersion
let savedSlug
let dirty = false

for (const [lang,{name}] of Object.entries(locales)) {
  const edition = document.querySelector('#edition').content.firstElementChild.cloneNode(true)
  edition.querySelector('summary').textContent = name
  edition.open = lang==='en'
  edition.querySelector('.body-input').lang = lang
  editions[lang] = [...edition.querySelectorAll('[data-field]')]
  document.querySelector('#editions').append(edition)
}

async function api(route, body) {
  if (hosted) {
    const paths = {state:'articles',post:'article'}
    const [name,query] = route.split('?')
    return globalThis.portfolioRequest((paths[name]||name)+(query?'?'+query:''),body)
  }
  const options = body ? {method:'POST',headers:{'Content-Type':'application/json','X-Portfolio-Editor':'1'},
    body:JSON.stringify(body)} : {}
  const response = await fetch('/api/'+route,options)
  const payload = await response.json()
  if (!response.ok) throw Error(payload.error || 'Request failed.')
  return payload
}

function message(value, error=false) {
  notice.textContent = value
  notice.toggleAttribute('data-error',error)
}

async function run(action) {
  const buttons = [...document.querySelectorAll('button')]
  buttons.forEach(button=>button.disabled=true)
  try { await action() } catch(error) { message(error.message,true) }
  finally { buttons.forEach(button=>button.disabled=false) }
}

function replaceForm(post={}, source) {
  form.reset()
  fields.slug.value = post.slug || ''
  fields.slug.readOnly = Boolean(post.slug)
  fields.tags.value = post.tags?.join(', ') || ''
  fields.series.value = post.series || 'Agile'
  for (const [language,inputs] of Object.entries(editions)) {
    for (const input of inputs) input.value = post[language]?.[input.dataset.field] || ''
  }
  document.querySelector('#cover-note').textContent = post.image
    ? 'Saved cover: '+post.image
    : 'JPEG, PNG or WebP up to 8 MB. Uploads are cropped to 1200 × 630.'
  publishedVersion = source==='published' ? post.updated : undefined
  savedSlug = source==='draft' ? post.slug : null
  preview.hidden = true
  dirty = false
}

async function refresh() {
  const state = await api('state')
  document.querySelector('#live').href = (hosted?.site||state.base)+'blog/'
  for (const [list,source] of [['drafts','draft'],['published','published']]) {
    const target = document.querySelector('#'+list)
    target.replaceChildren()
    for (const post of state[list]) {
      const row = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = post.title
      button.onclick = ()=>run(async()=>{
        if (dirty && !confirm('Discard unsaved edits in this form?')) return
        replaceForm(await api('post?'+new URLSearchParams({slug:post.slug,source})),source)
        message(source==='draft'?'Draft loaded.':'Published article loaded. Save a draft to edit it.')
      })
      row.append(button)
      target.append(row)
    }
    if (!state[list].length) {
      const row = document.createElement('li')
      row.textContent = 'No articles yet'
      target.append(row)
    }
  }
  if (fields.project.options.length===1) {
    Object.entries(state.imageChoices).forEach(([id,name])=>fields.project.add(new Option(name,id)))
  }
}

const base64Of = file => new Promise((resolve,reject)=>{
  const reader = new FileReader()
  reader.onload = ()=>resolve(reader.result.split(',')[1])
  reader.onerror = ()=>reject(reader.error)
  reader.readAsDataURL(file)
})

form.addEventListener('input',()=>{ dirty = true })
form.addEventListener('submit',event=>{
  event.preventDefault()
  void run(async()=>{
    const input = {slug:fields.slug.value,series:fields.series.value,
      tags:fields.tags.value.split(',').map(tag=>tag.trim().replace(/^#/,'')).filter(Boolean),publishedVersion}
    for (const [lang,inputs] of Object.entries(editions)) {
      const values = Object.fromEntries(inputs.map(el=>[el.dataset.field,el.value.trim()]))
      if (!values.searchTitle) delete values.searchTitle
      if (Object.values(values).some(Boolean)) input[lang] = values
    }
    const file = fields.file.files[0]
    if (file && fields.project.value) throw Error('Choose a portfolio cover or upload an image.')
    if (file?.size>8*1024*1024) throw Error('Choose an image under 8 MB.')
    if (file) input.image = {base64:await base64Of(file)}
    if (fields.project.value) input.image = {project:fields.project.value}
    const result = await api('draft',input)
    replaceForm(result,'draft')
    await refresh()
    message(hosted?'Draft saved. Preview it before publishing.':'Draft saved locally. Preview it before publishing.')
  })
})

async function showPreview(lang) {
  if (!savedSlug || dirty) throw Error('Save the draft before previewing.')
  const data = await api('preview?'+new URLSearchParams({slug:savedSlug,lang}))
  const title = document.createElement('h2')
  title.textContent = data.title
  const description = document.createElement('p')
  description.textContent = data.description
  preview.replaceChildren(title,description)
  if (data.image) {
    const image = document.createElement('img')
    if (hosted) {
      if (data.hasUpload) {
        const blob = await globalThis.portfolioRequest('image?'+new URLSearchParams({slug:savedSlug}))
        const previewSource = URL.createObjectURL(blob)
        image.addEventListener('load',()=>URL.revokeObjectURL(previewSource),{once:true})
        image.src = previewSource
      } else image.src = new URL(data.image,hosted.site).href
    } else image.src = '/api/image?'+new URLSearchParams(data.hasUpload ? {slug:savedSlug} : {path:data.image})
    image.alt = data.alt
    preview.append(image)
  }
  const frame = document.createElement('iframe')
  frame.title = 'Article body'
  frame.setAttribute('sandbox','')
  frame.srcdoc = '<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><body>'+data.body+'</body></html>'
  preview.append(frame)
  preview.hidden = false
  preview.scrollIntoView()
}

for(const lang of Object.keys(locales)) document.querySelector('#preview-'+lang).onclick = ()=>run(()=>showPreview(lang))
document.querySelector('#publish').onclick = ()=>run(async()=>{
  if (!savedSlug || dirty) throw Error('Save the draft before publishing.')
  if (!confirm('Publish “'+savedSlug+'” to production?')) return
  message('Building and pushing the saved article…')
  const result = await api('publish',{slug:savedSlug,confirmed:true})
  await refresh()
  message(result.commit ? 'Pushed '+result.commit.slice(0,7)+'. Production is deploying the article.' : 'This revision has already been pushed.')
  for (const [lang,url] of Object.entries(result.urls)) {
    const link = document.createElement('a')
    link.href = url
    link.textContent = 'Open '+lang.toUpperCase()+' article ↗'
    link.target = '_blank'
    link.rel = 'noopener'
    notice.append(document.createTextNode(' '),link)
  }
})
document.querySelector('#new').onclick = ()=>{
  if (dirty && !confirm('Discard unsaved edits in this form?')) return
  replaceForm()
  fields.slug.focus()
  message('New article')
}
document.querySelector('#refresh').onclick = ()=>run(refresh)
const initializeEditor = ()=>run(async()=>{await refresh();message('Create an article or open a saved draft.')})
if (hosted) globalThis.portfolioEditor = {initialize:initializeEditor,clear:()=>{
  replaceForm()
  document.querySelector('#drafts').replaceChildren()
  document.querySelector('#published').replaceChildren()
  preview.replaceChildren()
}}
else void initializeEditor()
