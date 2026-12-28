import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, rmdir, stat, symlink, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { base, profile } from './content.mjs'
import { articleLanguages, articleMedia, articleTitle, blogOrderFile, blogOrderSchema, blogRoute, draftInput, draftPatch, languages, loadBlogOrder, loadPosts, mediaPath, orderBlogPosts, renderMarkdown, slugField, translation } from './blog-content.mjs'
import { coverWidths, sized } from './image-sizes.mjs'
import { localePath, locales } from './locales.mjs'
import { copySchema } from './site-copy.mjs'

const exec = promisify(execFile)
export const root = fileURLToPath(new URL('../',import.meta.url))
export const imageChoices = Object.fromEntries([
  ...profile('en').projects.map(project=>[project.slug,project.name]),
  ['anania-devsurashvili','Portrait']
])
export const dataDir = process.env.PORTFOLIO_EDITOR_DATA ||
  join(process.env.LOCALAPPDATA || homedir(),'PortfolioEditor')
export const inbox = join(dataDir,'images')
const draftDir = join(dataDir,'drafts')
const mediaDir = join(dataDir,'article-media')
const text = value => JSON.stringify(value,null,2)+'\n'
const limit = 8 * 1024 * 1024
export const mediaLimit = 24 * 1024 * 1024
const remote = 'origin'
const branch = 'main'
const mainRef = remote+'/'+branch

export class DraftError extends Error {
  constructor(message,status) {
    super(message)
    this.status=status
  }
}

const git = async (cwd,...args) => (await exec('git',['-c','credential.username=Homelander3939',...args],{
  cwd, timeout:120_000, maxBuffer:2_000_000,
  env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}
})).stdout
const refreshMain = repo => git(repo,'fetch',remote,branch+':refs/remotes/'+mainRef)
const draftPath = slug => join(draftDir,slugField.parse(slug)+'.json')
const readJson = async file => JSON.parse(await readFile(file,'utf8'))
const contents = post => ({
  slug:post.slug,tags:post.tags,series:post.series,
  ...Object.fromEntries(articleLanguages(post).map(lang=>[lang,post[lang]]))
})
export const urlsFor = post => Object.fromEntries(articleLanguages(post)
  .map(lang=>[lang,base+blogRoute(lang,post.slug)]))
const blogPages = languages.flatMap(lang=>[localePath(lang)+'index.html',blogRoute(lang).slice(0,-1)])
const blogOutputs = [...blogPages,'sitemap.xml','llms.txt','llms-full.txt']

async function remoteHead(repo) {
  try {
    return (await git(repo,'rev-parse','--verify',mainRef)).trim()
  } catch { return null }
}

async function postsAtRef(repo,ref) {
  const filenames = (await git(repo,'ls-tree','-r','--name-only',ref,'--','blog-content'))
    .trim().split(/\r?\n/).filter(name=>/^blog-content\/[a-z0-9-]+\.json$/.test(name))
  return (await Promise.all(filenames.map(async name=>
    JSON.parse(await git(repo,'show',ref+':'+name))
  ))).sort((a,b)=>b.published.localeCompare(a.published)||a.slug.localeCompare(b.slug))
}

export async function publishedPosts(repo = root) {
  const ref = await remoteHead(repo)
  return ref ? postsAtRef(repo,ref) : loadPosts(repo)
}

function orderingRevision(posts,order) {
  return createHash('sha256').update(text([posts.map(post=>post.slug),order])).digest('hex')
}

export async function publishedBlogOrder(repo = root) {
  await refreshMain(repo)
  const ref = (await git(repo,'rev-parse','--verify',mainRef)).trim()
  const posts = await postsAtRef(repo,ref)
  const found = (await git(repo,'ls-tree','--name-only',ref,'--',blogOrderFile)).trim()
  const order = found ? blogOrderSchema.parse(JSON.parse(await git(repo,'show',ref+':'+blogOrderFile))) : []
  return {
    revision:orderingRevision(posts,order),
    custom:order.length>0,
    newest:posts.map(post=>post.slug),
    articles:orderBlogPosts(posts,order).map(articleSummary)
  }
}

