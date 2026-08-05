import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireParticipantOrAdmin, requireAdmin, requirePanitia, getUser } from '../_shared/auth.ts'
import { sanitize } from '../_shared/validation.ts'

// ========== USER ROUTES ==========
export const groupRoutes = new Hono()

// GET /groups — list semua kelompok (untuk peserta lihat sendiri)
groupRoutes.get('/', requireParticipantOrAdmin, async (c) => {
  const { data, error } = await supabase
    .from('groups')
    .select('id, name, created_at')
    .order('name', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat kelompok' }, 500)

  return c.json((data || []).map(g => ({
    id: g.id,
    name: g.name,
    createdAt: g.created_at,
  })))
})

// GET /groups/panitia - list kelompok untuk panitia yang login
groupRoutes.get('/panitia', requirePanitia, async (c) => {
  const user = getUser(c)
  
  const { data, error } = await supabase
    .from('groups')
    .select('id, name, created_at')
    .eq('panitia_id', user.sub)
    .order('name', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat kelompok bimbingan' }, 500)

  // Hitung member per group
  const groupIds = (data || []).map(g => g.id)
  let memberCounts: Record<string, number> = {}
  if (groupIds.length > 0) {
    const { data: users } = await supabase
      .from('users')
      .select('group_id')
      .not('group_id', 'is', null)
      .eq('role', 'participant')
      .in('group_id', groupIds)

    for (const u of users || []) {
      if (u.group_id) memberCounts[u.group_id] = (memberCounts[u.group_id] || 0) + 1
    }
  }

  return c.json((data || []).map(g => ({
    id: g.id,
    name: g.name,
    memberCount: memberCounts[g.id] || 0,
    createdAt: g.created_at,
  })))
})

// GET /groups/panitia/:id/members - list anggota kelompok beserta statistik (untuk CT)
groupRoutes.get('/panitia/:id/members', requirePanitia, async (c) => {
  const user = getUser(c)
  const id = c.req.param('id')

  // Verify group belongs to this panitia
  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('id, name')
    .eq('id', id)
    .eq('panitia_id', user.sub)
    .single()

  if (groupError || !group) {
    return c.json({ message: 'Kelompok tidak ditemukan atau bukan bimbingan Anda' }, 404)
  }

  // Get members
  const { data: members, error: membersError } = await supabase
    .from('users')
    .select('id, nim, name, created_at')
    .eq('group_id', id)
    .eq('role', 'participant')
    .order('name', { ascending: true })

  if (membersError) return c.json({ message: 'Gagal memuat anggota' }, 500)

  // Get points and challenge counts per user
  const userIds = (members || []).map((u) => u.id)
  let statsMap: Record<string, { totalPoints: number; challengeCount: number }> = {}
  
  if (userIds.length > 0) {
    const { data: unlocks } = await supabase
      .from('unlocks')
      .select('user_id, challenge_id, challenges(points)')
      .in('user_id', userIds)

    for (const u of unlocks || []) {
      const pts = (u.challenges as { points: number })?.points || 0
      if (!statsMap[u.user_id]) statsMap[u.user_id] = { totalPoints: 0, challengeCount: 0 }
      statsMap[u.user_id].totalPoints += pts
      statsMap[u.user_id].challengeCount += 1
    }
  }

  return c.json({
    groupName: group.name,
    members: (members || []).map((u) => ({
      id: u.id,
      nim: u.nim,
      name: u.name,
      totalPoints: statsMap[u.id]?.totalPoints || 0,
      challengeCount: statsMap[u.id]?.challengeCount || 0,
      createdAt: u.created_at,
    }))
  })
})

// ========== ADMIN ROUTES ==========
export const groupAdminRoutes = new Hono()

// GET /admin/groups - list semua kelompok dengan member count dan mentor
groupAdminRoutes.get('/', requireAdmin, async (c) => {
  const { data: groups, error } = await supabase
    .from('groups')
    .select('id, name, created_at, panitia_id, panitia:users!groups_panitia_id_fkey(id, name, divisi)')
    .order('name', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat kelompok' }, 500)

  // Hitung member per group
  const groupIds = (groups || []).map(g => g.id)
  let memberCounts: Record<string, number> = {}
  if (groupIds.length > 0) {
    const { data: users } = await supabase
      .from('users')
      .select('group_id')
      .not('group_id', 'is', null)
      .eq('role', 'participant')
      .in('group_id', groupIds)

    for (const u of users || []) {
      if (u.group_id) memberCounts[u.group_id] = (memberCounts[u.group_id] || 0) + 1
    }
  }

  return c.json((groups || []).map(g => ({
    id: g.id,
    name: g.name,
    panitiaId: g.panitia_id,
    panitia: g.panitia,
    memberCount: memberCounts[g.id] || 0,
    createdAt: g.created_at,
  })))
})

// POST /admin/groups - buat kelompok baru
groupAdminRoutes.post('/', requireAdmin, async (c) => {
  const body = await c.req.json<{ name?: string, panitiaId?: string }>()
  const name = sanitize(body.name || '', 100)
  const panitiaId = body.panitiaId || null

  if (!name) return c.json({ message: 'Nama kelompok wajib diisi' }, 400)

  const { data, error } = await supabase
    .from('groups')
    .insert({ name, panitia_id: panitiaId })
    .select('id, name, panitia_id, created_at')
    .single()

  if (error) {
    if (error.code === '23505') {
      return c.json({ message: 'Nama kelompok sudah ada' }, 409)
    }
    return c.json({ message: 'Gagal membuat kelompok' }, 500)
  }

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'create_group', target: data.id,
  })

  return c.json({
    id: data.id,
    name: data.name,
    panitiaId: data.panitia_id,
    memberCount: 0,
    createdAt: data.created_at,
  }, 201)
})

// PATCH /admin/groups/:id - rename kelompok atau assign panitia
groupAdminRoutes.patch('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<{ name?: string, panitiaId?: string }>()
  const name = sanitize(body.name || '', 100)
  const panitiaId = body.panitiaId !== undefined ? body.panitiaId : undefined

  if (!name) return c.json({ message: 'Nama kelompok wajib diisi' }, 400)

  const updateData: any = { name }
  if (panitiaId !== undefined) {
    updateData.panitia_id = panitiaId || null
  }

  const { data, error } = await supabase
    .from('groups')
    .update(updateData)
    .eq('id', id)
    .select('id, name, panitia_id, created_at')
    .single()

  if (error) {
    if (error.code === '23505') {
      return c.json({ message: 'Nama kelompok sudah ada' }, 409)
    }
    return c.json({ message: 'Gagal update kelompok' }, 500)
  }

  await supabase.from('users').update({ group_name: data.name }).eq('group_id', id)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'update_group', target: id,
  })

  return c.json({ id: data.id, name: data.name, panitiaId: data.panitia_id, createdAt: data.created_at })
})

