import { createError, defineEventHandler, readBody } from 'h3'
import { ObjectId } from 'mongodb'
import { getDb } from '../../../utils/database'
import { requireUser } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['company_admin'])
  const body = await readBody<Record<string, unknown>>(event)
  const busNumber = String(body?.busNumber || '').trim()
  const origin = String(body?.origin || '').trim()
  const destination = String(body?.destination || '').trim()
  const travelDate = String(body?.travelDate || '')
  const departureTime = String(body?.departureTime || '')
  const arrivalTime = String(body?.arrivalTime || '')
  const price = Number(body?.price)
  const seatsTotal = Number(body?.seatsTotal)
  const amenities = Array.isArray(body?.amenities) ? body.amenities.map(String) : []
  if (!busNumber || !origin || !destination || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(departureTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(arrivalTime)) throw createError({ statusCode: 400, statusMessage: 'Enter a bus, route, date and valid departure/arrival times.' })
  if (!Number.isInteger(price) || price < 1 || !Number.isInteger(seatsTotal) || seatsTotal < 1 || seatsTotal > 100) throw createError({ statusCode: 400, statusMessage: 'Enter a valid price and seat count.' })
  const db = await getDb()
  const trip = { _id: new ObjectId(), companyId: new ObjectId(user.companyId!), busNumber, origin, destination, travelDate, departureTime, arrivalTime, price, seatsTotal, amenities, seatReservations: [], status: 'active', createdAt: new Date() }
  await db.collection('trips').insertOne(trip)
  return { ...trip, id: String(trip._id), _id: undefined }
})
