import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { getDb } from '../../../utils/database'
import { requireUser, toObjectId } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireUser(event, ['super_admin'])
  const id = toObjectId(String(getRouterParam(event, 'id') || ''))
  const body = await readBody<Record<string, unknown>>(event)
  const db = await getDb()
  const company = await db.collection('companies').findOne({ _id: id })
  if (!company) throw createError({ statusCode: 404, statusMessage: 'Company not found.' })

  const update: Record<string, unknown> = {}
  if (body?.status !== undefined) {
    const status = String(body.status)
    if (!['active', 'suspended'].includes(status)) throw createError({ statusCode: 400, statusMessage: 'Invalid company access status.' })
    update.status = status
  }
  if (body?.subscriptionStatus !== undefined) {
    const subscriptionStatus = String(body.subscriptionStatus)
    if (!['active', 'overdue', 'suspended'].includes(subscriptionStatus)) throw createError({ statusCode: 400, statusMessage: 'Invalid subscription status.' })
    update.subscriptionStatus = subscriptionStatus
  }
  if (body?.nextPaymentDate !== undefined) update.nextPaymentDate = String(body.nextPaymentDate) || null
  if (body?.amountOwed !== undefined) {
    const amountOwed = Number(body.amountOwed)
    if (!Number.isInteger(amountOwed) || amountOwed < 0) throw createError({ statusCode: 400, statusMessage: 'Amount owed must be a non-negative whole number.' })
    update.amountOwed = amountOwed
  }
  if (Object.keys(update).length) await db.collection('companies').updateOne({ _id: id }, { $set: update })
  const updated = await db.collection('companies').findOne({ _id: id })
  return { ...updated, id: String(updated?._id), _id: undefined }
})
