import { readFileSync } from 'node:fs'
import { z } from 'zod'

// The checked-in catalogue defines the editable shape. Routes, anchor IDs,
// grouping and the number/order of slots stay under version control.
const catalogue = JSON.parse(readFileSync(new URL('../site-copy.json', import.meta.url),'utf8'))
function field(value, key) {
  if (Array.isArray(value)) return z.tuple(value.map(item=>field(item,key)))
  if (typeof value==='object') {
    return z.strictObject(Object.fromEntries(Object.entries(value).map(([k,v])=>[k,field(v,k)])))
  }
  if (['id','slug','category'].includes(key)) return z.literal(value)
  if (key==='email') return z.email()
  if (['linkedIn','linkedInMessage','url'].includes(key)) {
    return z.url({protocol:/^https$/}).max(512).refine(text=>{
      const url = new URL(text)
      return !url.username && !url.password && (key==='url'||['www.linkedin.com','linkedin.com'].includes(url.hostname))
    },'Use a public HTTPS link to the correct site.')
  }
  const max = {intro:240,aboutLead:180,aboutBody:650,contactHeading:55,contactBody:320,
    first:40,last:60,role:90,description:320,alt:200,title:180,courseHours:12,teachingYears:12}
  return z.string().trim().min(1).max(max[key]||1200).regex(/^[^\x00-\x08\x0b-\x1f<>]+$/, 'Use plain text without HTML.')
}
export const copySchema = field(catalogue)
export const loadCopy = () => copySchema.parse(catalogue)
