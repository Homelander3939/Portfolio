import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { base, profile } from './content.mjs'
import { consultingPath } from './consulting-page.mjs'
import { escapeHtml } from './blog-content.mjs'
import { languages as siteLanguages, localePath } from './locales.mjs'

const out = fileURLToPath(new URL('../assets/', import.meta.url))
const browser = await chromium.launch({args:['--disable-gpu'],channel:process.env.BROWSER_CHANNEL || 'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
  for (const lang of siteLanguages) {
    const p = profile(lang)
    await page.goto(new URL('../'+localePath(lang)+'index.html', import.meta.url).href)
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
    await page.goto(new URL(`../${localePath(lang)}${consultingPath}index.html`,import.meta.url).href)
    await page.addStyleTag({content:`
      :root{--wrap:1060px}
      .mast,footer,.section,.back,.jump,.offer .actions{display:none}
      .offer{padding:0;height:630px;border:0}
      .offer-layout{height:630px;padding:0}
      .offer h1{font-size:${lang==='en'?70:56}px}
      .offer-lead::after{content:${JSON.stringify(p.name)};display:block;margin-top:34px;font-size:22px;color:var(--paper)}
    `})
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:out+'share-consulting-'+lang+'.jpg',quality:90})
    for (const project of p.projects) {
      await page.goto(new URL(`../${localePath(lang)}work/${project.slug}/index.html`,import.meta.url).href)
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

function cv({lang,t,name,role,coach,interest,academicTitle,city,email,linkedIn,credentials,additionalCredentials,udemyTeaching,trainingList,intro,jobs,education,projects,languages,skills}) {
  const home = base+localePath(lang)
  const plain = escapeHtml
  const position = job => `<div class="position-cv"><div><strong>${plain(job.company)}</strong> · ${plain(job.role)}</div><time>${plain(job.date)}</time></div><p>${plain(job.text)}</p>`
  return `<article>
    <header>
      <h1>${plain(name)}</h1>
      <p class="cv-roles">${plain(role)} · ${plain(coach)} · ${plain(academicTitle)}</p>
      <p>${plain(city)} · ${t('Remote, European hours','დისტანციურად, ევროპის დროით','Віддалено, за європейським часом')}</p>
      <p><a href="mailto:${plain(email)}">${plain(email)}</a> &nbsp; / &nbsp; <a href="${plain(linkedIn)}" target="_blank" rel="noopener">LinkedIn</a> &nbsp; / &nbsp; <a href="${home}">${t('Portfolio','პორტფოლიო','Портфоліо')}</a></p>
    </header>
    <p class="cv-summary">${plain(intro)} ${t('I help product and engineering teams spot delivery bottlenecks and improve how they plan and release software.','პროდუქტისა და საინჟინრო გუნდებს ვეხმარები დაბრკოლებების აღმოჩენასა და პროგრამული უზრუნველყოფის დაგეგმვისა და გამოშვების გაუმჯობესებაში.','Допомагаю продуктовим та інженерним командам виявляти затримки й покращувати планування та випуск програмного забезпечення.')}</p>
    <h2>${t('Work experience','სამუშაო გამოცდილება','Досвід роботи')}</h2>
    ${jobs.slice(0,3).map(position).join('')}
    <p class="earlier"><strong>${t('Earlier roles','წინა პოზიციები','Попередні посади')}</strong> · ${jobs.slice(3).map(job=>plain(job.company+' ('+job.role+', '+(job.date.includes('(6 ')?job.date:(job.date.match(/\d{4}/g)||[job.date]).join('–'))+')')).join(' · ')}</p>
    <h2>${t('Education','განათლება','Освіта')}</h2>
    ${education.map(([degree,school,date])=>date?`<div class="cv-degree"><div><strong>${plain(degree)}</strong><br>${plain(school)}</div><time>${plain(date)}</time></div>`:`<p><strong>${plain(degree)}</strong> · ${plain(school)}</p>`).join('')}
    <h2>${t('Certifications and training','სერტიფიკატები და კურსები','Сертифікації й навчання')}</h2>
    ${credentials.map(([short,label,issuer])=>`<p><strong>${plain(short)}</strong> · ${plain(label)} · ${plain(issuer)}</p>`).join('')}
    <p><strong>${t('Additional certifications','დამატებითი სერტიფიკატები','Додаткові сертифікації')}</strong> · ${additionalCredentials.map(({title,issuer,url})=>`<a href="${plain(url)}">${plain(title)}</a> (${plain(issuer)})`).join(' · ')}</p>
    <p><strong>${t('Additional training','დამატებითი კურსები','Додаткові курси')}</strong> · ${plain(trainingList)} · <a href="${plain(udemyTeaching.url)}">${plain(udemyTeaching.title)}</a></p>
    <h2>${t('Skills and languages','უნარები და ენები','Навички й мови')}</h2>
    ${skills.map(({title,detail})=>`<p><strong>${plain(title)}</strong> · ${plain(detail)}</p>`).join('')}
    <p><strong>${t('Languages','ენები','Мови')}</strong> · ${plain(languages)}</p>
    <h2>${t('Completed projects','შესრულებული პროექტები','Завершені проєкти')}</h2>
    <p class="cv-projects">${projects.map(project=>`<a href="${home}work/${project.slug}/">${plain(project.name)}</a>`).join(' · ')}</p>
  </article>`
}

function styles(lang) {
  return `@page {size:A4;margin:0}
    html,body{background:#fff;color:#13161c;color-scheme:light}
    article{width:210mm;padding:10mm 14mm 8mm;font-size:${lang==='ka'?11.5:lang==='uk'?12.8:13.5}px;line-height:1.35}
    article p{color:#303539;margin-top:3px}
    article a{color:#873512;font-weight:600;text-decoration:underline;text-underline-offset:2px}
    article header{border-top:4px solid #e8521c;padding-top:12px;margin-bottom:12px}
    article h1{font-size:36px;letter-spacing:-.04em;line-height:1.2}
    article .cv-roles{font:600 17px/1.4 Geist,Noto,sans-serif;letter-spacing:0;margin:3px 0 5px;color:#13161c}
    article h2,article:lang(ka) h2{font:650 15px/1.3 Space,Noto,sans-serif;letter-spacing:.035em;margin:11px 0 5px;text-transform:uppercase;color:#95320e;border-bottom:1px solid #e2dedc;padding-bottom:3px}
    article:lang(ka) h2{text-transform:none}
    .cv-degree,.position-cv{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-top:6px}
    .position-cv strong{font-size:1.08em}
    article time{white-space:nowrap;color:#454b56;font-size:.95em}
    article .earlier{margin-top:6px}
    .cv-projects a{white-space:nowrap}
  `
}
