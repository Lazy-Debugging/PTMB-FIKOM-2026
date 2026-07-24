import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAuth, requireAdmin, requireParticipantOrAdmin, getUser } from '../_shared/auth.ts'
import { validatePoints, generateManualCode, sanitize, hmacSign, getTimeSlot } from '../_shared/validation.ts'

// ========== USER ROUTES ==========
export const panitiaRoutes = new Hono()

async function isChallengeAssigned(userId: string, challengeId: string) {
  const { data } = await supabase
    .from('panitia_challenge_assignments')
    .select('challenge_id')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .limit(1)
  return Boolean(data?.length)
}

async function getPanitiaByChallengeIds(challengeIds: string[]) {
  const map: Record<string, { id: string; name: string; nim: string; divisi: string }[]> = {}
  if (!challengeIds.length) return map

  const { data, error } = await supabase
    .from('panitia_challenge_assignments')
    .select('challenge_id, user_id, users(id, name, nim, divisi)')
    .in('challenge_id', challengeIds)

  if (error) return null

  for (const assignment of data || []) {
    const user = Array.isArray(assignment.users) ? assignment.users[0] : assignment.users
    if (user) {
      if (!map[assignment.challenge_id]) map[assignment.challenge_id] = []
      map[assignment.challenge_id].push({
        id: user.id,
        name: user.name,
        nim: user.nim,
        divisi: user.divisi,
      })
    }
  }

  return map
}

// GET /panitia — list challenges untuk peserta (TANPA qrSecret/manualCode, dengan scanned)
panitiaRoutes.get('/', requireAuth, async (c) => {
  const user = getUser(c)
  let query = supabase
    .from('challenges')
    .select('id, name, location, status, points, icon, color, session_day')
    .order('session_day', { ascending: true })
    .order('created_at', { ascending: true })

  if (user.role === 'panitia') {
    const { data: assignments, error: assignmentError } = await supabase
      .from('panitia_challenge_assignments')
      .select('challenge_id')
      .eq('user_id', user.sub)

    if (assignmentError) return c.json({ message: 'Gagal memuat assignment panitia' }, 500)
    const assignedIds = (assignments || []).map((assignment) => assignment.challenge_id)
    if (!assignedIds.length) return c.json([])
    query = query.in('id', assignedIds)
  }

  const { data: challenges, error } = await query
  if (error) return c.json({ message: 'Gagal memuat data panitia' }, 500)

  // Ambil unlocks user ini
  const { data: unlocks } = await supabase
    .from('unlocks')
    .select('challenge_id')
    .eq('user_id', user.sub)
    
  // Ambil reveals user ini
  const { data: reveals } = await supabase
    .from('revealed_challenges')
    .select('challenge_id')
    .eq('user_id', user.sub)

  const scannedIds = new Set((unlocks || []).map(u => u.challenge_id))
  const revealedIds = new Set((reveals || []).map(r => r.challenge_id))
  
  const panitiaMap = user.role === 'admin' || user.role === 'participant'
    ? await getPanitiaByChallengeIds((challenges || []).map((challenge) => challenge.id))
    : null

  if ((user.role === 'admin' || user.role === 'participant') && panitiaMap === null) {
    return c.json({ message: 'Gagal memuat assignment panitia' }, 500)
  }

  return c.json((challenges || []).map(ch => {
    const isRevealed = revealedIds.has(ch.id) || user.role === 'admin' || user.role === 'panitia'
    return {
      id: ch.id,
      name: isRevealed ? ch.name : 'Tantangan Rahasia',
      location: isRevealed ? ch.location : null,
      points: isRevealed ? ch.points : null,
      sessionDay: ch.session_day,
      status: ch.status,
      icon: isRevealed ? ch.icon : 'HelpCircle',
      color: isRevealed ? ch.color : '#888888',
      panitia: panitiaMap ? (panitiaMap[ch.id] || []) : [],
      isUnlocked: scannedIds.has(ch.id),
      isRevealed: isRevealed,
    }
  }))
})

