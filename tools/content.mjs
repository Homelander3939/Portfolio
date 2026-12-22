import { loadCopy } from './site-copy.mjs'

// One source of copy for the site, CVs, structured data and plain-text profiles.
// Set SITE_URL when building for a custom domain. Preserve subdirectories on Pages.
export const productionSite = 'https://ananiadevsurashvili.com/'
const location = new URL(process.env.SITE_URL || productionSite)
if (location.protocol !== 'https:' || location.search || location.hash || location.username || location.password) {
  throw Error('SITE_URL must be an HTTPS site URL without credentials, query or fragment')
}
export const base = location.href.replace(/\/*$/, '/')
export const email = 'ananiadevsurashvili@gmail.com'

const copy = loadCopy()
export function profile(lang) {
  const fields = copy[lang]
  const t = (en, ka) => lang === 'ka' ? ka : en
  return { ...fields, lang, t, name:fields.first+' '+fields.last, summary:fields.intro+' '+fields.summaryNote }
}