export async function publishBlogOrder({order,revision},repo=root) {
  return withPublish(repo,async(worktree,push)=>{
    const posts = loadPosts(worktree)
    const current = loadBlogOrder(worktree)
    if (orderingRevision(posts,current)!==revision) {
      throw Error('The published articles or their order changed. Reopen the order editor and try again.')
    }
    const live = new Set(posts.map(post=>post.slug))
    if (order && (order.length!==live.size || order.some(slug=>!live.has(slug)))) {
      throw Error('Include every published article exactly once.')
    }
    const updated = order??[]
    if (text(updated)===text(current)) return {status:'already-published'}
    await writeFile(join(worktree,blogOrderFile),text(updated))
    const commit = await push([blogOrderFile,...blogOutputs],
      'Update public blog order')
    return {status:'pushed',commit}
  })
}

async function readDraftRecord(slug) {
  try { return await readJson(draftPath(slug)) }
  catch (error) {
    if (error.code!=='ENOENT') throw error
  }
}

function draftView({coverData,...draft}) {
  return {...draft,hasUpload:Boolean(coverData)}
}

export async function getDraft(slug) {
  const draft = await readDraftRecord(slug)
  if (!draft) throw new DraftError('Draft not found.',404)
  return draftView(draft)
}

function matchesPublished(draft,post) {
  return post && draft.image===post.image && text(contents(draft))===text(contents(post))
}

export function articleSummary(post) {
  return {slug:post.slug,title:articleTitle(post),series:post.series,tags:post.tags,
    titles:Object.fromEntries(languages.filter(lang=>post[lang]).map(lang=>[lang,post[lang].title])),
    image:post.image,hasUpload:post.hasUpload,updated:post.updated,published:post.published}
}
export async function drafts(live=[]) {
  await mkdir(draftDir,{recursive:true})
  const records = await Promise.all((await readdir(draftDir)).filter(name=>name.endsWith('.json'))
    .map(name=>getDraft(basename(name,'.json')).catch(error=>{
      if (!(error instanceof DraftError && error.status===404)) throw error
    })))
  const publishedBySlug = new Map(live.map(post=>[post.slug,post]))
  return records.filter(post=>post && !matchesPublished(post,publishedBySlug.get(post.slug))).map(post=>({
    ...articleSummary(post),saved:post.saved,
    editing:Boolean(post.expected)
  })).sort((a,b)=>b.saved.localeCompare(a.saved))
}

// Complete private drafts, uploaded covers included, for the owner's backup.
export async function draftRecords() {
  await mkdir(draftDir,{recursive:true})
  const names = (await readdir(draftDir)).filter(name=>name.endsWith('.json'))
  return (await Promise.all(names.map(name=>readDraftRecord(basename(name,'.json'))))).filter(Boolean)
}

export async function deleteDraft(slug, revision) {
  const draft = await readDraftRecord(slug)
  if (!draft) return {status:'already-deleted'}
  if (revision!==undefined && draft.saved!==revision) throw Error('The draft changed. Refresh Articles and review it before deleting.')
  await rm(draftPath(slug))
  await Promise.allSettled([...articleMedia(draft)].map(path=>discardDraftMedia(slug,path)))
  return {status:'deleted'}
}

export async function deletePublishedArticle({slug,revision,draftRevision}, repo = root) {
  return withPublish(repo,async(worktree,push)=>{
    const post = loadPosts(worktree).find(post=>post.slug===slug)
    if (post && post.updated!==revision) throw Error('The published article changed. Refresh Articles before deleting.')
    const draft = await readDraftRecord(slug)
    if (draft && draft.saved!==draftRevision) throw Error('The private draft changed. Refresh Articles and review it before deleting.')
    let commit
    if (post) {
      const content = 'blog-content/'+post.slug+'.json'
      await rm(join(worktree,content))
      for (const lang of languages.filter(code=>post[code])) {
        await rm(join(worktree,blogRoute(lang,post.slug),'index.html'),{force:true})
      }
      const stage = [content,...blogOutputs]
      const order = loadBlogOrder(worktree)
      if (order.includes(slug)) {
        await writeFile(join(worktree,blogOrderFile),text(order.filter(item=>item!==slug)))
        stage.push(blogOrderFile)
      }
      commit = await push(stage,'Delete blog article: '+post.slug)
    }
    if (draft) {
      try { await deleteDraft(slug,draftRevision) }
      catch (error) {
        if (!commit) throw error
        return {status:'pushed',commit,draftCleanupFailed:true}
      }
    }
    return commit?{status:'pushed',commit}:{status:'already-deleted'}
  })
}