panitiaRoutes.get('/:id/qr', requireAuth, async (c) => {
  const user = getUser(c)
  const id = c.req.param('id')

  if (user.role !== 'panitia' && user.role !== 'admin') {
    return c.json({ message: 'Akses QR hanya untuk panitia atau admin' }, 403)
  }
  if (user.role === 'panitia' && !(await isChallengeAssigned(user.sub, id))) {
    return c.json({ message: 'Challenge tidak ditugaskan ke akun ini' }, 403)
  }

  const { data: challenge, error } = await supabase
    .from('challenges')
    .select('id, qr_secret, status, manual_code, reveal_code')
    .eq('id', id)
    .single()

  if (error || !challenge) return c.json({ message: 'Challenge tidak ditemukan' }, 404)

  const slot = getTimeSlot()
  const sig = await hmacSign(challenge.qr_secret, `${id}:${slot}`)
  return c.json({
    payload: `PTMB2026:${id}:${slot}:${sig}`,
    manualCode: challenge.manual_code,
    revealCode: challenge.reveal_code,
    expiresInSec: 60,
    status: challenge.status,
  })
})

// POST /panitia/scan — validasi QR token
panitiaRoutes.post('/scan', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const body = await c.req.json<{ qrToken?: string }>()
  const token = body.qrToken?.trim()

  if (!token) return c.json({ message: 'QR tidak valid' }, 400)

  // Parse: PTMB2026:{id}:{slot}:{sig}
  const parts = token.split(':')
  if (parts.length !== 4 || parts[0] !== 'PTMB2026') {
    return c.json({ message: 'QR tidak valid' }, 400)
  }

  const challengeId = parts[1]
  const slot = parseInt(parts[2], 10)
  const sig = parts[3]

  // Ambil challenge + qr_secret
  const { data: challenge, error } = await supabase
    .from('challenges')
    .select('id, name, points, status, qr_secret')
    .eq('id', challengeId)
    .single()

  if (error || !challenge) return c.json({ message: 'QR tidak valid' }, 400)

  // Validasi signature — accept current slot dan slot-1
  const currentSlot = getTimeSlot()
  const expectedSig = await hmacSign(challenge.qr_secret, `${challengeId}:${slot}`)

  if (slot !== currentSlot && slot !== currentSlot - 1) {
    return c.json({ message: 'QR kedaluwarsa' }, 410)
  }

  // Cek expiry slot (toleransi: current slot dan slot-1)
  if (sig !== expectedSig) {
    return c.json({ message: 'QR tidak valid' }, 400)
  }

  // Cek challenge status
  if (challenge.status !== 'open') {
    return c.json({ message: 'Challenge sedang ditutup' }, 423)
  }

  // Cek apakah challenge sudah di-reveal oleh user
  const { data: revealed } = await supabase
    .from('revealed_challenges')
    .select('id')
    .eq('user_id', user.sub)
    .eq('challenge_id', challengeId)
    .single()

  if (!revealed) {
    return c.json({ message: 'Kamu harus mengetahui rahasia challenge ini terlebih dahulu!' }, 403)
  }

  // Cek apakah sudah unlock
  const { data: existing } = await supabase
    .from('unlocks')
    .select('id')
    .eq('user_id', user.sub)
    .eq('challenge_id', challengeId)
    .single()

  if (existing) {
    return c.json({ message: 'Kamu sudah scan panitia ini' }, 409)
  }

  // Insert unlock
  const { error: insertError } = await supabase
    .from('unlocks')
    .insert({ user_id: user.sub, challenge_id: challengeId })

  if (insertError) {
    if (insertError.code === '23505') {
      return c.json({ message: 'Kamu sudah scan panitia ini' }, 409)
    }
    return c.json({ message: 'Gagal menyimpan unlock' }, 500)
  }

  // Hitung total points
  const { data: totalData } = await supabase.rpc('get_user_by_id', { p_user_id: user.sub })
  const totalPoints = totalData?.[0]?.total_points || 0

  // Evaluasi badge
  const { data: newBadges } = await supabase.rpc('evaluate_badges', {
    p_user_id: user.sub,
    p_challenge_id: challengeId,
  })

  return c.json({
    success: true,
    panitia: { id: challenge.id, name: challenge.name, points: challenge.points },
    totalPoints,
    newBadges: newBadges || [],
  })
})

