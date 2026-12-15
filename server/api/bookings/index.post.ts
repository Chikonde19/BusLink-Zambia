import { createError, defineEventHandler, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../utils/database'
import { requireUser, toObjectId } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['passenger'])
  const body = await readBody<Record<string, unknown>>(event)
  const tripId = toObjectId(String(body?.tripId || ''))
  const seats = Array.isArray(body?.seats) ? [...new Set(body.seats.map(value => String(value).trim().toUpperCase()))] : []
  if (seats.length < 1 || seats.length > 8) throw createError({ statusCode: 400, statusMessage: 'Choose one to eight seats.' })
  const db = await getDb()
  const trip = await db.collection('trips').findOne({ _id: tripId, status: 'active' })
  if (!trip) throw createError({ statusCode: 404, statusMessage: 'This trip is no longer available.' })
  const company = await db.collection('companies').findOne({ _id: trip.companyId, status: 'active' })
  if (!company) throw createError({ statusCode: 404, statusMessage: 'This trip is no longer available.' })
  for (const seat of seats) {
    const match = /^([A-Z])(\d{1,2})$/.exec(seat)
    if (!match) throw createError({ statusCode: 400, statusMessage: `Invalid seat: ${seat}` })
    const rowIndex = match[1].charCodeAt(0) - 65
    const seatNumber = Number(match[2])
    if (seatNumber < 1 || seatNumber > 4 || rowIndex * 4 + seatNumber > Number(trip.seatsTotal)) throw createError({ statusCode: 400, statusMessage: `Seat ${seat} does not exist on this bus.` })
  }

  const now = new Date()
  const holdExpiresAt = new Date(now.getTime() + 10 * 60 * 1000)
  const bookingId = new ObjectId()
  await db.collection('trips').updateOne({ _id: tripId }, { $pull: { seatReservations: { status: 'pending', expiresAt: { $lte: now } } } })
  await db.collection('bookings').insertOne({ _id: bookingId, userId: new ObjectId(user.id), companyId: company._id, tripId, seats, ticketTotal: seats.length * Number(trip.price), bookingFee: 10, status: 'pending', holdExpiresAt, createdAt: now })
  const claim = await db.collection('trips').updateOne({
    _id: tripId,
    status: 'active',
    seatReservations: { $not: { $elemMatch: { seat: { $in: seats }, $or: [{ status: 'confirmed' }, { expiresAt: { $gt: now } }] } } }
  }, { $push: { seatReservations: { $each: seats.map(seat => ({ seat, bookingId, status: 'pending', expiresAt: holdExpiresAt })) } } })
  if (!claim.matchedCount) {
    await db.collection('bookings').deleteOne({ _id: bookingId })
    throw createError({ statusCode: 409, statusMessage: 'One or more selected seats were just reserved. Choose different seats.' })
  }
  return { id: String(bookingId), tripId: String(tripId), seats, ticketTotal: seats.length * Number(trip.price), bookingFee: 10, total: seats.length * Number(trip.price) + 10, status: 'pending', holdExpiresAt: holdExpiresAt.toISOString() }
})
