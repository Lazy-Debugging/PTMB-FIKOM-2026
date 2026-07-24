import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { createToken } from '../_shared/jwt.ts'
import { requireAuth, getUser } from '../_shared/auth.ts'

export const authRoutes = new Hono()

// POST /auth/login — peserta
authRoutes.post('/login', async (c) => {
  const body = await c.req.json<{ nim?: string; accessCode?: string }>()
  const nim = body.nim?.trim()
  const accessCode = body.accessCode?.trim()

  if (!nim || !accessCode) {
    return c.json({ message: 'NIM dan kode akses wajib diisi' }, 400)
  }

  // Rate limit: 5 gagal/menit per NIM (sederhana — cek error_logs atau skip untuk MVP)
  // TODO: implement rate limit dengan Redis atau tabel rate_limits

  const { data, error } = await supabase.rpc('verify_user', {
    p_nim: nim,
    p_access_code: accessCode,
  })

  if (error || !data || data.length === 0) {
    return c.json({ message: 'NIM atau kode akses salah' }, 401)
  }

  const user = data[0]
  const token = await createToken({
    id: user.id,
    role: user.role as 'participant' | 'panitia',
    nim: user.nim,
    name: user.name,
  })

  return c.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      nim: user.nim,
      role: user.role,
      divisi: user.divisi,
      groupName: user.group_name,
      coTrainerName: user.co_trainer_name,
      totalPoints: Number(user.total_points),
      badges: user.badges || [],
    },
  })
})

// POST /auth/admin/login
authRoutes.post('/admin/login', async (c) => {
  const body = await c.req.json<{ pin?: string }>()
  const pin = body.pin?.trim()

  if (!pin) {
    return c.json({ message: 'PIN admin wajib diisi' }, 400)
  }

  const { data, error } = await supabase.rpc('verify_admin', {
    p_passphrase: pin,
  })

  if (error || !data || data.length === 0) {
    return c.json({ message: 'PIN admin salah' }, 401)
  }

  const admin = data[0]
  const token = await createToken({
    id: admin.id,
    role: 'admin',
    name: admin.name,
  })

  return c.json({
    token,
    user: {
      id: admin.id,
      name: admin.name,
      role: 'admin',
    },
  })
})

// GET /auth/me
authRoutes.get('/me', requireAuth, async (c) => {
  const payload = getUser(c)

  const { data, error } = await supabase.rpc('get_user_by_id', {
    p_user_id: payload.sub,
  })

  if (error || !data || data.length === 0) {
    return c.json({ message: 'User tidak ditemukan' }, 404)
  }

  const user = data[0]
  return c.json({
    user: {
      id: user.id,
      name: user.name,
      nim: user.nim,
      role: user.role,
      divisi: user.divisi,
      groupName: user.group_name,
      coTrainerName: user.co_trainer_name,
      totalPoints: Number(user.total_points),
      badges: user.badges || [],
    },
  })
})

// POST /auth/logout — stateless JWT, client hapus token
authRoutes.post('/logout', (c) => {
  return c.json({ success: true })
})
