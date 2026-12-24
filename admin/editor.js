const form=$('#editor'), fields=form.elements, notice=$('#notice')
const editions={}
let articles, filter='All', lang='en', writing=false, selected={}, source, busy=false
let pendingDeletion, deleting=false
const site=portfolioAdmin.site
const previewDialog=$('#preview'), previewBody=$('#preview-body')
const previewUrls=new Set()
const mediaDialog=$('#insert-media'), mediaForm=$('#media-form'), mediaStatus=$('#media-status')
let mediaTarget, uploadingMedia=false
const loadArticles=async()=>articles=await request('articles')
function clearArticles() {
  articles=null
  writing=false
  $('#new').lastChild.textContent='New article'
  selected={}
  source=undefined
  $('#delete-from-editor').hidden=true
  $('#delete-article').close()
  pendingDeletion=undefined
  form.reset()
  $('#library').replaceChildren()
  previewDialog.close()
  previewBody.replaceChildren()
  mediaDialog.close()
  $('#cover').removeAttribute('src')
  notice.textContent=''
  for (const edition of Object.values(editions)) updateEdition(edition)
}
function libraryRows(state) {
  return ['drafts','published'].flatMap(key=>state[key].map(post=>({
    ...post,status:key==='drafts'?'Draft':'Published',date:post.saved||post.updated,
    views:report?.articles.find(row=>row.name==='/blog/'+post.slug+'/')?.views||0
  }))).sort((a,b)=>b.date.localeCompare(a.date))
}
function articleList(rows,{allowDelete=false}={}) {
  const list=el('div',undefined,'post-list')
  if (!rows.length) return el('p','No articles match your filters.')
  const head=el('div',undefined,'post-row column-names')
  for(const label of ['Article','Status','Language','Edited · UTC','Views','Actions'])head.append(el('span',label))
  list.append(head)
  for (const post of rows) {
    const row=el('div',undefined,'post-row')
    const edit=()=>openArticle(post).catch(fail)
    const title=action(post.titles[$('#edition-filter').value]||post.title,edit,'post-name')
    title.setAttribute('aria-label',title.textContent)
    const info=el('div',undefined,'post-info')
    const cover=el('img')
    cover.alt=''
    cover.loading='lazy'
    if (post.hasUpload) {
      request('image?slug='+post.slug).then(blob=>setBlob(cover,blob)).catch(()=>cover.hidden=true)
    } else if(post.image) cover.src=new URL(post.image,site)
    else cover.hidden=true
    const desc=el('div')
    desc.append(title,el('small',post.series+' · /'+post.slug))
    info.append(cover,desc)
    const stamp=el('time',formatDay(post.date)+' '+post.date.slice(0,4))
    const badge=el('span',post.status,'badge '+post.status.toLowerCase())
    const languages=el('div',undefined,'locales')
    for(const code of Object.keys(post.titles)) {
      const tag=el(post.urls?'a':'span',code.toUpperCase())
      if(post.urls){
        tag.href=post.urls[code]
        tag.target='_blank'
        tag.rel='noopener'
        tag.title='Open public article ↗'
      }
      languages.append(tag)
    }
    const count=el('span',post.status==='Draft'?'—':number(post.views),'count')
    const pencil=action('',edit,'edit')
    pencil.setAttribute('aria-label','Edit '+post.title)
    pencil.append(icon('write'))
    const controls=el('div',undefined,'article-actions')
    controls.append(pencil)
    if (allowDelete) {
      const remove=action('Delete',()=>confirmDeletion(post),'danger')
      remove.setAttribute('aria-label','Delete '+post.status.toLowerCase()+' '+title.textContent)
      controls.append(remove)
    }
    row.append(info,badge,languages,stamp,count,controls)
    list.append(row)
  }
  return list
}
function renderLibrary(){
  if(!articles)return
  const rows=libraryRows(articles)
  const states=$('#states')
  states.replaceChildren()
  for(const status of ['All','Draft','Published']) {
    const count=rows.filter(p=>status==='All'||p.status===status).length
    const button=action(status+'  '+count,()=>{filter=status;renderLibrary()})
    pressed(button,filter===status)
    states.append(button)
  }
  const search=$('#query').value.trim().toLowerCase(), locale=$('#edition-filter').value
  const matches=rows.filter(post=>(filter==='All'||filter===post.status)&&(!locale||post.titles[locale])&&
    [post.slug,...post.tags,...Object.values(post.titles)].join(' ').toLowerCase().includes(search))
  if($('#sort').value==='views')matches.sort((a,b)=>b.views-a.views)
  if($('#sort').value==='name')matches.sort((a,b)=>a.title.localeCompare(b.title))
  $('#library').replaceChildren(articleList(matches,{allowDelete:true}),el('small',`${matches.length} of ${rows.length} entries · Views from ${report.from} to ${report.to} · Select EN or KA to open a published article.`))
}
async function refreshLibrary() {
  await loadArticles()
  if(!report)report=await request('analytics')
  renderLibrary()
}
for(const input of ['#query','#edition-filter','#sort'])$(input).oninput=renderLibrary
$('#refresh').onclick=()=>refreshLibrary().catch(fail)