// POST /panitia/reveal — buka rahasia challenge
panitiaRoutes.post('/reveal', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const body = await c.req.json<{ challengeId?: string, revealCode?: string }>()
  const challengeId = body.challengeId?.trim()
  const revealCode = body.revealCode?.trim().toUpperCase()

  if (!challengeId || !revealCode) {
    return c.json({ message: 'Challenge ID dan kode rahasia wajib diisi' }, 400)
  }

  // Rate limit: 5 attempt per menit per user
  const oneMinAgo = new Date(Date.now() - 60000).toISOString()
  const { count: attemptCount } = await supabase
    .from('admin_logs')
    .select('id', { count: 'exact', head: true })
    .eq('action', 'reveal_attempt')
    .eq('admin_id', user.sub)
    .gte('created_at', oneMinAgo)

  if (attemptCount && attemptCount >= 10) {
    return c.json({ message: 'Terlalu banyak percobaan, coba lagi dalam 1 menit' }, 429)
  }

  // Log attempt
  await supabase.from('admin_logs').insert({
    admin_id: user.sub,
    action: 'reveal_attempt',
    target: challengeId,
  })

  // Ambil challenge
  const { data: challenge, error } = await supabase
    .from('challenges')
    .select('id, name, location, points, status, icon, color, reveal_code')
    .eq('id', challengeId)
    .single()

  if (error || !challenge) return c.json({ message: 'Challenge tidak ditemukan' }, 400)

  // Validasi kode
  if (revealCode !== challenge.reveal_code?.toUpperCase()) {
    return c.json({ message: 'Kode rahasia salah' }, 400)
  }

  // Cek existing
  const { data: existing } = await supabase
    .from('revealed_challenges')
    .select('id')
    .eq('user_id', user.sub)
    .eq('challenge_id', challengeId)
    .single()

  if (!existing) {
    // Insert
    const { error: insertError } = await supabase
      .from('revealed_challenges')
      .insert({ user_id: user.sub, challenge_id: challengeId })

    if (insertError && insertError.code !== '23505') {
      return c.json({ message: 'Gagal membuka rahasia' }, 500)
    }
  }

  return c.json({
    success: true,
    panitia: {
      id: challenge.id,
      name: challenge.name,
      location: challenge.location,
      points: challenge.points,
      status: challenge.status,
      icon: challenge.icon,
      color: challenge.color,
      isRevealed: true
    }
  })
})

// POST /panitia/unlock-manual — kode manual
panitiaRoutes.post('/unlock-manual', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const body = await c.req.json<{ challengeId?: string, manualCode?: string }>()
  const challengeId = body.challengeId?.trim()
  const manualCode = body.manualCode?.trim().toUpperCase()

  if (!challengeId || !manualCode) {
    return c.json({ message: 'Challenge ID dan kode manual wajib diisi' }, 400)
  }

  // Rate limit: 5 attempt per menit per user
  const oneMinAgo = new Date(Date.now() - 60000).toISOString()
  const { count: attemptCount } = await supabase
    .from('admin_logs')
    .select('id', { count: 'exact', head: true })
    .eq('action', 'unlock_manual_attempt')
    .eq('admin_id', user.sub)
    .gte('created_at', oneMinAgo)

  if (attemptCount && attemptCount >= 5) {
    return c.json({ message: 'Terlalu banyak percobaan, coba lagi dalam 1 menit' }, 429)
  }

  // Log attempt
  await supabase.from('admin_logs').insert({
    admin_id: user.sub,
    action: 'unlock_manual_attempt',
    target: challengeId,
  })

  // Ambil challenge
  const { data: challenge, error } = await supabase
    .from('challenges')
    .select('id, name, points, status, manual_code')
    .eq('id', challengeId)
    .single()

  if (error || !challenge) return c.json({ message: 'Challenge tidak ditemukan' }, 400)

  // Validasi kode manual
  if (manualCode !== challenge.manual_code?.toUpperCase()) {
    return c.json({ message: 'Kode manual salah' }, 400)
  }

  // Cek status
  if (challenge.status !== 'open') {
    return c.json({ message: 'Challenge sedang ditutup' }, 423)
  }

  // Cek apakah challenge sudah di-reveal oleh user
  const { data: revealed } = await supabase
    .from('revealed_challenges')
    .select('id')
    .eq('user_id', user.sub)
    .eq('challenge_id', challengeId)
    .single()

  if (!revealed) {
    return c.json({ message: 'Kamu harus mengetahui rahasia challenge ini terlebih dahulu!' }, 403)
  }

  // Cek existing unlock
  const { data: existing } = await supabase
    .from('unlocks')
    .select('id')
    .eq('user_id', user.sub)
    .eq('challenge_id', challengeId)
    .single()

  if (existing) {
    return c.json({ message: 'Kamu sudah scan panitia ini' }, 409)
  }

  // Insert unlock
  const { error: insertError } = await supabase
    .from('unlocks')
    .insert({ user_id: user.sub, challenge_id: challengeId })

  if (insertError) {
    if (insertError.code === '23505') {
      return c.json({ message: 'Kamu sudah scan panitia ini' }, 409)
    }
    return c.json({ message: 'Gagal menyimpan unlock' }, 500)
  }

  const { data: totalData } = await supabase.rpc('get_user_by_id', { p_user_id: user.sub })
  const totalPoints = totalData?.[0]?.total_points || 0

  // Evaluasi badge
  const { data: newBadges } = await supabase.rpc('evaluate_badges', {
    p_user_id: user.sub,
    p_challenge_id: challengeId,
  })

  return c.json({
    success: true,
    panitia: { id: challenge.id, name: challenge.name, points: challenge.points },
    totalPoints,
    newBadges: newBadges || [],
  })
})

