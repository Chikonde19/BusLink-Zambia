import { createHash, randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import { createError, deleteCookie, getCookie, setCookie } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from './database'

const COOKIE_NAME = 'buslink_session'
const SESSION_SECONDS = 60 * 60 * 24 * 7
const REMEMBERED_SESSION_SECONDS = 60 * 60 * 24 * 30

export type UserRole = 'passenger' | 'company_admin' | 'super_admin'
export interface AuthUser {
  id: string
  firstName: string
  lastName: string
  identifier: string
  role: UserRole
  companyId: string | null
  companyName: string | null
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export function normalizeIdentifier(value: string) {
  const trimmed = value.trim()
  return trimmed.includes('@') ? trimmed.toLowerCase() : trimmed.replace(/[\s()-]/g, '')
}

export function toObjectId(value: string) {
  if (!ObjectId.isValid(value)) throw createError({ statusCode: 400, statusMessage: 'Invalid id.' })
  return new ObjectId(value)
}

export async function createSession(event: H3Event, userId: ObjectId, remember = false) {
  const db = await getDb()
  const ttl = remember ? REMEMBERED_SESSION_SECONDS : SESSION_SECONDS
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + ttl * 1000)
  await db.collection('sessions').insertOne({ _id: hashToken(token), userId, expiresAt, createdAt: new Date() })
  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ttl
  })
}

export async function removeAuthSession(event: H3Event) {
  const token = getCookie(event, COOKIE_NAME)
  if (token) {
    const db = await getDb()
    await db.collection('sessions').deleteOne({ _id: hashToken(token) })
  }
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

export async function getCurrentUser(event: H3Event): Promise<AuthUser | null> {
  const token = getCookie(event, COOKIE_NAME)
  if (!token) return null
  const db = await getDb()
  const session = await db.collection('sessions').findOne({ _id: hashToken(token), expiresAt: { $gt: new Date() } })
  if (!session) {
    await removeAuthSession(event)
    return null
  }
  const row = await db.collection('users').findOne({ _id: session.userId })
  if (!row || row.status !== 'active') {
    await removeAuthSession(event)
    return null
  }
  let company: Record<string, any> | null = null
  if (row.role === 'company_admin') {
    company = row.companyId ? await db.collection('companies').findOne({ _id: row.companyId }) : null
    if (!company || company.status !== 'active') {
      await removeAuthSession(event)
      return null
    }
  }
  return {
    id: String(row._id),
    firstName: String(row.firstName),
    lastName: String(row.lastName),
    identifier: String(row.identifier),
    role: row.role as UserRole,
    companyId: row.companyId ? String(row.companyId) : null,
    companyName: company?.name || null
  }
}

export async function requireUser(event: H3Event, roles?: UserRole[]) {
  const user = await getCurrentUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Please log in to continue.' })
  if (roles && !roles.includes(user.role)) throw createError({ statusCode: 403, statusMessage: 'You do not have permission to perform this action.' })
  return user
}

export function publicUser(user: AuthUser) {
  return { id: user.id, firstName: user.firstName, lastName: user.lastName, identifier: user.identifier, role: user.role, companyId: user.companyId, companyName: user.companyName }
}
