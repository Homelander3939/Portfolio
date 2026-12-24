import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import MarkdownIt from 'markdown-it'
import { z } from 'zod'
import { languages, localePath } from './locales.mjs'

export { languages }
export const slugField = z.string().max(72).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine(slug => !['feed', 'index'].includes(slug), 'This slug is reserved.')
export const blogOrderFile = 'blog-order.json'
export const blogOrderSchema = z.array(slugField)
  .refine(slugs=>new Set(slugs).size===slugs.length,'Each article can only appear once.')

export function loadBlogOrder(root) {
  const file = join(root,blogOrderFile)
  return existsSync(file) ? blogOrderSchema.parse(JSON.parse(readFileSync(file,'utf8'))) : []
}

export function orderBlogPosts(newestFirst, order) {
  const rank = new Map(order.map((slug,index)=>[slug,index]))
  return [...newestFirst].sort((a,b)=>(rank.get(a.slug)??order.length)-(rank.get(b.slug)??order.length))
}

export const translation = z.object({
  title: z.string().trim().min(3).max(110),
  // A shorter title for search results. The article keeps its full headline.
  searchTitle: z.string().trim().min(3).max(70).optional(),
  description: z.string().trim().min(20).max(220),
  alt: z.string().trim().min(4).max(200),
  body: z.string().trim().min(60).max(50000)
})
const tags = z.array(z.string().trim().min(1).max(32).regex(/^[\p{L}\p{N}][\p{L}\p{N} &+.-]*$/u)).max(8)
export const fields = {
  slug: slugField,
  tags,
  series: z.enum(['Agile', 'AI', 'Product']),
  ...Object.fromEntries(languages.map(lang=>[lang,translation.optional()]))
}
export const articleLanguages = post => languages.filter(lang=>post[lang])
export const articleTitle = post => post[articleLanguages(post)[0]]?.title ?? post.slug
export const imageField = z.string().regex(/^assets\/(?:blog\/[a-z0-9-]+\.jpg|[a-z0-9-]+\.webp)$/)
export const mediaPath = /^assets\/blog\/media\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-f0-9]{32}\.(?:jpg|mp4|webm))$/
const draftOptions = {
  publishedVersion: z.iso.datetime().optional(),
  revision: z.iso.datetime().nullable().optional(),
  image: z.object({
    project: z.string().max(80).optional(),
    base64: z.string().max(12_000_000).optional(),
    inboxFile: z.string().max(120).optional(),
    mimeType: z.enum(['image/jpeg','image/png','image/webp']).optional()
  }).optional()
}
export const editorFields = {
  ...fields,
  ...draftOptions,
  mode: z.enum(['create','update']).optional()
}
export const draftInput = z.object(editorFields).strict()
export const draftPatch = z.strictObject({
  slug: slugField,
  ...draftOptions,
  series: fields.series.optional(),
  tags: tags.optional(),
  ...Object.fromEntries(languages.map(lang=>[lang,translation.partial().strict().optional()]))
}).refine(input=>input.image || input.series || input.tags ||
  languages.some(lang=>Object.keys(input[lang]??{}).length),'Include a field to update.')
const postSchema = z.object({
  ...fields, image: imageField,
  published: z.iso.datetime(), updated: z.iso.datetime()
}).strict().refine(post=>articleLanguages(post).length,'Add an article in at least one language.')

export const escapeHtml = value => String(value).replaceAll('&','&amp;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const markdown = new MarkdownIt({html:false, linkify:false})
// Inline media uses Markdown images. The optional "video" title selects a player.
markdown.disable('lheading')
function embedUrl(url) {
  const host = url.hostname.replace(/^www\./,'')
  if (['youtube.com','m.youtube.com','youtu.be','youtube-nocookie.com'].includes(host)) {
    const id = url.pathname==='/watch' ? url.searchParams.get('v') : url.pathname.split('/').at(-1)
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/'+id
  }
  if (['vimeo.com','player.vimeo.com'].includes(host)) {
    const id = url.pathname.split('/').filter(Boolean).at(-1)
    if (/^\d+$/.test(id)) {
      const hash = url.searchParams.get('h')
      return 'https://player.vimeo.com/video/'+id+(/^[a-f0-9]+$/i.test(hash)?'?h='+hash:'')
    }
  }
}
markdown.renderer.rules.image = (tokens,index,options,env,self) => {
  const token = tokens[index]
  const source = token.attrGet('src')
  const alt = self.renderInlineAsText(token.children,options,env).trim()
  const video = token.attrGet('title')==='video'
  const local = mediaPath.exec(source)
  let url, src
  if (local) {
    if (video === source.endsWith('.jpg')) return escapeHtml(alt)
    src = env.assetBase+source
    env.files?.add(source)
  } else {
    try { url = new URL(source) } catch { return escapeHtml(alt) }
    if (url.protocol!=='https:' || url.username || url.password) return escapeHtml(alt)
    src = url.href
  }
  const marker = env.preview && local ? ` data-article-asset="${escapeHtml(source)}"` : ''
  if (!video) return `<img class="inline-image" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${marker}>`
  const label = escapeHtml(alt || 'Article video')
  const player = url && embedUrl(url)
  if (player) return `<iframe class="inline-video" src="${escapeHtml(player)}" title="${label}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
  return `<video class="inline-video" src="${escapeHtml(src)}" aria-label="${label}" controls playsinline preload="none"${marker}><a href="${escapeHtml(src)}">${label}</a></video>`
}
export function renderMarkdown(body,{assetBase='',files,preview=false}={}) {
  const env = {assetBase,files,preview}
  const tokens = markdown.parse(body,env)
  for (const token of tokens) {
    if (token.tag === 'h1') token.tag = 'h2'
  }
  return markdown.renderer.render(tokens,markdown.options,env)
}

export function articleMedia(post) {
  const files = new Set()
  for (const lang of articleLanguages(post)) renderMarkdown(post[lang].body,{files})
  return files
}

export function loadPosts(root) {
  const folder = join(root,'blog-content')
  if (!existsSync(folder)) return []
  return readdirSync(folder).filter(name=>name.endsWith('.json')).map(name=>{
    const post = postSchema.parse(JSON.parse(readFileSync(join(folder,name),'utf8')))
    if (name !== post.slug+'.json') throw Error('Article filename does not match its slug: '+name)
    if (!existsSync(join(root,post.image))) throw Error('Cover image missing for '+post.slug)
    for (const asset of articleMedia(post)) {
      if (!existsSync(join(root,asset))) throw Error('Inline media missing for '+post.slug)
    }
    return post
  }).sort((a,b)=>b.published.localeCompare(a.published)||a.slug.localeCompare(b.slug))
}

export const blogRoute = (lang,slug) => localePath(lang)+'blog/'+(slug?slug+'/':'')
