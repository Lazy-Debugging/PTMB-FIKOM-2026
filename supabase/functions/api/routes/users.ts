import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAdmin, getUser } from '../_shared/auth.ts'
import { generateAccessCode, sanitize } from '../_shared/validation.ts'
import { sendWelcomeEmail } from '../_shared/email.ts'

export const userRoutes = new Hono()

// GET /admin/users?search=&page=&perPage=
userRoutes.get('/', requireAdmin, async (c) => {
  const search = c.req.query('search')?.trim() || ''
  const page = Math.max(1, parseInt(c.req.query('page') || '1'))
  const perPage = Math.min(100, Math.max(1, parseInt(c.req.query('perPage') || '20')))
  const offset = (page - 1) * perPage

  let query = supabase
    .from('users')
    .select('id, nim, name, group_name, group_id, created_at', { count: 'exact' })
    .eq('role', 'participant')
    .order('created_at', { ascending: false })
    .range(offset, offset + perPage - 1)

  if (search) {
    query = query.or(`nim.ilike.%${search}%,name.ilike.%${search}%,group_name.ilike.%${search}%`)
  }

  const { data, count, error } = await query

  if (error) {
    return c.json({ message: 'Gagal mengambil data peserta' }, 500)
  }

  // Get totalPoints per user
  const userIds = (data || []).map((u) => u.id)
  let pointsMap: Record<string, number> = {}
  if (userIds.length > 0) {
    const { data: unlocks } = await supabase
      .from('unlocks')
      .select('user_id, challenge_id, challenges(points)')
      .in('user_id', userIds)

    if (unlocks) {
      for (const u of unlocks) {
        const pts = (u.challenges as { points: number })?.points || 0
        pointsMap[u.user_id] = (pointsMap[u.user_id] || 0) + pts
      }
    }
  }

  const items = (data || []).map((u) => ({
    id: u.id,
    nim: u.nim,
    name: u.name,
    groupId: u.group_id,
    groupName: u.group_name,
    totalPoints: pointsMap[u.id] || 0,
    createdAt: u.created_at,
  }))

  return c.json({
    items,
    total: count || 0,
    page,
    perPage,
    totalPages: Math.ceil((count || 0) / perPage),
  })
})

// POST /admin/users — tambah 1 peserta
userRoutes.post('/', requireAdmin, async (c) => {
  const body = await c.req.json<{ nim?: string; name?: string; groupName?: string; groupId?: string; accessCode?: string }>()
  const nim = body.nim?.trim()
  const name = body.name?.trim()
  const groupName = body.groupName?.trim()
  const groupId = body.groupId?.trim() || null
  let accessCode = body.accessCode?.trim()

  if (!nim || !name) {
    return c.json({ message: 'NIM dan nama wajib diisi' }, 400)
  }

  // Cek duplikat NIM
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('nim', nim)
    .single()

  if (existing) {
    return c.json({ message: 'NIM sudah terdaftar' }, 409)
  }

  if (!accessCode) {
    accessCode = generateAccessCode(6)
  }

  // Hash kode akses via SQL function
  const { data: hashData, error: hashError } = await supabase.rpc('hash_access_code', {
    p_code: accessCode,
  })

  if (hashError || !hashData) {
    return c.json({ message: 'Gagal generate kode akses' }, 500)
  }

  const email = `${nim}@student.unika.ac.id`

  const { data: user, error } = await supabase
    .from('users')
    .insert({
      nim,
      name,
      email,
      group_name: groupName || null,
      group_id: groupId,
      access_code_hash: hashData,
      role: 'participant',
    })
    .select('id, nim, name, group_name, group_id')
    .single()

  if (error) {
    return c.json({ message: 'Gagal menambah peserta' }, 500)
  }

  // Log admin action
  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'create_user',
    target: nim,
  })

  // Send welcome email asynchronously
  sendWelcomeEmail(email, name, nim, accessCode).catch(e => console.error("Email error:", e))

  return c.json({
    user: {
      id: user.id,
      nim: user.nim,
      name: user.name,
      groupId: user.group_id,
      groupName: user.group_name,
    },
    accessCode,
  }, 201)
})

