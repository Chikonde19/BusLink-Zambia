import { createError, defineEventHandler, readBody } from 'h3'
import { getDb } from '../../utils/database'
import { createSession, normalizeIdentifier, publicUser } from '../../utils/auth'
import { hashPassword } from '../../utils/password'
import { ObjectId } from 'mongodb'

export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event)
  const firstName = String(body?.firstName || '').trim()
  const lastName = String(body?.lastName || '').trim()
  const identifier = normalizeIdentifier(String(body?.identifier || body?.contact || ''))
  const password = String(body?.password || '')
  if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80) throw createError({ statusCode: 400, statusMessage: 'Enter a valid first and last name.' })
  if (!identifier || identifier.length > 254 || (!identifier.includes('@') && !/^\+?[\d]{8,15}$/.test(identifier))) throw createError({ statusCode: 400, statusMessage: 'Enter a valid email address or phone number.' })
  if (password.length < 10 || password.length > 128) throw createError({ statusCode: 400, statusMessage: 'Password must be at least 10 characters.' })
  const db = await getDb()
  const userId = new ObjectId()
  try {
    await db.collection('users').insertOne({ _id: userId, firstName, lastName, identifier, passwordHash: hashPassword(password), role: 'passenger', companyId: null, status: 'active', preferredRoute: '', notificationsEnabled: true, createdAt: new Date() })
    await createSession(event, userId, Boolean(body.rememberMe))
    return { user: publicUser({ id: String(userId), firstName, lastName, identifier, role: 'passenger', companyId: null, companyName: null }) }
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) throw createError({ statusCode: 409, statusMessage: 'An account already uses that email or phone number.' })
    throw error
  }
})
