import { createError, defineEventHandler, readBody } from 'h3'
import { getDb } from '../../../utils/database'
import { requireUser, createSession } from '../../../utils/auth'
import { hashPassword, verifyPassword } from '../../../utils/password'
import { ObjectId } from 'mongodb'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<Record<string, unknown>>(event)
  const currentPassword = String(body?.currentPassword || '')
  const newPassword = String(body?.newPassword || '')
  const db = await getDb()
  const row = await db.collection('users').findOne({ _id: new ObjectId(user.id) })
  if (!row || !verifyPassword(currentPassword, row.passwordHash)) throw createError({ statusCode: 400, statusMessage: 'Current password is incorrect.' })
  if (newPassword.length < 10 || newPassword.length > 128) throw createError({ statusCode: 400, statusMessage: 'New password must be at least 10 characters.' })
  await db.collection('users').updateOne({ _id: row._id }, { $set: { passwordHash: hashPassword(newPassword) } })
  await db.collection('sessions').deleteMany({ userId: row._id })
  await createSession(event, row._id)
  return { ok: true }
})
