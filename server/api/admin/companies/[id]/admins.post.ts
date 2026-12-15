import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../../../utils/database'
import { normalizeIdentifier, requireUser } from '../../../../utils/auth'
import { hashPassword } from '../../../../utils/password'

export default defineEventHandler(async (event) => {
  await requireUser(event, ['super_admin'])
  const companyIdValue = String(getRouterParam(event, 'id') || '')
  if (!ObjectId.isValid(companyIdValue)) throw createError({ statusCode: 400, statusMessage: 'Invalid company id.' })
  const companyId = new ObjectId(companyIdValue)
  const body = await readBody<Record<string, unknown>>(event)
  const firstName = String(body?.firstName || '').trim()
  const lastName = String(body?.lastName || '').trim()
  const identifier = normalizeIdentifier(String(body?.identifier || ''))
  const password = String(body?.password || '')
  if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80) throw createError({ statusCode: 400, statusMessage: 'Enter a valid first and last name.' })
  if (!identifier || identifier.length > 254 || (!identifier.includes('@') && !/^\+?[\d]{8,15}$/.test(identifier))) throw createError({ statusCode: 400, statusMessage: 'Enter a valid email address or phone number.' })
  if (password.length < 10 || password.length > 128) throw createError({ statusCode: 400, statusMessage: 'Password must be at least 10 characters.' })

  const db = await getDb()
  const company = await db.collection('companies').findOne({ _id: companyId })
  if (!company) throw createError({ statusCode: 404, statusMessage: 'Company not found.' })
  try {
    await db.collection('users').insertOne({ firstName, lastName, identifier, passwordHash: hashPassword(password), role: 'company_admin', companyId, status: 'active', preferredRoute: '', notificationsEnabled: true, createdAt: new Date() })
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) throw createError({ statusCode: 409, statusMessage: 'An account already uses that email or phone number.' })
    throw error
  }
  return { firstName, lastName, identifier, role: 'company_admin', companyId: String(companyId), companyName: company.name }
})
