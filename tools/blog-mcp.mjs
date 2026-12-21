import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { editorFields, slugField } from './blog-content.mjs'
import { drafts, getDraft, imageChoices, inbox, previewDraft, publishDraft, publishedPosts, saveDraft, urlsFor } from './blog-editor.mjs'

const remoteToken = process.env.PORTFOLIO_API_TOKEN
const api = new URL(process.env.PORTFOLIO_API_URL || 'https://api.sportsbriefly.com/portfolio-api/')
if (remoteToken && api.protocol!=='https:') throw Error('Remote publishing requires HTTPS.')
async function request(path, parameters, data) {
  const url = new URL(path,api.href.replace(/\/*$/,'/'))
  if (parameters) url.search = new URLSearchParams(parameters)
  const headers = {Authorization:'Bearer '+remoteToken}
  if (data) headers['Content-Type'] = 'application/json'
  const response = await fetch(url,{method:data?'POST':'GET',headers,
    body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(120_000)})
  const result = await response.json().catch(()=>null)
  if (!response.ok) throw Error(result?.error||'Portfolio API returned HTTP '+response.status+'.')
  if (result===null) throw Error('The Portfolio API did not return a JSON response.')
  return result
}

serveStdio(()=>{
  const server = new McpServer({name:'anania-portfolio-blog',version:'1.0.0'})
  function register(name,description,inputSchema,action,annotations) {
    server.registerTool(name,{description,inputSchema,annotations},async input=>{
      try {
        return {content:[{type:'text',text:JSON.stringify(await action(input),null,2)}]}
      } catch (error) {
        return {isError:true,content:[{type:'text',text:error.message}]}
      }
    })
  }
  const readOnly = {readOnlyHint:true}
  register('portfolio_list_posts','List published articles, private drafts and reusable cover choices. Local mode also returns the image inbox.',
    z.object({}),async()=>remoteToken?request('articles'):({
      published:(await publishedPosts()).map(post=>({slug:post.slug,title:(post.en||post.ka).title,urls:urlsFor(post)})),
      drafts:await drafts(),coverChoices:imageChoices,imageInbox:inbox
    }),readOnly)
  register('portfolio_get_post','Read a private draft or a published article to prepare an edit.',
    z.object({slug:slugField,source:z.enum(['draft','published'])}),async({slug,source})=>{
      if (remoteToken) return request('article',{slug,source})
      if (source==='draft') return getDraft(slug)
      const article = (await publishedPosts()).find(post=>post.slug===slug)
      if (!article) throw Error('Published article not found.')
      return article
    },readOnly)
  register('portfolio_save_draft','Save an unpublished draft. Include each complete language edition with title, description, alt text and Markdown body. Add topic tags without #. Choose image.project or supply JPEG, PNG or WebP bytes in image.base64. image.inboxFile works in local mode. Saving an existing slug replaces its draft fields.',
    z.object(editorFields).strict(),input=>remoteToken?request('draft',null,input):saveDraft(input),{destructiveHint:false})
  register('portfolio_preview_draft','Render the saved draft for review before publishing.',
    z.object({slug:slugField,lang:z.enum(['en','ka'])}),({slug,lang})=>remoteToken?request('preview',{slug,lang}):previewDraft(slug,lang),readOnly)
  register('portfolio_publish_post','Publish the saved draft to main and trigger GitHub Pages. Get the owner’s approval of the article and image. Pass the revision returned by portfolio_preview_draft so a later edit cannot be published by mistake. A pushed commit still needs its Pages deployment to finish.',
    z.object({slug:slugField,confirmed:z.literal(true),revision:z.iso.datetime().optional()}),
    input=>remoteToken?request('publish',null,input):publishDraft(input.slug,undefined,input.revision),
    {destructiveHint:true,openWorldHint:true})
  if (remoteToken) register('portfolio_read_analytics','Read aggregate portfolio traffic, daily unique browsers and top pages for a UTC date range.',
    z.object({from:z.string().optional(),to:z.string().optional()}),input=>request('analytics',input),readOnly)
  return server
})
