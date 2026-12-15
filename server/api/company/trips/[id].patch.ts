import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../../utils/database'
import { requireUser, toObjectId } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['company_admin'])
  const id = toObjectId(String(getRouterParam(event, 'id') || ''))
  const body = await readBody<Record<string, unknown>>(event)
  const status = String(body?.status || '')
  if (!['active', 'cancelled'].includes(status)) throw createError({ statusCode: 400, statusMessage: 'Invalid trip update.' })
  const db = await getDb()
  const result = await db.collection('trips').updateOne({ _id: id, companyId: new ObjectId(user.companyId!) }, { $set: { status } })
  if (!result.matchedCount) throw createError({ statusCode: 404, statusMessage: 'Trip not found.' })
  return { ok: true }
})