async function normalizeCover(image) {
  let bytes
  let suppliedMime = image.mimeType
  if (image.base64) {
    const input = image.base64.trim()
    const dataUri = /^data:(image\/(?:jpeg|png|webp));base64,/i.exec(input)
    if (dataUri) {
      const mediaType = dataUri[1].toLowerCase()
      if (suppliedMime && suppliedMime!==mediaType) throw Error('Image MIME type does not match the Data URI.')
      suppliedMime = mediaType
    }
    const encoded = input.slice(dataUri?.[0].length??0).replace(/[\t\r\n ]/g,'')
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length%4===1 || (encoded.includes('=')&&encoded.length%4!==0)) {
      throw Error('Use raw base64 or a JPEG, PNG or WebP base64 Data URI.')
    }
    bytes = Buffer.from(encoded,'base64')
  } else {
    await mkdir(inbox,{recursive:true})
    if (!/^[\p{L}\p{N} _.-]+\.(jpe?g|png|webp)$/iu.test(image.inboxFile)) throw Error('Use a JPEG, PNG or WebP filename from the inbox.')
    const file = await realpath(join(inbox,image.inboxFile))
    if (dirname(file)!==await realpath(inbox)) throw Error('Image must be inside the inbox.')
    if ((await stat(file)).size>limit) throw Error('Choose an image under 8 MB.')
    bytes = await readFile(file)
  }
  if (bytes.length>limit) throw Error('Choose an image under 8 MB.')
  const input = sharp(bytes,{limitInputPixels:30_000_000,failOn:'error'})
  const info = await input.metadata()
  if (!['jpeg','png','webp'].includes(info.format) || (info.pages??1)>1) throw Error('Choose a still JPEG, PNG or WebP.')
  if (suppliedMime && suppliedMime!=='image/'+info.format) throw Error('Image MIME type does not match the uploaded bytes.')
  return (await input.rotate().resize(1200,630,{fit:'cover'}).flatten({background:'#171719'})
    .jpeg({quality:83,mozjpeg:true}).toBuffer()).toString('base64')
}

function privateMediaPath(path) {
  const match = mediaPath.exec(path)
  if (!match) throw new DraftError('Invalid article media path.',400)
  return join(mediaDir,slugField.parse(match[1]),match[2])
}

async function discardDraftMedia(slug,path) {
  if (mediaPath.exec(path)?.[1]===slug) await rm(privateMediaPath(path),{force:true})
}

export async function saveArticleMedia(slug,type,bytes) {
  slugField.parse(slug)
  let extension
  if (['image/jpeg','image/png','image/webp'].includes(type)) {
    if (bytes.length>limit) throw new DraftError('Images can be up to 8 MB.',413)
    const image = sharp(bytes,{limitInputPixels:30_000_000,failOn:'error'})
    const info = await image.metadata()
    if (type!=='image/'+info.format || (info.pages??1)>1) throw Error('Choose a still JPEG, PNG or WebP.')
    bytes = await image.rotate().resize({width:1600,height:1800,fit:'inside',withoutEnlargement:true})
      .flatten({background:'#fafafa'}).jpeg({quality:85,mozjpeg:true}).toBuffer()
    extension = 'jpg'
  } else if (type==='video/mp4' && bytes.length>16 && bytes.toString('ascii',4,8)==='ftyp') {
    extension = 'mp4'
  } else if (type==='video/webm' && bytes.length>16 && bytes.readUInt32BE(0)===0x1a45dfa3 &&
      bytes.subarray(4,128).includes('webm')) {
    extension = 'webm'
  } else throw new DraftError('Choose a JPEG, PNG, WebP, MP4 or WebM file.',415)
  if (bytes.length>mediaLimit) throw new DraftError('Videos can be up to 24 MB.',413)
  const folder = join(mediaDir,slug)
  await mkdir(folder,{recursive:true})
  if ((await readdir(folder)).length>=20) throw new DraftError('This article has reached the limit of 20 pending uploads.',413)
  const path = 'assets/blog/media/'+slug+'/'+randomUUID().replaceAll('-','')+'.'+extension
  await writeFile(privateMediaPath(path),bytes,{flag:'wx'})
  return {path}
}

