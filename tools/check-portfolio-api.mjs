import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright'
import { base, email } from './content.mjs'
import { languages, localePath, locales } from './locales.mjs'
import { hashPassword } from './portfolio-auth.mjs'
import { takeLock } from './blog-editor.mjs'
import { dailyBackup } from './portfolio-backup.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const tempRoot = tmpdir()
const fixture = await mkdtemp(join(tempRoot,'portfolio-api-test-'))
const remote=join(fixture,'repository.git'), repo=join(fixture,'repo')
const origin = new URL(base).origin
const api = 'http://127.0.0.1:4331/'
const password = randomBytes(20).toString('base64url')
const exec = promisify(execFile)
let child,browser,page
async function request(path,{token,body,country,method=body?'POST':'GET',expected=200}={}) {
  const result = await fetch(new URL(path,api),{method,headers:{
    Origin:origin,'User-Agent':'Mozilla/5.0 Portfolio Verification',
    ...(country?{'CF-IPCountry':country}:{}),
    ...(token?{Authorization:'Bearer '+token}:{}),
    ...(body?{'Content-Type':'application/json'}:{})
  },body:body?JSON.stringify(body):undefined})
  const value = result.status!==204?await result.json():undefined
  assert.equal(result.status,expected,path+' '+JSON.stringify(value??null).slice(0,300))
  return value
}
try {
  await exec('git',['clone','--local','--bare',root,remote])
  await exec('git',['clone',remote,repo])
  await symlink(join(root,'node_modules'),join(repo,'node_modules'),'junction')
  child=spawn(process.execPath,[join(repo,'tools','portfolio-api.mjs')],{
    env:{...process.env,PORTFOLIO_API_PORT:'4331',PORTFOLIO_EDITOR_DATA:join(fixture,'data'),
      PORTFOLIO_PASSWORD_HASH:await hashPassword(password),PORTFOLIO_VISITOR_SALT:randomBytes(32).toString('hex')},
    stdio:['ignore','pipe','inherit']
  })
  await once(createInterface({input:child.stdout}),'line',{signal:AbortSignal.timeout(12000)})
  await request('analytics',{expected:401})
  await request('login',{body:{email,password:'invalid'},expected:401})
  const {token} = await request('login',{body:{email,password}})
  const first = randomUUID()
  for (const [visitor,path,country] of [[first,'','GE'],[first,'blog/','GE'],[randomUUID(),'','XX']]) {
    await request('view',{body:{visitor,path:new URL(path,base).pathname},country,expected:204})
  }
  const report = await request('analytics',{token})
  assert.equal(report.views,3)
  assert.equal(report.visitors,2)
  assert.equal(report.days.at(-1).views,3)
  assert.equal(report.hours.reduce((n,h)=>n+h.views,0),3)
  assert.equal(report.languages[0].views,3)
  assert.equal(report.browsers[0].views,3)
  assert.deepEqual(report.countries.map(({name,views,visitors})=>({name,views,visitors})),[
    {name:'GE',views:2,visitors:1},{name:'',views:1,visitors:1}
  ])
  // Contact clicks: one per visitor and link within a few seconds, and only known links.
  const contactClick = {visitor:first,path:new URL(base).pathname,contact:'cv_download'}
  await request('click',{body:contactClick,expected:204})
  await request('click',{body:contactClick,expected:204})
  await request('click',{body:{...contactClick,visitor:randomUUID(),path:new URL('ka/privacy/',base).pathname},expected:204})
  await request('click',{body:{...contactClick,contact:'other'},expected:400})
  assert.deepEqual((await request('analytics',{token})).clicks,[
    {name:'cv_download',clicks:2,visitors:2},{name:'linkedin_click',clicks:0,visitors:0},{name:'email_click',clicks:0,visitors:0}
  ])
  await request('backup',{expected:401})
  const exported = await request('backup',{token})
  assert.equal(exported.views.length,3)
  assert.equal(exported.clicks.length,2)
  assert(!JSON.stringify(exported).includes('digest'))
  const today = new Date().toISOString().slice(0,10)
  const nightly = new DatabaseSync(join(fixture,'data','backups','portfolio-'+today+'.sqlite'),{readOnly:true})
  assert.equal(nightly.prepare('SELECT count(*) AS n FROM views').get().n,0)
  nightly.close()
  const sample = join(fixture,'backup-sample'), source = new DatabaseSync(':memory:')
  source.exec('CREATE TABLE views(n INTEGER)')
  await mkdir(join(sample,'drafts'),{recursive:true})
  await writeFile(join(sample,'drafts','one.json'),'{}')
  for (let i=1; i<=16; i++) await dailyBackup(source,sample,new Date(Date.UTC(2026,0,i)))
  source.close()
  const kept = await readdir(join(sample,'backups'))
  assert.equal(kept.length,28)
  assert(kept.includes('portfolio-2026-01-16.sqlite') && kept.includes('drafts-2026-01-03') && !kept.includes('drafts-2026-01-02'))
  const traffic = await request('keys',{token,body:{label:'Analytics test',scope:'analytics:read',days:1},expected:201})
  const draft = await request('keys',{token,body:{label:'Draft test',scope:'blog:draft',days:1},expected:201})
  await request('analytics',{token:traffic.token})
  await request('articles',{token:traffic.token,expected:403})
  await request('keys',{token:draft.token,expected:403})
  await request('publish',{token:draft.token,body:{slug:'test',confirmed:true},expected:403})
  const keys = await request('keys',{token})
  assert(!JSON.stringify(keys).includes(traffic.token))
  await request('keys?id='+keys.find(key=>key.scope==='analytics:read').id,{method:'DELETE',token,expected:204})
  await request('analytics',{token:traffic.token,expected:401})
  const copy = await request('copy',{token})
  const edited = structuredClone(copy)
  edited.en.contactHeading = 'Contact from the API fixture'
  edited.en.projects[0].action = 'An edited project story & "quote"'
  edited.ka.jobs[0].role = 'ახალი პოზიცია'
  edited.en.labels.menu = 'Menu "button"'
  const invalid=structuredClone(copy)
  invalid.en.projects[0].url='javascript:alert(1)'
  await request('copy',{token,body:{copy:invalid,expected:copy,confirmed:true},expected:400})
  // A lock held by a running process blocks publishing. One left by a stopped process does not.
  const lockFile = join(fixture,'data','publish.lock')
  await writeFile(lockFile,String(process.pid))
  await request('copy',{token,body:{copy:edited,expected:copy,confirmed:true},expected:400})
  const stopped = spawn(process.execPath,['-e',''])
  await once(stopped,'exit')
  await writeFile(lockFile,String(stopped.pid))
  const sampleLock = join(fixture,'sample.lock')
  await writeFile(sampleLock,String(stopped.pid))
  const attempts = await Promise.allSettled(Array.from({length:6},()=>takeLock(sampleLock)))
  const winners = attempts.filter(attempt=>attempt.status==='fulfilled')
  assert.equal(winners.length,1,'Exactly one publish may replace an abandoned lock.')
  await assert.rejects(takeLock(sampleLock),/already running/)
  await writeFile(sampleLock,process.ppid+' another')
  await winners[0].value()
  assert.equal(await readFile(sampleLock,'utf8'),process.ppid+' another')
  const update = await request('copy',{token,body:{copy:edited,expected:copy,confirmed:true}})
  assert.equal(update.status,'pushed')
  assert.equal((await request('copy',{token})).en.contactHeading,edited.en.contactHeading)
  const output=async file=>(await exec('git',['--git-dir',remote,'show','main:'+file])).stdout
  assert.match(await output('work/technewslist/index.html'),/An edited project story &amp; &quot;quote&quot;/)
  assert.match(await output('ka/index.html'),/ახალი პოზიცია/)
  assert.match(await output('index.html'),/Menu &quot;button&quot;/)
  await request('copy',{token,body:{copy:{...copy,en:{...copy.en,intro:'Conflicting change'}},expected:copy,confirmed:true},expected:400})

  // The API fixture uses a private bare repository. Exercise an empty Git tree
  // and the first publication in all languages with the same scope used by MCP.
  assert.equal((await exec('git',['-C',repo,'remote','get-url','origin'])).stdout.trim().replaceAll('\\','/'),remote.replaceAll('\\','/'))
  for (const entry of (await request('articles',{token})).published) {
    await request('article',{token,method:'DELETE',body:{
      source:'published',slug:entry.slug,revision:entry.updated,draftRevision:null,confirmed:true
    }})
  }
  assert.equal((await exec('git',['--git-dir',remote,'ls-tree','main','--','blog-content'])).stdout,'')
  const publisher=await request('keys',{token,body:{label:'Publishing test',scope:'blog:publish',days:1},expected:201})
  const example={
    slug:'start-with-the-booking',series:'Product',tags:['Test'],image:{project:'smartbookly'},
    en:{title:'A booking test',description:'A test of first publication on an empty site.',
      alt:'Calendar view',body:'An article for the publishing test. This paragraph checks the multilingual blog.'},
    ka:{title:'ჯავშნის ტესტი',description:'ცარიელ ბლოგში პირველი სტატიის გამოქვეყნების ტესტი.',
      alt:'კალენდარი',body:'ეს ჩანაწერი ამოწმებს პირველი სტატიის გამოქვეყნებას ბლოგის სამივე ენობრივ ვერსიაში.'},
    uk:{title:'Тест бронювання',description:'Перевірка першої публікації на порожньому сайті.',
      alt:'Календар бронювань',body:'Цей матеріал перевіряє першу публікацію українською мовою в блозі портфоліо.'}
  }
  const mimeType='image/jpeg'
  const coverBytes=await readFile(join(repo,'assets/blog/start-with-the-booking.jpg'))
  const jpegDataUri='data:'+mimeType+';base64,'+coverBytes.toString('base64')
  const firstDraft=await request('draft',{token:publisher.token,body:{
    ...example,mode:'create',image:{base64:jpegDataUri,mimeType}
  }})
  assert(firstDraft.hasUpload)
  const firstPush=await request('publish',{token:publisher.token,body:{slug:example.slug,revision:firstDraft.saved,confirmed:true}})
  assert.equal(firstPush.action,'created')
  await request('draft',{token:draft.token,body:{...example,mode:'create'},expected:409})
  await request('draft',{token:draft.token,body:{...example,slug:'missing-slug',mode:'update'},expected:404})
  await request('draft',{token:draft.token,method:'PATCH',body:{slug:example.slug,revision:null,en:{title:'Stale edit'}},expected:200})
  const currentDraft=await request('article?slug='+example.slug,{token:draft.token})
  await request('draft',{token:draft.token,method:'PATCH',body:{slug:example.slug,revision:null,tags:[]},expected:409})
  const patch={slug:example.slug,revision:currentDraft.saved,en:{title:example.en.title,description:'An updated description for this English article.'},tags:['Partial update']}
  const merged=await request('draft',{token:draft.token,method:'PATCH',body:patch})
  assert.equal(merged.image,firstDraft.image)
  assert.deepEqual(merged.ka,example.ka)
  assert.deepEqual(merged.uk,example.uk)
  assert.deepEqual(merged.en,{...example.en,...patch.en})
  const changed=await request('publish',{token:publisher.token,body:{slug:example.slug,revision:merged.saved,confirmed:true}})
  assert.equal(changed.action,'updated')
  await request('draft?slug='+example.slug+'&revision='+encodeURIComponent(firstDraft.saved),{token:draft.token,method:'DELETE',expected:400})
  assert.equal((await request('draft?slug='+example.slug+'&revision='+encodeURIComponent(merged.saved),{token:draft.token,method:'DELETE'})).status,'deleted')
  assert.equal((await request('draft?slug='+example.slug,{token:draft.token,method:'DELETE'})).status,'already-deleted')
  await request('article?slug='+example.slug,{token:draft.token,expected:404})
  const currentPublic=await request('article?source=published&slug='+example.slug,{token:draft.token})
  assert.equal(currentPublic.image,firstDraft.image)
  assert.deepEqual(currentPublic.ka,example.ka)
  const noImage = {...example,mode:'update',publishedVersion:currentPublic.updated}
  delete noImage.image
  const textOnly = await request('draft',{token:draft.token,body:noImage})
  assert.equal(textOnly.image,firstDraft.image)
  await request('draft?slug='+example.slug,{token:draft.token,method:'DELETE'})
  await request('draft',{token:draft.token,body:{...example,slug:'bad-image',image:{
    base64:jpegDataUri,mimeType:'image/png'
  }},expected:400})
  for (const lang of languages) {
    const prefix=localePath(lang)
    for (const path of ['index.html','blog/index.html','blog/feed.xml','blog/'+example.slug+'/index.html']) {
      assert((await output(prefix+path)).includes(example[lang].title),prefix+path)
    }
  }
  await request('draft',{token,body:{...example,slug:'where-work-waits',en:{...example.en,title:'Related test article'}}})
  await request('publish',{token,body:{slug:'where-work-waits',confirmed:true}})

  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
  // The public page names where a visit came from. Every request stays in this test.
  const visitContext=await browser.newContext()
  const visitPage=await visitContext.newPage()
  let sentView
  await visitContext.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.pathname.endsWith('/portfolio-api/view')){
      sentView(route.request().postDataJSON().referrer)
      return route.fulfill({status:204})
    }
    if(url.origin===origin&&url.pathname==='/assets/site.js')return route.fulfill({path:join(repo,'assets','site.js')})
    if(url.origin===origin&&url.pathname==='/')return route.fulfill({path:join(repo,'index.html')})
    return route.abort()
  })
  for(const [query,referer,expected] of [
    ['','https://www.google.com/','www.google.com'],['?fbclid=abc','','facebook.com'],['?utm_source=LinkedIn','https://t.co/','linkedin'],
    ['?utm_source=not%20valid','','direct'],['','','direct']
  ]){
    const sent=new Promise((resolve,reject)=>{sentView=resolve;setTimeout(()=>reject(Error('No visit sent for '+query)),8000).unref()})
    await visitPage.goto(base+query,referer?{referer}:{})
    assert.equal(await sent,expected)
  }
  await visitContext.close()
  const context=await browser.newContext()
  page=await context.newPage()
  await page.setViewportSize({width:1440,height:980})
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>console.error(e))
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  await page.route(new URL('assets/**',base).href,async route=>{
    const path=new URL(route.request().url()).pathname.slice(new URL(base).pathname.length)
    if (path.startsWith('assets/blog/')) {
      try {
        const {stdout}=await exec('git',['--git-dir',remote,'show','main:'+path],{encoding:'buffer'})
        return await route.fulfill({contentType:'image/jpeg',body:stdout})
      } catch { return route.fulfill({status:404}) }
    }
    return route.fulfill({path:join(repo,path)})
  })
  await page.route(new URL('admin/**',base).href,route=>{
    const path=new URL(route.request().url()).pathname.split('/admin/')[1]||'index.html'
    if(path==='config.js') return route.fulfill({contentType:'text/javascript',body:'globalThis.portfolioAdmin='+JSON.stringify({api:'https://api.example.test/',site:base,locales})})
    return route.fulfill({path:join(repo,'admin',path)})
  })
  await page.route('https://api.example.test/**',async route=>{
    const response=await route.fetch({url:route.request().url().replace('https://api.example.test/',api)})
    await route.fulfill({response})
  })
  await page.goto(new URL('admin/',base).href)
  await page.getByLabel('Password',{exact:true}).fill(password)
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  const click=name=>page.getByRole('button',{name,exact:true}).first().click()
  const shot=async name=>{
    for(const width of [1440,375,320,1024]){
      await page.setViewportSize({width,height:980})
      await page.evaluate(()=>document.fonts.ready)
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      if (overflow>1)console.error(name,width,overflow,await page.evaluate(()=>[...document.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>innerWidth+1).slice(0,10).map(n=>n.tagName+'.'+n.className)))
      if(process.env.PORTFOLIO_SCREENSHOTS&&[1440,375].includes(width)) await page.screenshot({path:join(tempRoot,'portfolio-'+name+width+'.png')})
      assert(overflow<=1,name+' overflow at '+width)
    }
    await page.setViewportSize({width:1440,height:980})
  }
  await page.getByRole('heading',{name:'Daily traffic'}).waitFor()
  await page.getByRole('heading',{name:'Visitor countries'}).waitFor()
  assert.match(await page.locator('.rank').filter({hasText:'Contact clicks'}).innerText(),/CV downloads\s+2 clicks · 2 unique/)
  const reads=page.locator('.reads')
  await reads.getByRole('heading',{name:'Blog post reads'}).waitFor()
  assert(await reads.locator('tbody tr').count()<=5)
  assert.match(await page.locator('.sources').innerText(),/Google\s+0 visits[\s\S]*LinkedIn\s+0 visits[\s\S]*Facebook\s+0 visits/)
  await page.getByText('Georgia (GE)',{exact:true}).waitFor()
  await page.getByRole('button',{name:'All countries →'}).click()
  await page.getByRole('button',{name:'Export countries CSV'}).waitFor()
  const countriesDownload=page.waitForEvent('download')
  await page.getByRole('button',{name:'Export countries CSV'}).click()
  assert((await countriesDownload).suggestedFilename().startsWith('portfolio-countries-'))
  await page.getByRole('button',{name:'Dashboard',exact:true}).click()
  await reads.getByRole('button',{name:'All posts →'}).waitFor()
  await page.locator('.plot').focus()
  await page.keyboard.press('End')
  assert.match(await page.locator('.tooltip').textContent(),/3 views/)
  await page.locator('.plot').blur()
  const shareBox=page.locator('.share'), shareLink=shareBox.getByLabel('Link to share')
  await shareBox.getByRole('button',{name:'LinkedIn',exact:true}).click()
  assert.equal(await shareLink.inputValue(),base+'?utm_source=linkedin')
  await shareBox.getByLabel('Page to share').selectOption('where-work-waits')
  await shareBox.getByLabel('Language to share').selectOption('ka')
  await shareBox.getByRole('button',{name:'Facebook',exact:true}).click()
  assert.equal(await shareLink.inputValue(),new URL('ka/blog/where-work-waits/',base).href+'?utm_source=facebook')
  await shot('home')
  await click('Analytics')
  await page.locator('.reports .reads').waitFor()
  // Reads in different languages belong to the same post, and posts without reads are listed too.
  const published=(await request('articles',{token})).published
  const [readPost]=published, reader=randomUUID()
  const readsBefore=(await request('analytics',{token})).articles.find(row=>row.name==='/blog/'+readPost.slug+'/')?.views||0
  for(const [visitor,path] of [[reader,'blog/'],[reader,'ka/blog/'],[randomUUID(),'blog/']]) {
    await request('view',{body:{visitor,path:new URL(path+readPost.slug+'/',base).pathname},expected:204})
  }
  for(const referrer of ['www.google.com','google.com.ge','com.linkedin.android','lnkd.in','l.facebook.com','direct','news.example.test']) {
    await request('view',{body:{visitor:randomUUID(),path:new URL(base).pathname,referrer},expected:204})
  }
  await click('30 days')
  const sources=page.locator('.reports .sources')
  await sources.getByText('news.example.test',{exact:true}).waitFor()
  assert.match(await sources.innerText(),/Google\s+2 visits · 29%[\s\S]*LinkedIn\s+2 visits · 29%[\s\S]*Facebook\s+1 visit · 14%/)
  assert.match(await sources.innerText(),/Direct link or unknown\s+1 visit/)
  const postRow=reads.locator('tbody tr').filter({hasText:readPost.title})
  await postRow.locator('td').nth(1).filter({hasText:new RegExp('^'+(readsBefore+3)+'$')}).waitFor()
  assert.equal(await postRow.locator('td').nth(4).textContent(),String(readsBefore+3))
  if(!readsBefore)assert.equal(await postRow.locator('td').nth(2).textContent(),'2')
  assert(await reads.locator('tbody tr').count()>=published.length)
  for(const post of published)assert.equal(await reads.locator('tbody td:first-child').getByText(post.title,{exact:true}).count(),1)
  await click('Today')
  await page.getByText('Hourly traffic',{exact:true}).waitFor()
  await shot('analytics')
  const download=page.waitForEvent('download')
  await click('Export CSV')
  assert((await download).suggestedFilename().endsWith('.csv'))
  await click('Articles')
  await page.locator('#library .post-name').first().waitFor()
  await shot('articles')
  const orderBefore=await request('article-order',{token})
  assert.deepEqual(orderBefore.articles.map(article=>article.slug),['where-work-waits','start-with-the-booking'])
  await request('article-order',{token:publisher.token,expected:403})
  await request('article-order',{token,body:{order:[example.slug,example.slug],revision:orderBefore.revision},expected:400})
  await click('Reorder articles')
  const orderDialog=page.getByRole('dialog',{name:'Public article order'})
  await orderDialog.getByRole('button',{name:'Move A booking test up'}).click()
  await orderDialog.getByRole('button',{name:'Publish order'}).click()
  await orderDialog.waitFor({state:'hidden',timeout:15000})
  await page.getByText('Order saved. Production is deploying the homepages and blog pages.',{exact:true}).waitFor({timeout:15000})
  const custom=await request('article-order',{token})
  assert.equal(custom.custom,true)
  assert.deepEqual(custom.articles.map(article=>article.slug),[example.slug,'where-work-waits'])
  await request('article-order',{token,body:{order:null,revision:orderBefore.revision},expected:400})
  for (const file of languages.flatMap(lang=>['index.html','blog/index.html'].map(path=>localePath(lang)+path))) {
    const html=await output(file)
    assert(html.indexOf('/'+example.slug+'/')>=0)
    assert(html.indexOf('/'+example.slug+'/')<html.indexOf('/where-work-waits/'),file)
  }
  // New articles stay below the arranged ones. Language filtering happens
  // before the homepage limit so each locale shows its own first three.
  for(const slug of ['additional-article','english-only']){
    const {ka,uk,...english}=example
    await request('draft',{token:publisher.token,body:{...(slug==='english-only'?english:example),slug,en:{...example.en,title:slug}}})
    await request('publish',{token:publisher.token,body:{slug,confirmed:true}})
  }
  const homepage=(await output('index.html')).split('<section class="section wrap" id="latest">')[1].split('</section>')[0]
  assert.match(homepage,/english-only/)
  assert.doesNotMatch(homepage,/additional-article/)
  assert.match(await output('ka/index.html'),/additional-article/)
  assert.doesNotMatch(await output('ka/index.html'),/english-only/)
  await click('Reorder articles')
  await orderDialog.getByRole('button',{name:'Use newest first'}).click()
  await orderDialog.getByRole('button',{name:'Publish order'}).click()
  await orderDialog.waitFor({state:'hidden',timeout:15000})
  await page.getByText('Order saved. Production is deploying the homepages and blog pages.',{exact:true}).waitFor({timeout:15000})
  assert.equal((await request('article-order',{token})).custom,false)
  await page.locator('#query').fill('booking')
  assert.equal(await page.locator('#library .post-name').count(),1)
  await page.locator('#library .post-name').first().click()
  await page.getByRole('heading',{name:'Edit article'}).waitFor()
  await shot('editor')
  await click('ქართული')
  await click('Preview')
  await page.locator('#preview article[lang=ka]').waitFor()
  await click('Close preview')
  await click('Українська')
  await click('Preview')
  await page.locator('#preview article[lang=uk]').waitFor()
  await click('Close preview')
  await click('English')
  await page.locator('[lang=en].edition [data-field=title]').fill('The revised article from the test')
  const englishBody=page.locator('[lang=en].edition [data-field=body]')
  await englishBody.press('Control+End')
  const media=page.locator('#insert-media')
  async function insertMedia(kind,{description,url,file}){
    await click('Add '+kind)
    if(file){
      await media.locator('[name=source]').selectOption('upload')
      await media.locator('[name=file]').setInputFiles(file)
    }else await media.locator('[name=url]').fill(url)
    await media.locator('[name=description]').fill(description)
    await media.getByRole('button',{name:'Insert into article'}).click()
    await media.waitFor({state:'hidden',timeout:15000}).catch(async error=>{
      throw Error(await media.locator('#media-status').textContent(),{cause:error})
    })
  }
  const clip=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas')
    canvas.width=96
    canvas.height=54
    const paint=canvas.getContext('2d')
    const stream=canvas.captureStream(15)
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
    const chunks=[]
    const done=new Promise(resolve=>recorder.onstop=resolve)
    recorder.ondataavailable=event=>chunks.push(event.data)
    recorder.start()
    for(const color of ['#ff905c','#191c21','#65d7c5']){
      paint.fillStyle=color
      paint.fillRect(0,0,96,54)
      await new Promise(resolve=>setTimeout(resolve,100))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach(track=>track.stop())
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))
  })
  await insertMedia('image',{description:'Uploaded calendar',file:{name:'calendar.jpg',mimeType:'image/jpeg',buffer:coverBytes}})
  await insertMedia('image',{description:'Linked project screenshot',url:base+'assets/smartbookly.webp'})
  await insertMedia('video',{description:'Uploaded clip',file:{name:'clip.webm',mimeType:'video/webm',buffer:Buffer.from(clip)}})
  await insertMedia('video',{description:'Linked video',url:'https://youtu.be/dQw4w9WgXcQ'})
  const staged=[...(await englishBody.inputValue()).matchAll(/assets\/blog\/media\/[^>]+/g)].map(match=>match[0])
  assert.equal(staged.length,2)
  for(const path of staged){
    await assert.rejects(output(path))
    await request('media?path='+encodeURIComponent(path),{expected:401})
  }
  await click('Save draft')
  await page.getByText(/Draft saved/).waitFor()
  await page.setViewportSize({width:390,height:740})
  await click('Preview')
  const preview=page.locator('#preview')
  await preview.getByRole('img',{name:'Uploaded calendar'}).waitFor()
  await page.waitForFunction(()=>document.querySelector('#preview img[alt="Uploaded calendar"]')?.src.startsWith('blob:'))
  await page.waitForFunction(()=>document.querySelector('#preview video')?.src.startsWith('blob:'))
  assert.equal(await preview.locator('iframe').count(),1)
  assert.match(await preview.locator('iframe').getAttribute('src'),/^https:\/\/www\.youtube-nocookie\.com\/embed\//)
  assert.equal(await preview.locator('.preview-copy').evaluate(node=>getComputedStyle(node).color),'rgb(231, 234, 240)')
  await preview.evaluate(node=>node.scrollTop=node.scrollHeight)
  assert(await preview.getByRole('button',{name:'Close preview'}).evaluate(button=>{
    const bounds=button.getBoundingClientRect()
    const pane=button.closest('dialog').getBoundingClientRect()
    return bounds.top>=pane.top&&bounds.bottom<=pane.bottom
  }))
  await click('Close preview')
  await page.setViewportSize({width:1440,height:980})
  await page.waitForFunction(()=>!document.querySelector('#publish').disabled)
  await request('publish',{token,body:{slug:'start-with-the-booking',revision:'2000-01-01T00:00:00.000Z',confirmed:true},expected:400})
  page.on('dialog',dialog=>dialog.accept())
  await click('Publish')
  await page.getByText(/Production is deploying/).waitFor({timeout:15000}).catch(async e=>{console.log(await page.locator('#notice').textContent());throw e})
  assert.match(await output('blog/start-with-the-booking/index.html'),/The revised article from the test/)
  const publishedMedia=await output('blog/start-with-the-booking/index.html')
  assert.match(publishedMedia,/alt="Linked project screenshot"/)
  assert.match(publishedMedia,/<video class="inline-video"/)
  for(const path of staged){
    assert(publishedMedia.includes('../../'+path))
    await exec('git',['--git-dir',remote,'cat-file','-e','main:'+path])
  }
  const slug='start-with-the-booking'
  const post=await request('article?source=published&slug='+slug,{token})
  const revised={slug,series:post.series,tags:post.tags,en:{...post.en,title:'Private edits'},ka:post.ka,uk:post.uk}
  const saved=await request('draft',{token,body:revised})
  const deletePrivate={slug,source:'draft',revision:saved.saved,confirmed:true}
  await request('article',{token:draft.token,method:'DELETE',body:deletePrivate,expected:403})
  await request('article',{token,method:'DELETE',body:{...deletePrivate,revision:post.published},expected:400})
  await click('Articles')
  const modal=page.locator('#delete-article')
  await page.getByRole('button',{name:'Delete draft Private edits',exact:true}).click()
  await modal.getByRole('button',{name:'Cancel',exact:true}).click()
  assert(await request('article?slug='+slug,{token}))
  await page.getByRole('button',{name:'Delete draft Private edits',exact:true}).click()
  await modal.getByRole('button',{name:'Delete draft',exact:true}).click()
  await page.getByText('Draft deleted.',{exact:true}).waitFor()
  assert.equal((await request('articles',{token})).drafts.length,0)
  assert.match(await output('blog/start-with-the-booking/index.html'),/The revised article from the test/)

  await request('draft',{token,body:revised})
  const live=await request('articles',{token})
  const target=live.published.find(article=>article.slug===slug)
  await request('article',{token,method:'DELETE',
    body:{slug,source:'published',revision:target.updated,draftRevision:null,confirmed:true},expected:400})
  await click('Refresh')
  await page.getByRole('button',{name:'Delete draft Private edits',exact:true}).waitFor()
  await page.getByRole('button',{name:'Delete published The revised article from the test',exact:true}).click()
  await modal.getByRole('button',{name:'Delete article',exact:true}).click()
  await modal.waitFor({state:'hidden',timeout:15000}).catch(async error=>{
    throw Error(await modal.locator('#delete-status').textContent(),{cause:error})
  })
  await page.getByText('Article deleted. The production site is deploying the update.',{exact:true}).waitFor({timeout:15000})
  const remaining=await request('articles',{token})
  assert(!remaining.published.some(article=>article.slug===slug))
  assert(!remaining.drafts.some(article=>article.slug===slug))
  for(const file of ['blog-content/'+slug+'.json',...languages.map(lang=>localePath(lang)+'blog/'+slug+'/index.html')]) {
    await assert.rejects(output(file))
  }
  for(const file of ['sitemap.xml','llms.txt','llms-full.txt',
    ...languages.flatMap(lang=>['index.html','blog/feed.xml','blog/index.html','blog/where-work-waits/index.html'].map(path=>localePath(lang)+path))]) {
    assert(!(await output(file)).includes('/'+slug+'/'),file+' still links to the deleted article')
  }
  await click('Site copy')
  await page.locator('#groups button').first().waitFor()
  await shot('copy')
  await click('Contact')
  assert.equal(await page.getByLabel('Contact heading',{exact:true}).first().inputValue(),edited.en.contactHeading)
  await page.locator('#find-copy').fill('An edited project')
  await page.locator('textarea[name="en.projects.0.action"]').fill('A project text update from the browser.')
  await click('Review changes (1)')
  await click('Publish site copy')
  await page.locator('#changes').waitFor({state:'hidden',timeout:15000})
  assert.match(await output('work/technewslist/index.html'),/A project text update from the browser/)
  await click('Consulting')
  await page.locator('textarea[name="en.consulting.ai.deliverables.0"]').fill('Review one real workflow')
  await page.locator('textarea[name="uk.consulting.ai.deliverables.0"]').fill('Оцінити один робочий процес')
  await click('Review changes (2)')
  await click('Publish site copy')
  await page.locator('#changes').waitFor({state:'hidden',timeout:15000})
  assert.match(await output('consulting/index.html'),/Review one real workflow/)
  assert.match(await output('uk/consulting/index.html'),/Оцінити один робочий процес/)
  assert.match(await output('llms-full.txt'),/Review one real workflow/)
  await click('API keys & guide')
  await page.getByRole('button',{name:'Generate token'}).waitFor()
  await shot('keys')
  await page.locator('#new-key [name=label]').fill('Browser analytics key')
  await page.locator('#new-key [name=scope]').selectOption('analytics:read')
  await click('Generate token')
  await page.getByText(/Token created/).waitFor()
  const browserKey=await page.locator('#token-output').inputValue()
  await request('analytics',{token:browserKey})
  await request('copy',{token:browserKey,expected:403})
  await page.locator('#keys li').filter({hasText:'Browser analytics key'}).getByRole('button',{name:'Revoke'}).click()
  await page.locator('#keys li').filter({hasText:'Browser analytics key'}).waitFor({state:'hidden'})
  await request('analytics',{token:browserKey,expected:401})
  await click('Sign out')
  await request('logout',{token,body:{},expected:204})
  await request('analytics',{token,expected:401})
  await page.getByRole('heading',{name:'Sign in'}).waitFor()
  console.log('Hosted sign-in, visitor counts, token scopes, revocation, dashboard, site copy and isolated Git publish passed.')
} finally {
  if(page) await page.unrouteAll({behavior:'ignoreErrors'})
  if(browser) await browser.close()
  if(child) child.kill()
  await rm(join(repo,'node_modules'),{force:true}).catch(()=>{})
  if(dirname(fixture)===tempRoot && fixture.startsWith(join(tempRoot,'portfolio-api-test-'))) {
    await rm(fixture,{recursive:true,force:true,maxRetries:3,retryDelay:200})
  }
}
