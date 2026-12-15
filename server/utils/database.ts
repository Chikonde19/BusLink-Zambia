import { MongoClient, type Db } from 'mongodb'
import { hashPassword } from './password'

const mongoGlobal = globalThis as typeof globalThis & { __busLinkMongoClient?: MongoClient, __busLinkMongoDb?: Promise<Db> }

function configuredMongoUri() {
  let uri = process.env.MONGODB_URI?.trim()
  if (!uri) throw new Error('MONGODB_URI is not configured.')
  const username = process.env.MONGODB_USERNAME
  const password = process.env.MONGODB_PASSWORD
  if (username) uri = uri.replaceAll('<db_username>', encodeURIComponent(username)).replaceAll('<username>', encodeURIComponent(username))
  if (password) uri = uri.replaceAll('<db_password>', encodeURIComponent(password)).replaceAll('<password>', encodeURIComponent(password))
  if (username && password) {
    const parsed = new URL(uri)
    if (!parsed.username && !parsed.password) {
      parsed.username = username
      parsed.password = password
    }
    uri = parsed.toString()
  }
  return uri
}

async function initializeDatabase(client: MongoClient) {
  await client.connect()
  const db = client.db(process.env.MONGODB_DATABASE || 'buslink_zambia')
  await Promise.all([
    db.collection('users').createIndex({ identifier: 1 }, { unique: true }),
    db.collection('companies').createIndex({ name: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('sessions').createIndex({ userId: 1 }),
    db.collection('trips').createIndex({ origin: 1, destination: 1, travelDate: 1, status: 1, 'company.status': 1 }),
    db.collection('trips').createIndex({ companyId: 1, travelDate: 1 }),
    db.collection('bookings').createIndex({ userId: 1, createdAt: -1 }),
    db.collection('bookings').createIndex({ companyId: 1, createdAt: -1 })
  ])

  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.SUPER_ADMIN_PASSWORD
  if (email && password) {
    if (password.length < 10) throw new Error('SUPER_ADMIN_PASSWORD must be at least 10 characters.')
    const existingOwner = await db.collection('users').findOne({ identifier: email })
    if (!existingOwner) {
      await db.collection('users').insertOne({
        firstName: process.env.SUPER_ADMIN_FIRST_NAME || 'BusLink',
        lastName: process.env.SUPER_ADMIN_LAST_NAME || 'Owner',
        identifier: email,
        passwordHash: hashPassword(password),
        role: 'super_admin',
        companyId: null,
        status: 'active',
        preferredRoute: '',
        notificationsEnabled: true,
        createdAt: new Date()
      })
    } else if (existingOwner.role !== 'super_admin') {
      await db.collection('users').updateOne({ _id: existingOwner._id }, {
        $set: {
          firstName: process.env.SUPER_ADMIN_FIRST_NAME || existingOwner.firstName,
          lastName: process.env.SUPER_ADMIN_LAST_NAME || existingOwner.lastName,
          passwordHash: hashPassword(password),
          role: 'super_admin',
          companyId: null,
          status: 'active'
        }
      })
    }
  }

  const busAdminEmail = process.env.BUS_ADMIN_EMAIL?.trim().toLowerCase()
  const busAdminPassword = process.env.BUS_ADMIN_PASSWORD
  const busAdminCompany = process.env.BUS_ADMIN_COMPANY?.trim()
  if (busAdminEmail && busAdminPassword && !busAdminCompany) console.warn('BUS_ADMIN credentials are not assigned; set BUS_ADMIN_COMPANY or provision the account in the Super Admin dashboard.')
  if (busAdminEmail && busAdminPassword && busAdminCompany) {
    if (busAdminPassword.length < 10) throw new Error('BUS_ADMIN_PASSWORD must be at least 10 characters.')
    const company = await db.collection('companies').findOne({ name: { $regex: `^${busAdminCompany.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } })
    if (company) {
      const existingAdmin = await db.collection('users').findOne({ identifier: busAdminEmail })
      if (existingAdmin?.role === 'super_admin') throw new Error('BUS_ADMIN_EMAIL must be different from SUPER_ADMIN_EMAIL.')
      const adminProfile = {
        firstName: process.env.BUS_ADMIN_FIRST_NAME || 'Bus',
        lastName: process.env.BUS_ADMIN_LAST_NAME || 'Admin',
        identifier: busAdminEmail,
        passwordHash: hashPassword(busAdminPassword),
        role: 'company_admin',
        companyId: company._id,
        status: 'active',
        preferredRoute: '',
        notificationsEnabled: true
      }
      if (existingAdmin) await db.collection('users').updateOne({ _id: existingAdmin._id }, { $set: adminProfile })
      else await db.collection('users').insertOne({ ...adminProfile, createdAt: new Date() })
    } else console.warn('BUS_ADMIN_COMPANY does not match a company yet; Bus Admin credentials were not provisioned.')
  }
  return db
}

export function getDb() {
  if (!mongoGlobal.__busLinkMongoDb) {
    const client = new MongoClient(configuredMongoUri(), { serverSelectionTimeoutMS: 10000, maxPoolSize: 10 })
    mongoGlobal.__busLinkMongoClient = client
    mongoGlobal.__busLinkMongoDb = initializeDatabase(client).catch((error) => {
      mongoGlobal.__busLinkMongoDb = undefined
      throw error
    })
  }
  return mongoGlobal.__busLinkMongoDb
}
