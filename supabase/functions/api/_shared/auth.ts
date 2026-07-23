import type { Context } from 'hono'
import { verifyToken, type JwtPayload } from './jwt.ts'

/** Middleware: require valid JWT. Set c.set('user', payload). */
export async function requireAuth(c: Context, next: () => Promise<void>) {
  const payload = await verifyToken(c.req.header('Authorization'))
  if (!payload) {
    return c.json({ message: 'Token tidak valid atau kedaluwarsa' }, 401)
  }
  c.set('user', payload)
  await next()
}

/** Middleware: require participant or admin role. */
export async function requireParticipantOrAdmin(c: Context, next: () => Promise<void>) {
  const payload = await verifyToken(c.req.header('Authorization'))
  if (!payload) {
    return c.json({ message: 'Token tidak valid atau kedaluwarsa' }, 401)
  }
  if (payload.role === 'panitia') {
    return c.json({ message: 'Akses hanya untuk peserta atau admin' }, 403)
  }
  c.set('user', payload)
  await next()
}

/** Middleware: require admin role. */
export async function requireAdmin(c: Context, next: () => Promise<void>) {
  const payload = await verifyToken(c.req.header('Authorization'))
  if (!payload) {
    return c.json({ message: 'Token tidak valid atau kedaluwarsa' }, 401)
  }
  if (payload.role !== 'admin') {
    return c.json({ message: 'Akses ditolak — admin only' }, 403)
  }
  c.set('user', payload)
  await next()
}

/** Helper: get current user from context. */
export function getUser(c: Context): JwtPayload {
  return c.get('user') as JwtPayload
}

/** Middleware: require panitia role. */
export async function requirePanitia(c: Context, next: () => Promise<void>) {
  const payload = await verifyToken(c.req.header('Authorization'))
  if (!payload) {
    return c.json({ message: 'Token tidak valid atau kedaluwarsa' }, 401)
  }
  if (payload.role !== 'panitia' && payload.role !== 'admin') {
    return c.json({ message: 'Akses ditolak — panitia only' }, 403)
  }
  c.set('user', payload)
  await next()
}