function confirmDeletion(post) {
  if (busy || deleting) return
  const published = post.status==='Published'
  const title = post.titles[$('#edition-filter').value] || post.title
  pendingDeletion = {
    slug:post.slug, source:published?'published':'draft',
    revision:published?post.updated:post.saved,
    ...(published?{draftRevision:post.draftRevision??null}:{}),
    confirmed:true
  }
  const label = published?'Delete article':'Delete draft'
  const effect = published
    ? 'All published languages and any saved draft will be removed when the production site deploys the update.'
    : 'The private draft will be deleted. Any published version will stay online.'
  const unsaved = writing && selected.slug===post.slug
    ? ' Unsaved edits in this editor will also be discarded.'
    : ''
  $('#delete-title').textContent=label+'?'
  $('#delete-description').textContent='“'+title+'” '+effect+unsaved
  $('#delete-status').textContent=''
  $('#confirm-delete').textContent=label
  $('#delete-article').showModal()
}
$('#cancel-delete').onclick=()=>$('#delete-article').close()
$('#delete-article').oncancel=event=>{ if(deleting) event.preventDefault() }
$('#delete-from-editor').onclick=()=>{
  const post=source==='published'?articles.published.find(item=>item.slug===selected.slug):selected
  if(!post)return fail(Error('Refresh Articles and reopen the article before deleting.'))
  confirmDeletion({
    ...post,
    status:source==='published'?'Published':'Draft',
    title:(selected[lang]||Object.keys(portfolioAdmin.locales).map(code=>selected[code]).find(Boolean))?.title||selected.slug,
    titles:{},
    updated:selected.updated
  })
}
$('#delete-form').onsubmit=async event=>{
  event.preventDefault()
  if (!pendingDeletion || deleting) return
  const target=pendingDeletion
  const button=$('#confirm-delete'), cancel=$('#cancel-delete')
  deleting=button.disabled=cancel.disabled=true
  $('#delete-status').textContent='Deleting…'
  try {
    const result=await request('article',target,'DELETE')
    $('#delete-article').close()
    if (selected.slug===target.slug && (target.source==='published'||source==='draft')) await fill()
    const message=result.commit?'Article deleted. The production site is deploying the update.':
      target.source==='draft'?'Draft deleted.':'Article already removed.'
    const feedback=message+(result.draftCleanupFailed?' The private draft is still in the library.':'')
    try {
      await showSection('articles')
      $('#query').focus()
      adminStatus.textContent=feedback
    } catch(error) {
      adminStatus.textContent=feedback+' Refresh Articles to update the list. '+error.message
    }
  } catch(error) {
    $('#delete-status').textContent=error.message
  } finally {
    deleting=button.disabled=cancel.disabled=false
  }
}

