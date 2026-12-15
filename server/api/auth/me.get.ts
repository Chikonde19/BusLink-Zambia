import { createError, defineEventHandler } from 'h3'
import { getCurrentUser, publicUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Please log in to continue.' })
  return { user: publicUser(user) }
})
