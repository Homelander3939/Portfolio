import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { base, profile } from './content.mjs'
import { localePath, locales } from './locales.mjs'
import { coverWidths, phoneWidths, portraitWidths, screenWidths, sized, srcset } from './image-sizes.mjs'
import { folders, key, keyFile } from './indexnow.mjs'
import { consultingPath, consultingText, oldConsultingPath } from './consulting-page.mjs'
import { caseStudy, knowsAbout, labText, productRoles, youtube } from './positioning.mjs'
import { blogRoute, escapeHtml, languages, loadBlogOrder, loadPosts, orderBlogPosts, renderMarkdown } from './blog-content.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const preview = process.env.PORTFOLIO_PREVIEW === '1'
const api = new URL(process.env.PORTFOLIO_API_URL || 'portfolio-api/', base)
if (api.protocol !== 'https:' || api.username || api.password || api.search || api.hash) throw Error('PORTFOLIO_API_URL must be a clean HTTPS URL')
const apiBase = api.href.replace(/\/*$/,'/')
const posts = loadPosts(root)
const localizedPosts = lang => posts.filter(post=>post[lang])
const publicBlogPosts = orderBlogPosts(posts,loadBlogOrder(root))
const localizedBlogOrder = lang => publicBlogPosts.filter(post=>post[lang])
const version = file => createHash('sha256').update(readFileSync(root + 'assets/' + file,'utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,10)
// Put the styles in each page, so the first visit needs no second request before anything shows.
const css = readFileSync(root+'assets/site.css','utf8').replace(/\/\*.*?\*\//gs,'').replace(/\s+/g,' ')
  .replace(/ ?([{};,]) ?/g,'$1').replaceAll(';}','}').trim()
const inlineCss = prefix => css.replace(/url\((?!["']?(?:data|https?):)/g,'url('+prefix+'assets/')
const jsVersion = version('site.js')
function write(path, body) {
  mkdirSync(dirname(root + path), {recursive: true})
  writeFileSync(root + path, body.replace(/^[ \t]+$/gm,'').trim() + '\n')
}
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const route = (lang, project) => localePath(lang) + (project ? 'work/' + project.slug + '/' : '')
const cvFile = lang => `Anania-Devsurashvili-CV-${lang.toUpperCase()}.pdf`
const absolute = (lang, project) => base + route(lang, project)
const worksRoute = lang => localePath(lang) + 'work/'
// Pages outside the profile, case studies and blog.
const worksPageInfo = p => ({path:'work/',section:'projects',title:p.labels.projects,description:worksDescription(p),list:true})
const privacyPageInfo = p => ({path:'privacy/',title:p.privacy.title,description:p.privacy.description})
const consultingPageInfo = p => {
  const {title,searchTitle,description} = consultingText(p.lang)
  return {path:consultingPath,section:'consulting',title,searchTitle,description,services:true}
}
const serviceKeys = ['management','ai']
const worksDescription = p => p.t(
  'Six products by Anania Devsurashvili: AI publishing, booking software, recruitment tools and a browser game. Each page covers the problem, the work and the result.',
  'ანანია დევსურაშვილის ექვსი პროდუქტი: AI გამომცემლობა, ჯავშნების სისტემა, დასაქმების პროგრამა და ბრაუზერის თამაში. თითოეულ გვერდზე აღწერილია პრობლემა, სამუშაო და შედეგი.',
  'Шість продуктів Ананії Девсурашвілі: AI-видання, система бронювання, інструменти для найму та браузерна гра. На кожній сторінці описано проблему, роботу й результат.')

const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z"/>',
  pause: '<path d="M8.5 5.5v13m7-13v13" stroke-width="3"/>',
  play: '<path d="M7 5v14l12-7Z" fill="currentColor"/>',
  upRight: '<path d="M5 19 19 5M5 5h14v14"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7 7-7-7 7-7"/>',
  down: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  up: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  location: '<circle cx="12" cy="10" r="3"/><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/>',
  menu: '<path d="M2 8h20M2 16h20"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  linkedIn: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3.4 1.6h17.2a1.8 1.8 0 0 1 1.8 1.8v17.2a1.8 1.8 0 0 1-1.8 1.8H3.4a1.8 1.8 0 0 1-1.8-1.8V3.4a1.8 1.8 0 0 1 1.8-1.8ZM5 9h3v10H5zm1.5-4.9a1.8 1.8 0 1 0 .01 3.6 1.8 1.8 0 0 0-.01-3.6ZM10 9h2.9v1.4Q14 8.6 16 8.7c3.2 0 3.5 2.3 3.5 5.1V19h-3v-5c0-1.3-.1-2.6-1.7-2.6-1.7 0-1.8 1.4-1.8 2.7V19h-3Z"/>',
  check: '<path d="m4 12.5 5.2 5.2L20 7"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>'
}
const icon = name => `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const brandMark = readFileSync(root+'assets/mark.svg','utf8')
  .replace('fill="#fafafa"', 'fill="currentColor" width="64" height="36" aria-hidden="true"')
  .replace(/<title>.*?<\/title>/, '')
  .trim()
const social = p => `<a href="${escape(p.linkedIn)}" target="_blank" rel="noopener" aria-label="${escape(p.labels.messageLinkedIn)}">${icon('linkedIn')}${escape(p.labels.social)}</a>`
const heading = label => `<h2><i class="slashes" aria-hidden="true"></i>${escape(label)}</h2>`
const cvLink = (p, prefix) => `<a class="button" download href="${prefix}assets/${cvFile(p.lang)}">${icon('download')}${escape(p.labels.downloadCV)}</a>`

// The same two services appear on the home page and the consulting page, so both use one set of ids.
function serviceNodes(p) {
  const url = base+localePath(p.lang)+consultingPath
  const copy = consultingText(p.lang)
  return serviceKeys.map(key=>({
    '@type':'Service','@id':url+'#'+key,url:url+'#'+key,provider:{'@id':base+'#person'},areaServed:['Georgia','Europe'],
    name:p.consulting[key].title,serviceType:copy.short[key],description:p.consulting[key].description+' '+copy.overview[key],
    hasOfferCatalog:{'@type':'OfferCatalog',name:copy.deliverables,
      itemListElement:p.consulting[key].deliverables.map(item=>({'@type':'Offer',itemOffered:{'@type':'Service',name:item}}))}
  }))
}
const questions = p => {
  const copy = consultingText(p.lang)
  return [...copy.faq,
    [copy.where,p.labels.availabilityNote],
    [copy.languages,p.languages],
    [copy.roles,copy.rolesAnswer],
    [copy.qualifications,p.credentials.map(([short,label,issuer])=>`${label} (${short}), ${issuer}`)]]
}

function schema(p, project, title, description, image, blog, extra) {
  const url = extra ? base+localePath(p.lang)+extra.path : blog ? base+blogRoute(p.lang,blog.post?.slug) : absolute(p.lang, project)
  const person = {
    '@type': 'Person', '@id': base + '#person', name: p.name,
    alternateName: p.labels.alternateName,
    url: base, image: base + 'assets/anania-devsurashvili.webp',
    jobTitle: [p.role, p.coach, ...productRoles, p.jobs.find(j=>j.id==='alte').role], sameAs: [p.linkedIn,p.udemyTeaching.url,youtube], email: 'mailto:' + p.email,
    description: p.summary, homeLocation: {'@type':'Place', name:p.city},
    knowsLanguage: ['ka', 'en', 'ru'],
    knowsAbout: [...knowsAbout,
      p.consulting.ai.title, p.consulting.management.title],
    worksFor: {'@type':'Organization', name:p.jobs[0].company},
    affiliation: {'@type':'CollegeOrUniversity', name:p.jobs.find(j=>j.id==='alte').company},
    alumniOf: p.education.map(([,name]) => ({'@type':'CollegeOrUniversity', name})),
    hasCredential: [...p.credentials.map(([short,name,issuer]) => ({'@type':'EducationalOccupationalCredential',name, alternateName:short, recognizedBy:{'@type':'Organization',name:issuer}})), ...p.additionalCredentials.map(({title,issuer,url})=>({'@type':'EducationalOccupationalCredential',name:title,recognizedBy:{'@type':'Organization',name:issuer.split(' · ')[0]},url}))]
  }
  const author = {'@id':person['@id']}
  if (extra) {
    return JSON.stringify({'@context':'https://schema.org','@graph':[
      {'@type':'WebSite','@id':base+'#website',url:base,name:profiles[0].name,inLanguage:languages},person,
      {'@type':extra.list?'CollectionPage':'WebPage','@id':url+'#page',url,name:title,description,inLanguage:p.lang,image,author,isPartOf:{'@id':base+'#website'},
        ...(extra.list?{mainEntity:{'@type':'ItemList',itemListElement:p.projects.map((q,index)=>({'@type':'ListItem',position:index+1,name:q.name,url:absolute(p.lang,q)}))}}:{})},
      {'@type':'BreadcrumbList',itemListElement:[
        {'@type':'ListItem',position:1,name:p.name,item:absolute(p.lang)},
        {'@type':'ListItem',position:2,name:extra.title,item:url}
      ]},
      ...(extra.services?[...serviceNodes(p),{'@type':'FAQPage','@id':url+'#questions',url:url+'#questions',inLanguage:p.lang,
        mainEntity:questions(p).map(([name,answer])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:[answer].flat().join('; ')}}))}]:[])
    ]}).replaceAll('<','\\u003c')
  }
  if (blog) {
    const website = {'@type':'WebSite','@id':base+'#website',url:base,name:profiles[0].name,inLanguage:languages}
    const {post} = blog
    const entry = {'@id':url+'#page',url,inLanguage:p.lang,description,isPartOf:{'@id':website['@id']}}
    const pageNode = post ? {
      ...entry,'@type':'BlogPosting',headline:post[p.lang].title,mainEntityOfPage:url,author,
      datePublished:post.published,dateModified:post.updated,articleSection:post.series,
      keywords:post.tags,image
    } : {...entry,'@type':'CollectionPage',name:title,mainEntity:{
      '@type':'ItemList',itemListElement:localizedBlogOrder(p.lang).map((entry,index)=>({
        '@type':'ListItem',position:index+1,name:entry[p.lang].title,url:base+blogRoute(p.lang,entry.slug)
      }))
    }}
    const breadcrumbs = {'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:p.name,item:absolute(p.lang)},
      {'@type':'ListItem',position:2,name:p.labels.blog,item:base+blogRoute(p.lang)},
      ...(post?[{'@type':'ListItem',position:3,name:post[p.lang].title,item:url}]:[])
    ]}
    return JSON.stringify({'@context':'https://schema.org','@graph':[website,person,pageNode,breadcrumbs]}).replaceAll('<','\\u003c')
  }
  const webpage = {
    '@type': project ? 'Article' : 'ProfilePage', '@id':url+'#page', url, name:title,
    description, inLanguage:p.lang, image, isPartOf:{'@id':base+'#website'},
    ...(project ? {
      headline:project.title, author, mainEntityOfPage:url,
      about:{'@type':'Thing',name:project.name,url:project.url},
      articleBody:[project.problem, project.action, project.outcome, ...project.highlights].join(' ')
    } : {
      mainEntity:author,
      hasPart:p.projects.map(q=>({'@type':'Article','@id':absolute(p.lang,q)+'#page',
        name:q.name+' — '+q.title,description:q.blurb,url:absolute(p.lang,q),author}))
    })
  }
  const navigation = project ? {
    '@type':'BreadcrumbList',
    itemListElement:[
      {'@type':'ListItem',position:1,name:p.name,item:absolute(p.lang)},
      {'@type':'ListItem',position:2,name:p.labels.projects,item:base+worksRoute(p.lang)},
      {'@type':'ListItem',position:3,name:project.name,item:url}
    ]
  } : {
    '@type':'ItemList',name:p.labels.projects,'@id':url+'#projects',
    itemListElement:p.projects.map((q,i)=>({'@type':'ListItem',position:i+1,name:q.name,url:absolute(p.lang,q)}))
  }
  const services = project ? [] : serviceNodes(p)
  return JSON.stringify({'@context':'https://schema.org','@graph':[
    {'@type':'WebSite','@id':base+'#website',url:base,name:'Anania Devsurashvili',inLanguage:languages}, webpage, person, navigation, ...services
  ]},null,2).replaceAll('<','\\u003c')
}

function page(p, project, body, blog, extra) {
  const {lang,t,name} = p
  const post = blog?.post
  const translation = post?.[lang]
  const here = extra ? localePath(lang)+extra.path : blog ? blogRoute(lang,post?.slug) : route(lang,project)
  const url = base + here
  const prefix = '../'.repeat(here.split('/').length-1) || './'
  const home = blog || project || extra ? prefix+route(lang) : ''
  // Google shows about 60 characters. Leave out the name when it would push the title past that.
  const searchTitle = translation && (translation.searchTitle || translation.title)
  const title = extra ? (extra.searchTitle || extra.title) + ' | ' + name
    : translation ? searchTitle + (searchTitle.length+name.length+3>60 ? '' : ' | '+name)
    : blog ? p.labels.blog + ' | ' + name
    : project ? project.name + ' — ' + project.field + ' | ' + name : p.title
  const description = extra ? extra.description : blog ? translation?.description ?? p.labels.blogDescription
    : project ? project.title + '. ' + project.blurb : p.description
  const image = base + (post?.image ?? `assets/share-${project ? project.slug+'-' : extra?.services ? 'consulting-' : ''}${lang}.jpg`)
  const alt = translation?.alt ?? (project ? project.name+' — '+project.title : extra?.services ? extra.title+' — '+name : name + ' — ' + p.role + ' · ' + p.coach + ' · ' + p.interest)
  const equivalents = (post ? languages.filter(l=>post[l]) : languages)
  const equivalent = l=>extra ? localePath(l)+extra.path : blog ? blogRoute(l,post && post[l]?post.slug:undefined) : route(l,project)
  const defaultLanguage = equivalents.includes('en')?'en':equivalents[0]
  const nav = [
    ['home',p.labels.home], ['consulting',consultingText(lang).menu], ['projects',p.labels.projects],
    ['about',p.labels.about], ['journey',p.labels.experience]
  ]
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="author" content="${escape(name)}">
  <meta name="theme-color" content="#0b0b0c">
  <meta name="robots" content="${preview?'noindex, follow':'index, follow, max-image-preview:large, max-snippet:-1'}">
  ${preview?'':`<meta name="portfolio-api" content="${apiBase}">
  <meta name="portfolio-root" content="${base}">`}
  <link rel="canonical" href="${url}">
  ${[...equivalents,'x-default'].map(l=>`<link rel="alternate" hreflang="${l}" href="${base+equivalent(l==='x-default'?defaultLanguage:l)}">`).join('\n  ')}
  <link rel="alternate" type="application/rss+xml" title="${escape(p.labels.rss)}" href="${prefix}${blogRoute(lang)}feed.xml">
  <link rel="alternate" type="text/plain" title="${escape(name)}" href="${prefix}llms-full.txt">
  <link rel="alternate" type="text/plain" title="llms.txt" href="${prefix}llms.txt">
  <link rel="sitemap" type="application/xml" href="${prefix}sitemap.xml">
  <meta property="og:type" content="${post || project?'article':blog || extra?'website':'profile'}">
  <meta property="og:site_name" content="${escape(profiles[0].name)}">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:locale" content="${locales[lang].region}">
  ${equivalents.filter(code=>code!==lang).map(code=>`<meta property="og:locale:alternate" content="${locales[code].region}">`).join('\n  ')}
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="${image.endsWith('.webp')?'image/webp':'image/jpeg'}">
  ${!image.endsWith('.webp')?'<meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">':''}
  <meta property="og:image:alt" content="${escapeHtml(alt)}">
  ${post?`<meta property="article:published_time" content="${post.published}">
  <meta property="article:modified_time" content="${post.updated}">
  ${post.tags.map(tag=>`<meta property="article:tag" content="${escapeHtml(tag)}">`).join('\n  ')}`:''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${escape(alt)}">
  <link rel="icon" href="${prefix}assets/mark.svg" type="image/svg+xml">
  <link rel="icon" href="${prefix}assets/favicon.ico" sizes="48x48">
  <link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png">
  <link rel="preload" href="${prefix}assets/fonts/${t('space-grotesk','noto-sans-georgian','geist')}.woff2" as="font" type="font/woff2" crossorigin>
  <script>document.documentElement.classList.add('js');try{if(localStorage.getItem('portfolio-theme')==='light')document.documentElement.dataset.theme='light'}catch{}</script>
  <style>${inlineCss(prefix)}</style>
  <script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/*\\\\.*"}},{"not":{"href_matches":"/admin/*"}}]},"eagerness":"moderate"}]}</script>
  <script type="application/ld+json">${schema(p,project,title,description,image,blog,extra)}</script>
  <script defer src="${prefix}assets/site.js?v=${jsVersion}" onerror="document.documentElement.classList.remove('js')"></script>
</head>
<body id="top"${project ? ' class="case-page"' : ''}>
  <a class="skip" href="#main">${escape(p.labels.skipToContent)}</a>
  <header class="mast">
    <div class="wrap mast-row">
      <a class="brand" href="${home}#home" aria-label="${escape(name)}">${brandMark}</a>
      <nav id="nav" aria-label="${escape(p.labels.main)}">
        ${nav.map(([id,label])=>`<a href="${home}#${id}"${!blog && id===(project?'projects':extra?extra.section:'home')?' aria-current="location"':''}>${escape(label)}</a>`).join('\n        ')}
        <a href="${prefix}${blogRoute(lang)}"${blog?' aria-current="location"':''}>${escape(p.labels.blog)}</a>
        <a href="#contact">${escape(p.labels.contact)}</a>
      </nav>
      <div class="tools">
        <div class="lang" role="group" aria-label="${escape(p.labels.language)}">${languages.map(l=>l===lang?`<span aria-current="true" title="${locales[l].name}">${l.toUpperCase()}</span>`:`<a href="${prefix}${equivalent(l)}" lang="${l}" hreflang="${l}" title="${locales[l].name}" aria-label="${l.toUpperCase()} — ${locales[l].name}">${l.toUpperCase()}</a>`).join('')}</div>
        <button class="theme-switch" type="button" role="switch" aria-checked="false" aria-label="${t('Light mode','ღია რეჟიმი','Світла тема')}" data-light="${t('Switch to light mode','ღია რეჟიმზე გადასვლა','Увімкнути світлу тему')}" data-dark="${t('Switch to dark mode','მუქ რეჟიმზე გადასვლა','Увімкнути темну тему')}" hidden>${icon('sun')}${icon('moon')}</button>
        <button class="menu" aria-label="${escape(p.labels.menu)}" aria-expanded="false" aria-controls="nav" hidden>${icon('menu')}${icon('close')}</button>
      </div>
    </div>
  </header>
  <main id="main">${body(prefix)}</main>
  <footer id="contact">
    <div class="wrap">
      <div class="foot-main">
        <div class="contact-intro">
          <p class="status">${escape(p.available)}</p>
          <h2>${escapeHtml(p.contactHeading)}</h2>
          <p>${escapeHtml(p.contactBody)}</p>
        </div>
        <div class="reach">
          <a class="contact-linkedin" href="${escape(p.linkedInMessage)}" target="_blank" rel="noopener">${icon('linkedIn')}<strong>${escape(p.labels.profileLink)}</strong>${icon('upRight')}</a>
          <div class="contact-email">
            <!--email_off--><a class="email" href="mailto:${escape(p.email)}">${escape(p.email)}</a><!--/email_off-->
            <button class="button" hidden data-copied="${escape(p.labels.copied)}" data-selected="${escape(p.labels.selected)}" data-copy="${p.email}">${icon('copy')}<span aria-live="polite">${escape(p.labels.copyEmail)}</span></button>
          </div>
        </div>
      </div>
      <div class="foot-bottom"><span>© <span data-year>2026</span> ${escape(name)}</span><a href="${prefix}${localePath(lang)}privacy/">${escape(p.privacy.title)}</a><a href="${prefix}${localePath(lang)}${consultingPath}">${escape(consultingText(lang).link)}</a><a href="#top">${escape(p.labels.backToTop)} ${icon('up')}</a></div>
    </div>
  </footer>
</body>
</html>`
}

function artwork(p, prefix) {
  return `<div class="portrait">
    <div class="drawing" aria-hidden="true">
      <div class="mesh"></div><div class="disc"></div><div class="ticks"></div><div class="arc"></div>
      <div class="orbit orbit-near"><i></i></div><div class="orbit orbit-far"><i></i></div>
      <div class="marks"><i></i><i></i><i></i><i></i></div>
      <div class="coordinates">${escape(p.coordinates).replace('   ',' &nbsp; ')}</div>
    </div>
    <img class="photo" fetchpriority="high" src="${prefix}assets/anania-devsurashvili.webp" srcset="${srcset(prefix+'assets/anania-devsurashvili.webp',portraitWidths,1122)}" sizes="(max-width: 740px) min(86vw, 441px), 50vw" alt="${escape(p.name)}" width="1122" height="1402">
    <div class="local">${icon('location')}${escape(p.city)}<span hidden data-clock></span></div>
    <button type="button" class="motion" hidden aria-label="${escape(p.labels.pauseRings)}" data-resume="${escape(p.labels.resumeRings)}">${icon('pause')}${icon('play')}</button>
  </div>`
}

function cover(q, prefix, eager=false) {
  const src = prefix+'assets/'+q.slug
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"'
  return `<div class="cover ${q.slug}">
    <div class="desktop-shot">
      <div class="browser-bar" aria-hidden="true"><i></i>${new URL(q.url).hostname.replace(/^www\./,'')}</div>
      <img class="screen" src="${src}.webp" srcset="${srcset(src+'.webp',screenWidths,q.slug==='smartbookly'?1360:1440)}" sizes="(max-width: 850px) 74vw, 38vw" width="1440" height="900" ${load} decoding="async" alt="${escape(q.alt)}">
    </div>
    <img class="phone-shot" src="${src}-mobile.webp" srcset="${srcset(src+'-mobile.webp',phoneWidths,420)}" sizes="(max-width: 740px) 19vw, 10vw" width="420" height="860" ${load} decoding="async" alt="">
  </div>`
}

function gallery(p,prefix,folder,level='h3') {
  return `<div class="gallery">
        ${p.projects.map(q=>`<article class="project" data-group="${q.category}">
          <a class="project-link" href="${folder}${q.slug}/">
            ${cover(q,prefix)}
            <p class="project-field">${escape(q.field)}</p>
            <${level}>${escape(q.name)}</${level}>
            <p>${escape(q.caption)}</p>
          </a>
          <div class="project-info">
            <a class="button" href="${folder}${q.slug}/" aria-label="${escape(caseStudy(p.lang))} — ${escape(q.name)}">${escape(caseStudy(p.lang))}${icon('arrow')}</a>
            <a class="button quiet" href="${escape(q.url)}" aria-label="${escape(p.labels.liveSite)} — ${escape(q.name)}">${escape(p.labels.liveSite)} ${icon('upRight')}</a>
          </div>
        </article>`).join('\n        ')}
      </div>`
}

function worksPage(p,prefix) {
  return `<section class="section wrap blog-index">
    <div class="blog-index-head"><div><h1>${escape(p.labels.projects)}</h1>
    <p>${escape(worksDescription(p))}</p></div></div>
    ${gallery(p,prefix,'','h2')}
  </section>`
}

function privacyPage(p) {
  return `<div class="wrap blog-article">
    <article>
      <header class="article-header">
        <h1>${escape(p.privacy.title)}</h1>
        <p class="article-deck">${escape(p.privacy.description)}</p>
        <p class="post-meta">${escape(p.privacy.updated)}</p>
      </header>
      <div class="article-copy">
        ${p.privacy.sections.map(({title,text})=>`<h2>${escape(title)}</h2>\n        <p>${escape(text)}</p>`).join('\n        ')}
      </div>
    </article>
  </div>`
}

const checks = items => `<ul class="checks">${items.map(item=>`<li>${icon('check')}<span>${escape(item)}</span></li>`).join('')}</ul>`

function consultingPage(p,prefix) {
  const copy = consultingText(p.lang)
  const project = slug => {
    const q = p.projects.find(item=>item.slug===slug)
    return `<li><a class="text-link" href="${prefix+route(p.lang,q)}">${escape(q.name)} ${icon('arrow')}</a><p>${escape(q.blurb)}</p></li>`
  }
  const job = j => `<li><strong>${escape(j.company)}</strong> <small>${escape(j.date)}</small><p>${escape(j.text)}</p></li>`
  const evidence = {
    ai:[project('technewslist'),project('smartbookly')],
    management:p.jobs.slice(0,2).map(job)
  }
  const service = key => `<section id="${key}" class="section wrap service" aria-labelledby="${key}-title">
    <div class="service-intro">
      <h2 id="${key}-title">${escape(p.consulting[key].title)}</h2>
      <p class="service-lead">${escape(p.consulting[key].description)}</p>
      <p>${escape(copy.overview[key])}</p>
      <a class="button primary" href="#contact">${escape(copy.contact)}${icon('arrow')}</a>
    </div>
    <div class="service-detail">
      <div class="signs">
        <h3>${escape(copy.signs)}</h3>
        <ul>${copy[key].map(item=>`<li>${escape(item)}</li>`).join('')}</ul>
      </div>
      <div>
        <h3>${escape(copy.deliverables)}</h3>
        ${checks(p.consulting[key].deliverables)}
      </div>
      <div class="results">
        <h3>${escape(copy.receives)}</h3>
        ${checks(copy.results[key])}
      </div>
      <div>
        <h3>${escape(copy.evidence)}</h3>
        <ul class="evidence">${evidence[key].join('')}</ul>
      </div>
    </div>
  </section>`
  const jump = [...serviceKeys.map(key=>[key,copy.short[key]]),['formats',copy.formats],['process',copy.process],['questions',copy.questions]]
  return `<section class="offer" aria-labelledby="offer-title">
    <div class="wrap">
      <a class="back" href="${prefix+route(p.lang) || './'}">${icon('back')} ${escape(p.labels.home)}</a>
      <div class="offer-layout">
        <div>
          <h1 id="offer-title">${escape(copy.title)}<span aria-hidden="true">.</span></h1>
          <p class="offer-lead">${escape(copy.lead)}</p>
          <div class="actions">
            <a class="button primary" href="#contact">${escape(copy.contact)}${icon('arrow')}</a>
            <a class="button" href="#formats">${escape(copy.formats)}${icon('down')}</a>
          </div>
        </div>
        <dl class="facts">
          ${copy.facts.map(([value,label])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('\n          ')}
        </dl>
      </div>
      <ul class="jump" aria-label="${escape(copy.onPage)}">
        ${jump.map(([id,label])=>`<li><a href="#${id}">${escape(label)}</a></li>`).join('\n        ')}
      </ul>
    </div>
  </section>
  ${serviceKeys.map(service).join('\n  ')}
  <section id="formats" class="section wrap" aria-labelledby="formats-title">
    <div class="offer-top"><h2 id="formats-title">${escape(copy.formats)}</h2><p>${escape(copy.formatsIntro)}</p></div>
    <div class="formats">
      ${copy.options.map(([name,when,what])=>`<article><h3>${escape(name)}</h3><p class="format-when">${escape(when)}</p><p>${escape(what)}</p></article>`).join('\n      ')}
    </div>
  </section>
  <section id="process" class="section wrap" aria-labelledby="process-title">
    <div class="offer-top"><h2 id="process-title">${escape(copy.process)}</h2></div>
    <ol class="steps">${copy.steps.map(([name,detail])=>`<li><h3>${escape(name)}</h3><p>${escape(detail)}</p></li>`).join('')}</ol>
  </section>
  <section id="questions" class="section wrap questions" aria-labelledby="questions-title">
    <div><h2 id="questions-title">${escape(copy.questions)}</h2>
      <a class="button" href="#contact">${escape(copy.contact)}${icon('arrow')}</a></div>
    <div>
      ${questions(p).map(([question,answer],index)=>`<details${index?'':' open'}><summary>${escape(question)}</summary>${Array.isArray(answer)?`<ul>${answer.map(item=>`<li>${escape(item)}</li>`).join('')}</ul>`:`<p>${escape(answer)}</p>`}</details>`).join('\n      ')}
    </div>
  </section>`
}

function consultingSection(p) {
  const copy = consultingText(p.lang)
  return `<section id="consulting" class="section wrap" aria-labelledby="consulting-title">
      <div class="section-top" id="consulting-title">${heading(p.consulting.heading)}</div>
      <p class="section-note">${escape(p.consulting.intro)}</p>
      <div class="offer-cards">
        ${serviceKeys.map(key=>`<article id="consulting-${key}" class="offer-card">
          <h3>${escape(p.consulting[key].title)}</h3>
          <p>${escape(p.consulting[key].description)}</p>
          <h4>${escape(copy.signs)}</h4>
          <ul>${copy[key].map(item=>`<li>${escape(item)}</li>`).join('')}</ul>
          <a class="button" href="${consultingPath}#${key}" aria-label="${escape(copy.seeOne)} — ${escape(p.consulting[key].title)}">${escape(copy.seeOne)}${icon('arrow')}</a>
        </article>`).join('\n        ')}
      </div>
      <div class="actions">
        <a class="button primary consulting-more" href="${consultingPath}">${escape(copy.see)}${icon('arrow')}</a>
        <a class="button" href="#contact">${escape(p.consulting.contactAction)}${icon('arrow')}</a>
      </div>
    </section>`
}

function home(p,prefix) {
  const {first,last,role,coach,intro,available,projects,jobs,categories} = p
  const job = j => `<div class="position"${j.id ? ' id="'+j.id+'"' : ''}>
    <p class="date">${escape(j.date)}</p>
    <div><h3>${escape(j.company)}</h3>
    <p class="role">${escape(j.role)}</p></div>
    <p>${escape(j.text)}</p>
  </div>`
  return `
    <section id="home" class="hero" aria-labelledby="name">
      <div class="wrap hero-layout">
        <div class="lead">
          <p class="status">${escape(available)}</p>
          <h1 id="name">${escape(first)} <br>${escape(last)}<span>.</span></h1>
          <p class="identity"><span>${escape(role)} <i>/</i> ${escape(coach)}</span> <span>${escape(p.interest)}</span></p>
          <p class="intro">${escapeHtml(intro)}</p>
          <div class="actions">
            <a href="#consulting" class="button primary">${escape(p.labels.workWithMe)}${icon('down')}</a>
            ${cvLink(p,prefix)}
          </div>
          <div class="social">${social(p)}</div>
        </div>
        ${artwork(p,prefix)}
      </div>
    </section>
    ${consultingSection(p)}
    <section id="projects" class="section wrap" aria-labelledby="work-title">
      <div class="section-top">
        <div id="work-title">${heading(p.labels.projects)}</div>
        <div hidden class="filters" role="group" aria-label="${escape(p.labels.filterProjects)}">
          ${Object.entries(categories).map(([id,label])=>`<button data-filter="${id}" aria-pressed="${id==='all'}">${escape(label)}</button>`).join('\n          ')}
        </div>
      </div>
      <p class="lab-note">${escape(labText(p.lang))}</p>
      ${gallery(p,prefix,'work/')}
    </section>
    ${about(p)}
    <section id="journey" class="section wrap">
      <div class="section-top">${heading(p.labels.workExperience)}${cvLink(p,prefix)}</div>
      <div class="timeline">${jobs.slice(0,4).map(job).join('\n      ')}</div>
      <details><summary>${escape(p.labels.earlierRoles)}</summary>${jobs.slice(4).map(job).join('')}</details>
    </section>
    ${latestPosts(p,prefix)}
  `
}

function about(p) {
  const {labels,education,credentials,skills} = p
  const university = p.jobs.find(job=>job.id==='alte')
  return `<section id="about" class="section wrap about">
    <div class="section-top">${heading(labels.aboutMe)}</div>
    <div class="about-intro">
      <div class="about-copy">
        <p class="large">${escapeHtml(p.aboutLead)}</p>
        <p>${escapeHtml(p.aboutBody)}</p>
        <p class="about-location">${icon('location')}${escape(labels.availabilityNote)}</p>
      </div>
      <aside id="impact" class="teaching" aria-labelledby="teaching-title">
        <p class="profile-kicker">${escape(labels.universityTeaching)}</p>
        <h3 id="teaching-title">${escape(university.role)}</h3>
        <a class="teaching-university" href="#alte">${escape(university.company)}${icon('arrow')}</a>
        <p>${escape(p.teaching)}</p>
        <dl class="teaching-facts">
          <div><dt>${escape(labels.teachingYearsLabel)}</dt><dd>${escape(p.teachingYears)}</dd></div>
          <div><dt>${escape(labels.courseHoursLabel)}</dt><dd>${escape(p.courseHours)}</dd></div>
        </dl>
        <section class="udemy-teaching" aria-labelledby="udemy-title">
          <h3 id="udemy-title">${escape(p.udemyTeaching.title)}</h3>
          <p>${escape(p.udemyTeaching.description)}</p>
          <a class="teaching-university" href="${escape(p.udemyTeaching.url)}" target="_blank" rel="noopener">${escape(p.udemyTeaching.linkLabel)}${icon('upRight')}</a>
        </section>
      </aside>
    </div>
    <div class="profile-details">
      <div class="profile-column">
      <section aria-labelledby="education-title">
        <h3 id="education-title">${escape(labels.education)}</h3>
        <ul class="degree-list">
          ${education.map(([degree,school,date])=>`<li><strong>${escape(degree)}</strong><span>${escape(school)}</span>${date?`<small>${escape(date)}</small>`:''}</li>`).join('')}
        </ul>
      </section>
      <section aria-labelledby="skills-title">
        <h3 id="skills-title">${escape(labels.skills)}</h3>
        <dl class="skills-list">
          ${skills.map(skill=>`<div><dt>${escape(skill.title)}</dt><dd>${escape(skill.detail)}</dd></div>`).join('')}
          <div><dt>${escape(labels.spokenLanguages)}</dt><dd>${escape(p.languages)}</dd></div>
        </dl>
      </section>
      </div>
      <section id="expertise" aria-labelledby="certifications-title">
        <h3 id="certifications-title">${escape(labels.certifications)}</h3>
        <h4 class="credential-heading">${escape(labels.credentialsLabel)}</h4>
        <ul class="credential-list">
          ${credentials.map(([short,name,issuer])=>`<li><strong>${escape(short)}</strong><div>${escape(name)}<small>${escape(issuer)}</small></div></li>`).join('')}
        </ul>
        <h4 class="credential-heading additional-heading">${escape(labels.additionalCertifications)}</h4>
        <ul class="additional-credentials">
          ${p.additionalCredentials.map(({title,issuer,url})=>`<li><a href="${escape(url)}" target="_blank" rel="noopener">${escape(title)} ${icon('upRight')}</a><small>${escape(issuer)}</small></li>`).join('')}
        </ul>
        <p class="training"><strong>${escape(labels.training)}</strong><span>${escape(p.trainingList)}</span></p>
      </section>
    </div>
  </section>`
}

function study(p,q,prefix) {
  const {t,projects} = p
  const next = projects[(projects.indexOf(q)+1)%projects.length]
  return `
    <article class="wrap study">
      <a class="back" href="../">${icon('back')} ${escape(p.labels.projects)}</a>
      <div class="study-head">
        <div>
          <p class="kicker">${escape(q.name)} &nbsp; / &nbsp; ${escape(q.field)}</p>
          <h1>${escape(q.title)}<span>.</span></h1>
          <p>${escape(q.role)}</p>
${q.url?`          <a class="button primary" href="${escape(q.url)}">${escape(p.labels.visit)} ${escape(q.name)} ${icon('upRight')}</a>`:''}
        </div>
        <div class="study-preview">
          ${cover(q,prefix,true)}
          <div class="preview-links">
            <a href="${prefix}assets/${q.slug}.webp">${escape(p.labels.desktop)} ${icon('upRight')}</a>
            <a href="${prefix}assets/${q.slug}-mobile.webp">${escape(p.labels.mobile)} ${icon('upRight')}</a>
          </div>
        </div>
      </div>
      ${projectWalkthrough(p,q,prefix)}
      <div class="story">
        ${[[p.labels.problem,q.problem],[p.labels.contribution,q.action],[p.labels.result,q.outcome]].map(([label,txt])=>`<section>${heading(label)}<p>${escape(txt)}</p></section>`).join('\n        ')}
        <section>${heading(p.labels.tools)}<ul class="tags">${q.tech.split(', ').map(tool=>`<li>${escape(tool)}</li>`).join('')}</ul></section>
        <section>${heading(p.labels.highlights)}<ul>${q.highlights.map(item=>`<li>${escape(item)}</li>`).join('')}</ul></section>
      </div>
      <a href="../${next.slug}/" class="next">${escape(p.labels.nextProject)} <strong>${escape(next.name)} ${icon('arrow')}</strong></a>
    </article>
  `
}

function projectWalkthrough(p,q,prefix) {
  const t = p.t
  const demos = {
    technewslist:[
      [p.labels.newsDesktop,p.labels.newsDesktopNote],
      [p.labels.newsPhone,p.labels.newsPhoneNote]
    ],
    smartbookly:[
      [p.labels.bookingDesktop,p.labels.bookingDesktopNote],
      [p.labels.bookingPhone,p.labels.bookingPhoneNote]
    ],
    'front-line':[
      [p.labels.gameDesktop,p.labels.gameDesktopNote],
      [p.labels.gamePhone,p.labels.gamePhoneNote]
    ]
  }
  const views = demos[q.slug]
  if (!views) return ''
  return `<section class="walkthrough" aria-labelledby="walkthrough-title">
    <div id="walkthrough-title">${heading(p.labels.walkthrough)}</div>
    <div data-demo-controls hidden role="group" aria-label="${escape(p.labels.chooseView)}">
      ${views.map(([label],index)=>`<button type="button" data-demo-view="${index}" aria-pressed="${index===0}">${escape(label)}</button>`).join('')}
    </div>
    ${views.map(([label,caption],index)=>`<figure data-demo-frame="${index}">
      <a href="${prefix}assets/${q.slug}${index?'-mobile':''}.webp"><img src="${prefix}assets/${q.slug}${index?'-mobile':''}.webp" loading="lazy" alt="${escapeHtml(q.name+' · '+label)}"></a>
      <figcaption>${escape(caption)}</figcaption>
    </figure>`).join('')}
  </section>`
}

const seriesLabel = (p,key) => ({
  Agile:p.labels.agile,
  AI:p.labels.ai,
  Product:p.labels.product
})[key]
const dateStamp = (lang,date) => `<time datetime="${escape(date)}">${new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(date))}</time>`

function coverSet(prefix,image,sizes) {
  const widths = coverWidths.filter(width=>existsSync(root+sized(image,width)))
  return widths.length ? ` srcset="${srcset(prefix+image,widths,1200)}" sizes="${sizes}"` : ''
}

function postGrid(p,prefix,entries) {
  return `<div class="post-grid">${entries.map(post=>{
    const entry = post[p.lang]
    return `<article class="post-card">
      <a href="${prefix+blogRoute(p.lang,post.slug)}">
        <img src="${prefix+post.image}"${coverSet(prefix,post.image,'(max-width: 540px) 92vw, (max-width: 780px) 46vw, 30vw')} width="1200" height="630" decoding="async" loading="lazy" alt="">
        <span class="post-meta">${escape(seriesLabel(p,post.series))} <span aria-hidden="true">·</span> ${dateStamp(p.lang,post.published)}</span>
        <h3>${escapeHtml(entry.title)}</h3>
        <p>${escapeHtml(entry.description)}</p>
        <span class="post-read" aria-hidden="true">${escape(p.labels.readArticle)} ${icon('arrow')}</span>
      </a>
    </article>`
  }).join('\n')}</div>`
}

function latestPosts(p,prefix) {
  const entries = localizedBlogOrder(p.lang).slice(0,3)
  if (!entries.length) return ''
  return `<section class="section wrap" id="latest">
    <div class="section-top">${heading(p.labels.latest)}
      <a class="button" href="${prefix+blogRoute(p.lang)}">${escape(p.labels.allArticles)} ${icon('arrow')}</a>
    </div>
    ${postGrid(p,prefix,entries)}
  </section>`
}

function blogPage(p,prefix,post) {
  const feed = `<a class="feed-link" href="${prefix+blogRoute(p.lang)}feed.xml">${escape(p.labels.subscribe)} ${icon('upRight')}</a>`
  if (!post) return `<section class="section wrap blog-index">
    <div class="blog-index-head"><div><h1>${escape(p.labels.blog)}</h1>
    <p>${escape(p.labels.blogIntro)}</p></div>${feed}</div>
    ${postGrid(p,prefix,localizedBlogOrder(p.lang))}
  </section>`
  const entry = post[p.lang]
  const related = localizedPosts(p.lang).filter(item=>item.slug!==post.slug).slice(0,3)
  return `<div class="wrap blog-article">
    <a class="back" href="${prefix+blogRoute(p.lang)}">${icon('back')} ${escape(p.labels.blog)}</a>
    <article>
      <header class="article-header">
        <p class="post-meta">${escape(seriesLabel(p,post.series))}</p>
        <h1>${escapeHtml(entry.title)}</h1>
        <p class="article-deck">${escapeHtml(entry.description)}</p>
        <div class="post-meta"><a href="${prefix+route(p.lang)}#about">${escapeHtml(p.name)}</a><span aria-hidden="true">·</span>${dateStamp(p.lang,post.published)}
          ${post.updated.slice(0,10)!==post.published.slice(0,10)?`<span>· ${escape(p.labels.updated)} ${dateStamp(p.lang,post.updated)}</span>`:''}
        </div>
      </header>
      <img class="article-cover" src="${prefix+post.image}"${coverSet(prefix,post.image,'(max-width: 960px) 92vw, 960px')} width="1200" height="630" alt="${escapeHtml(entry.alt)}" fetchpriority="high">
      <div class="article-copy">${renderMarkdown(entry.body.replaceAll('{{site}}',prefix+route(p.lang)),{assetBase:prefix})}
        ${post.tags.length?`<ul class="post-tags" aria-label="${escape(p.labels.topics)}">${post.tags.map(tag=>`<li>#${escapeHtml(tag)}</li>`).join('')}</ul>`:''}
      </div>
    </article>
    ${related.length?`<aside class="article-related">${heading(p.labels.moreArticles)}${postGrid(p,prefix,related)}${feed}</aside>`:''}
  </div>`
}

const profiles = languages.map(profile)
const urls = []
for (const p of profiles) {
  // Keep previously shared links useful while retiring their case studies.
  for (const [slug, anchor] of p.lang==='uk'?[]:[['betsson','betsson'],['anania-tv','projects']]) {
    const home = absolute(p.lang)
    write(route(p.lang)+'work/'+slug+'/index.html', `<!doctype html>
<html lang="${p.lang}"><head>
<meta charset="utf-8"><title>${escape(p.name)}</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${home}">
<meta http-equiv="refresh" content="0;url=../../#${anchor}">
</head><body><a href="../../#${anchor}">${escape(p.name)}</a></body></html>`)
  }
  const moved = base+localePath(p.lang)+consultingPath
  write(localePath(p.lang)+oldConsultingPath+'index.html', `<!doctype html>
<html lang="${p.lang}"><head>
<meta charset="utf-8"><title>${escape(consultingText(p.lang).title)}</title>
<link rel="canonical" href="${moved}">
<meta http-equiv="refresh" content="0;url=../../${consultingPath}">
</head><body><a href="../../${consultingPath}">${escape(consultingText(p.lang).title)}</a></body></html>`)
  for (const project of [null,...p.projects]) {
    urls.push(absolute(p.lang,project))
    write(route(p.lang,project)+'index.html',page(p,project,prefix=>project?study(p,project,prefix):home(p,prefix)))
  }
  urls.push(base+worksRoute(p.lang))
  write(worksRoute(p.lang)+'index.html',page(p,null,prefix=>worksPage(p,prefix),undefined,worksPageInfo(p)))
  urls.push(base+localePath(p.lang)+consultingPath)
  write(localePath(p.lang)+consultingPath+'index.html',page(p,null,prefix=>consultingPage(p,prefix),undefined,consultingPageInfo(p)))
  urls.push(base+localePath(p.lang)+'privacy/')
  write(localePath(p.lang)+'privacy/index.html',page(p,null,()=>privacyPage(p),undefined,privacyPageInfo(p)))
  for (const post of [null,...localizedPosts(p.lang)]) {
    const path = blogRoute(p.lang,post?.slug)
    urls.push(base+path)
    write(path+'index.html',page(p,null,prefix=>blogPage(p,prefix,post),{post}))
  }
  const channel = base+blogRoute(p.lang)
  write(blogRoute(p.lang)+'feed.xml',`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${escapeHtml(p.name+' · '+p.labels.blog)}</title>
  <link>${channel}</link>
  <description>${escapeHtml(p.labels.feedDescription)}</description>
  <language>${p.lang}</language>
  ${localizedPosts(p.lang).map(post=>`<item>
    <title>${escapeHtml(post[p.lang].title)}</title>
    <link>${channel+post.slug}/</link>
    <guid>${channel+post.slug}/</guid>
    <pubDate>${new Date(post.published).toUTCString()}</pubDate>
    <description>${escapeHtml(post[p.lang].description)}</description>
    ${post.tags.map(tag=>`<category>${escapeHtml(tag)}</category>`).join('')}
  </item>`).join('\n')}
</channel></rss>`)
}
const sitemapUrls = new Set(urls)
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(url=>{
  const entry = posts.find(post=>languages.some(lang=>url===base+blogRoute(lang,post.slug)))
  const local = url.slice(base.length)
  const path = local.replace(/^[a-z]{2}\//,'')
  const alternatives = languages.map(lang=>[lang,base+localePath(lang)+path]).filter(([,href])=>sitemapUrls.has(href))
  const hrefLang = [...alternatives,['x-default',alternatives[0][1]]]
  return `  <url><loc>${escapeHtml(url)}</loc>${entry?`<lastmod>${entry.updated}</lastmod>`:''}${hrefLang.map(([lang,href])=>
    `<xhtml:link rel="alternate" hreflang="${lang}" href="${escapeHtml(href)}" />`).join('')}</url>`
}).join('\n')}
</urlset>`)
write('robots.txt',`User-agent: *
Allow: /
Disallow: /admin/
Disallow: /portfolio-api/
Disallow: /cdn-cgi/

Sitemap: ${base}sitemap.xml`)
for (const folder of folders) writeFileSync(root+keyFile(folder),key)
write('admin/config.js','globalThis.portfolioAdmin = '+JSON.stringify({api:apiBase,site:base,locales})+';')


const sections = (p,full) => `# ${p.name}

> ${p.summary}

- [${p.title}](${absolute(p.lang)})
- [CV (PDF)](${base}assets/${cvFile(p.lang)})
- ${p.available} · ${p.city}
- [LinkedIn](${p.linkedIn})
- [${p.labels.contact}](${absolute(p.lang)}#contact)
- ${p.email}

## ${p.labels.aboutMe}

${p.aboutLead} ${p.aboutBody}

- [${p.udemyTeaching.title}](${p.udemyTeaching.url}) — ${p.udemyTeaching.description}
- [${p.labels.universityTeaching}](${absolute(p.lang)}#impact) — ${p.teachingYears} ${p.labels.teachingYearsLabel}. ${p.teaching}

### ${p.labels.educationCredentials}

${p.education.map(row=>'- '+row.join(', ')).join('\n')}
${p.credentials.map(row=>'- '+row.join(', ')).join('\n')}

### ${p.labels.additionalCertifications}
${p.additionalCredentials.map(({title,issuer,url})=>'- ['+title+']('+url+') · '+issuer).join('\n')}
- ${p.labels.training} · ${p.trainingList}

### ${p.labels.skills}

${p.skills.map(skill=>`- ${skill.title} · ${skill.detail}`).join('\n')}
- ${p.languages}

### ${p.consulting.heading}

${p.consulting.intro}

- [${consultingText(p.lang).title}](${base+localePath(p.lang)+consultingPath}) — ${consultingText(p.lang).lead}

${serviceKeys.map(key=>{
  const service = p.consulting[key], copy = consultingText(p.lang)
  const list = items => items.map(item=>'- '+item).join('\n')
  return `#### [${service.title}](${base+localePath(p.lang)+consultingPath}#${key})

${service.description} ${copy.overview[key]}

${copy.signs}:
${list(copy[key])}

${copy.deliverables}:
${list(service.deliverables)}

${copy.receives}:
${list(copy.results[key])}
`
}).join('\n')}
#### ${consultingText(p.lang).formats}

${consultingText(p.lang).options.map(option=>`- ${option[0]}: ${option.slice(1).join(' ')}`).join('\n')}

#### ${consultingText(p.lang).questions}

${questions(p).slice(0,-1).map(([question,answer])=>`- ${question} ${answer}`).join('\n')}
${full?`
## ${p.labels.workExperience}

${p.jobs.map(j=>`- ${j.company} — ${j.role} (${j.date}). ${j.text}`).join('\n')}
`:''}

## ${p.labels.projects}

${labText(p.lang)}

- [${p.labels.projects}](${base+worksRoute(p.lang)})
${p.projects.map(q=>`- [${q.name}](${absolute(p.lang,q)}): ${q.blurb}${full?` ${q.role}. ${q.action} ${q.outcome} ${q.highlights.join(' ')}${q.url?' '+q.url:''}`:''}`).join('\n')}

## ${p.labels.blog}

- [${p.labels.allArticles}](${base+blogRoute(p.lang)})
${localizedBlogOrder(p.lang).slice(0,full?undefined:6).map(post=>`- [${post[p.lang].title}](${base+blogRoute(p.lang,post.slug)}): ${post[p.lang].description}`).join('\n')}
${full?localizedPosts(p.lang).map(post=>`
## ${post[p.lang].title}

- [${post[p.lang].title}](${base+blogRoute(p.lang,post.slug)})

> ${post[p.lang].description}

${post[p.lang].body.replaceAll('{{site}}',absolute(p.lang))}
`).join('\n'):''}`
write('llms.txt',sections(profiles[0],false)+`
## More

- [ქართული ვერსია — ანანია დევსურაშვილი](${absolute('ka')})
- [Українська версія — Ананія Девсурашвілі](${absolute('uk')})
- [Full profile in English, Georgian and Ukrainian](${base}llms-full.txt)`)
write('llms-full.txt', profiles.map(p=>sections(p,true)).join('\n'))
