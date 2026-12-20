import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { base, credentials, email, github, linkedIn, profile } from './content.mjs'
import { blogRoute, escapeHtml, languages, loadPosts, renderMarkdown } from './blog-content.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const posts = loadPosts(root)
const localizedPosts = lang => posts.filter(post=>post[lang])
const version = file => createHash('sha256').update(readFileSync(root + 'assets/' + file)).digest('hex').slice(0,10)
const cssVersion = version('site.css')
const jsVersion = version('site.js')
function write(path, body) {
  mkdirSync(dirname(root + path), {recursive: true})
  writeFileSync(root + path, body.replace(/^[ \t]+$/gm,'').trim() + '\n')
}
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const route = (lang, project) => (lang === 'ka' ? 'ka/' : '') + (project ? 'work/' + project.slug + '/' : '')
const cvFile = lang => `Anania-Devsurashvili-CV-${lang.toUpperCase()}.pdf`
const other = lang => lang === 'ka' ? 'en' : 'ka'
const locale = lang => lang === 'ka' ? 'ka_GE' : 'en_US'
const absolute = (lang, project) => base + route(lang, project)
const links = [linkedIn, github]
const icons = {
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
  github: '<path fill="currentColor" stroke="none" d="M12 .8a11.5 11.5 0 0 0-3.63 22.41c.57.1.79-.25.79-.55v-2.14c-3.19.69-3.86-1.35-3.86-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.71.08-.71 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.54-.29-5.22-1.28-5.22-5.69 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.16 1.17a11 11 0 0 1 5.74 0c2.19-1.48 3.15-1.17 3.15-1.17.63 1.58.24 2.75.12 3.04.73.8 1.17 1.83 1.17 3.08 0 4.43-2.68 5.4-5.24 5.68.42.36.78 1.06.78 2.14v3.15c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .8Z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>'
}
const icon = name => `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const social = `<a href="${linkedIn}">${icon('linkedIn')}LinkedIn</a><a href="${github}">${icon('github')}GitHub</a>`
const heading = label => `<h2><i class="slashes" aria-hidden="true"></i>${label}</h2>`
const cvLink = ({t, lang}, prefix) => `<a class="button" download href="${prefix}assets/${cvFile(lang)}">${icon('download')}${t('Download CV','CV-ის ჩამოტვირთვა')}</a>`

function schema(p, project, title, description, image, blog) {
  const url = blog ? base+blogRoute(p.lang,blog.post?.slug) : absolute(p.lang, project)
  const person = {
    '@type': 'Person', '@id': base + '#person', name: p.name,
    alternateName: p.t('ანანია დევსურაშვილი', 'Anania Devsurashvili'),
    url: absolute(p.lang), image: base + 'assets/anania-devsurashvili.webp',
    jobTitle: [p.role, p.coach], sameAs: links, email: 'mailto:' + email,
    description: p.summary, homeLocation: {'@type':'Place', name:p.city},
    knowsLanguage: ['ka', 'en', 'ru'],
    knowsAbout: ['Scrum', 'Kanban', 'Agile coaching', 'Jira', 'AI automation', 'Product management'],
    worksFor: {'@type':'Organization', name:p.jobs[0].company},
    affiliation: {'@type':'CollegeOrUniversity', name:p.jobs.find(j=>j.id==='alte').company},
    alumniOf: p.education.map(([,name]) => ({'@type':'CollegeOrUniversity', name})),
    hasCredential: credentials.map(([short,name,issuer]) => ({'@type':'EducationalOccupationalCredential',name, alternateName:short, recognizedBy:{'@type':'Organization',name:issuer}}))
  }
  const author = {'@id':person['@id']}
  if (blog) {
    const website = {'@type':'WebSite','@id':base+'#website',url:base,name:'Anania Devsurashvili',inLanguage:languages}
    const {post} = blog
    const entry = {'@id':url+'#page',url,inLanguage:p.lang,description,isPartOf:{'@id':website['@id']}}
    const pageNode = post ? {
      ...entry,'@type':'BlogPosting',headline:post[p.lang].title,mainEntityOfPage:url,author,
      datePublished:post.published,dateModified:post.updated,articleSection:post.series,
      keywords:post.tags,image
    } : {...entry,'@type':'CollectionPage',name:title,mainEntity:{
      '@type':'ItemList',itemListElement:localizedPosts(p.lang).map((entry,index)=>({
        '@type':'ListItem',position:index+1,name:entry[p.lang].title,url:base+blogRoute(p.lang,entry.slug)
      }))
    }}
    return JSON.stringify({'@context':'https://schema.org','@graph':[website,person,pageNode]}).replaceAll('<','\\u003c')
  }
  const webpage = {
    '@type': project ? 'Article' : 'ProfilePage', '@id':url+'#page', url, name:title,
    description, inLanguage:p.lang, image, isPartOf:{'@id':base+'#website'},
    ...(project ? {
      headline:project.title, author, mainEntityOfPage:url,
      about:{'@type':'Thing',name:project.name,url:project.url},
      articleBody:[project.problem, project.action, project.outcome].join(' ')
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
      {'@type':'ListItem',position:2,name:project.name,item:url}
    ]
  } : {
    '@type':'ItemList',name:p.t('Projects','პროექტები'),'@id':url+'#projects',
    itemListElement:p.projects.map((q,i)=>({'@type':'ListItem',position:i+1,name:q.name,url:absolute(p.lang,q)}))
  }
  return JSON.stringify({'@context':'https://schema.org','@graph':[
    {'@type':'WebSite','@id':base+'#website',url:base,name:'Anania Devsurashvili',inLanguage:['en','ka']}, webpage, person, navigation
  ]},null,2).replaceAll('<','\\u003c')
}

function page(p, project, body, blog) {
  const {lang,t,name} = p
  const post = blog?.post
  const translation = post?.[lang]
  const here = blog ? blogRoute(lang,post?.slug) : route(lang,project)
  const url = base + here
  const prefix = '../'.repeat(here.split('/').length-1) || './'
  const home = blog || project ? prefix+route(lang) : ''
  const title = blog ? (translation?.title ?? t('Blog','ბლოგი')) + ' | ' + name
    : project ? project.name + ' — ' + project.field + ' | ' + name : p.title
  const description = blog ? translation?.description ?? t('Practical notes on Agile coaching, AI automation and the software I build.','ჩანაწერები Agile ქოუჩინგზე, AI ავტომატიზაციასა და ჩემ მიერ შექმნილ პროგრამებზე.')
    : project ? project.title + '. ' + project.blurb : p.description
  const image = base + (post?.image ?? `assets/share-${project ? project.slug+'-' : ''}${lang}.jpg`)
  const alt = translation?.alt ?? (project ? project.name+' — '+project.title : name + ' — ' + p.role + ' & ' + p.coach)
  const equivalents = (post ? languages.filter(l=>post[l]) : languages)
  const equivalent = l=>blog ? blogRoute(l,post && post[l]?post.slug:undefined) : route(l,project)
  const defaultLanguage = equivalents.includes('en')?'en':equivalents[0]
  const nav = [
    ['home',t('Home','მთავარი')], ['projects',t('Projects','პროექტები')],
    ['journey',t('Experience','გამოცდილება')], ['about',t('About','ჩემ შესახებ')]
  ]
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="author" content="${name}">
  <meta name="theme-color" content="#0b0b0c">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">
  ${[...equivalents,'x-default'].map(l=>`<link rel="alternate" hreflang="${l}" href="${base+equivalent(l==='x-default'?defaultLanguage:l)}">`).join('\n  ')}
  <link rel="alternate" type="application/rss+xml" title="${t('Blog RSS','ბლოგის RSS')}" href="${prefix}${blogRoute(lang)}feed.xml">
  <link rel="alternate" type="text/plain" title="${name}" href="${prefix}llms-full.txt">
  <link rel="alternate" type="text/plain" title="llms.txt" href="${prefix}llms.txt">
  <link rel="sitemap" type="application/xml" href="${prefix}sitemap.xml">
  <meta property="og:type" content="${post || project?'article':blog?'website':'profile'}">
  <meta property="og:site_name" content="Anania Devsurashvili">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:locale" content="${locale(lang)}">
  ${equivalents.includes(other(lang))?`<meta property="og:locale:alternate" content="${locale(other(lang))}">`:''}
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
  <link rel="preload" href="${prefix}assets/fonts/${t('space-grotesk','noto-sans-georgian')}.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}assets/site.css?v=${cssVersion}">
  <script type="application/ld+json">${schema(p,project,title,description,image,blog)}</script>
  <script defer src="${prefix}assets/site.js?v=${jsVersion}"></script>
</head>
<body id="top"${project ? ' class="case-page"' : ''}>
  <a class="skip" href="#main">${t('Skip to content','გადადით შინაარსზე')}</a>
  <header class="mast">
    <div class="wrap mast-row">
      <a class="brand" href="${home}#home" aria-label="${name}"><img src="${prefix}assets/mark.svg" alt="" width="64" height="36"></a>
      <nav id="nav" aria-label="${t('Main','მთავარი მენიუ')}">
        ${nav.map(([id,label])=>`<a href="${home}#${id}"${!blog && id===(project?'projects':'home')?' aria-current="location"':''}>${label}</a>`).join('\n        ')}
        <a href="${prefix}${blogRoute(lang)}"${blog?' aria-current="location"':''}>${t('Blog','ბლოგი')}</a>
      </nav>
      <div class="tools">
        <div class="lang" role="group" aria-label="${t('Language','ენა')}">${languages.map(l=>l===lang?`<span aria-current="true">${l.toUpperCase()}</span>`:`<a href="${prefix}${equivalent(l)}" lang="${l}" hreflang="${l}" aria-label="${l==='ka'?'KA — ქართული':'EN — English'}">${l.toUpperCase()}</a>`).join('<i>/</i>')}</div>
        <a class="button talk" href="#contact">${t('Let’s talk','კონტაქტი')} ${icon('upRight')}</a>
        <button class="menu" aria-label="${t('Menu','მენიუ')}" aria-expanded="false" aria-controls="nav" hidden>${icon('menu')}${icon('close')}</button>
      </div>
    </div>
  </header>
  <main id="main">${body(prefix)}</main>
  <footer id="contact">
    <div class="wrap">
      <div class="foot-main">
        <div><p class="status">${escape(p.available)}</p>
          <h2>${t('Let’s talk','დამიკავშირდით')}<span>.</span></h2>
          <p>${t('Hiring? Tell me about the team and the role. Planning a project? Tell me what you want to build and when.',
            'თუ თანამშრომელს ეძებთ, მომწერეთ გუნდისა და პოზიციის შესახებ. თუ პროექტს გეგმავთ, მომწერეთ მიზანი და სასურველი ვადა.')}</p>
          <div class="contact-options">
            <a class="button primary" href="mailto:${email}?subject=${encodeURIComponent(t('Job opportunity','სამუშაო შეთავაზება'))}">${t('Job opportunity','სამუშაო შეთავაზება')}${icon('upRight')}</a>
            <a class="button" href="mailto:${email}?subject=${encodeURIComponent(t('Project enquiry','პროექტის შეთავაზება'))}">${t('Discuss a project','პროექტის განხილვა')}${icon('upRight')}</a>
          </div>
        </div>
        <div class="reach">
          <a class="email" href="mailto:${email}">${email}${icon('upRight')}</a>
          <div class="social">${social}<button hidden data-copy="${email}">${icon('copy')}<span aria-live="polite">${t('Copy email','ელფოსტის კოპირება')}</span></button></div>
        </div>
      </div>
      <div class="foot-bottom">© 2026 ${name}<a href="#top">${t('Back to top','დასაწყისში')} ${icon('up')}</a></div>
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
      <div class="coordinates">41°43′ N &nbsp; 44°47′ E</div>
    </div>
    <img class="photo" fetchpriority="high" src="${prefix}assets/anania-devsurashvili.webp" alt="${p.name}" width="1122" height="1402">
    <div class="local">${icon('location')}${p.city}<span hidden data-clock></span></div>
    <button type="button" class="motion" hidden aria-label="${p.t('Pause rings','რგოლების გაჩერება')}" data-resume="${p.t('Resume rings','რგოლების ამოძრავება')}">${icon('pause')}${icon('play')}</button>
  </div>`
}

