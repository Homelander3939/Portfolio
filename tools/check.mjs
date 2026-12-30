import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { base, profile } from './content.mjs'
import { articleLanguages, blogRoute, loadBlogOrder, loadPosts, orderBlogPosts } from './blog-content.mjs'
import { changedPages, folders, key, keyFile } from './indexnow.mjs'
import { consultingPath, consultingText, oldConsultingPath } from './consulting-page.mjs'
import { labText, productRoles } from './positioning.mjs'
import { languages, localePath } from './locales.mjs'

const root = new URL('../', import.meta.url)
const pages = [...readFileSync(new URL('sitemap.xml',root),'utf8').matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1])
const toFile = url => {
  const path = new URL(url)
  assert(path.href.startsWith(base),path.href)
  return new URL(path.href.slice(base.length).split(/[?#]/)[0]+(path.pathname.endsWith('/')?'index.html':''),root)
}
const blogPosts=loadPosts(fileURLToPath(root))
const displayOrder=orderBlogPosts(blogPosts,loadBlogOrder(fileURLToPath(root)))
assert.equal(new Set(pages).size,languages.length*(profile('en').projects.length+5)+blogPosts.reduce((total,post)=>total+articleLanguages(post).length,0))
// Cloudflare adds its own scripts under /cdn-cgi/. Crawlers should skip those and the private paths, and nothing else.
assert.deepEqual([...readFileSync(new URL('robots.txt',root),'utf8').matchAll(/^Disallow: (.*)$/gm)].map(m=>m[1]),['/admin/','/portfolio-api/','/cdn-cgi/'])
for(const folder of folders) assert.equal(readFileSync(new URL(keyFile(folder),root),'utf8'),key)
assert.deepEqual(changedPages('HEAD','HEAD'),[])
for(const lang of languages) {
  const moved=readFileSync(new URL(localePath(lang)+oldConsultingPath+'index.html',root),'utf8')
  assert(moved.includes('<link rel="canonical" href="'+base+localePath(lang)+consultingPath+'">')&&moved.includes('url=../../'+consultingPath))
  assert(!pages.includes(base+localePath(lang)+oldConsultingPath))
}
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--disable-gpu']})
const errors=[]
try {
  for(const js of [true,false]) {
    const context=await browser.newContext({javaScriptEnabled:js,reducedMotion:'reduce',colorScheme:'light'})
    // Serve the checked-out version under the real Pages subpath without network access.
    await context.route('**/*',async route=>{
      const url=route.request().url()
      // Embedded videos are external. Keep browser checks offline while retaining the iframe.
      if(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]+/.test(url)) {
        return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Video preview</title>'})
      }
      if(route.request().method()==='POST' && /\/portfolio-api\/(?:view|click)$/.test(url)) {
        return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':new URL(base).origin}})
      }
      if(!url.startsWith(base)||!existsSync(toFile(url))){
        errors.push('Missing or external resource '+url)
        return route.abort()
      }
      const file=fileURLToPath(toFile(url))
      if(!file.endsWith('.html')) return route.fulfill({path:file})
      // Chrome fetches prefetched pages outside this route, so it would open the live site instead of this version.
      const html=readFileSync(file,'utf8')
      const rules=JSON.parse(html.match(/<script type="speculationrules">(.*?)<\/script>/)?.[1]||'null')
      if(pages.includes(url)) assert(rules?.prefetch.length===1,url)
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html.replace(/<script type="speculationrules">.*?<\/script>/,'')})
    })
    const page=await context.newPage()
    page.on('pageerror',e=>errors.push(String(e)))
    for(const url of pages) {
      const lang=languages.find(code=>code!=='en'&&url.startsWith(base+localePath(code)))||'en'
      const isHome=url===base+localePath(lang)
      const post=blogPosts.find(post=>url===base+blogRoute(lang,post.slug))
      const isBlog=url===base+blogRoute(lang)
      const isPrivacy=url===base+localePath(lang)+'privacy/'
      const isConsulting=url===base+localePath(lang)+consultingPath
      const isWorks=url===base+localePath(lang)+'work/'
      await page.goto(url)
      const data=await page.evaluate(()=>({
        lang:document.documentElement.lang,
        h1:document.querySelectorAll('h1').length,
        canonical:document.querySelector('link[rel=canonical]').href,
        alternate:[...document.querySelectorAll('link[hreflang]')].map(n=>n.href),
        nodes:JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].map(n=>n['@type']),
        local:[...document.querySelectorAll('a[href],img[src],link[href],script[src],meta[property="og:image"]')].map(n=>n.href||n.src||n.content).filter(u=>u.startsWith(location.origin)),
        cards:document.querySelectorAll('.project').length
      }))
      assert.equal(data.lang,lang)
      assert.equal(data.h1,1)
      assert.equal(data.canonical,url)
      assert.equal(await page.locator('.lang [aria-current]').innerText(),lang.toUpperCase())
      for (const link of await page.locator('a[href="https://www.linkedin.com/in/anania-devsurashvili"]').all()) {
        assert.equal(await link.getAttribute('target'),'_blank',url)
        assert.match(await link.getAttribute('rel'),/\bnoopener\b/,url)
      }
      assert.equal(data.alternate.length,(post?articleLanguages(post).length:languages.length)+1)
      assert(data.alternate.every(link=>pages.includes(link)))
      assert(data.nodes.includes('Person')&&data.nodes.includes(isHome?'ProfilePage':post?'BlogPosting':isBlog||isWorks?'CollectionPage':isPrivacy||isConsulting?'WebPage':'Article'))
      assert.equal(data.nodes.includes('BreadcrumbList'),!isHome,url)
      assert.equal(await page.locator('[data-year]').innerText(),js?String(Math.max(2026,new Date().getFullYear())):'2026')
      const sized=await page.evaluate(()=>[...document.querySelectorAll('img[srcset]')].flatMap(img=>
        img.getAttribute('srcset').split(', ').map(entry=>new URL(entry.split(' ')[0],location.href).href)))
      for(const image of sized) assert(existsSync(toFile(image)),image)
      assert.equal(await page.locator('.foot-bottom a').first().innerText(),profile(lang).privacy.title)
      if(isPrivacy) assert.deepEqual(await page.locator('.article-copy h2').allTextContents(),profile(lang).privacy.sections.map(section=>section.title))
      assert.equal(await page.locator('.foot-bottom a[href$="'+consultingPath+'"]').count(),1,url)
      if(isConsulting) {
        const copy=profile(lang), {management,ai}=copy.consulting
        const text=consultingText(lang)
        assert.equal(await page.locator('h1').innerText(),text.title+'.')
        assert.equal(data.nodes.filter(type=>type==='Service').length,2)
        assert(data.nodes.includes('FAQPage'))
        assert.deepEqual(await page.locator('main h2').allTextContents(),[management.title,ai.title,text.formats,text.process,text.questions])
        for(const item of [...management.deliverables,...ai.deliverables,...text.results.management,...text.results.ai]) assert.equal(await page.locator('.checks li').getByText(item,{exact:true}).count(),1,item)
        assert.equal(await page.locator('#process li').count(),4)
        assert.equal(await page.locator('.formats article').count(),3)
        assert.equal(await page.locator('#nav [aria-current]').innerText(),text.menu)
        // The structured data must repeat questions and answers that visitors can read.
        const faq=await page.evaluate(()=>JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].find(n=>n['@type']==='FAQPage').mainEntity.map(n=>n.name))
        assert.deepEqual(await page.locator('#questions summary').allTextContents(),faq)
        // Full-time work is mentioned only in this answer, not on the home page.
        assert.equal(await page.locator('#questions').getByText(consultingText(lang).rolesAnswer,{exact:true}).count(),1)
      }
      if(isWorks) {
        assert.deepEqual(await page.locator('.project h2').allTextContents(),profile(lang).projects.map(project=>project.name))
        for(const project of profile(lang).projects) {
          assert.equal(await page.locator('.project-link[href="'+project.slug+'/"]').count(),1,url)
        }
      }
      if(post) {
        if(post[lang].searchTitle) assert((await page.title()).startsWith(post[lang].searchTitle),url)
        assert.equal(await page.locator('h1').innerText(),post[lang].title)
        assert.equal(await page.locator('.article-cover').getAttribute('alt'),post[lang].alt)
      }
      if(isHome){
        const meta=await page.evaluate(()=>Object.fromEntries(
          ['og:title','og:description','og:image','og:url'].map(key=>[key,document.querySelector('meta[property="'+key+'"]')?.content])
        ))
        assert.equal(meta['og:url'],url)
        assert(meta['og:title'] && meta['og:description'])
        assert.equal(meta['og:image'],base+'assets/share-'+lang+'.jpg')
        const copy=profile(lang)
        const mainSections=await page.locator('main > section').evaluateAll(sections=>sections.map(section=>section.id))
        assert.deepEqual(mainSections,['home','consulting','projects','about','journey',...(displayOrder.some(post=>post[lang])?['latest']:[])])
        assert.deepEqual(await page.locator('#nav a[href^="#"]').evaluateAll(links=>links.map(link=>link.hash)),
          ['#home','#consulting','#projects','#about','#journey','#contact'])
        assert.equal(await page.locator('#teaching-title').innerText(),copy.jobs.find(job=>job.id==='alte').role)
        assert.equal(await page.locator('#about .degree-list li').count(),copy.education.length)
        assert.equal(await page.locator('.udemy-teaching a').getAttribute('href'),copy.udemyTeaching.url)
        assert.equal(await page.locator('.profile-column #skills-title').count(),1)
        assert.equal(await page.locator('.profile-column .degree-list').count(),1)
        assert.equal(await page.locator('.profile-details > #expertise').count(),1)
        assert.equal(await page.locator('#about .credential-list li').count(),copy.credentials.length)
        assert.deepEqual(await page.locator('#about .additional-credentials a').evaluateAll(links=>links.map(a=>a.href)),copy.additionalCredentials.map(c=>c.url))
        assert.equal(await page.locator('.contact-linkedin').getAttribute('href'),copy.linkedIn)
        assert.deepEqual(await page.locator('#skills-title + dl dd').allTextContents(),[...copy.skills.map(skill=>skill.detail),copy.languages])
        assert.deepEqual(await page.locator('#consulting .offer-card h3').allTextContents(),[copy.consulting.management.title,copy.consulting.ai.title])
        assert.deepEqual(await page.locator('.offer-card .button').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),[consultingPath+'#management',consultingPath+'#ai'])
        assert.deepEqual(await page.locator('.lang > *').allTextContents(),['EN','KA','UK'])
        assert.equal(await page.locator('#consulting .actions .button').last().getAttribute('href'),'#contact')
        assert.equal(await page.locator('.consulting-more').getAttribute('href'),consultingPath)
        assert.equal(await page.locator('.lead .primary').getAttribute('href'),'#consulting')
        assert.equal(data.cards,6)
        assert.deepEqual(await page.locator('.project h3').allTextContents(),['TechNewsList','SmartBookly','Devso Labs','HRHubly','SportsBriefly','Front Line'])
        assert.match(await page.locator('#journey').textContent(), /Betsson Group/)
        assert.doesNotMatch(await page.locator('#journey').textContent(), /Devso Labs/)
        assert.doesNotMatch(await page.locator('body').textContent(), /TV Hub/)
        assert.equal(await page.locator('.pointer-orb').count(),0)
        const graph=await page.locator('script[type="application/ld+json"]').textContent()
        const person=JSON.parse(graph)['@graph'].find(node=>node['@type']==='Person')
        assert.equal(person.worksFor.name,'Caucasus Auto Import')
        assert(person.jobTitle.includes(copy.jobs.find(job=>job.id==='alte').role))
        assert.deepEqual(person.jobTitle.slice(0,4),[copy.role,copy.coach,...productRoles])
        assert.equal(person.url,base)
        // Search results lead with the delivery roles, not the university title.
        for(const role of ['Scrum Master',copy.coach,'Product Manager']) assert(meta['og:title'].includes(role),role)
        assert.equal(await page.locator('.lab-note').innerText(),labText(lang))
        assert(data.nodes.includes('ItemList'))
        assert.equal(await page.locator('.hero .status').count(),0)
        const intro=await page.locator('.intro').innerText()
        assert.equal(intro,profile(lang).intro)
        assert.doesNotMatch(await page.locator('.hero').innerText(), /Betsson|Caucasus Auto|Devso Labs|AI Software Factory/i)
        const linkedIn=await page.locator('.contact-linkedin').getAttribute('href')
        assert.equal(linkedIn,copy.linkedIn)
        assert.equal(await page.locator('#nav a:last-child').getAttribute('href'),'#contact')
        assert.match(await page.locator('.contact-email a').getAttribute('href'),/^mailto:/)
        assert.equal(await page.locator('a[href*="github.com/Homelander3939"]').count(),0)
        const latest=displayOrder.filter(post=>post[lang]).slice(0,3)
        assert.deepEqual(await page.locator('#latest h3').allTextContents(),latest.map(post=>post[lang].title))
      }
      if(isBlog) {
        const entries=displayOrder.filter(post=>post[lang])
        assert.deepEqual(await page.locator('.post-grid h3').allTextContents(),entries.map(post=>post[lang].title))
      }
      for(const link of data.local){
        const file=toFile(link)
        assert(existsSync(file),link)
        const hash=new URL(link).hash
        if(hash) assert(readFileSync(file,'utf8').includes('id="'+hash.slice(1)+'"'),link)
      }
      await page.evaluate(()=>document.fonts.ready)
      for(const width of js?[320,390,740,768,851,1024,1101,1366,1680]:[360,1280]){
        await page.setViewportSize({width,height:860})
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
        if(overflow>1)errors.push({url,width,js,overflow})
        if(width>1100){
          const bounds=await page.evaluate(()=>{
            const nav=document.querySelectorAll('#nav a')
            return [document.querySelector('.brand').getBoundingClientRect().right,nav[0].getBoundingClientRect().left,
              nav[nav.length-1].getBoundingClientRect().right,document.querySelector('.tools').getBoundingClientRect().left]
          })
          if(bounds[0]>bounds[1] || bounds[2]>bounds[3])errors.push({url,width,js,bounds})
        }
      }
      if(js&&(isHome||url.includes('smartbookly')||isBlog||isWorks||isPrivacy||isConsulting||post)){
        const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
        for(const v of result.violations) errors.push({url,rule:v.id,nodes:v.nodes.map(n=>n.target)})
        const theme=page.getByRole('switch')
        assert.equal(await theme.getAttribute('aria-checked'),'false')
        await theme.focus()
        await page.keyboard.press('Space')
        assert.equal(await theme.getAttribute('aria-checked'),'true')
        assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
        await page.setViewportSize({width:390,height:844})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,url)
        if(isHome) {
          assert.notEqual(await page.locator('.local').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)')
        }
        const light=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
        for(const v of light.violations) errors.push({url,theme:'light',rule:v.id,nodes:v.nodes.map(n=>n.target)})
        if(isHome && lang==='en'){
          await page.locator('.lang a[lang="ka"]').click()
          await page.waitForURL(base+'ka/')
          assert.equal(await theme.getAttribute('aria-checked'),'true')
          await page.reload()
          assert.equal(await theme.getAttribute('aria-checked'),'true')
          await page.locator('.lang a[lang="uk"]').click()
          await page.waitForURL(base+'uk/')
          assert.equal(await theme.getAttribute('aria-checked'),'true')
          await page.locator('.lang a[lang="en"]').click()
          await page.waitForURL(base)
          assert.equal(await theme.getAttribute('aria-checked'),'true')
        }
        await theme.click()
        assert.equal(await page.locator('html').getAttribute('data-theme'),null)
        await page.setViewportSize({width:1680,height:860})
      }
      if(js&&url.endsWith('/work/smartbookly/')){
        await page.locator('[data-demo-view="1"]').click()
        assert(await page.locator('[data-demo-frame="1"]').isVisible())
        assert(!await page.locator('[data-demo-frame="0"]').isVisible())
      }
      if(js&&isHome){
        await page.locator('#nav a:last-child').click()
        await page.waitForFunction(()=>document.querySelector('#nav a[href="#contact"]').getAttribute('aria-current')==='location')
        await page.setViewportSize({width:390,height:844})
        await page.locator('.menu').click()
        assert(await page.locator('nav').isVisible())
        await page.keyboard.press('Escape')
        assert(!await page.locator('nav').isVisible())
        for(const [key,n] of Object.entries({games:1,ai:2,product:3,all:6})){
          await page.locator('[data-filter="'+key+'"]').click()
          assert.equal(await page.locator('.project:visible').count(),n)
        }
        // Contact clicks reach Google Analytics through Zaraz without delaying the link.
        const contacts=await page.evaluate(()=>{
          const sent=[]
          globalThis.zaraz={track:name=>{ sent.push(name) }}
          const stop=event=>event.preventDefault()
          addEventListener('click',stop)
          for(const selector of ['.lead [download]','.contact-linkedin','.contact-email .email','#nav a']) document.querySelector(selector).click()
          removeEventListener('click',stop)
          delete globalThis.zaraz
          return sent
        })
        assert.deepEqual(contacts,['cv_download','linkedin_click','email_click'])
        const downloading=page.waitForEvent('download',{timeout:4000})
        await page.locator('.lead [download]').click()
        assert((await downloading).suggestedFilename().endsWith(lang.toUpperCase()+'.pdf'))
      }
    }
    console.log(pages.length,'pages tested with JavaScript',js?'on':'off')
    await context.close()
  }
  const pointerPage=await browser.newPage({reducedMotion:'no-preference'})
  await pointerPage.goto(new URL('../index.html',import.meta.url).href)
  await pointerPage.mouse.move(100,350)
  await pointerPage.mouse.move(420,280)
  await pointerPage.waitForFunction(()=>document.querySelector('.pointer-orb.visible')?.style.transform.includes('420px'),null,{timeout:4000})
  const motion = pointerPage.locator('.motion')
  const waitForRate = rate => pointerPage.waitForFunction(expected=>{
    const tracks=document.querySelector('.drawing').getAnimations({subtree:true})
    return tracks.length===6 && tracks.every(a=>a.playState==='running' && a.playbackRate===expected)
  },rate,{timeout:4000})
  await waitForRate(1.5)
  await pointerPage.locator('.portrait').hover()
  await waitForRate(7.5)
  assert.equal(await pointerPage.locator('.disc,.photo').evaluateAll(els=>els.flatMap(e=>e.getAnimations()).length),0)
  await pointerPage.mouse.move(20,40)
  await waitForRate(1.5)
  await motion.click()
  await pointerPage.waitForFunction(()=>document.querySelector('.drawing').getAnimations({subtree:true}).every(a=>a.playState==='paused'))
  await motion.click()
  await waitForRate(7.5)
  await pointerPage.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  await pointerPage.waitForFunction(()=>document.querySelector('.arc').getAnimations()[0]?.playState==='paused')
  await pointerPage.emulateMedia({reducedMotion:'reduce'})
  await pointerPage.waitForFunction(()=>!document.querySelector('.pointer-orb'))
  await motion.waitFor({state:'hidden'})
  assert.equal(await pointerPage.locator('.drawing').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  await pointerPage.close()
  const touchPage=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'no-preference'})
  await touchPage.goto(new URL('../index.html',import.meta.url).href)
  await touchPage.touchscreen.tap(80,250)
  assert.equal(await touchPage.locator('.pointer-orb').count(),0)
  await touchPage.close()
  // The page must not move when site.js arrives late, and the links must stay usable when it never does.
  const slowPage=await browser.newPage({viewport:{width:390,height:844}})
  let release
  const held=new Promise(resolve=>{release=resolve})
  await slowPage.route('**/site.js*',async route=>{await held;await route.continue()})
  await slowPage.goto(new URL('../index.html',import.meta.url).href,{waitUntil:'commit'})
  const mast=slowPage.locator('.mast')
  await mast.waitFor()
  const heightBefore=(await mast.boundingBox()).height
  release()
  await slowPage.locator('.menu').waitFor()
  assert.equal((await mast.boundingBox()).height,heightBefore)
  await slowPage.unroute('**/site.js*')
  await slowPage.route('**/site.js*',route=>route.abort())
  await slowPage.goto(new URL('../ka/index.html',import.meta.url).href)
  await slowPage.locator('#nav a').first().waitFor()
  await slowPage.close()
} finally {await browser.close()}
if(errors.length){console.error(JSON.stringify(errors,null,2));process.exitCode=1}
else console.log('Local assets, anchors, metadata, layout, navigation, filters, CV downloads and sample accessibility checks passed.')
