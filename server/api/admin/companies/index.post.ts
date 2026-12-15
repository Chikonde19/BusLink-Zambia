import { createError, defineEventHandler, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../../utils/database'
import { normalizeIdentifier, requireUser } from '../../../utils/auth'
import { hashPassword } from '../../../utils/password'

export default defineEventHandler(async (event) => {
  await requireUser(event, ['super_admin'])
  const body = await readBody<Record<string, unknown>>(event)
  const name = String(body?.name || '').trim()
  const contactName = String(body?.contactName || '').trim()
  const phone = String(body?.phone || '').trim()
  const adminIdentifier = normalizeIdentifier(String(body?.adminIdentifier || ''))
  const adminPassword = String(body?.adminPassword || '')
  if (!name || !contactName || name.length > 120 || contactName.length > 120) throw createError({ statusCode: 400, statusMessage: 'Enter a company name and contact person.' })
  if (!/^\+?[\d\s()-]{8,20}$/.test(phone)) throw createError({ statusCode: 400, statusMessage: 'Enter a valid company phone number.' })
  if (!adminIdentifier || adminIdentifier.length > 254 || adminPassword.length < 10 || adminPassword.length > 128) throw createError({ statusCode: 400, statusMessage: 'Enter the admin login and a password of at least 10 characters.' })
  const db = await getDb()
  const companyId = new ObjectId()
  try {
    await db.collection('companies').insertOne({ _id: companyId, name, contactName, phone, status: 'active', subscriptionStatus: 'active', nextPaymentDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), amountOwed: 0, createdAt: new Date() })
    const nameParts = contactName.split(/\s+/, 2)
    await db.collection('users').insertOne({ firstName: nameParts[0], lastName: nameParts[1] || 'Admin', identifier: adminIdentifier, passwordHash: hashPassword(adminPassword), role: 'company_admin', companyId, status: 'active', preferredRoute: '', notificationsEnabled: true, createdAt: new Date() })
    return { id: String(companyId), name, contactName, phone, status: 'active' }
  } catch (error: unknown) {
    await db.collection('companies').deleteOne({ _id: companyId })
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) throw createError({ statusCode: 409, statusMessage: 'A company or account with those details already exists.' })
    throw error
  }
})