function cover(q, prefix, eager=false) {
  const src = prefix+'assets/'+q.slug
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"'
  return `<div class="cover ${q.slug}">
    <div class="desktop-shot">
      <div class="browser-bar" aria-hidden="true"><i></i>${new URL(q.url).hostname.replace(/^www\./,'')}</div>
      <img class="screen" src="${src}.webp" width="1440" height="900" ${load} decoding="async" alt="${q.alt}">
    </div>
    <img class="phone-shot" src="${src}-mobile.webp" width="420" height="860" ${load} decoding="async" alt="">
  </div>`
}

function home(p,prefix) {
  const {t,first,last,role,coach,intro,available,projects,jobs,education,categories} = p
  const job = j => `<div class="position"${j.id ? ' id="'+j.id+'"' : ''}>
    <p class="date">${j.date}</p>
    <div><h3>${j.company}</h3>
    <p class="role">${escape(j.role)}</p></div>
    <p>${j.text}</p>
  </div>`
  return `
    <section id="home" class="hero" aria-labelledby="name">
      <div class="wrap hero-layout">
        <div class="lead">
          <p class="status">${escape(available)}</p>
          <h1 id="name">${first} <br>${last}<span>.</span></h1>
          <p class="identity"><span>${role} <i>/</i> ${coach}</span> <span>${escape(p.interest)}</span></p>
          <p class="intro">${intro}</p>
          <div class="actions">
            <a href="#projects" class="button primary">${t('View projects','პროექტები')}${icon('down')}</a>
            ${cvLink(p,prefix)}
          </div>
          <div class="social">${social}</div>
        </div>
        ${artwork(p,prefix)}
      </div>
    </section>
    <section id="projects" class="section wrap" aria-labelledby="work-title">
      <div class="section-top">
        <div id="work-title">${heading(t('Projects','პროექტები'))}</div>
        <div hidden class="filters" role="group" aria-label="${t('Filter projects','პროექტების გაფილტვრა')}">
          ${Object.entries(categories).map(([id,label])=>`<button data-filter="${id}" aria-pressed="${id==='all'}">${escape(label)}</button>`).join('\n          ')}
        </div>
      </div>
      <div class="gallery">
        ${projects.map(q=>`<article class="project" data-group="${q.category}">
          <a class="project-link" href="work/${q.slug}/">
            ${cover(q,prefix)}
            <div class="project-heading"><h3>${q.name}</h3><span>${icon('arrow')}</span></div>
            <p>${escape(q.caption)}</p>
          </a>
          <div class="project-info">
            <span>${q.field}</span>
            <a href="${q.url}" aria-label="${t('Live site','საიტზე გადასვლა')} — ${q.name}">${t('Live site','საიტზე გადასვლა')} ${icon('upRight')}</a>
          </div>
        </article>`).join('\n        ')}
      </div>
    </section>
    ${latestPosts(p,prefix)}
    <section id="journey" class="section wrap">
      <div class="section-top">${heading(t('Work experience','სამუშაო გამოცდილება'))}${cvLink(p,prefix)}</div>
      <div class="timeline">${jobs.slice(0,4).map(job).join('\n      ')}</div>
      <details><summary>${t('Earlier roles and contracts','წინა პოზიციები და კონტრაქტები')}</summary>${jobs.slice(4).map(job).join('')}</details>
    </section>
    <section id="about" class="section wrap about">
      <div class="highlights">
        <a href="#expertise"><strong>${credentials.length}</strong>${t('Scrum credentials','Scrum სერტიფიკატი')}</a>
        <a href="#impact"><strong>3+</strong>${t('Years teaching at Alte University','წელი ალტე უნივერსიტეტში')}</a>
        <a href="#alte"><strong>44</strong>${t('Teaching hours in my blockchain course','საკონტაქტო საათი ბლოკჩეინის კურსში')}</a>
      </div>
      <div>
        ${heading(t('About me','ჩემ შესახებ'))}
        <p class="large">${t('When I coach a team, I start with the time they spend waiting.',
              'გუნდთან მუშაობისას პირველ რიგში მაინტერესებს, რაში ეკარგებათ დრო.')}</p>
        <p>${t('Two teams might be waiting for the same decision. Or the work is ready and nobody knows who can sign it off. I bring those people together, and we try one change on the next release to see if it helps.',
              'ზოგჯერ ორი გუნდი ერთსა და იმავე გადაწყვეტილებას ელოდება. ზოგჯერ საქმე დასრულებულია, მაგრამ გაურკვეველია, ვინ უნდა დაადასტუროს შედეგი. ასეთ დროს ვკრებ მონაწილეებს, ერთად ვირჩევთ ერთ ცვლილებას და შემდეგი ვერსიის გამოშვებისას ვამოწმებთ, დაგვეხმარა თუ არა.')}</p>
        <p>${t('I’m based in Tbilisi and work European hours. I’m open to full-time Scrum Master and delivery roles, team coaching contracts and AI automation projects.',
              'ვცხოვრობ თბილისში და ვმუშაობ ევროპის დროით. მაინტერესებს Scrum Master-ისა და პროექტების მართვის პოზიციები სრული განაკვეთით. ასევე ვთანამშრომლობ გუნდებთან ქოუჩინგისა და AI ავტომატიზაციის პროექტებზე.')}</p>
        <p>${p.languages}</p>
      </div>
      <div class="qualifications">
        <details id="expertise" open><summary>${t('Certifications','სერტიფიკატები')}</summary>
          <ul>${credentials.map(([short,name])=>`<li><b>${short}</b> ${name}</li>`).join('')}</ul>
          <p>${t('Additional training','დამატებითი კურსები')} · PMI Agile Foundations, Google Agile Essentials</p>
        </details>
        <details><summary>${t('Education','განათლება')}</summary>
          ${education.map(([degree,school,date])=>`<p><strong>${degree}</strong><br>${school} · ${date}</p>`).join('')}
        </details>
        <details id="impact"><summary>${t('University teaching','სწავლება უნივერსიტეტში')}</summary>
          <p>${p.teaching}</p>
        </details>
      </div>
    </section>
  `
}

