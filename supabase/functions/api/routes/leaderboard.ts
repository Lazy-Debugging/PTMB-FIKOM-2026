import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAuth } from '../_shared/auth.ts'

export const leaderboardRoutes = new Hono()

// GET /leaderboard — individual leaderboard
leaderboardRoutes.get('/', requireAuth, async (c) => {
  const { data, error } = await supabase
    .from('leaderboard')
    .select('id, name, nim, group_id, points, badges')

  if (error) {
    return c.json({ message: 'Gagal mengambil leaderboard' }, 500)
  }

  // Get group names
  const groupIds = [...new Set((data || []).map(r => r.group_id).filter(Boolean))]
  let groupNames: Record<string, string> = {}
  if (groupIds.length > 0) {
    const { data: groups } = await supabase
      .from('groups')
      .select('id, name')
      .in('id', groupIds)
    for (const g of groups || []) {
      groupNames[g.id] = g.name
    }
  }

  return c.json(
    (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      nim: row.nim,
      groupId: row.group_id,
      groupName: row.group_id ? groupNames[row.group_id] || null : null,
      points: Number(row.points),
      badges: row.badges || [],
    }))
  )
})

// GET /leaderboard/groups — group leaderboard (akumulasi per kelompok)
leaderboardRoutes.get('/groups', requireAuth, async (c) => {
  const { data, error } = await supabase
    .from('leaderboard_groups')
    .select('id, name, points, member_count')

  if (error) {
    return c.json({ message: 'Gagal mengambil leaderboard kelompok' }, 500)
  }

  return c.json(
    (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      points: Number(row.points),
      memberCount: Number(row.member_count),
    }))
  )
})

// GET /leaderboard/groups/:id — detail kelompok + anggota dengan poin
leaderboardRoutes.get('/groups/:id', requireAuth, async (c) => {
  const id = c.req.param('id')

  // Get group info
  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('id, name')
    .eq('id', id)
    .single()

  if (groupError || !group) {
    return c.json({ message: 'Kelompok tidak ditemukan' }, 404)
  }

  // Get group total points from view
  const { data: groupData } = await supabase
    .from('leaderboard_groups')
    .select('points, member_count')
    .eq('id', id)
    .single()

  // Get members with individual points
  const { data: members, error: membersError } = await supabase
    .from('leaderboard')
    .select('id, name, nim, points, badges')
    .eq('group_id', id)
    .order('points', { ascending: false })

  if (membersError) {
    return c.json({ message: 'Gagal mengambil anggota' }, 500)
  }

  return c.json({
    id: group.id,
    name: group.name,
    points: Number(groupData?.points || 0),
    memberCount: Number(groupData?.member_count || 0),
    members: (members || []).map(m => ({
      id: m.id,
      name: m.name,
      nim: m.nim,
      points: Number(m.points),
      badges: m.badges || [],
    })),
  })
})
