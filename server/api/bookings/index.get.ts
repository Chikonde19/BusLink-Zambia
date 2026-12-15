import { defineEventHandler } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../utils/database'
import { requireUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = await getDb()
  await db.collection('bookings').updateMany({ status: 'pending', holdExpiresAt: { $lte: new Date() } }, { $set: { status: 'cancelled' } })
  if (user.role === 'passenger') {
    const bookings = await db.collection('bookings').aggregate([
      { $match: { userId: new ObjectId(user.id) } },
      { $lookup: { from: 'trips', localField: 'tripId', foreignField: '_id', as: 'trip' } }, { $unwind: '$trip' },
      { $lookup: { from: 'companies', localField: 'companyId', foreignField: '_id', as: 'company' } }, { $unwind: '$company' },
      { $project: { seats: 1, ticketTotal: 1, bookingFee: 1, status: 1, createdAt: 1, tripId: '$trip._id', origin: '$trip.origin', destination: '$trip.destination', travelDate: '$trip.travelDate', departureTime: '$trip.departureTime', companyName: '$company.name' } },
      { $sort: { createdAt: -1 } }
    ]).toArray()
    return bookings.map(booking => ({ ...booking, id: String(booking._id), tripId: String(booking.tripId), _id: undefined }))
  }
  if (user.role === 'company_admin') {
    const bookings = await db.collection('bookings').aggregate([
      { $match: { companyId: new ObjectId(user.companyId!) } },
      { $lookup: { from: 'trips', localField: 'tripId', foreignField: '_id', as: 'trip' } }, { $unwind: '$trip' },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'passenger' } }, { $unwind: '$passenger' },
      { $project: { seats: 1, ticketTotal: 1, bookingFee: 1, status: 1, createdAt: 1, origin: '$trip.origin', destination: '$trip.destination', travelDate: '$trip.travelDate', passengerFirstName: '$passenger.firstName', passengerLastName: '$passenger.lastName' } },
      { $sort: { createdAt: -1 } }
    ]).toArray()
    return bookings.map(booking => ({ ...booking, id: String(booking._id), _id: undefined }))
  }
  return db.collection('bookings').aggregate([
    { $group: { _id: '$companyId', totalBookings: { $sum: 1 } } },
    { $lookup: { from: 'companies', localField: '_id', foreignField: '_id', as: 'company' } }, { $unwind: '$company' },
    { $project: { companyId: { $toString: '$_id' }, companyName: '$company.name', totalBookings: 1, _id: 0 } }
  ]).toArray()
})
