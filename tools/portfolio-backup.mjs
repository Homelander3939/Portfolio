import { cp, mkdir, readdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'

const keep = 14
const dated = /^(portfolio|drafts)-(\d{4}-\d\d-\d\d)(?:\.sqlite)?$/

// Keep one copy of the database and the private drafts for each of the last 14 days with a running service.
export async function dailyBackup(db,dataDir,now=new Date()) {
  const folder = join(dataDir,'backups')
  await mkdir(folder,{recursive:true,mode:0o700})
  const day = now.toISOString().slice(0,10)
  const files = new Set(await readdir(folder))
  if (!files.has('portfolio-'+day+'.sqlite')) {
    const pending = join(folder,'pending.sqlite')
    await rm(pending,{force:true})
    db.prepare('VACUUM INTO ?').run(pending)
    await rename(pending,join(folder,'portfolio-'+day+'.sqlite'))
  }
  if (!files.has('drafts-'+day)) {
    const pending = join(folder,'pending-drafts')
    await rm(pending,{recursive:true,force:true})
    try {
      await cp(join(dataDir,'drafts'),pending,{recursive:true})
      await rename(pending,join(folder,'drafts-'+day))
    } catch (error) { if (error.code!=='ENOENT') throw error }
  }
  const names = await readdir(folder)
  const days = [...new Set(names.map(name=>dated.exec(name)?.[2]).filter(Boolean))].sort().slice(0,-keep)
  for (const name of names) {
    if (days.includes(dated.exec(name)?.[2])) await rm(join(folder,name),{recursive:true,force:true})
  }
}

// A portable copy for the owner to keep away from the server. Access keys stay out of it.
export async function backupData(db,drafts) {
  return {
    created:new Date().toISOString(),
    views:db.prepare('SELECT * FROM views ORDER BY occurred').all(),
    clicks:db.prepare('SELECT * FROM clicks ORDER BY occurred').all(),
    drafts
  }
}
