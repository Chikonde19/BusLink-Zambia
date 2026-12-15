import { createError, defineEventHandler, getRequestIP, readBody } from 'h3'
import { randomBytes } from 'node:crypto'
import { getDb } from '../../utils/database'
import { createSession, normalizeIdentifier, publicUser } from '../../utils/auth'
import { hashPassword, verifyPassword } from '../../utils/password'

const attempts = new Map<string, { count: number, resetAt: number }>()
const dummyHash = hashPassword(randomBytes(32).toString('hex'))

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event) || 'unknown'
  const now = Date.now()
  const limit = attempts.get(ip)
  if (limit && limit.resetAt > now && limit.count >= 10) throw createError({ statusCode: 429, statusMessage: 'Too many login attempts. Please try again later.' })

  const body = await readBody<Record<string, unknown>>(event)
  const identifier = normalizeIdentifier(String(body?.identifier || body?.contact || ''))
  const password = String(body?.password || '')
  if (!identifier || !password || password.length > 128) throw createError({ statusCode: 400, statusMessage: 'Enter your email or phone number and password.' })
  const db = await getDb()
  const row = await db.collection('users').findOne({ identifier })
  const passwordMatches = verifyPassword(password, String(row?.passwordHash || dummyHash))
  const company = row?.role === 'company_admin' && row.companyId ? await db.collection('companies').findOne({ _id: row.companyId }) : null
  const supportedRole = row && ['passenger', 'company_admin', 'super_admin'].includes(String(row.role))
  if (!row || !passwordMatches || !supportedRole || row.status !== 'active' || (row.role === 'company_admin' && company?.status !== 'active')) {
    const current = limit && limit.resetAt > now ? limit : { count: 0, resetAt: now + 15 * 60 * 1000 }
    attempts.set(ip, { count: current.count + 1, resetAt: current.resetAt })
    throw createError({ statusCode: 401, statusMessage: 'The email/phone number or password is incorrect.' })
  }
  attempts.delete(ip)
  await createSession(event, row._id, Boolean(body.rememberMe))
  return { user: publicUser({ id: String(row._id), firstName: String(row.firstName), lastName: String(row.lastName), identifier: String(row.identifier), role: row.role as 'passenger' | 'company_admin' | 'super_admin', companyId: row.companyId ? String(row.companyId) : null, companyName: company?.name || null }) }
})
