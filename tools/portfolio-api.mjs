import { createServer } from 'node:http'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import { base, email } from './content.mjs'
import { blogOrderSchema, languages, renderMarkdown, slugField } from './blog-content.mjs'
import { localePath } from './locales.mjs'
import { articleSummary, dataDir, deleteDraft, deletePublishedArticle, DraftError, draftImage, draftMedia, draftRecords, drafts, getDraft, imageChoices, mediaLimit, previewDraft, publishBlogOrder, publishCopy, publishDraft, publishedBlogOrder, publishedCopy, publishedPosts, root, saveArticleMedia, saveDraft, urlsFor } from './blog-editor.mjs'
import { backupData, dailyBackup } from './portfolio-backup.mjs'
import { digest, newToken, verifyPassword } from './portfolio-auth.mjs'
import { traffic } from './portfolio-traffic.mjs'

const repo = process.env.PORTFOLIO_REPO || root
const passwordHash = process.env.PORTFOLIO_PASSWORD_HASH || ''
const visitorSalt = process.env.PORTFOLIO_VISITOR_SALT || ''
if (!/^[a-f0-9]{48}:[a-f0-9]{128}$/.test(passwordHash) || !/^[a-f0-9]{64}$/.test(visitorSalt)) {
  throw Error('Set the password hash and visitor salt in the server secret configuration.')
}
const allowedOrigins = new Set([new URL(base).origin,...(process.env.PORTFOLIO_ORIGINS || '').split(',').filter(Boolean)])
const accounts = z.object({email:z.email(),password:z.string().min(1).max(256)})
const scopes = ['analytics:read','blog:draft','blog:publish']
const newKey = z.object({label:z.string().trim().min(2).max(70),scope:z.enum(scopes),days:z.number().int().min(1).max(365)})
const updatingArticles = new Set()
const publish = z.object({slug:slugField,revision:z.iso.datetime().optional(),confirmed:z.literal(true)})
const blogOrderUpdate = z.strictObject({order:blogOrderSchema.nullable(),revision:z.string().regex(/^[a-f0-9]{64}$/)})
const deleteArticle = z.discriminatedUnion('source',[
  z.object({source:z.literal('draft'),slug:slugField,revision:z.iso.datetime(),confirmed:z.literal(true)}),
  z.object({source:z.literal('published'),slug:slugField,revision:z.iso.datetime(),draftRevision:z.iso.datetime().nullable(),confirmed:z.literal(true)})
])