// ========== ADMIN ROUTES ==========
export const panitiaAdminRoutes = new Hono()

// GET /admin/panitia — list semua challenge dengan manualCode (TANPA qrSecret)
panitiaAdminRoutes.get('/', requireAdmin, async (c) => {
  const { data, error } = await supabase
    .from('challenges')
    .select('id, name, location, points, session_day, status, icon, color, manual_code, reveal_code, created_at')
    .order('session_day', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat data' }, 500)

  const panitiaMap = await getPanitiaByChallengeIds((data || []).map((challenge) => challenge.id))
  if (panitiaMap === null) return c.json({ message: 'Gagal memuat assignment panitia' }, 500)

  return c.json((data || []).map(ch => ({
    id: ch.id,
    name: ch.name,
    location: ch.location,
    points: ch.points,
    sessionDay: ch.session_day,
    status: ch.status,
    icon: ch.icon,
    color: ch.color,
    manualCode: ch.manual_code,
    revealCode: ch.reveal_code,
    panitia: panitiaMap[ch.id] || [],
    createdAt: ch.created_at,
  })))
})

// POST /admin/panitia — create challenge
panitiaAdminRoutes.post('/', requireAdmin, async (c) => {
  const body = await c.req.json<{
    name?: string, location?: string, points?: number,
    icon?: string, color?: string, sessionDay?: number, panitiaIds?: string[]
  }>()

  const name = sanitize(body.name || '', 100)
  const location = sanitize(body.location || '', 100) || null
  const panitiaIds = [...new Set((body.panitiaIds || []).map((id) => id.trim()).filter(Boolean))]

  if (!name) return c.json({ message: 'Nama challenge wajib diisi' }, 400)

  if (panitiaIds.length) {
    const { data: panitiaUsers, error: panitiaError } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'panitia')
      .in('id', panitiaIds)

    if (panitiaError || (panitiaUsers || []).length !== panitiaIds.length) {
      return c.json({ message: 'Akun panitia tidak valid' }, 400)
    }
  }

  const points = body.points
  const pointsError = validatePoints(points)
  if (pointsError) return c.json({ message: pointsError }, 422)

  const qrSecret = crypto.randomUUID() + crypto.randomUUID()
  const manualCode = generateManualCode()
  const revealCode = generateManualCode()

  const { data, error } = await supabase
    .from('challenges')
    .insert({
      name, location, points,
      session_day: body.sessionDay || 1,
      status: 'closed',
      icon: body.icon || 'Flag',
      color: body.color || 'blue',
      qr_secret: qrSecret,
      manual_code: manualCode,
      reveal_code: revealCode,
    })
    .select('id, name, location, points, session_day, status, icon, color, manual_code, reveal_code, created_at')
    .single()

  if (error) return c.json({ message: 'Gagal membuat challenge' }, 500)

  if (panitiaIds.length) {
    const { error: assignmentError } = await supabase
      .from('panitia_challenge_assignments')
      .insert(panitiaIds.map((userId) => ({ user_id: userId, challenge_id: data.id })))

    if (assignmentError) {
      await supabase.from('challenges').delete().eq('id', data.id)
      return c.json({ message: 'Gagal mengaitkan panitia ke challenge' }, 500)
    }
  }

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'create_challenge', target: data.id,
  })

  return c.json({
    id: data.id, name: data.name, location: data.location,
    points: data.points, sessionDay: data.session_day, status: data.status,
    icon: data.icon, color: data.color, manualCode: data.manual_code, revealCode: data.reveal_code,
    panitiaIds,
    createdAt: data.created_at,
  }, 201)
})

