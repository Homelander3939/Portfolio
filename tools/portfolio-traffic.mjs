import { createHmac } from 'node:crypto'
import { z } from 'zod'

const view = z.object({
  visitor:z.string().uuid(),path:z.string().max(250),
  referrer:z.string().max(253).regex(/^[a-z0-9.-]*$/i).default('')
}).strict()
const isoDay = value=>value.toISOString().slice(0,10)
const viewPath = /^\/(?:(?:ka|uk)\/)?(?:(?:blog|work)\/(?:[a-z0-9-]+\/)?)?$/

export function traffic(db,salt,site) {
  db.exec(`CREATE TABLE IF NOT EXISTS views (
    occurred INTEGER NOT NULL, visitor TEXT NOT NULL, path TEXT NOT NULL,
    referrer TEXT NOT NULL, device TEXT NOT NULL, country TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS views_time ON views(occurred);
  CREATE INDEX IF NOT EXISTS views_visitor_time ON views(visitor,occurred);`)
  if (!db.prepare('PRAGMA table_info(views)').all().some(c=>c.name==='browser')) {
    db.exec("ALTER TABLE views ADD COLUMN browser TEXT NOT NULL DEFAULT 'Unknown'")
  }
  const add = db.prepare('INSERT INTO views(occurred,visitor,path,referrer,device,country,browser) VALUES (?,?,?,?,?,?,?)')
  const latest = db.prepare('SELECT 1 FROM views WHERE visitor=? AND path=? AND occurred>=? LIMIT 1')
  const parsed = new URL(site)
  return {
    collect(data,agent,countryHeader='') {
      const item = view.parse(data)
      if (/bot|spider|crawler|headless|curl|preview|lighthouse/i.test(agent) || !agent) return
      if (!item.path.startsWith(parsed.pathname)) throw Error('Unknown portfolio page.')
      const suffix = '/'+item.path.slice(parsed.pathname.length).replace(/index\.html$/,'')
      if (!viewPath.test(suffix)) return
      const visitor = createHmac('sha256',salt).update(item.visitor).digest('hex')
      const now = Math.floor(Date.now()/1000)
      if (latest.get(visitor,suffix,now-6)) return
      const device = /tablet|ipad/i.test(agent)?'Tablet':/mobi|iphone|android/i.test(agent)?'Mobile':'Desktop'
      const browser = /Edg/i.test(agent)?'Edge':/Firefox|FxiOS/i.test(agent)?'Firefox':
        /OPR\//i.test(agent)?'Opera':/Chrome|CriOS/i.test(agent)?'Chrome':/Safari/i.test(agent)?'Safari':'Other'
      const code = String(countryHeader).trim().toUpperCase()
      const country = /^[A-Z]{2}$/.test(code) && !['XX','EU','AP','UN'].includes(code)?code:''
      add.run(now,visitor,suffix,item.referrer===parsed.hostname?'':item.referrer,device,country,browser)
    },
    report(search) {
      const now = new Date()
      const today = isoDay(now)
      const first = isoDay(new Date(Date.now()-29*86400000))
      const start = search.get('from')||first, end = search.get('to')||today
      const from = Date.parse(start+'T00:00:00Z')/1000
      const to = Date.parse(end+'T00:00:00Z')/1000+86400
      if (!/^\d{4}-\d\d-\d\d$/.test(start)||!/^\d{4}-\d\d-\d\d$/.test(end)||
          !Number.isFinite(from)||!Number.isFinite(to)||to<=from||to-from>366*86400||
          isoDay(new Date(from*1000))!==start||isoDay(new Date((to-86400)*1000))!==end) {
        throw Error('Choose a valid date range of up to 366 days.')
      }
      const condition = 'WHERE occurred>=? AND occurred<?'
      const counters = 'count(*) AS views,count(DISTINCT visitor) AS visitors'
      const total = db.prepare(`SELECT ${counters} FROM views ${condition}`).get(from,to)
      const byDate = db.prepare(`SELECT date(occurred,'unixepoch') AS date,${counters}
        FROM views ${condition} GROUP BY date ORDER BY date`).all(from,to)
      const rows = new Map(byDate.map(day=>[day.date,day]))
      const days = []
      for (let instant=from;instant<to;instant+=86400) {
        const date = isoDay(new Date(instant*1000))
        days.push(rows.get(date)||{date,views:0,visitors:0})
      }
      function breakdown(column,filter='',limit=15) {
        return db.prepare(`SELECT ${column} AS name,${counters} FROM views ${condition}
          ${filter} GROUP BY ${column} ORDER BY views DESC,name LIMIT ${limit}`).all(from,to)
      }
      const previous = db.prepare(`SELECT ${counters} FROM views ${condition}`).get(from-(to-from),from)
      const firstView = db.prepare("SELECT date(min(occurred),'unixepoch') AS date FROM views").get().date
      const hours = breakdown("strftime('%H',occurred,'unixepoch')",'',24)
      return {from:start,to:end,timezone:'UTC',...total,days,previous,firstView,
        hours:Array.from({length:24},(_,i)=>{
          const name = String(i).padStart(2,'0')
          return hours.find(row=>row.name===name)||{name,views:0,visitors:0}
        }),
        pages:breakdown('path'), sources:breakdown('referrer'), devices:breakdown('device'),
        browsers:breakdown('browser'), countries:breakdown('country','',250),
        languages:breakdown("CASE WHEN path LIKE '/ka/%' THEN 'Georgian' WHEN path LIKE '/uk/%' THEN 'Ukrainian' ELSE 'English' END"),
        articles:breakdown("CASE WHEN path LIKE '/__/blog/%' THEN substr(path,4) ELSE path END",
          "AND (path LIKE '/blog/_%/' OR path LIKE '/__/blog/_%/')",1000)}
    },
    retain() {
      db.prepare('DELETE FROM views WHERE occurred<?').run(Math.floor(Date.now()/1000)-366*86400)
    }
  }
}
