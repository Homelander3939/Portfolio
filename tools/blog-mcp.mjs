import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { editorFields, slugField } from './blog-content.mjs'
import { drafts, getDraft, imageChoices, inbox, previewDraft, publishDraft, publishedPosts, saveDraft, urlsFor } from './blog-editor.mjs'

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
  register('portfolio_list_posts','List currently published articles and private drafts. Includes reusable cover choices and local image inbox.',
    z.object({}),async()=>({
      published:(await publishedPosts()).map(post=>({slug:post.slug,title:(post.en||post.ka).title,urls:urlsFor(post)})),
      drafts:await drafts(),coverChoices:imageChoices,imageInbox:inbox
    }),readOnly)
  register('portfolio_get_post','Read a private draft or a published article to prepare an edit.',
    z.object({slug:slugField,source:z.enum(['draft','published'])}),async({slug,source})=>{
      if (source==='draft') return getDraft(slug)
      const article = (await publishedPosts()).find(post=>post.slug===slug)
      if (!article) throw Error('Published article not found.')
      return article
    },readOnly)
  register('portfolio_save_draft','Save an unpublished draft locally. Include each complete language edition with title, description, alt text and Markdown body. Add topic tags without #. Choose an existing project cover or a JPEG, PNG or WebP in the image inbox. Saving an existing slug replaces its draft fields.',
    z.object(editorFields).strict(),saveDraft,{destructiveHint:false})
  register('portfolio_preview_draft','Render the saved draft for review before publishing.',
    z.object({slug:slugField,lang:z.enum(['en','ka'])}),({slug,lang})=>previewDraft(slug,lang),readOnly)
  register('portfolio_publish_post','Publish the saved draft to main and trigger GitHub Pages. Get the owner’s approval of the article and image before calling. A pushed commit still needs its Pages deployment to finish.',
    z.object({slug:slugField,confirmed:z.literal(true)}),({slug})=>publishDraft(slug),
    {destructiveHint:true,openWorldHint:true})
  return server
})
