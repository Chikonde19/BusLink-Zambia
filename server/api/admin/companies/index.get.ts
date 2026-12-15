import { defineEventHandler } from 'h3'
import { getDb } from '../../../utils/database'
import { requireUser } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireUser(event, ['super_admin'])
  const db = await getDb()
  return db.collection('companies').aggregate([
    { $lookup: { from: 'bookings', localField: '_id', foreignField: 'companyId', as: 'bookings' } },
    { $project: { name: 1, contactName: 1, phone: 1, status: 1, subscriptionStatus: 1, nextPaymentDate: 1, amountOwed: 1, totalBookings: { $size: '$bookings' } } },
    { $sort: { name: 1 } }
  ]).toArray().then(companies => companies.map(company => ({ ...company, id: String(company._id), _id: undefined })))
})
