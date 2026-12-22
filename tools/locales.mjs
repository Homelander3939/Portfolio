export const locales = {
  en: { name:'English', label:'English', region:'en_US', prefix:'' },
  ka: { name:'ქართული', label:'Georgian', region:'ka_GE', prefix:'ka/' },
  uk: { name:'Українська', label:'Ukrainian', region:'uk_UA', prefix:'uk/' }
}

export const languages = Object.keys(locales)
export const localePath = lang => locales[lang].prefix