function setBlob(image,blob) {
  const url=URL.createObjectURL(blob)
  const release=()=>URL.revokeObjectURL(url)
  image.addEventListener('load',release,{once:true})
  image.addEventListener('error',release,{once:true})
  image.src=url
}
function changeLang(code){
  lang=code
  for(const btn of document.querySelectorAll('[data-lang]'))pressed(btn,btn.dataset.lang===lang)
  for(const [key,edition] of Object.entries(editions))edition.hidden=key!==lang
}
function values(edition) {
  const record=Object.fromEntries([...edition.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value.trim()]))
  if(!record.searchTitle)delete record.searchTitle
  return record
}
function updateMediaSource() {
  const upload=mediaForm.elements.source.value==='upload'
  const video=mediaTarget?.kind==='video'
  $('#media-url').hidden=upload
  $('#media-file').hidden=!upload
  mediaForm.elements.url.required=!upload
  mediaForm.elements.file.required=upload
  $('#media-hint').textContent=upload
    ? video?'MP4 or WebM · 24 MB per clip':'JPEG, PNG or WebP · 8 MB per image'
    : video?'Use a YouTube, Vimeo or direct video URL.':'Use a direct HTTPS image URL.'
}
async function loadPreviewMedia(article,staged) {
  for(const [path,nodes] of staged){
    if(!article.isConnected)break
    let url=new URL(path,site).href
    try {
      const blob=await request('media?path='+encodeURIComponent(path))
      if(!article.isConnected)break
      url=URL.createObjectURL(blob)
      previewUrls.add(url)
    } catch {}
    if(article.isConnected)for(const node of nodes)node.src=url
  }
}
function openMedia(kind,body) {
  mediaTarget={kind,body,start:body.selectionStart,end:body.selectionEnd}
  mediaForm.reset()
  mediaStatus.textContent=''
  $('#insert-media-title').textContent=kind==='video'?'Insert video':'Insert image'
  $('#media-description-label').textContent=kind==='video'?'Video title':'Alternative text'
  mediaForm.elements.file.accept=kind==='video'?'video/mp4,video/webm':'image/jpeg,image/png,image/webp'
  updateMediaSource()
  mediaDialog.showModal()
}
mediaForm.elements.source.onchange=updateMediaSource
$('#cancel-media').onclick=()=>mediaDialog.close()
mediaDialog.oncancel=event=>{if(uploadingMedia)event.preventDefault()}
mediaForm.onsubmit=async event=>{
  event.preventDefault()
  if(!mediaTarget || uploadingMedia)return
  const button=event.submitter, fieldsMedia=mediaForm.elements
  const {kind,body,start,end}=mediaTarget
  const video=kind==='video'
  const upload=fieldsMedia.source.value==='upload'
  const description=fieldsMedia.description.value.trim()
  if(!description){mediaStatus.textContent='Add a description for this media.';return}
  uploadingMedia=button.disabled=$('#cancel-media').disabled=true
  mediaStatus.textContent=upload?'Uploading…':''
  try{
    let path
    if(upload){
      const slug=fields.slug.value.trim()
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Set the article URL slug before uploading a file.')
      const file=fieldsMedia.file.files[0]
      const limit=video?24:8
      if(file.size>limit*1024*1024)throw Error('Choose a file up to '+limit+' MB.')
      const mime={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'}[file.name.split('.').at(-1).toLowerCase()]
      if(!mime?.startsWith(video?'video/':'image/'))throw Error('Choose a supported '+kind+' file.')
      const asset=await request('media?slug='+encodeURIComponent(slug),new Blob([file],{type:mime}))
      path=asset.path
    }else{
      const url=new URL(fieldsMedia.url.value)
      if(url.protocol!=='https:'||url.username||url.password)throw Error('Use a public HTTPS link.')
      path=url.href
    }
    const text=description.replace(/[\\\[\]]/g,'\\$&')
    const markdown='\n\n!['+text+'](<'+path+'>'+ (video?' "video"':'')+')\n\n'
    if(body.value.length-end+start+markdown.length>body.maxLength)throw Error('This article has reached its text limit.')
    body.setRangeText(markdown,start,end,'end')
    body.dispatchEvent(new Event('input',{bubbles:true}))
    mediaDialog.close()
    body.focus()
  }catch(error){mediaStatus.textContent=error.message}
  finally{uploadingMedia=button.disabled=$('#cancel-media').disabled=false}
}
function updateEdition(edition) {
  const {body,title,searchTitle,description,alt}=values(edition)
  const words=body?body.split(/\s+/).length:0
  edition.querySelector('.reading').textContent=`${words} words · ${Math.ceil(words/210)} min read · ${description.length}/220 description characters`
  edition.querySelector('.snippet small').textContent=site+portfolioAdmin.locales[edition.lang].prefix+'blog/'+(fields.slug.value||'…')+'/'
  edition.querySelector('.snippet strong').textContent=searchTitle||title||'Article title'
  edition.querySelector('.snippet p').textContent=description||'Your search description will appear here.'
  const problems=[title.length<3&&'title (3+ characters)',description.length<20&&'description (20+)',alt.length<4&&'image description (4+)',body.length<60&&'body (60+)'].filter(Boolean)
  edition.querySelector('.checks').textContent=problems.length?'Still needed for this language — '+problems.join(', '):'✓ Title, description, image text and body meet the length requirements.'
}
for(const code of Object.keys(portfolioAdmin.locales)){
  const edition=$('#edition').content.firstElementChild.cloneNode(true)
  edition.lang=code
  const body=edition.querySelector('[data-field=body]')
  for(const [text,start,end=''] of [['H2','## '],['Bold','**','**'],['Italic','*','*'],['Link','[','](https://)'],['List','- '],['Quote','> ']]) {
    edition.querySelector('.format').append(action(text,()=>{
      const a=body.selectionStart,b=body.selectionEnd
      body.setRangeText(start+body.value.slice(a,b)+end,a,b,'end')
      body.focus()
      body.setSelectionRange(a+start.length,b+start.length)
      body.dispatchEvent(new Event('input',{bubbles:true}))
    }))
  }
  edition.querySelector('.format').append(action('Add image',()=>openMedia('image',body)),action('Add video',()=>openMedia('video',body)))
  editions[code]=edition
  $('#editions').append(edition)
  $('[data-lang='+code+']').onclick=()=>changeLang(code)
}
async function updateCover() {
  const img=$('#cover')
  const file=fields.file.files[0]
  img.hidden=false
  if(file)setBlob(img,file)
  else if(fields.project.value)img.src=new URL('assets/'+fields.project.value+'.webp',site)
  else if(selected.hasUpload)setBlob(img,await request('image?slug='+selected.slug))
  else if(selected.image)img.src=new URL(selected.image,site)
  else {img.hidden=true;img.removeAttribute('src')}
}
form.oninput=event=>{
  writing=true
  $('#new').lastChild.textContent='Resume edit'
  notice.textContent='Unsaved changes · Save a draft before publishing.'
  $('#publish').disabled=true
  if(event.target===fields.file||event.target===fields.project){
    if(event.target===fields.file)fields.project.value=''
    else fields.file.value=''
    updateCover().catch(fail)
  }
  for(const edition of Object.values(editions))updateEdition(edition)
}
async function fill(post={},mode,initial){
  form.reset()
  selected=post
  source=mode
  fields.slug.value=post.slug||''
  fields.slug.readOnly=Boolean(post.slug)
  fields.series.value=post.series||'Agile'
  fields.tags.value=post.tags?.join(', ')||''
  for(const [code,edition] of Object.entries(editions)){
    for(const input of edition.querySelectorAll('[data-field]')) input.value=post[code]?.[input.dataset.field]||''
    updateEdition(edition)
  }
  writing=false
  $('#new').lastChild.textContent='New article'
  changeLang(initial||Object.keys(editions).find(code=>post[code])||'en')
  $('#article-title').textContent=mode==='published'?'Edit article':mode==='draft'?'Edit draft':'New article'
  notice.textContent=mode==='published'?'Published · Save your changes as a draft to review them.':mode==='draft'?'Saved draft · Only visible to you and authorized agents.':'Write in English, Georgian, Ukrainian or any combination. Leave unused languages blank.'
  $('#publish').disabled=busy||mode!=='draft'
  $('#delete-from-editor').hidden=!mode
  await updateCover()
}
async function openArticle(row){
  if(busy)return
  if(writing&&!row&&active!=='writer')return showSection('writer')
  if(writing&&!confirm('Discard unsaved article edits?'))return
  if(!articles)await loadArticles()
  if(fields.project.options.length===1)for(const [key,name] of Object.entries(articles.imageChoices)) fields.project.add(new Option(name,key))
  const mode=row?.status.toLowerCase()
  if(mode==='published'&&articles.drafts.some(d=>d.slug===row.slug)){
    if(!confirm('This article has unpublished edits. Open its draft?'))return
    return openArticle({...row,status:'Draft'})
  }
  const post=row?await request('article?'+new URLSearchParams({slug:row.slug,source:mode})):{}
  await fill(post,mode,post[$('#edition-filter').value]?$('#edition-filter').value:null)
  await showSection('writer')
}
for(const id of ['#new','#create','#compose'])$(id).onclick=()=>openArticle().catch(fail)
$('#back').onclick=()=>showSection('articles').catch(fail)
async function runEditor(task){
  if(busy)return
  busy=true
  const controls=[...form.elements].filter(input=>!input.disabled)
  controls.forEach(input=>input.disabled=true)
  try {await task()}catch(error){notice.textContent=error.message}
  finally{
    busy=false
    controls.forEach(input=>input.disabled=false)
    $('#publish').disabled=source!=='draft'||writing
  }
}
form.onsubmit=event=>{
  event.preventDefault()
  runEditor(async()=>{
    notice.textContent='Saving…'
    const input={revision:source==='draft'?selected.saved:null,slug:fields.slug.value,series:fields.series.value,tags:fields.tags.value.split(',').map(tag=>tag.trim().replace(/^#/,'')).filter(Boolean)}
    if(source==='published'&&!writing)throw Error('Change the article before saving a new draft.')
    if(!source && libraryRows(await loadArticles()).some(row=>row.slug===input.slug))throw Error('This slug is already in use. Open that article or choose a new slug.')
    if(source==='published')input.publishedVersion=selected.updated
    for(const [key,edition] of Object.entries(editions)){
      const record=values(edition)
      if(Object.values(record).some(Boolean))input[key]=record
    }
    if(!Object.keys(editions).some(code=>input[code]))throw Error('Add at least one language.')
    const file=fields.file.files[0]
    if(file?.size>8388608)throw Error('Use an image up to 8 MB.')
    if(file)input.image={base64:await new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(file)
    })}
    if(fields.project.value)input.image={project:fields.project.value}
    const saved=await request('draft',input)
    await fill(saved,'draft',lang)
    notice.textContent='Draft saved. Review the preview before publishing.'
    await loadArticles()
  })
}
$('#preview-btn').onclick=()=>runEditor(async()=>{
  const {title,description,alt,body}=values(editions[lang])
  if(!body)throw Error('Add text in the selected language to preview it.')
  const data=await request('render',{body,lang})
  const article=el('article')
  article.lang=lang
  article.append(el('h1',title||'Untitled article'))
  if(description)article.append(el('p',description,'preview-deck'))
  if(!$('#cover').hidden){
    const image=$('#cover').cloneNode()
    image.removeAttribute('id')
    image.className='preview-cover'
    image.alt=alt
    if(selected.hasUpload||fields.file.files.length){
      if(fields.file.files.length)setBlob(image,fields.file.files[0])
      else if(!fields.project.value)setBlob(image,await request('image?slug='+selected.slug))
    }
    article.append(image)
  }
  // The server renders with raw HTML disabled and validates all media URLs.
  const content=document.createElement('template')
  content.innerHTML=data.html
  const staged=new Map()
  for(const node of content.content.querySelectorAll('[data-article-asset]')){
    const path=node.dataset.articleAsset
    node.removeAttribute('src')
    if(!staged.has(path))staged.set(path,[])
    staged.get(path).push(node)
  }
  const copy=el('div',undefined,'preview-copy')
  copy.append(content.content)
  article.append(copy)
  $('#preview-language').textContent=portfolioAdmin.locales[lang].name
  previewBody.replaceChildren(article)
  previewDialog.showModal()
  previewDialog.scrollTop=0
  void loadPreviewMedia(article,staged)
})
$('#close-preview').onclick=()=>previewDialog.close()
previewDialog.onclose=()=>{
  previewBody.replaceChildren()
  for(const url of previewUrls)URL.revokeObjectURL(url)
  previewUrls.clear()
}
$('#publish').onclick=()=>runEditor(async()=>{
  if(writing||source!=='draft'||!confirm('Publish “'+selected.slug+'” on the public site?'))return
  notice.textContent='Building and publishing…'
  const result=await request('publish',{slug:selected.slug,confirmed:true,revision:selected.saved})
  source='published'
  selected=await request('article?slug='+selected.slug+'&source=published')
  notice.textContent=result.commit?'Pushed '+result.commit.slice(0,7)+'. Production is deploying.':'Already published.'
  for(const [key,url] of Object.entries(result.urls)){
    const link=el('a',' Open '+key.toUpperCase()+' ↗')
    link.href=url
    link.target='_blank'
    link.rel='noopener'
    notice.append(link)
  }
  await loadArticles()
})