// PATCH /admin/panitia/:id — update challenge
panitiaAdminRoutes.patch('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<Record<string, any>>()

  const update: Record<string, any> = {}
  if (body.name !== undefined) update.name = sanitize(body.name, 100)
  if (body.location !== undefined) update.location = sanitize(body.location, 100)
  if (body.icon !== undefined) update.icon = sanitize(body.icon, 50)
  if (body.color !== undefined) update.color = sanitize(body.color, 50)
  if (body.sessionDay !== undefined) update.session_day = body.sessionDay

  if (body.points !== undefined) {
    const pointsError = validatePoints(body.points)
    if (pointsError) return c.json({ message: pointsError }, 422)
    update.points = body.points
  }

  let panitiaIds: string[] | undefined = undefined;
  if (body.panitiaIds !== undefined) {
    panitiaIds = [...new Set((body.panitiaIds || []).map((pid: string) => pid.trim()).filter(Boolean))]
    if (panitiaIds.length) {
      const { data: panitiaUsers, error: panitiaError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'panitia')
        .in('id', panitiaIds)

      if (panitiaError || (panitiaUsers || []).length !== panitiaIds.length) {
        return c.json({ message: 'Akun panitia tidak valid' }, 400)
      }
    }
  }

  if (Object.keys(update).length === 0 && panitiaIds === undefined) {
    return c.json({ message: 'Tidak ada field yang diupdate' }, 400)
  }

  if (Object.keys(update).length > 0) {
    const { error: updateError } = await supabase
      .from('challenges')
      .update(update)
      .eq('id', id)
      
    if (updateError) return c.json({ message: 'Challenge tidak ditemukan atau gagal update' }, 404)
  }

  if (panitiaIds !== undefined) {
    await supabase.from('panitia_challenge_assignments').delete().eq('challenge_id', id)
    
    if (panitiaIds.length > 0) {
      const { error: assignmentError } = await supabase
        .from('panitia_challenge_assignments')
        .insert(panitiaIds.map((userId) => ({ user_id: userId, challenge_id: id })))
        
      if (assignmentError) return c.json({ message: 'Gagal mengaitkan panitia ke challenge' }, 500)
    }
  }

  const { data, error } = await supabase
    .from('challenges')
    .select('id, name, location, points, session_day, status, icon, color, manual_code, reveal_code, created_at')
    .eq('id', id)
    .single()

  if (error || !data) return c.json({ message: 'Challenge tidak ditemukan atau gagal update' }, 404)

  return c.json({
    id: data.id, name: data.name, location: data.location,
    points: data.points, sessionDay: data.session_day, status: data.status,
    icon: data.icon, color: data.color, manualCode: data.manual_code, revealCode: data.reveal_code,
    panitiaIds: panitiaIds,
    createdAt: data.created_at,
  })
})

// PUT /admin/panitia/:id/toggle — open/close challenge
panitiaAdminRoutes.put('/:id/toggle', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<{ status?: string }>()
  const status = body.status

  if (status !== 'open' && status !== 'closed') {
    return c.json({ message: 'Status harus "open" atau "closed"' }, 400)
  }

  const { error } = await supabase
    .from('challenges')
    .update({ status })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal mengubah status' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'toggle_challenge', target: id,
  })

  return c.json({ success: true })
})

// DELETE /admin/panitia/:id
panitiaAdminRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')

  const { error } = await supabase.from('challenges').delete().eq('id', id)

  if (error) return c.json({ message: 'Gagal menghapus challenge' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'delete_challenge', target: id,
  })

  return c.json({ success: true })
})

// GET /admin/panitia/:id/qr — generate QR payload (rotasi 60 detik)
panitiaAdminRoutes.get('/:id/qr', requireAdmin, async (c) => {
  const id = c.req.param('id')

  const { data: challenge, error } = await supabase
    .from('challenges')
    .select('id, qr_secret, manual_code, reveal_code')
    .eq('id', id)
    .single()

  if (error || !challenge) return c.json({ message: 'Challenge tidak ditemukan' }, 404)

  const slot = getTimeSlot()
  const sig = await hmacSign(challenge.qr_secret, `${id}:${slot}`)
  const payload = `PTMB2026:${id}:${slot}:${sig}`

  return c.json({ payload, expiresInSec: 60, manualCode: challenge.manual_code, revealCode: challenge.reveal_code })
})

// POST /admin/panitia/:id/regenerate-code — regenerate manual code
panitiaAdminRoutes.post('/:id/regenerate-code', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const newCode = generateManualCode()

  const { error } = await supabase
    .from('challenges')
    .update({ manual_code: newCode })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal regenerate kode' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'regenerate_code', target: id,
  })

  return c.json({ manualCode: newCode })
})
