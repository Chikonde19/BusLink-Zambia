import { defineEventHandler } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../utils/database'
import { requireUser, publicUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = await getDb()
  const profile = await db.collection('users').findOne({ _id: new ObjectId(user.id) }, { projection: { preferredRoute: 1, notificationsEnabled: 1 } })
  return { user: publicUser(user), preferredRoute: profile?.preferredRoute || '', notificationsEnabled: profile?.notificationsEnabled !== false }
})