function study(p,q,prefix) {
  const {t,projects} = p
  const next = projects[(projects.indexOf(q)+1)%projects.length]
  return `
    <article class="wrap study">
      <a class="back" href="../../#projects">${icon('back')} ${t('Projects','პროექტები')}</a>
      <div class="study-head">
        <div>
          <p class="kicker">${q.name} &nbsp; / &nbsp; ${q.field}</p>
          <h1>${q.title}<span>.</span></h1>
          <p>${escape(q.role)}</p>
${q.url?`          <a class="button primary" href="${q.url}">${t('Visit','ნახეთ')} ${q.name} ${icon('upRight')}</a>`:''}
        </div>
        <div class="study-preview">
          ${cover(q,prefix,true)}
          <div class="preview-links">
            <a href="${prefix}assets/${q.slug}.webp">${t('Desktop view','კომპიუტერის ვერსია')} ${icon('upRight')}</a>
            <a href="${prefix}assets/${q.slug}-mobile.webp">${t('Mobile view','მობილური ვერსია')} ${icon('upRight')}</a>
          </div>
        </div>
      </div>
      ${projectWalkthrough(p,q,prefix)}
      <div class="story">
        ${[[t('The problem','ამოცანა'),q.problem],[t('My part','ჩემი როლი'),q.action],[t('The result','შედეგი'),q.outcome],[t('Tools & methods','ინსტრუმენტები და მეთოდები'),q.tech]].map(([label,txt])=>`<section>${heading(label)}<p>${txt}</p></section>`).join('\n        ')}
      </div>
      <a href="../${next.slug}/" class="next">${t('Next project','შემდეგი პროექტი')} <strong>${next.name} ${icon('arrow')}</strong></a>
    </article>
  `
}