// POST /admin/users/import — bulk CSV upsert
userRoutes.post('/import', requireAdmin, async (c) => {
  const body = await c.req.json<{ rows?: { nim: string; name: string; groupName: string; groupId?: string }[] }>()
  const rows = body.rows

  if (!Array.isArray(rows) || rows.length === 0) {
    return c.json({ message: 'Data import kosong' }, 400)
  }

  if (rows.length > 500) {
    return c.json({ message: 'Maksimal 500 baris per import' }, 400)
  }

  const created: { nim: string; name: string; groupName: string; accessCode: string }[] = []
  const skipped: { nim: string; reason: string }[] = []

  for (const row of rows) {
    const nim = row.nim?.trim()
    const name = row.name?.trim()
    const groupName = row.groupName?.trim()
    const groupId = row.groupId?.trim() || null

    if (!nim || !name) {
      skipped.push({ nim: nim || '(kosong)', reason: 'NIM atau nama kosong' })
      continue
    }

    // Cek existing
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('nim', nim)
      .single()

    if (existing) {
      // Upsert: update name/group, regenerate kode? Tidak — skip jika sudah ada
      skipped.push({ nim, reason: 'NIM sudah terdaftar (upsert: update data)' })
      // TODO: update name/group_name jika berubah
      continue
    }

    const accessCode = row.accessCode?.trim() || generateAccessCode(6)
    const { data: hashData } = await supabase.rpc('hash_access_code', { p_code: accessCode })

    if (!hashData) {
      skipped.push({ nim, reason: 'Gagal hash kode' })
      continue
    }

    const email = `${nim}@student.unika.ac.id`

    const { error } = await supabase
      .from('users')
      .insert({
        nim,
        name,
        email,
        group_name: groupName || null,
        group_id: groupId,
        access_code_hash: hashData,
        role: 'participant',
      })

    if (error) {
      skipped.push({ nim, reason: error.message })
    } else {
      created.push({ nim, name, groupName: groupName || '', accessCode })
      sendWelcomeEmail(email, name, nim, accessCode).catch(e => console.error("Email error:", e))
    }
  }

  // Log admin action
  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'import_users',
    target: `${created.length} created, ${skipped.length} skipped`,
  })

  return c.json({ created, skipped })
})

// POST /admin/users/:id/reset-code
userRoutes.post('/:id/reset-code', requireAdmin, async (c) => {
  const userId = c.req.param('id')
  const accessCode = generateAccessCode(6)

  const { data: hashData, error: hashError } = await supabase.rpc('hash_access_code', {
    p_code: accessCode,
  })

  if (hashError || !hashData) {
    return c.json({ message: 'Gagal generate kode akses' }, 500)
  }

  const { error } = await supabase
    .from('users')
    .update({ access_code_hash: hashData })
    .eq('id', userId)
    .eq('role', 'participant')

  if (error) {
    return c.json({ message: 'Gagal reset kode akses' }, 500)
  }

  // Fetch user to send email
  const { data: user } = await supabase.from('users').select('name, nim, email').eq('id', userId).single()
  if (user) {
    sendWelcomeEmail(user.email, user.name, user.nim, accessCode).catch(e => console.error("Email error:", e))
  }

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'reset_code',
    target: userId,
  })

  return c.json({ accessCode })
})

// DELETE /admin/users/:id
userRoutes.delete('/:id', requireAdmin, async (c) => {
  const userId = c.req.param('id')

  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', userId)
    .eq('role', 'participant')

  if (error) {
    return c.json({ message: 'Gagal menghapus peserta' }, 500)
  }

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'delete_user',
    target: userId,
  })

  return c.json({ success: true })
})

// NOTE: GET /admin/stats dipasang standalone di index.ts (bukan di sini)
// untuk menghindari konflik routing /admin/users/stats vs /admin/users/:id
