// Devso Labs is an independent side project. Keep it out of the work experience and the CVs.
// Like consulting-page.mjs, this text stays outside site-copy.json so it needs no server update.
const lab = {
  en: 'Devso Labs is my independent AI product lab. I act as AI Product Manager end to end there, and have shipped SmartBookly, HRHubly, TechNewsList and SportsBriefly.',
  ka: 'Devso Labs ჩემი დამოუკიდებელი AI პროდუქტების ლაბორატორიაა. აქ AI Product Manager-ის როლში პროდუქტს იდეიდან გაშვებამდე ვუძღვები. ასე შევქმენი SmartBookly, HRHubly, TechNewsList და SportsBriefly.',
  uk: 'Devso Labs — моя незалежна лабораторія AI-продуктів. Там я як AI Product Manager веду продукт від ідеї до запуску. Так з’явилися SmartBookly, HRHubly, TechNewsList і SportsBriefly.'
}
export const labText = lang => lab[lang]
// Job titles for structured data, next to the ones in site-copy.json.
export const productRoles = ['AI Product Manager', 'IT Project Manager']
export const youtube = 'https://www.youtube.com/@AnaniaDevsurashvili'
export const knowsAbout = ['Scrum', 'Kanban', 'Agile coaching', 'Jira', 'AI automation', 'Product management',
  'AI product management', 'Agile delivery']
const caseStudyLabel = {en:'View case study',ka:'პროექტის ნახვა',uk:'Про проєкт'}
export const caseStudy = lang => caseStudyLabel[lang]