function projectWalkthrough(p,q,prefix) {
  const t = p.t
  const demos = {
    technewslist:[
      [t('Browse the edition','გაეცანით გამოცემას'),t('The desktop front page features the lead story and lets readers move between language editions.','მთავარ გვერდზე ჩანს მთავარი სტატია და მკითხველს შეუძლია ენის შეცვლა.')],
      [t('Read on a phone','წაიკითხეთ ტელეფონით'),t('The mobile front page keeps the lead story and the article list in one column.','მობილურ ვერსიაში მთავარი ამბავი და სტატიების სია ერთ სვეტად ჩანს.')]
    ],
    smartbookly:[
      [t('Scan the calendar','ნახეთ კალენდარი'),t('In this sample workspace, the monthly calendar shows booked days and upcoming appointments at a glance.','ამ მაგალითში თვის კალენდარზე ერთი შეხედვით ჩანს დაჯავშნილი დღეები და მომავალი ვიზიტები.')],
      [t('See the booking tools','ნახეთ ჯავშნის ინსტრუმენტები'),t('On a phone, the product page introduces online booking and shows how appointment tools fit together.','ტელეფონზე პროდუქტის გვერდი ონლაინ ჯავშნებს წარადგენს და აჩვენებს, როგორ უკავშირდება ერთმანეთს მათი მართვის ინსტრუმენტები.')]
    ],
    'front-line':[
      [t('View the campaign map','ნახეთ კამპანიის რუკა'),t('The map brings the situation, resources and campaign actions into one browser view.','რუკაზე ერთ სივრცეში ჩანს მდგომარეობა, რესურსები და კამპანიის მოქმედებები.')],
      [t('Open the mobile menu','ნახეთ მობილური მენიუ'),t('The mobile start screen lets players begin a campaign or return to their progress.','მობილური საწყისი ეკრანიდან მოთამაშეს შეუძლია კამპანიის დაწყება ან გაგრძელება.')]
    ]
  }
  const views = demos[q.slug]
  if (!views) return ''
  return `<section class="walkthrough" aria-labelledby="walkthrough-title">
    <div id="walkthrough-title">${heading(t('Product walkthrough','პროდუქტის მიმოხილვა'))}</div>
    <div data-demo-controls hidden role="group" aria-label="${t('Choose a product view','აირჩიეთ ხედი')}">
      ${views.map(([label],index)=>`<button type="button" data-demo-view="${index}" aria-pressed="${index===0}">${label}</button>`).join('')}
    </div>
    ${views.map(([label,caption],index)=>`<figure data-demo-frame="${index}">
      <a href="${prefix}assets/${q.slug}${index?'-mobile':''}.webp"><img src="${prefix}assets/${q.slug}${index?'-mobile':''}.webp" loading="lazy" alt="${escapeHtml(q.name+' · '+label)}"></a>
      <figcaption>${caption}</figcaption>
    </figure>`).join('')}
  </section>`
}

