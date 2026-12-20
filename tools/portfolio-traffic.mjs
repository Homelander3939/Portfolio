import { createHmac } from 'node:crypto'
import { z } from 'zod'

const view = z.object({
  visitor:z.string().uuid(),path:z.string().max(250),
  referrer:z.string().max(253).regex(/^[a-z0-9.-]*$/i).default('')
}).strict()
const isoDay = value=>value.toISOString().slice(0,10)
const viewPath = /^\/(?:ka\/)?(?:(?:blog|work)\/(?:[a-z0-9-]+\/)?)?$/

export function traffic(db,salt,site) {
  db.exec(`CREATE TABLE IF NOT EXISTS views (
    occurred INTEGER NOT NULL, visitor TEXT NOT NULL, path TEXT NOT NULL,
    referrer TEXT NOT NULL, device TEXT NOT NULL, country TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS views_time ON views(occurred);
  CREATE INDEX IF NOT EXISTS views_visitor_time ON views(visitor,occurred);`)
  const add = db.prepare('INSERT INTO views VALUES (?,?,?,?,?,?)')
  const latest = db.prepare('SELECT 1 FROM views WHERE visitor=? AND path=? AND occurred>=? LIMIT 1')
  const parsed = new URL(site)
  return {
    collect(data,agent) {
      const item = view.parse(data)
      if (/bot|spider|crawler|headless|curl|preview|lighthouse/i.test(agent) || !agent) return
      if (!item.path.startsWith(parsed.pathname)) throw Error('Unknown portfolio page.')
      const suffix = '/'+item.path.slice(parsed.pathname.length).replace(/index\.html$/,'')
      if (!viewPath.test(suffix)) return
      const visitor = createHmac('sha256',salt).update(item.visitor).digest('hex')
      const now = Math.floor(Date.now()/1000)
      if (latest.get(visitor,suffix,now-6)) return
      const device = /tablet|ipad/i.test(agent)?'Tablet':/mobi|iphone|android/i.test(agent)?'Mobile':'Desktop'
      add.run(now,visitor,suffix,item.referrer===parsed.hostname?'':item.referrer,device,'')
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
      function breakdown(column) {
        return db.prepare(`SELECT ${column} AS name,${counters} FROM views ${condition}
          GROUP BY ${column} ORDER BY views DESC,name LIMIT 15`).all(from,to)
      }
      return {from:start,to:end,timezone:'UTC',...total,days,pages:breakdown('path'),
        sources:breakdown('referrer'),devices:breakdown('device')}
    },
    retain() {
      db.prepare('DELETE FROM views WHERE occurred<?').run(Math.floor(Date.now()/1000)-366*86400)
    }
  }
}