export async function draftMedia(path) {
  try {
    const bytes = await readFile(privateMediaPath(path))
    const type = path.endsWith('.jpg')?'image/jpeg':path.endsWith('.mp4')?'video/mp4':'video/webm'
    return {bytes,type}
  } catch (error) {
    if (error.code==='ENOENT') throw new DraftError('Staged media not found.',404)
    throw error
  }
}

export async function saveDraft(input, repo = root, {merge=false} = {}) {
  const values = (merge?draftPatch:draftInput).parse(input)
  const path = draftPath(values.slug)
  await mkdir(draftDir,{recursive:true})
  const existing = await readDraftRecord(values.slug)
  const published = (await publishedPosts(repo)).find(post=>post.slug===values.slug)
  if (values.mode==='create' && (existing||published)) {
    throw new DraftError('This slug is already in use by a draft or published article.',409)
  }
  if ((merge||values.mode==='update') && !existing && !published) {
    throw new DraftError('No draft or published article exists for this slug.',404)
  }
  const expectedDraft = values.revision===null && existing && matchesPublished(existing,published)
    ? null : existing?.saved??null
  if (values.revision!==undefined && values.revision!==expectedDraft) {
    throw new DraftError('The draft has changed. Reload it to see the latest edits.',409)
  }
  if (values.publishedVersion && values.publishedVersion!==published?.updated) {
    throw Error('The published version has changed. Reload it before saving.')
  }
  const previous = !merge && values.publishedVersion ? undefined : existing
  if (merge) {
    for (const key of ['series','tags']) {
      values[key] ??= previous?.[key] ?? published?.[key]
    }
    for (const lang of languages) {
      const before = previous?.[lang] ?? published?.[lang]
      if (values[lang]) {
        const result = translation.safeParse({...before,...values[lang]})
        if (!result.success) throw Error('Include a complete '+locales[lang].label+' edition when adding a language. '+result.error.issues[0].message)
        values[lang] = result.data
      } else if (before) values[lang] = before
    }
  }
  if (!articleLanguages(values).length) throw Error('Add at least one language.')
  const available = published ? articleMedia(published) : new Set()
  for (const path of articleMedia(values)) {
    if (available.has(path)) continue
    if (mediaPath.exec(path)[1]!==values.slug) throw Error('Upload media for the current article slug.')
    if (!(await stat(privateMediaPath(path)).catch(error=>{
      if(error.code!=='ENOENT') throw error
    }))?.isFile()) throw Error('An inline upload is missing. Upload it again or remove it from the article.')
  }
  let coverData = previous?.coverData
  let image = previous?.image || published?.image
  if (values.image) {
    const {project,base64,inboxFile} = values.image
    if ([project,base64,inboxFile].filter(Boolean).length!==1) throw Error('Choose one image source.')
    if (project) {
      if (!Object.hasOwn(imageChoices,project)) throw Error('Choose an existing portfolio cover.')
      image = 'assets/'+project+'.webp'
      coverData = undefined
    } else {
      coverData = await normalizeCover(values.image)
      image = 'assets/blog/'+values.slug+'-'+randomUUID().slice(0,8)+'.jpg'
    }
  }
  const draft = {...contents(values),image,coverData,saved:new Date().toISOString(),
    expected:previous ? previous.expected : published?.updated ?? null}
  const staging = path+'.'+randomUUID()+'.tmp'
  await writeFile(staging,text(draft),{flag:'wx'})
  await rename(staging,path)
  return draftView(draft)
}

export async function previewDraft(slug, lang) {
  if (!languages.includes(lang)) throw Error('Choose English, Georgian or Ukrainian.')
  const draft = await readJson(draftPath(slug))
  const article = draft[lang]
  if (!article) throw Error('Save that language to preview it.')
  return {title:article.title,description:article.description,alt:article.alt,
    body:renderMarkdown(article.body.replaceAll('{{site}}',base+localePath(lang)),{assetBase:base}),
    image:draft.image,hasUpload:Boolean(draft.coverData),revision:draft.saved}
}