const seriesLabel = (p,key) => ({
  Agile:p.t('Agile coaching','Agile ქოუჩინგი'),
  AI:p.t('Applied AI','გამოყენებითი AI'),
  Product:p.t('Building products','პროდუქტის შექმნა')
})[key]
const dateStamp = (lang,date) => `<time datetime="${date}">${new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(date))}</time>`

function postGrid(p,prefix,entries) {
  return `<div class="post-grid">${entries.map(post=>{
    const entry = post[p.lang]
    return `<article class="post-card">
      <a href="${prefix+blogRoute(p.lang,post.slug)}">
        <img src="${prefix+post.image}" decoding="async" loading="lazy" alt="">
        <span class="post-meta">${seriesLabel(p,post.series)} <span aria-hidden="true">·</span> ${dateStamp(p.lang,post.published)}</span>
        <h3>${escapeHtml(entry.title)}</h3>
        <p>${escapeHtml(entry.description)}</p>
        <span class="post-read" aria-hidden="true">${p.t('Read article','სტატიის წაკითხვა')} ${icon('arrow')}</span>
      </a>
    </article>`
  }).join('\n')}</div>`
}

function latestPosts(p,prefix) {
  const entries = localizedPosts(p.lang).slice(0,3)
  if (!entries.length) return ''
  return `<section class="section wrap" id="latest">
    <div class="section-top">${heading(p.t('Latest from the blog','ახალი სტატიები'))}
      <a class="button" href="${prefix+blogRoute(p.lang)}">${p.t('All articles','ყველა სტატია')} ${icon('arrow')}</a>
    </div>
    ${postGrid(p,prefix,entries)}
  </section>`
}

