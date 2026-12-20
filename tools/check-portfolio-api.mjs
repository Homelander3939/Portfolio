import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
import { base, email } from './content.mjs'
import { hashPassword } from './portfolio-auth.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const tempRoot = tmpdir()
const fixture = await mkdtemp(join(tempRoot,'portfolio-api-test-'))
const remote=join(fixture,'repository.git'), repo=join(fixture,'repo')
const origin = new URL(base).origin
const api = 'http://127.0.0.1:4331/'
const password = randomBytes(20).toString('base64url')
const exec = promisify(execFile)
let child,browser
async function request(path,{token,body,method=body?'POST':'GET',expected=200}={}) {
  const result = await fetch(new URL(path,api),{method,headers:{
    Origin:origin,'User-Agent':'Mozilla/5.0 Portfolio Verification',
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
  for (const [visitor,path] of [[first,''],[first,'blog/'],[randomUUID(),'']]) {
    await request('view',{body:{visitor,path:new URL(path,base).pathname},expected:204})
  }
  const report = await request('analytics',{token})
  assert.equal(report.views,3)
  assert.equal(report.visitors,2)
  assert.equal(report.days.at(-1).views,3)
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
  const update = await request('copy',{token,body:{copy:edited,expected:copy,confirmed:true}})
  assert.equal(update.status,'pushed')
  assert.equal((await request('copy',{token})).en.contactHeading,edited.en.contactHeading)
  await request('logout',{token,body:{},expected:204})
  await request('analytics',{token,expected:401})
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
  const page=await browser.newPage({viewport:{width:1366,height:900}})
  await page.route(new URL('admin/**',base).href,route=>{
    const path=new URL(route.request().url()).pathname.split('/admin/')[1]||'index.html'
    if(path==='config.js') return route.fulfill({contentType:'text/javascript',body:'globalThis.portfolioAdmin='+JSON.stringify({api:'https://api.example.test/',site:base})})
    return route.fulfill({path:join(repo,'admin',path)})
  })
  await page.route('https://api.example.test/**',async route=>{
    const response=await route.fetch({url:route.request().url().replace('https://api.example.test/',api)})
    await route.fulfill({response})
  })
  await page.goto(new URL('admin/',base).href)
  await page.getByLabel('Password',{exact:true}).fill(password)
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  await page.getByRole('heading',{name:'Daily traffic'}).waitFor()
  await page.getByRole('button',{name:'Articles',exact:true}).click()
  await page.getByRole('button',{name:'The work that starts after a booking'}).waitFor()
  await page.getByRole('button',{name:'Site copy',exact:true}).click()
  await page.getByLabel('Contact heading',{exact:true}).first().waitFor()
  assert.equal(await page.getByLabel('Contact heading',{exact:true}).first().inputValue(),edited.en.contactHeading)
  await page.getByRole('button',{name:'API keys & guide'}).click()
  await page.getByRole('button',{name:'Generate token'}).waitFor()
  await page.getByRole('button',{name:'Sign out'}).click()
  await page.getByRole('heading',{name:'Sign in'}).waitFor()
  console.log('Hosted sign-in, visitor counts, token scopes, revocation, dashboard, site copy and isolated Git publish passed.')
} finally {
  if(browser) await browser.close()
  if(child) child.kill()
  await rm(join(repo,'node_modules'),{force:true}).catch(()=>{})
  if(dirname(fixture)===tempRoot && fixture.startsWith(join(tempRoot,'portfolio-api-test-'))) {
    await rm(fixture,{recursive:true,force:true,maxRetries:3,retryDelay:200})
  }
}
