import { createError, defineEventHandler, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../utils/database'
import { normalizeIdentifier, publicUser, requireUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<Record<string, unknown>>(event)
  const firstName = String(body?.firstName || '').trim()
  const lastName = String(body?.lastName || '').trim()
  const identifier = normalizeIdentifier(String(body?.identifier || ''))
  const preferredRoute = String(body?.preferredRoute || '').trim().slice(0, 160)
  const notificationsEnabled = body?.notificationsEnabled !== false
  if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80) throw createError({ statusCode: 400, statusMessage: 'Enter a valid first and last name.' })
  if (!identifier || identifier.length > 254 || (!identifier.includes('@') && !/^\+?[\d]{8,15}$/.test(identifier))) throw createError({ statusCode: 400, statusMessage: 'Enter a valid email address or phone number.' })
  try {
    const db = await getDb()
    await db.collection('users').updateOne({ _id: new ObjectId(user.id) }, { $set: { firstName, lastName, identifier, preferredRoute, notificationsEnabled } })
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) throw createError({ statusCode: 409, statusMessage: 'That email or phone number is already in use.' })
    throw error
  }
  const updated = { ...user, firstName, lastName, identifier }
  return { user: publicUser(updated), preferredRoute, notificationsEnabled }
})
