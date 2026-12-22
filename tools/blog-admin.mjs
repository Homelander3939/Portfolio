import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { articleTitle, imageField, slugField } from './blog-content.mjs'
import { base } from './content.mjs'
import { draftImage, drafts, getDraft, imageChoices, inbox, previewDraft, publishDraft, publishedPosts, root, saveDraft, urlsFor } from './blog-editor.mjs'

const host = '127.0.0.1'
const port = Number(process.env.PORTFOLIO_EDITOR_PORT || 4319)
const local = 'http://'+host+':'+port
const key = randomBytes(24).toString('hex')
const routes = new Map([
  ['/', ['tools/editor/index.html','text/html; charset=utf-8']],
  ['/editor.css',['tools/editor/editor.css','text/css; charset=utf-8']],
  ['/editor.js',['tools/editor/editor.js','text/javascript; charset=utf-8']],
  ['/locales.mjs',['tools/locales.mjs','text/javascript; charset=utf-8']]
])

function cookieValid(req) {
  return req.headers.cookie?.split(/;\s*/).includes('portfolio-editor='+key)
}

async function jsonBody(req) {
  if (req.headers.origin!==local || req.headers['x-portfolio-editor']!=='1' ||
      req.headers['content-type']!=='application/json') throw Error('Request must come from the local editor.')
  const buffers = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes>12_400_000) throw Error('Request exceeds the upload limit.')
    buffers.push(chunk)
  }
  return JSON.parse(Buffer.concat(buffers).toString('utf8'))
}

const server = createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Content-Security-Policy',`default-src 'self'; img-src 'self' ${new URL(base).origin}; font-src 'self'; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`)
  function send(status,data,type='application/json; charset=utf-8') {
    res.writeHead(status,{'Content-Type':type})
    res.end(type.startsWith('application/json')?JSON.stringify(data):data)
  }
  if (req.headers.host!==host+':'+port) return send(403,{error:'Use the loopback address shown in the terminal.'})
  const url = new URL(req.url,local)
  try {
    if (req.method==='GET' && url.pathname==='/' && url.searchParams.get('key')===key) {
      res.writeHead(303,{'Set-Cookie':'portfolio-editor='+key+'; Path=/; HttpOnly; SameSite=Strict',Location:'/'})
      return res.end()
    }
    if (!cookieValid(req)) return send(401,{error:'Open the editor link printed by npm run blog:admin.'})
    if (req.method==='GET' && routes.has(url.pathname)) {
      const [file,type] = routes.get(url.pathname)
      return send(200,await readFile(join(root,file)),type)
    }
    if (req.method==='GET' && url.pathname==='/api/state') return send(200,{
      drafts:await drafts(),published:(await publishedPosts()).map(post=>({
        slug:post.slug,title:articleTitle(post),urls:urlsFor(post)
      })),imageChoices,inbox,base
    })
    if (req.method==='GET' && url.pathname==='/api/post') {
      const slug = slugField.parse(url.searchParams.get('slug'))
      if (url.searchParams.get('source')==='published') {
        const post = (await publishedPosts()).find(entry=>entry.slug===slug)
        return post ? send(200,post) : send(404,{error:'Article not found.'})
      }
      return send(200,await getDraft(slug))
    }
    if (req.method==='GET' && url.pathname==='/api/preview') {
      return send(200,await previewDraft(url.searchParams.get('slug'),url.searchParams.get('lang')))
    }
    if (req.method==='GET' && url.pathname==='/api/image') {
      if (url.searchParams.has('slug')) return send(200,await draftImage(url.searchParams.get('slug')),'image/jpeg')
      const file = imageField.parse(url.searchParams.get('path'))
      try {
        return send(200,await readFile(join(root,file)),file.endsWith('.jpg')?'image/jpeg':'image/webp')
      } catch (error) {
        if (error.code!=='ENOENT') throw error
        res.writeHead(302,{Location:base+file})
        return res.end()
      }
    }
    if (req.method==='POST' && url.pathname==='/api/draft') return send(200,await saveDraft(await jsonBody(req)))
    if (req.method==='POST' && url.pathname==='/api/publish') {
      const {slug,confirmed} = await jsonBody(req)
      if (confirmed!==true) throw Error('Confirm that this draft is ready to go public.')
      return send(200,await publishDraft(slug))
    }
    return send(404,{error:'Page not found.'})
  } catch(error) {
    return send(400,{error:error.message})
  }
})

await mkdir(inbox,{recursive:true})
server.listen(port,host,()=>{
  const entry = local+'/?key='+key
  console.log('Open '+entry)
  if (process.argv.includes('--open') && process.platform==='win32') {
    execFile('rundll32.exe',['url.dll,FileProtocolHandler',entry],{windowsHide:true},error=>{
      if (error) console.error('Copy the address above into your browser.')
    })
  }
})