// DELETE /admin/groups/:id — hapus kelompok (users group_id → null)
groupAdminRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')

  // Unlink users dari group ini
  await supabase.from('users').update({ group_id: null, group_name: null }).eq('group_id', id)

  const { error } = await supabase.from('groups').delete().eq('id', id)

  if (error) return c.json({ message: 'Gagal menghapus kelompok' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'delete_group', target: id,
  })

  return c.json({ success: true })
})

// GET /admin/groups/:id/members — list anggota kelompok
groupAdminRoutes.get('/:id/members', requireAdmin, async (c) => {
  const id = c.req.param('id')

  const { data, error } = await supabase
    .from('users')
    .select('id, nim, name, group_name, created_at')
    .eq('group_id', id)
    .eq('role', 'participant')
    .order('name', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat anggota' }, 500)

  // Get points per user
  const userIds = (data || []).map(u => u.id)
  let pointsMap: Record<string, number> = {}
  if (userIds.length > 0) {
    const { data: unlocks } = await supabase
      .from('unlocks')
      .select('user_id, challenge_id, challenges(points)')
      .in('user_id', userIds)

    for (const u of unlocks || []) {
      const pts = (u.challenges as { points: number })?.points || 0
      pointsMap[u.user_id] = (pointsMap[u.user_id] || 0) + pts
    }
  }

  return c.json((data || []).map(u => ({
    id: u.id,
    nim: u.nim,
    name: u.name,
    groupName: u.group_name,
    totalPoints: pointsMap[u.id] || 0,
    createdAt: u.created_at,
  })))
})
