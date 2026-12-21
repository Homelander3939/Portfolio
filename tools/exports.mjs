import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { base, profile } from './content.mjs'
import { escapeHtml } from './blog-content.mjs'

const out = fileURLToPath(new URL('../assets/', import.meta.url))
const browser = await chromium.launch({args:['--disable-gpu'],channel:process.env.BROWSER_CHANNEL || 'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
  for (const lang of ['en','ka']) {
    const p = profile(lang)
    await page.goto(new URL(lang === 'ka' ? '../ka/index.html' : '../index.html', import.meta.url).href)
    await page.addStyleTag({content:`
      :root{--wrap:1060px}
      .mast,.section,footer,.hero .actions,.hero .social,.hero .local,.hero .status{display:none}
      .hero,.hero-layout{height:630px;border:0}
      .lead::before{content:"";display:block;background:url("${new URL('../assets/mark.svg', import.meta.url)}") center/contain no-repeat;width:76px;height:45px;margin-bottom:50px}
      .portrait{width:124%}
      .identity{font-size:19px}
      :lang(ka) .identity{font-size:16px}
      .intro{max-width:480px}
    `})
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:out+'share-'+lang+'.jpg',quality:92})
    for (const project of p.projects) {
      await page.goto(new URL(`../${lang==='ka'?'ka/':''}work/${project.slug}/index.html`,import.meta.url).href)
      await page.addStyleTag({content:`
        .mast,footer,.back,.story,.walkthrough,.next,.study-head .button,.preview-links{display:none}
        .study{padding:0;width:1100px}
        .study-head{height:630px;padding:0;gap:4%}
        .study-head h1{font-size:48px}
        :lang(ka) .study-head h1{font-size:37px}
        .study-head>div:first-child:after{content:${JSON.stringify(p.name)};display:block;margin-top:38px;font-size:20px}
      `})
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.cover img')].map(el=>el.decode()))})
      await page.screenshot({path:out+`share-${project.slug}-${lang}.jpg`,quality:86})
    }
    await page.evaluate(({title,body})=>{
      document.querySelectorAll('style').forEach(e=>e.remove())
      document.title=title
      document.body.innerHTML=body
    },{title:p.name+' | CV',body:cv(p)})
    await page.addStyleTag({content:styles(lang)})
    await page.evaluate(()=>document.fonts.ready)
    const fit = await page.evaluate(()=>document.querySelector('article').getBoundingClientRect().height)
    console.log(lang,'CV content height',Math.round(fit),'px')
    if (fit>1120) throw Error('CV does not fit A4')
    await page.pdf({path:out+'Anania-Devsurashvili-CV-'+lang.toUpperCase()+'.pdf',format:'A4',printBackground:true,tagged:true})
  }
} finally {await browser.close()}

function cv({lang,t,name,role,coach,interest,city,email,linkedIn,credentials,summary,jobs,education,projects,languages}) {
  const home = base+(lang==='ka'?'ka/':'')
  const position = j => `<div class="position-cv"><div><strong>${j.company}</strong> · ${j.role}</div><time>${j.date}</time></div><p>${j.text}</p>`
  return `<article>
    <header>
      <h1>${name}</h1>
      <h2>${role} · ${coach} · ${interest}</h2>
      <p>${city} · ${t('Remote, European hours','დისტანციურად, ევროპის დროით')}</p>
      <p><a href="mailto:${email}">${email}</a> &nbsp; / &nbsp; <a href="${escapeHtml(linkedIn)}">LinkedIn</a> &nbsp; / &nbsp; <a href="${home}">${t('Portfolio','პორტფოლიო')}</a></p>
    </header>
    <p>${escapeHtml(summary)}</p>
    <h3>${t('Work experience','სამუშაო გამოცდილება')}</h3>
    ${jobs.slice(0,3).map(position).join('')}
    <p class="earlier"><strong>${t('Earlier roles','წინა პოზიციები')}</strong> · ${jobs.slice(3).map(j=>j.company+' ('+j.role+', '+(j.date.match(/\d{4}/g)||[j.date]).join('–')+')').join(' · ')}</p>
    <h3>${t('Projects','პროექტები')}</h3>
    ${projects.map(q=>`<p><a href="${home}work/${q.slug}/">${q.name}</a> · ${q.blurb}</p>`).join('')}
    <h3>${t('Skills and credentials','უნარები და სერტიფიკატები')}</h3>
    <p>Scrum, Kanban, Jira, Confluence, Miro, ${t('team coaching, release planning, AI automation','გუნდების ქოუჩინგი, რელიზების დაგეგმვა, AI ავტომატიზაცია')}</p>
    <p>Scrum Alliance · CSM &nbsp; / &nbsp; Scrum.org · ${credentials.slice(1).map(c=>c[0]).join(', ')}</p>
    <h3>${t('Education and languages','განათლება და ენები')}</h3>
    ${education.map(([degree,school,date])=>`<p><strong>${degree}</strong> · ${school} · ${date}</p>`).join('')}
    <p>${languages}</p>
  </article>`
}

function styles(lang) {
  return `@page {size:A4;margin:0}
    html,body{background:#fff;color:#13161c;color-scheme:light}
    article{width:210mm;padding:11mm 14mm 8mm;font-size:${lang==='ka'?12.6:13.6}px;line-height:1.42}
    article p{color:#303539;margin-top:4px}
    article a{color:#873512;font-weight:600;text-decoration:underline;text-underline-offset:2px}
    article header{border-top:4px solid #e8521c;padding-top:16px;margin-bottom:16px}
    article h1{font-size:36px;letter-spacing:-.04em;line-height:1.2}
    article h2,article:lang(ka) h2{font:550 17px/1.4 Geist,Noto,sans-serif;letter-spacing:0;margin:4px 0 7px}
    article h3,article:lang(ka) h3{font:650 15px/1.3 Space,Noto,sans-serif;letter-spacing:.035em;margin:13px 0 6px;text-transform:uppercase;color:#95320e;border-bottom:1px solid #e2dedc;padding-bottom:4px}
    article:lang(ka) h3{text-transform:none}
    .position-cv{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-top:8px}
    .position-cv strong{font-size:1.08em}
    .position-cv time{white-space:nowrap;color:#454b56;font-size:.95em}
    .earlier{margin-top:8px}
  `
}
