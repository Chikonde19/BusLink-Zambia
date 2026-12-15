import { createError, defineEventHandler, getQuery } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../utils/database'

const escapedRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const match: Record<string, unknown> = { status: 'active' }
  if (query.id) {
    if (!ObjectId.isValid(String(query.id))) throw createError({ statusCode: 400, statusMessage: 'Invalid trip id.' })
    match._id = new ObjectId(String(query.id))
  }
  if (query.from) match.origin = { $regex: escapedRegex(String(query.from).trim()), $options: 'i' }
  if (query.to) match.destination = { $regex: escapedRegex(String(query.to).trim()), $options: 'i' }
  if (query.date) match.travelDate = String(query.date)
  const db = await getDb()
  const now = new Date()
  const trips = await db.collection('trips').aggregate([
    { $match: match },
    { $lookup: { from: 'companies', localField: 'companyId', foreignField: '_id', as: 'company' } },
    { $unwind: '$company' },
    { $match: { 'company.status': 'active' } },
    { $addFields: { activeReservations: { $filter: { input: { $ifNull: ['$seatReservations', []] }, as: 'reservation', cond: { $or: [{ $eq: ['$$reservation.status', 'confirmed'] }, { $gt: ['$$reservation.expiresAt', now] }] } } } } },
    { $addFields: { seatsLeft: { $subtract: ['$seatsTotal', { $size: '$activeReservations' }] } } },
    { $match: { seatsLeft: { $gt: 0 } } },
    { $sort: { departureTime: 1 } },
    { $project: { busNumber: 1, origin: 1, destination: 1, travelDate: 1, departureTime: 1, arrivalTime: 1, price: 1, seatsTotal: 1, amenities: 1, companyName: '$company.name', seatsLeft: 1 } }
  ]).toArray()
  return trips.map(trip => ({ ...trip, id: String(trip._id), _id: undefined }))
})