export async function draftImage(slug) {
  const draft = await readJson(draftPath(slug))
  if (!draft.coverData) throw Error('No uploaded image for this draft.')
  return Buffer.from(draft.coverData,'base64')
}

// Each step of a publish has its own timeout, and together they stay under this.
const abandonedAfter = 30*60_000
let held
async function abandoned(lockPath) {
  try {
    const [text,{mtimeMs}] = await Promise.all([readFile(lockPath,'utf8'),stat(lockPath)])
    if (Date.now()-mtimeMs>abandonedAfter) return true
    const pid = Number(text.split(' ')[0])
    if (!Number.isInteger(pid) || pid<=0) return false
    // An earlier process can have had this process's number.
    if (pid===process.pid) return text!==held
    try { process.kill(pid,0) } catch (error) { return error.code==='ESRCH' }
    return false
  } catch (error) {
    if (error.code==='ENOENT') return true
    throw error
  }
}
async function createLock(lockPath) {
  const token = process.pid+' '+randomUUID()
  const file = await open(lockPath,'wx')
  try {
    held = token
    await file.writeFile(token)
  } finally { await file.close() }
  return async()=>{
    // Another publish may have replaced a lock that looked abandoned. Remove only this one.
    if (await readFile(lockPath,'utf8').catch(()=>'')===token) await rm(lockPath,{force:true})
  }
}
// Returns a function that releases the lock.
export async function takeLock(lockPath) {
  const busy = Error('A publish is already running. Check the editor before retrying.')
  const unlessTaken = error=>{ throw error.code==='EEXIST' ? busy : error }
  try { return await createLock(lockPath) }
  catch (error) { if (error.code!=='EEXIST') throw error }
  if (!await abandoned(lockPath)) throw busy
  // One request at a time may replace an abandoned lock. It checks again once it has the turn.
  const turn = lockPath+'.recovery'
  const age = await stat(turn).then(info=>Date.now()-info.mtimeMs,()=>0)
  if (age>60_000) await rm(turn,{force:true})
  await (await open(turn,'wx').catch(unlessTaken)).close()
  try {
    if (!await abandoned(lockPath)) throw busy
    await rm(lockPath,{force:true})
    return await createLock(lockPath).catch(unlessTaken)
  } finally { await rm(turn,{force:true}) }
}

async function withPublish(repo,action) {
  await mkdir(dataDir,{recursive:true})
  const lockPath = join(dataDir,'publish.lock')
  const release = await takeLock(lockPath)
  let workspace
  let worktree
  let checkedOut = false
  try {
    await refreshMain(repo)
    // Forget checkouts whose temporary folders are gone after an interrupted publish.
    await git(repo,'worktree','prune')
    workspace = await mkdtemp(join(tmpdir(),'portfolio-publish-'))
    worktree = join(workspace,'checkout')
    await git(repo,'worktree','add','--detach',worktree,remote+'/'+branch)
    checkedOut = true
    const sitemap = await readFile(join(worktree,'sitemap.xml'),'utf8')
    if (!sitemap.includes('<loc>'+base+'</loc>')) throw Error('Set SITE_URL to the current published site URL before publishing.')
    const currentLock = await readFile(join(repo,'package-lock.json'))
    const remoteLock = await readFile(join(worktree,'package-lock.json'))
    if (!currentLock.equals(remoteLock)) throw Error('Dependencies changed on main. Update the local checkout and run npm ci.')
    await symlink(join(repo,'node_modules'),join(worktree,'node_modules'),'junction')
    const push = async (stage,message)=>{
      await exec(process.execPath,[join(worktree,'tools','build.mjs')],{cwd:worktree,timeout:60_000})
      await git(worktree,'-c','core.safecrlf=false','add','--',...stage)
      await git(worktree,'-c','user.name=Homelander3939','-c','user.email=254849185+Homelander3939@users.noreply.github.com',
        'commit','-m',message)
      const commit = (await git(worktree,'rev-parse','HEAD')).trim()
      await git(worktree,'push',remote,'HEAD:refs/heads/'+branch)
      return commit
    }
    return await action(worktree,push)
  } finally {
    try {
      if (checkedOut) {
        await rm(join(worktree,'node_modules'),{force:true}).catch(()=>{})
        await git(repo,'worktree','remove','--force',worktree)
      }
      if (workspace) await rmdir(workspace)
    } finally {
      await release()
    }
  }
}