function blogPage(p,prefix,post) {
  const feed = `<a class="feed-link" href="${prefix+blogRoute(p.lang)}feed.xml">${p.t('Subscribe via RSS','გამოიწერეთ RSS-ით')} ${icon('upRight')}</a>`
  if (!post) return `<section class="section wrap blog-index">
    <div class="blog-index-head"><div><h1>${p.t('Blog','ბლოგი')}</h1>
    <p>${p.t('What I’ve learned from coaching teams, working with AI and building software.','რას ვსწავლობ გუნდების ქოუჩინგისას, AI-სთან მუშაობისა და პროგრამული უზრუნველყოფის შექმნისას.')}</p></div>${feed}</div>
    ${postGrid(p,prefix,localizedPosts(p.lang))}
  </section>`
  const entry = post[p.lang]
  const related = localizedPosts(p.lang).filter(item=>item.slug!==post.slug).slice(0,2)
  return `<div class="wrap blog-article">
    <a class="back" href="${prefix+blogRoute(p.lang)}">${icon('back')} ${p.t('Blog','ბლოგი')}</a>
    <article>
      <header class="article-header">
        <p class="post-meta">${seriesLabel(p,post.series)}</p>
        <h1>${escapeHtml(entry.title)}</h1>
        <p class="article-deck">${escapeHtml(entry.description)}</p>
        <div class="post-meta"><a href="${prefix+route(p.lang)}#about">${escapeHtml(p.name)}</a><span aria-hidden="true">·</span>${dateStamp(p.lang,post.published)}
          ${post.updated!==post.published?`<span>· ${p.t('Updated','განახლდა')} ${dateStamp(p.lang,post.updated)}</span>`:''}
        </div>
      </header>
      <img class="article-cover" src="${prefix+post.image}" alt="${escapeHtml(entry.alt)}" fetchpriority="high">
      <div class="article-copy">${renderMarkdown(entry.body.replaceAll('{{site}}',prefix+route(p.lang)))}
        ${post.tags.length?`<ul class="post-tags" aria-label="${p.t('Topics','თემები')}">${post.tags.map(tag=>`<li>#${escapeHtml(tag)}</li>`).join('')}</ul>`:''}
      </div>
    </article>
    ${related.length?`<aside class="article-related">${heading(p.t('More from the blog','სხვა სტატიები'))}${postGrid(p,prefix,related)}${feed}</aside>`:''}
  </div>`
}

