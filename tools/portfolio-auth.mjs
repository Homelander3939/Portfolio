import { createHash, randomBytes, scrypt as derive, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(derive)
const params = {N:131072,r:8,p:1,maxmem:192*1024*1024}
export const digest = value=>createHash('sha256').update(value).digest('hex')
export const newToken = kind=>kind+'_'+randomBytes(32).toString('base64url')

export async function hashPassword(password) {
  const salt = randomBytes(24).toString('hex')
  const hash = await scrypt(password,salt,64,params)
  return salt+':'+hash.toString('hex')
}

export async function verifyPassword(password,value) {
  const [salt,hash] = value.split(':')
  const actual = await scrypt(password,salt,64,params)
  return timingSafeEqual(actual,Buffer.from(hash,'hex'))
}
