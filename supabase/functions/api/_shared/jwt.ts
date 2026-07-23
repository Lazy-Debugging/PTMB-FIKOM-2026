import { sign, verify } from 'hono/jwt'

const JWT_SECRET = Deno.env.get('SUPABASE_JWT_SECRET') || Deno.env.get('JWT_SECRET') || 'dev-secret-change-me'

export interface JwtPayload {
  sub: string
  role: 'participant' | 'panitia' | 'admin'
  nim?: string
  name: string
  exp: number
  iat: number
}

/** Buat JWT token. Expiry default 48 jam. */
export async function createToken(payload: {
  id: string
  role: 'participant' | 'panitia' | 'admin'
  nim?: string
  name: string
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const token = await sign(
    {
      sub: payload.id,
      role: payload.role,
      nim: payload.nim,
      name: payload.name,
      iat: now,
      exp: now + 48 * 60 * 60,
    } as JwtPayload,
    JWT_SECRET,
    'HS256',
  )
  return token
}

/** Verifikasi JWT dari header. Return payload atau null. */
export async function verifyToken(header: string | undefined): Promise<JwtPayload | null> {
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice(7)
  try {
    const payload = (await verify(token, JWT_SECRET, 'HS256')) as JwtPayload
    return payload
  } catch {
    return null
  }
}
