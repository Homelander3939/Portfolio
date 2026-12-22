import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { articleTitle, draftPatch, editorFields, languages, slugField } from './blog-content.mjs'
import { productionSite } from './content.mjs'
import { deleteDraft, drafts, getDraft, imageChoices, inbox, previewDraft, publishDraft, publishedPosts, saveDraft, urlsFor } from './blog-editor.mjs'

const remoteToken = process.env.PORTFOLIO_API_TOKEN
const api = new URL(process.env.PORTFOLIO_API_URL || 'portfolio-api/', productionSite)
if (remoteToken && api.protocol!=='https:') throw Error('Remote publishing requires HTTPS.')
async function request(path, parameters, data, method=data?'POST':'GET') {
  const url = new URL(path,api.href.replace(/\/*$/,'/'))
  if (parameters) url.search = new URLSearchParams(parameters)
  const headers = {Authorization:'Bearer '+remoteToken}
  if (data) headers['Content-Type'] = 'application/json'
  const response = await fetch(url,{method,headers,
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
      published:(await publishedPosts()).map(post=>({slug:post.slug,title:articleTitle(post),urls:urlsFor(post)})),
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
  register('portfolio_save_draft','Save a complete draft. Use mode create to reject an existing slug or mode update to require one. Use portfolio_update_draft for partial edits. Omit image to keep the existing cover, choose image.project, or pass raw base64 or an image Data URI in image.base64.',
    z.object(editorFields).strict(),input=>remoteToken?request('draft',null,input):saveDraft(input),{destructiveHint:false})
  register('portfolio_update_draft','Update fields on an existing draft or published article without publishing. Omitted fields, languages and cover stay as they are. A new language needs title, description, alt text and Markdown body. Pass the saved revision when editing an existing draft.',
    draftPatch,input=>remoteToken?request('draft',null,input,'PATCH'):saveDraft(input,undefined,{merge:true}),
    {destructiveHint:false})
  register('portfolio_delete_draft','Delete a private draft. Get its saved revision with portfolio_get_post and confirm deletion before calling. The public article stays online.',
    z.object({slug:slugField,revision:z.iso.datetime(),confirmed:z.literal(true)}),
    ({slug,revision})=>remoteToken?request('draft',{slug,revision},undefined,'DELETE'):deleteDraft(slug,revision),
    {destructiveHint:true})
  register('portfolio_preview_draft','Render the saved draft for review before publishing.',
    z.object({slug:slugField,lang:z.enum(languages)}),({slug,lang})=>remoteToken?request('preview',{slug,lang}):previewDraft(slug,lang),readOnly)
  register('portfolio_publish_post','Publish the saved draft to main and trigger production deployment. Get the owner’s approval of the article and image. Pass the revision returned by portfolio_preview_draft so a later edit cannot be published by mistake. A pushed commit still needs its production deployment to finish.',
    z.object({slug:slugField,confirmed:z.literal(true),revision:z.iso.datetime().optional()}),
    input=>remoteToken?request('publish',null,input):publishDraft(input.slug,undefined,input.revision),
    {destructiveHint:true,openWorldHint:true})
  if (remoteToken) register('portfolio_read_analytics','Read aggregate portfolio traffic, daily unique browsers and top pages for a UTC date range.',
    z.object({from:z.string().optional(),to:z.string().optional()}),input=>request('analytics',input),readOnly)
  return server
})