const profiles = languages.map(profile)
const urls = []
for (const p of profiles) {
  // Keep previously shared links useful while retiring their case studies.
  for (const [slug, anchor] of [['betsson','betsson'],['anania-tv','projects']]) {
    const home = absolute(p.lang)
    write(route(p.lang)+'work/'+slug+'/index.html', `<!doctype html>
<html lang="${p.lang}"><head>
<meta charset="utf-8"><title>${p.name}</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${home}">
<meta http-equiv="refresh" content="0;url=../../#${anchor}">
</head><body><a href="../../#${anchor}">${p.name}</a></body></html>`)
  }
  for (const project of [null,...p.projects]) {
    urls.push(absolute(p.lang,project))
    write(route(p.lang,project)+'index.html',page(p,project,prefix=>project?study(p,project,prefix):home(p,prefix)))
  }
  for (const post of [null,...localizedPosts(p.lang)]) {
    const path = blogRoute(p.lang,post?.slug)
    urls.push(base+path)
    write(path+'index.html',page(p,null,prefix=>blogPage(p,prefix,post),{post}))
  }
  const channel = base+blogRoute(p.lang)
  write(blogRoute(p.lang)+'feed.xml',`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${escapeHtml(p.name+' · '+p.t('Blog','ბლოგი'))}</title>
  <link>${channel}</link>
  <description>${escapeHtml(p.t('Articles about Agile, AI and software.','სტატიები Agile-ზე, AI-სა და პროგრამულ უზრუნველყოფაზე.'))}</description>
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
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url=>{
  const entry = posts.find(post=>languages.some(lang=>url===base+blogRoute(lang,post.slug)))
  return `  <url><loc>${url}</loc>${entry?`<lastmod>${entry.updated}</lastmod>`:''}</url>`
}).join('\n')}
</urlset>`)
write('robots.txt',`# This policy is effective when served at the host root.
User-agent: *
Allow: /

Sitemap: ${base}sitemap.xml`)

const sections = (p,full) => `# ${p.name}

> ${p.summary}

- [${p.title}](${absolute(p.lang)})
- [CV (PDF)](${base}assets/${cvFile(p.lang)})
- ${p.available} · ${p.city}
- [LinkedIn](${linkedIn}) · [GitHub](${github})
- [${p.t('University teaching','სწავლება უნივერსიტეტში')}](${absolute(p.lang)}#impact) — ${p.teaching}
- ${email}

## ${p.t('Blog','ბლოგი')}

- [${p.t('All articles','ყველა სტატია')}](${base+blogRoute(p.lang)})
${localizedPosts(p.lang).slice(0,full?undefined:6).map(post=>`- [${post[p.lang].title}](${base+blogRoute(p.lang,post.slug)}): ${post[p.lang].description}`).join('\n')}

## ${p.t('Projects','პროექტები')}

${p.projects.map(q=>`- [${q.name}](${absolute(p.lang,q)}): ${q.blurb}${full?` ${q.role}. ${q.action} ${q.outcome}${q.url?' '+q.url:''}`:''}`).join('\n')}
${full?`
## ${p.t('Work experience','სამუშაო გამოცდილება')}

${p.jobs.map(j=>`- ${j.company} — ${j.role} (${j.date}). ${j.text}`).join('\n')}

## ${p.t('Education and certifications','განათლება და სერტიფიკატები')}

${p.education.map(row=>'- '+row.join(', ')).join('\n')}
${credentials.map(row=>'- '+row.join(', ')).join('\n')}
- ${p.languages}
`:''}`
write('llms.txt',sections(profiles[0],false)+`
## More

- [ქართული ვერსია — ანანია დევსურაშვილი](${absolute('ka')})
- [Full profile in English and Georgian](${base}llms-full.txt)`)
write('llms-full.txt', profiles.map(p=>sections(p,true)).join('\n'))
