import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { base, profile } from './content.mjs'

const root = new URL('../', import.meta.url)
const pages = [...readFileSync(new URL('sitemap.xml',root),'utf8').matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1])
const toFile = url => {
  const path = new URL(url)
  assert(path.href.startsWith(base),path.href)
  return new URL(path.href.slice(base.length).split(/[?#]/)[0]+(path.pathname.endsWith('/')?'index.html':''),root)
}
assert.equal(new Set(pages).size,2*(profile('en').projects.length+1))
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--disable-gpu']})
const errors=[]
try {
  for(const js of [true,false]) {
    const context=await browser.newContext({javaScriptEnabled:js,reducedMotion:'reduce'})
    // Serve the checked-out version under the real Pages subpath without network access.
    await context.route('**/*',async route=>{
      const url=route.request().url()
      if(!url.startsWith(base)||!existsSync(toFile(url))){
        errors.push('Missing or external resource '+url)
        return route.abort()
      }
      return route.fulfill({path:fileURLToPath(toFile(url))})
    })
    const page=await context.newPage()
    page.on('pageerror',e=>errors.push(String(e)))
    for(const url of pages) {
      const lang=url.startsWith(base+'ka/')?'ka':'en'
      const isHome=!url.includes('/work/')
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
      assert.equal(data.alternate.length,3)
      assert(data.alternate.every(link=>pages.includes(link)))
      assert(data.nodes.includes('Person')&&data.nodes.includes(isHome?'ProfilePage':'Article'))
      if(isHome){
        assert.equal(data.cards,6)
        const intro=await page.locator('.intro').innerText()
        assert.match(intro, /8.*6/)
        assert.doesNotMatch(await page.locator('.hero').innerText(), /Betsson|Caucasus Auto|Devso Labs|AI Software Factory/i)
        const contactLinks=await page.locator('.contact-options a').evaluateAll(links=>links.map(link=>link.href))
        assert.equal(contactLinks.length,2)
        assert(contactLinks.every(link=>new URL(link).protocol==='mailto:'&&new URL(link).searchParams.get('subject')))
        assert.notEqual(contactLinks[0],contactLinks[1])
      }
      for(const link of data.local){
        const file=toFile(link)
        assert(existsSync(file),link)
        const hash=new URL(link).hash
        if(hash) assert(readFileSync(file,'utf8').includes('id="'+hash.slice(1)+'"'),link)
      }
      await page.evaluate(()=>document.fonts.ready)
      for(const width of js?[320,390,740,768,851,1024,1366,1680]:[360,1280]){
        await page.setViewportSize({width,height:860})
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
        if(overflow>1)errors.push({url,width,js,overflow})
      }
      if(js&&(isHome||url.includes('smartbookly'))){
        const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
        for(const v of result.violations) errors.push({url,rule:v.id,nodes:v.nodes.map(n=>n.target)})
      }
      if(js&&isHome){
        await page.setViewportSize({width:390,height:844})
        await page.locator('.menu').click()
        assert(await page.locator('nav').isVisible())
        await page.keyboard.press('Escape')
        assert(!await page.locator('nav').isVisible())
        for(const [key,n] of Object.entries({teams:1,ai:2,product:3,all:6})){
          await page.locator('[data-filter="'+key+'"]').click()
          assert.equal(await page.locator('.project:visible').count(),n)
        }
        const downloading=page.waitForEvent('download',{timeout:4000})
        await page.locator('.lead [download]').click()
        assert((await downloading).suggestedFilename().endsWith(lang.toUpperCase()+'.pdf'))
      }
    }
    console.log(pages.length,'pages tested with JavaScript',js?'on':'off')
    await context.close()
  }
} finally {await browser.close()}
if(errors.length){console.error(JSON.stringify(errors,null,2));process.exitCode=1}
else console.log('Local assets, anchors, metadata, layout, navigation, filters, CV downloads and sample accessibility checks passed.')
