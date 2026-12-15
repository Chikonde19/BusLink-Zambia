import { defineEventHandler } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../../utils/database'
import { requireUser } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['company_admin'])
  const db = await getDb()
  const trips = await db.collection('trips').find({ companyId: new ObjectId(user.companyId!) }).sort({ travelDate: 1, departureTime: 1 }).toArray()
  return trips.map(trip => ({ ...trip, id: String(trip._id), _id: undefined }))
})
