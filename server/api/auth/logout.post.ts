import { defineEventHandler } from 'h3'
import { removeAuthSession } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await removeAuthSession(event)
  return { ok: true }
})
