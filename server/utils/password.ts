import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64

export function hashPassword(password: string) {
  const salt = randomBytes(16)
  const derivedKey = scryptSync(password, salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 })
  return `${salt.toString('hex')}:${derivedKey.toString('hex')}`
}

export function verifyPassword(password: string, storedHash: string) {
  const [saltHex, keyHex] = storedHash.split(':')
  if (!saltHex || !keyHex || !/^[a-f\d]+$/i.test(saltHex) || !/^[a-f\d]+$/i.test(keyHex)) return false
  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(keyHex, 'hex')
  const actual = scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 })
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