async function updateArticle(slug, operation) {
  if (updatingArticles.has(slug)) throw Error('Another change is in progress for this article. Refresh Articles and try again.')
  updatingArticles.add(slug)
  try { return await operation() }
  finally { updatingArticles.delete(slug) }
}
const second = ()=>Math.floor(Date.now()/1000)
const sessionHours = 8
await mkdir(dataDir,{recursive:true})
const db = new DatabaseSync(join(dataDir,'portfolio.sqlite'))
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS access (
  id INTEGER PRIMARY KEY, digest TEXT UNIQUE NOT NULL, label TEXT NOT NULL, scope TEXT NOT NULL,
  created INTEGER NOT NULL, expires INTEGER NOT NULL
);`)
const metrics = traffic(db,visitorSalt,base)
const insert = db.prepare('INSERT INTO access(digest,label,scope,created,expires) VALUES(?,?,?,?,?)')
const find = db.prepare('SELECT id,scope,expires FROM access WHERE digest=? AND expires>?')
const attempts = new Map()
const hits = new Map()
let checkingPassword = false
const purge = ()=>{
  for (const map of [attempts,hits]) for (const [key,value] of map) if (value.expires<=second()) map.delete(key)
  db.prepare('DELETE FROM access WHERE expires<=?').run(second())
  metrics.retain()
}
purge()
setInterval(purge,60_000).unref()
const backup = ()=>dailyBackup(db,dataDir).catch(error=>console.error('Backup failed',error.code||error.message))
await backup()
setInterval(backup,3_600_000).unref()

function limit(bucket,key,minutes,max) {
  let count = bucket.get(key)
  if (!count || count.expires<=second()) {
    if (bucket.size>=10000) return false
    count = {total:0,expires:second()+minutes*60}
    bucket.set(key,count)
  }
  count.total++
  return count.total<=max
}

async function readBody(req,bytes) {
  if (Number(req.headers['content-length'])>bytes) throw new DraftError('Request exceeds the upload limit.',413)
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size>bytes) throw new DraftError('Request exceeds the upload limit.',413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
const unpack = async (req,bytes=1_000_000) => JSON.parse((await readBody(req,bytes)).toString('utf8'))

const server = createServer(async(req,res)=>{
  const url = new URL(req.url,'http://localhost')
  const route = url.pathname
  const method = req.method
  const origin = req.headers.origin
  // nginx sets X-Real-IP to the visitor's address and trusts Cloudflare's header only from Cloudflare.
  // This service binds only to loopback.
  const client = String(req.headers['x-real-ip']||'loopback').slice(0,64)
  res.setHeader('Vary','Origin')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  function send(status,value,type='image/jpeg') {
    if (Buffer.isBuffer(value)) res.writeHead(status,{'Content-Type':type}).end(value)
    else res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(value===undefined?undefined:JSON.stringify(value))
  }
  if (origin) {
    if (!allowedOrigins.has(origin)) return send(403,{error:'Origin is not configured for this portfolio.'})
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type')
    res.setHeader('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS')
  }
  if (method==='OPTIONS') return send(204)
  try {
    if (method==='GET' && route==='/health') return send(200,{ok:true,service:'portfolio'})
    if (method==='POST' && route==='/view') {
      if (!origin) return send(403,{error:'An allowed portfolio origin is required.'})
      if (!limit(hits,client,1,90)) return send(429,{error:'Try again shortly.'})
      metrics.collect(await unpack(req,2500),String(req.headers['user-agent']||''),req.headers['cf-ipcountry'])
      return send(204)
    }
    if (method==='POST' && route==='/click') {
      if (!origin) return send(403,{error:'An allowed portfolio origin is required.'})
      if (!limit(hits,client,1,90)) return send(429,{error:'Try again shortly.'})
      metrics.collectClick(await unpack(req,2500),String(req.headers['user-agent']||''))
      return send(204)
    }
    if (method==='POST' && route==='/login') {
      if (!origin) return send(403,{error:'Open the portfolio admin page to sign in.'})
      if (checkingPassword || !limit(attempts,client,15,8) || !limit(attempts,'total',15,300)) {
        return send(429,{error:'Too many attempts. Try again later.'})
      }
      const input = accounts.parse(await unpack(req,2048))
      if (checkingPassword) return send(429,{error:'Try again shortly.'})
      checkingPassword = true
      let valid
      try { valid = await verifyPassword(input.password,passwordHash) }
      finally { checkingPassword = false }
      if (!valid || input.email.toLowerCase()!==email) return send(401,{error:'Email or password is incorrect.'})
      attempts.delete(client)
      const token = newToken('pa_s')
      insert.run(digest(token),'Admin session','session',second(),second()+sessionHours*3600)
      return send(200,{token,expiresIn:sessionHours*3600})
    }
    const authorization = req.headers.authorization || ''
    const token = /^Bearer (pa_[sk]_[A-Za-z0-9_-]{43})$/.exec(authorization)?.[1]
    const entry = token && find.get(digest(token),second())
    if (!entry) return send(401,{error:'Sign in or supply a valid access token.'})
    const owner = entry.scope==='session'
    const reading = owner || entry.scope==='blog:draft' || entry.scope==='blog:publish'
    if (route==='/logout' && method==='POST' && owner) {
      db.prepare('DELETE FROM access WHERE id=?').run(entry.id)
      return send(204)
    }
    if (route==='/analytics' && method==='GET' && (owner||entry.scope==='analytics:read')) {
      return send(200,metrics.report(url.searchParams))
    }
    if (route==='/backup' && method==='GET' && owner) return send(200,await backupData(db,await draftRecords()))
    if (route==='/keys' && owner) {
      if (method==='GET') return send(200,db.prepare("SELECT id,label,scope,created,expires FROM access WHERE scope!='session' ORDER BY created DESC").all())
      if (method==='POST') {
        const {label,scope,days} = newKey.parse(await unpack(req))
        const token = newToken('pa_k')
        const expires = second()+days*86400
        insert.run(digest(token),label,scope,second(),expires)
        return send(201,{token,expires,scope})
      }
      if (method==='DELETE') {
        db.prepare("DELETE FROM access WHERE id=? AND scope!='session'").run(Number(url.searchParams.get('id')))
        return send(204)
      }
    }
    if (route==='/copy' && owner) {
      if (method==='GET') return send(200,await publishedCopy(repo))
      if (method==='POST') {
        const input = await unpack(req)
        if (input.confirmed!==true) return send(400,{error:'Confirm that you want to publish.'})
        return send(200,await publishCopy(input,repo))
      }
    }
    if (route==='/article-order' && owner) {
      if (method==='GET') return send(200,await publishedBlogOrder(repo))
      if (method==='POST') {
        const input = blogOrderUpdate.parse(await unpack(req))
        return send(200,await publishBlogOrder(input,repo))
      }
    }
    if (reading) {
      if (route==='/articles' && method==='GET') {
        const live = await publishedPosts(repo)
        const privateDrafts = owner ? await drafts() : []
        const draftRevisions = new Map(privateDrafts.map(draft=>[draft.slug,draft.saved]))
        return send(200,{drafts:await drafts(live),published:live.map(post=>({
          ...articleSummary(post),urls:urlsFor(post),
          ...(owner?{draftRevision:draftRevisions.get(post.slug)??null}:{})
        })),imageChoices})
      }
      if (route==='/article' && method==='DELETE' && owner) {
        const input = deleteArticle.parse(await unpack(req,2048))
        const result = await updateArticle(input.slug,()=>input.source==='draft'
          ? deleteDraft(input.slug,input.revision)
          : deletePublishedArticle(input,repo))
        return send(200,result)
      }
      if (route==='/article' && method==='GET') {
        const slug = slugField.parse(url.searchParams.get('slug'))
        if (url.searchParams.get('source')==='published') {
          const post = (await publishedPosts(repo)).find(item=>item.slug===slug)
          return post?send(200,post):send(404,{error:'Article not found.'})
        }
        return send(200,await getDraft(slug))
      }
      if (owner && route==='/render' && method==='POST') {
        const {body,lang} = z.object({body:z.string().max(50000),lang:z.enum(languages)}).parse(await unpack(req))
        return send(200,{html:renderMarkdown(body.replaceAll('{{site}}',base+localePath(lang)),{assetBase:base,preview:true})})
      }
      if (route==='/media' && method==='POST') {
        const slug = slugField.parse(url.searchParams.get('slug'))
        const type = req.headers['content-type']||''
        if (!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(type)) {
          return send(415,{error:'Choose a JPEG, PNG, WebP, MP4 or WebM file.'})
        }
        const result = await updateArticle(slug,async()=>{
          const bytes = await readBody(req,type.startsWith('image/')?8*1024*1024:mediaLimit)
          return saveArticleMedia(slug,type,bytes)
        })
        return send(201,result)
      }
      if (route==='/media' && method==='GET') {
        const {bytes,type} = await draftMedia(url.searchParams.get('path'))
        return send(200,bytes,type)
      }
      if (route==='/draft' && (method==='POST'||method==='PATCH')) {
        const input = await unpack(req,12_400_000)
        if (input?.image?.inboxFile!==undefined) return send(400,{error:'Upload image bytes or choose a project cover.'})
        const slug = slugField.parse(input?.slug)
        const result = await updateArticle(slug,()=>saveDraft(input,repo,{merge:method==='PATCH'}))
        return send(200,result)
      }
      if (route==='/draft' && method==='DELETE') {
        const slug = slugField.parse(url.searchParams.get('slug'))
        const revision = z.iso.datetime().optional().parse(url.searchParams.get('revision')??undefined)
        const result = await updateArticle(slug,()=>deleteDraft(slug,revision))
        return send(200,result)
      }
      if (route==='/preview' && method==='GET') {
        const lang = z.enum(languages).parse(url.searchParams.get('lang'))
        return send(200,await previewDraft(url.searchParams.get('slug'),lang))
      }
      if (route==='/image' && method==='GET') return send(200,await draftImage(url.searchParams.get('slug')))
      if (route==='/publish' && method==='POST' && (owner||entry.scope==='blog:publish')) {
        const {slug,revision} = publish.parse(await unpack(req))
        return send(200,await updateArticle(slug,()=>publishDraft(slug,repo,revision)))
      }
    }
    return send(403,{error:'This action is outside the access token’s scope.'})
  } catch(error) {
    if (error instanceof DraftError) return send(error.status,{error:error.message})
    if (error instanceof z.ZodError) {
      return send(400,{error:error.issues.map(issue=>issue.path.join(' · ')+' — '+issue.message).join(' / ')})
    }
    // Avoid reflecting Git credentials, paths or remote stderr in a browser response.
    if (error.cmd || error.code?.startsWith?.('SQLITE')) {
      console.error('Portfolio operation failed',error.code)
      return send(502,{error:'The publishing backend could not complete this operation. Refresh Articles before retrying.'})
    }
    return send(400,{error:error.message})
  }
})
server.requestTimeout = 45_000
server.listen(Number(process.env.PORTFOLIO_API_PORT||4328),'127.0.0.1',()=>console.log('Portfolio API ready'))
