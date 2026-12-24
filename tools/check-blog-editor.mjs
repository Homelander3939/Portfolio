import assert from 'node:assert/strict'
import { spawn, execFile } from 'node:child_process'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { chromium } from 'playwright'

const checkout = fileURLToPath(new URL('../',import.meta.url))
const tempRoot = tmpdir()
const fixture = await mkdtemp(join(tempRoot,'portfolio-editor-test-'))
const git = promisify(execFile)
const remote = join(fixture,'remote.git')
const repo = join(fixture,'checkout')
const env = {...process.env,PORTFOLIO_EDITOR_DATA:join(fixture,'editor'),PORTFOLIO_EDITOR_PORT:'4329'}
const client = new Client({name:'portfolio-editor-test',version:'1.0.0'})
let connected = false
let admin
let browser
async function call(name,args={}) {
  const result = await client.callTool({name,arguments:args})
  assert(!result.isError,result.content[0].text)
  return JSON.parse(result.content[0].text)
}
try {
  await git('git',['clone','--bare','--local',checkout,remote])
  await git('git',['clone',remote,repo])
  await symlink(join(checkout,'node_modules'),join(repo,'node_modules'),'junction')
  // Use newest first in the fixture. A saved order places new articles after the ordered ones.
  await writeFile(join(repo,'blog-order.json'),'[]\n')
  await git('git',['-C',repo,'-c','user.name=Test','-c','user.email=test@example.com','commit','--allow-empty','-am','Use newest first'])
  await git('git',['-C',repo,'push','origin','HEAD:main'])
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[join(repo,'tools','blog-mcp.mjs')],env
  }))
  connected = true
  assert.equal((await client.listTools()).tools.length,7)
  const initial = await call('portfolio_list_posts')
  const slug = 'test-publishing-flow-'+Date.now()
  const article = {
    slug,series:'AI',tags:['Test'],
    en:{title:'Publishing workflow test',description:'A fixture used to verify local publishing.',
      alt:'A sample portfolio cover',body:'A paragraph for the fixture article.\n\n## Review\n\n<script>alert(1)</script>\n\nThe review text ends here.'},
    image:{project:'technewslist'}
  }
  // Keep the latest-three check independent of how many real articles are live.
  for (let i=initial.published.length; i<3; i++) {
    const seed = {...article,slug:slug+'-seed-'+i,en:{...article.en,title:'Earlier test article '+i}}
    await call('portfolio_save_draft',seed)
    await call('portfolio_publish_post',{slug:seed.slug,confirmed:true})
  }
  await call('portfolio_save_draft',article)
  const preview = await call('portfolio_preview_draft',{slug,lang:'en'})
  assert(preview.body.includes('&lt;script&gt;'))
  assert.equal((await call('portfolio_list_posts')).published.length,Math.max(3,initial.published.length))

  admin = spawn(process.execPath,[join(repo,'tools','blog-admin.mjs')],{env,stdio:['ignore','pipe','inherit']})
  const [line] = await once(createInterface({input:admin.stdout}),'line',{signal:AbortSignal.timeout(12000)})
  const address = line.replace(/^Open /,'')
  assert.equal((await fetch(new URL('/',address))).status,401)
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
  const page = await browser.newPage({viewport:{width:1400,height:920}})
  await page.goto(address)
  await page.getByRole('button',{name:article.en.title}).click()
  await page.getByRole('button',{name:'Preview English'}).click()
  await page.getByRole('region',{name:'Saved draft preview'}).waitFor({timeout:6000})
  assert.equal(await page.locator('#preview h2').innerText(),article.en.title)
  assert.equal(await page.frameLocator('#preview iframe').getByRole('heading',{name:'Review'}).count(),1)
  await page.locator('input[type="file"]').setInputFiles(join(repo,'assets','blog','start-with-the-booking.jpg'))
  await page.getByRole('button',{name:'Save draft',exact:true}).click()
  await page.getByText('Draft saved locally. Preview it before publishing.').waitFor()
  const uploaded = await call('portfolio_get_post',{slug,source:'draft'})
  assert(uploaded.hasUpload)
  const approvedPreview = await call('portfolio_preview_draft',{slug,lang:'en'})
  const outdated = await client.callTool({name:'portfolio_publish_post',arguments:{
    slug,confirmed:true,revision:'2000-01-01T00:00:00.000Z'
  }})
  assert(outdated.isError)
  assert.match(outdated.content[0].text,/The draft changed/)
  const ready = await call('portfolio_publish_post',{slug,confirmed:true,revision:approvedPreview.revision})
  assert.equal(ready.status,'pushed')
  assert(!ready.urls.ka)
  const remotePage = (await git('git',['--git-dir',remote,'show','main:blog/'+slug+'/index.html'])).stdout
  assert.match(remotePage,/BlogPosting/)
  assert.doesNotMatch(remotePage,/hreflang="ka" href="[^"]+test-publishing-flow/)
  assert.equal((await call('portfolio_publish_post',{slug,confirmed:true})).status,'already-published')
  const live = await call('portfolio_get_post',{slug,source:'published'})
  const {image,...original} = article
  const revised = {...original,en:{...article.en,title:'Revised publishing workflow test'},publishedVersion:live.updated}
  await call('portfolio_save_draft',revised)
  assert.equal((await call('portfolio_publish_post',{slug,confirmed:true})).status,'pushed')
  const published = await call('portfolio_get_post',{slug,source:'published'})
  assert.equal(published.published,live.published)
  assert.equal(published.image,live.image)
  assert.equal(published.en.title,revised.en.title)
  const partial=await call('portfolio_update_draft',{slug,en:{description:'An updated description using MCP.'}})
  assert.equal(partial.image,published.image)
  assert.equal(partial.en.body,published.en.body)
  const removed=await call('portfolio_delete_draft',{slug,revision:partial.saved,confirmed:true})
  assert.equal(removed.status,'deleted')
  assert.equal((await call('portfolio_get_post',{slug,source:'published'})).en.title,revised.en.title)
  const remoteHome = (await git('git',['--git-dir',remote,'show','main:index.html'])).stdout
  assert.equal((remoteHome.match(/class="post-card"/g)||[]).length,3)
  assert(remoteHome.includes('Revised publishing workflow test'),'The newest article should appear on the homepage.')
  console.log('Admin, MCP, private drafts, Markdown rendering, Git publishing, retries, article edits and latest-three selection passed.')
} finally {
  if (browser) await browser.close()
  if (admin) admin.kill()
  if (connected) await client.close()
  // This directory was created for this run. Remove its dependency link first.
  await rm(join(repo,'node_modules'),{force:true}).catch(()=>{})
  if (dirname(fixture)===tempRoot && fixture.startsWith(join(tempRoot,'portfolio-editor-test-'))) {
    await rm(fixture,{recursive:true,force:true,maxRetries:3,retryDelay:200})
  }
}
