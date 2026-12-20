import { readFileSync } from 'node:fs'
import { z } from 'zod'

export const copyDefaults = {
  en: {
    intro:'I’ve worked in IT for 8 years, including 6 years leading and coaching software teams.',
    aboutLead:'When I coach a team, I start with the time they spend waiting.',
    aboutBody:'Two teams might be waiting for the same decision. Or the work is ready and nobody knows who can sign it off. I bring those people together, and we try one change on the next release to see if it helps.',
    contactHeading:'Get in touch',
    contactBody:'Tell me a little about your team, the role you’re hiring for, or what you’d like to build.'
  },
  ka: {
    intro:'IT სფეროში 8-წლიანი გამოცდილება მაქვს, აქედან 6 წელი გუნდების მართვასა და ქოუჩინგში.',
    aboutLead:'გუნდთან მუშაობისას პირველ რიგში მაინტერესებს, რაში ეკარგებათ დრო.',
    aboutBody:'ზოგჯერ ორი გუნდი ერთსა და იმავე გადაწყვეტილებას ელოდება. ზოგჯერ საქმე დასრულებულია, მაგრამ გაურკვეველია, ვინ უნდა დაადასტუროს შედეგი. ასეთ დროს ვკრებ მონაწილეებს, ერთად ვირჩევთ ერთ ცვლილებას და შემდეგი ვერსიის გამოშვებისას ვამოწმებთ, დაგვეხმარა თუ არა.',
    contactHeading:'დამიკავშირდით',
    contactBody:'მომწერეთ თქვენი გუნდის, ვაკანსიის ან იმ პროექტის შესახებ, რომლის შექმნაც გსურთ.'
  }
}
const blocks = z.object({
  intro:z.string().trim().min(8).max(240),
  aboutLead:z.string().trim().min(8).max(180),
  aboutBody:z.string().trim().min(8).max(650),
  contactHeading:z.string().trim().min(2).max(55),
  contactBody:z.string().trim().min(8).max(320)
}).strict()
export const copySchema=z.object({en:blocks,ka:blocks}).strict()
export function loadCopy() {
  try { return copySchema.parse(JSON.parse(readFileSync(new URL('../site-copy.json',import.meta.url),'utf8'))) }
  catch(error) {
    if(error.code==='ENOENT') return copyDefaults
    throw error
  }
}
