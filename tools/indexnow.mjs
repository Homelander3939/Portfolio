import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { productionSite as site } from './content.mjs'

// IndexNow tells Bing, Yandex, Seznam, Naver, Yep and others which pages changed: https://www.indexnow.org/documentation
// The key is public by design. A key file vouches for the addresses below its own folder, and the publishing
// script on the server copies only known files at the root, so each published folder carries its own copy.
export const key = '086033fe5bfd4dcd078808ad08603bdd'
export const folders = ['ka/','uk/','blog/','work/','consulting/']
export const keyFile = folder => folder+key+'.txt'

const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:64_000_000,stdio:['ignore','pipe','ignore']})
const show = (revision,path) => { try { return git('show',revision+':'+path) } catch { return null } }
// A new stylesheet version touches every page, so compare only what a reader or a search result shows.
const visible = html => html && [/<title>.*?<\/title>/s,/<meta name="description".*?>/s,/<main.*<\/main>/s].map(part=>html.match(part)?.[0]).join('\n')

export function changedPages(before, after) {
  // The earlier sitemap still lists deleted pages, so search engines hear about removals too.
  const urls = [...new Set([before,after].flatMap(revision=>
    [...(show(revision,'sitemap.xml')||'').matchAll(/<loc>(.+?)<\/loc>/g)].map(match=>match[1])))]
  return folders.flatMap(folder=>{
    const first = !show(before,keyFile(folder))
    const urlList = urls.filter(url=>{
      const path = url.slice(site.length)
      if (!path.startsWith(folder)) return false
      return first || visible(show(before,path+'index.html'))!==visible(show(after,path+'index.html'))
    })
    return urlList.length ? [{folder,urlList}] : []
  })
}

async function waitUntilLive(revision) {
  for (const end = Date.now()+80*60_000; Date.now()<end;) {
    const live = await fetch(site+'portfolio-revision.txt',{signal:AbortSignal.timeout(15_000)})
      .then(res=>res.ok?res.text():'').then(body=>body.trim()).catch(()=>'')
    if (live===revision) return
    if (/^[0-9a-f]{40}$/.test(live)) {
      try {
        git('fetch','--quiet','origin','main')
        git('merge-base','--is-ancestor',revision,live)
        return
      } catch { /* The site still shows an older revision. */ }
    }
    await new Promise(resolve=>setTimeout(resolve,30_000))
  }
  throw Error('The site did not publish '+revision+' in time.')
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [before,after] = process.argv.slice(2)
  const batches = changedPages(before,after)
  if (!batches.length) console.log('No page text changed.')
  else {
    await waitUntilLive(after)
    for (const {folder,urlList} of batches) {
      const res = await fetch('https://api.indexnow.org/indexnow',{
        method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},signal:AbortSignal.timeout(30_000),
        body:JSON.stringify({host:new URL(site).host,key,keyLocation:site+keyFile(folder),urlList})
      })
      console.log(folder,urlList.length,'pages, status',res.status)
      if (!res.ok) { console.error(await res.text()); process.exitCode = 1 }
    }
  }
}
