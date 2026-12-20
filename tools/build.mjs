import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { base, credentials, email, github, linkedIn, profile } from './content.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const version = file => createHash('sha256').update(readFileSync(root + 'assets/' + file)).digest('hex').slice(0,10)
const cssVersion = version('site.css')
const jsVersion = version('site.js')
function write(path, body) {
  mkdirSync(dirname(root + path), {recursive: true})
  writeFileSync(root + path, body.trim() + '\n')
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

function schema(p, project, title, description, image) {
  const url = absolute(p.lang, project)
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

function page(p, project, body) {
  const {lang,t,name} = p
  const url = absolute(lang, project)
  const prefix = '../'.repeat(route(lang,project).split('/').length - 1) || './'
  const home = project ? '../../' : ''
  const title = project ? project.name + ' — ' + project.field + ' | ' + name : p.title
  const description = project ? project.title + '. ' + project.blurb : p.description
  const image = base + `assets/share-${project ? project.slug+'-' : ''}${lang}.jpg`
  const alt = project ? project.name+' — '+project.title : name + ' — ' + p.role + ' & ' + p.coach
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
  ${['en','ka','x-default'].map(l=>`<link rel="alternate" hreflang="${l}" href="${absolute(l,project)}">`).join('\n  ')}
  <link rel="alternate" type="text/plain" title="${name}" href="${prefix}llms-full.txt">
  <link rel="alternate" type="text/plain" title="llms.txt" href="${prefix}llms.txt">
  <link rel="sitemap" type="application/xml" href="${prefix}sitemap.xml">
  <meta property="og:type" content="${project?'article':'profile'}">
  <meta property="og:site_name" content="Anania Devsurashvili">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:locale" content="${locale(lang)}">
  <meta property="og:locale:alternate" content="${locale(other(lang))}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${escape(alt)}">
  <link rel="icon" href="${prefix}assets/mark.svg" type="image/svg+xml">
  <link rel="preload" href="${prefix}assets/fonts/${t('space-grotesk','noto-sans-georgian')}.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}assets/site.css?v=${cssVersion}">
  <script type="application/ld+json">${schema(p,project,title,description,image)}</script>
  <script defer src="${prefix}assets/site.js?v=${jsVersion}"></script>
</head>
<body id="top"${project ? ' class="case-page"' : ''}>
  <a class="skip" href="#main">${t('Skip to content','გადადით შინაარსზე')}</a>
  <header class="mast">
    <div class="wrap mast-row">
      <a class="brand" href="${home}#home" aria-label="${name}"><img src="${prefix}assets/mark.svg" alt="" width="64" height="36"></a>
      <nav id="nav" aria-label="${t('Main','მთავარი მენიუ')}">
        ${nav.map(([id,label])=>`<a href="${home}#${id}"${id===(project?'projects':'home')?' aria-current="location"':''}>${label}</a>`).join('\n        ')}
      </nav>
      <div class="tools">
        <div class="lang" role="group" aria-label="${t('Language','ენა')}">${['en','ka'].map(l=>l===lang?`<span aria-current="true">${l.toUpperCase()}</span>`:`<a href="${prefix}${route(l,project)}" lang="${l}" hreflang="${l}" aria-label="${l==='ka'?'KA — ქართული':'EN — English'}">${l.toUpperCase()}</a>`).join('<i>/</i>')}</div>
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
      <div class="story">
        ${[[t('The problem','ამოცანა'),q.problem],[t('My part','ჩემი როლი'),q.action],[t('The result','შედეგი'),q.outcome],[t('Tools & methods','ინსტრუმენტები და მეთოდები'),q.tech]].map(([label,txt])=>`<section>${heading(label)}<p>${txt}</p></section>`).join('\n        ')}
      </div>
      <a href="../${next.slug}/" class="next">${t('Next project','შემდეგი პროექტი')} <strong>${next.name} ${icon('arrow')}</strong></a>
    </article>
  `
}

const profiles = ['en', 'ka'].map(profile)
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
}
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url=>`  <url><loc>${url}</loc></url>`).join('\n')}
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