export async function publishDraft(slug, repo = root, revision) {
  const draft = await readJson(draftPath(slug))
  if (revision && revision!==draft.saved) throw Error('The draft changed. Reload and review it before publishing.')
  if (!articleLanguages(draft).length) throw Error('Add an article in at least one language.')
  if (!draft.image) throw Error('Add a cover image and localized alternative text.')
  return withPublish(repo,async(worktree,push)=>{
    const current = loadPosts(worktree).find(post=>post.slug===slug)
    if (current && text(contents(current))===text(contents(draft)) && current.image===draft.image) {
      return {status:'already-published',urls:urlsFor(current)}
    }
    if ((current?.updated ?? null)!==draft.expected) throw Error('This article changed on main. Reload the published version before editing.')
    if (languages.some(lang=>current?.[lang] && !draft[lang])) throw Error('Keep every published language when updating an article.')
    const now = new Date().toISOString()
    const post = {...contents(draft),image:draft.image,published:current?.published || now,updated:now}
    const assets = []
    for (const path of articleMedia(post)) {
      const destination = join(worktree,path)
      try { if ((await stat(destination)).isFile()) continue }
      catch (error) { if(error.code!=='ENOENT') throw error }
      if (mediaPath.exec(path)[1]!==slug) throw Error('Upload media for the current article slug.')
      await mkdir(dirname(destination),{recursive:true})
      await copyFile(privateMediaPath(path),destination)
      assets.push(path)
    }
    const covers = []
    if (draft.coverData && current?.image!==draft.image) {
      const cover = join(worktree,post.image)
      await mkdir(dirname(cover),{recursive:true})
      await writeFile(cover,Buffer.from(draft.coverData,'base64'))
      for (const width of coverWidths) {
        await sharp(cover).resize({width,withoutEnlargement:true}).webp({quality:80,effort:6}).toFile(join(worktree,sized(post.image,width)))
        covers.push(sized(post.image,width))
      }
    }
    // Git omits this directory after the last article is deleted.
    const postFile = join(worktree,'blog-content',slug+'.json')
    await mkdir(dirname(postFile),{recursive:true})
    await writeFile(postFile,text(post))
    const stage = ['blog-content/'+slug+'.json',...blogOutputs,...assets,...covers]
    if (draft.coverData) stage.push(post.image)
    const commit = await push(stage,'Publish blog article: '+slug)
    await Promise.allSettled(assets.map(path=>discardDraftMedia(slug,path)))
    // The saved draft may have been edited during the Git push.
    const latest = await readJson(draftPath(slug))
    if (latest.saved===draft.saved) {
      const pending = draftPath(slug)+'.'+randomUUID()+'.tmp'
      await writeFile(pending,text({...latest,expected:post.updated}))
      await rename(pending,draftPath(slug))
    }
    return {status:'pushed',action:current?'updated':'created',commit,urls:urlsFor(post)}
  })
}

export async function publishedCopy(repo=root) {
  return copySchema.parse(JSON.parse(await git(repo,'show',remote+'/'+branch+':site-copy.json')))
}

export async function publishCopy({copy,expected}, repo=root) {
  const value = copySchema.parse(copy)
  const previous = copySchema.parse(expected)
  return withPublish(repo,async (worktree,push)=>{
    const current = copySchema.parse(await readJson(join(worktree,'site-copy.json')))
    if (text(value)===text(current)) return {status:'already-published'}
    if (text(previous)!==text(current)) throw Error('Someone updated the site text. Reload and review their changes.')
    await writeFile(join(worktree,'site-copy.json'),text(value))
    const stage = ['site-copy.json','index.html','consulting','work','privacy','ka','uk','blog','llms.txt','llms-full.txt']
    return {status:'pushed',commit:await push(stage,'Update portfolio site copy')}
  })
}
