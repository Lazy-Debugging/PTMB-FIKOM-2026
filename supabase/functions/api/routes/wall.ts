import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAuth, requireParticipantOrAdmin, requireAdmin, getUser } from '../_shared/auth.ts'
import { sanitize, containsProfanity } from '../_shared/validation.ts'

// ========== USER ROUTES ==========
export const wallRoutes = new Hono()

// Helper: get settings
async function getSettings() {
  const { data } = await supabase.from('app_settings').select('key, value')
  const settings: Record<string, any> = {}
  for (const row of data || []) {
    settings[row.key] = row.value
  }
  return {
    wallMode: settings.wall_mode || 'hidden',
    eventDay: parseInt(settings.event_day || '1', 10),
    maintenance: settings.maintenance === 'true',
  }
}

// GET /wall — list pesan visible (exclude isHidden)
wallRoutes.get('/', requireAuth, async (c) => {
  const settings = await getSettings()

  // eventDay 1 → wall kosong
  if (settings.eventDay === 1) {
    return c.json([])
  }

  const { data, error } = await supabase
    .from('wall_messages')
    .select('id, content, session, color, is_anonymous, author_name, created_at')
    .eq('is_hidden', false)
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat wall' }, 500)

  return c.json((data || []).map(m => ({
    id: m.id,
    content: m.content,
    session: m.session,
    color: m.color,
    isAnonymous: m.is_anonymous,
    authorName: m.author_name,
    createdAt: m.created_at,
  })))
})

// POST /wall — post pesan baru
wallRoutes.post('/', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const settings = await getSettings()

  // eventDay enforcement: hari 1 → wall ditolak
  if (settings.eventDay === 1) {
    return c.json({ message: 'Wall belum dibuka' }, 423)
  }

  // wallMode enforcement
  if (settings.wallMode !== 'open') {
    return c.json({ message: 'Wall sedang tidak menerima pesan' }, 423)
  }

  const body = await c.req.json<{
    content?: string, session?: string, isAnonymous?: boolean, authorName?: string
  }>()

  const content = sanitize(body.content || '', 200)
  const session = body.session

  if (!content) return c.json({ message: 'Pesan wajib diisi' }, 400)
  if (content.length > 200) return c.json({ message: 'Pesan maksimal 200 karakter' }, 400)
  if (session !== 'kesan' && session !== 'pesan') {
    return c.json({ message: 'Session harus "kesan" atau "pesan"' }, 400)
  }

  const isAnonymous = body.isAnonymous ?? false
  const authorName = isAnonymous ? null : sanitize(body.authorName || user.name || '', 50)

  // Profanity check → auto-hide + flag
  const hasProfanity = containsProfanity(content)

  // Ambil nama user dari DB jika tidak anonymous
  let finalAuthorName = authorName
  if (!isAnonymous && !finalAuthorName) {
    const { data: userData } = await supabase
      .from('users').select('name').eq('id', user.sub).single()
    finalAuthorName = userData?.name || 'Anonim'
  }

  // Random color 0-5 jika tidak disediakan
  const color = Math.floor(Math.random() * 6)

  const { data, error } = await supabase
    .from('wall_messages')
    .insert({
      user_id: user.sub,
      author_name: isAnonymous ? null : finalAuthorName,
      content,
      session,
      color,
      is_anonymous: isAnonymous,
      is_hidden: hasProfanity, // auto-hide jika mengandung kata kasar
    })
    .select('id, content, session, color, is_anonymous, author_name, created_at')
    .single()

  if (error) return c.json({ message: 'Gagal mengirim pesan' }, 500)

  if (hasProfanity) {
    return c.json({ message: 'Pesan mengandung kata yang tidak pantas dan sedang dalam moderasi' }, 422)
  }

  return c.json({
    id: data.id,
    content: data.content,
    session: data.session,
    color: data.color,
    isAnonymous: data.is_anonymous,
    authorName: data.author_name,
    createdAt: data.created_at,
  }, 201)
})

// GET /wall/settings — public wall mode
wallRoutes.get('/settings', requireAuth, async (c) => {
  const settings = await getSettings()
  return c.json({ mode: settings.wallMode })
})

// ========== ADMIN ROUTES ==========
export const wallAdminRoutes = new Hono()

// PUT /admin/wall/mode — set wall mode
wallAdminRoutes.put('/mode', requireAdmin, async (c) => {
  const body = await c.req.json<{ mode?: string }>()
  const mode = body.mode

  if (mode !== 'hidden' && mode !== 'open' && mode !== 'locked') {
    return c.json({ message: 'Mode harus "hidden", "open", atau "locked"' }, 400)
  }

  const { error } = await supabase
    .from('app_settings')
    .update({ value: mode })
    .eq('key', 'wall_mode')

  if (error) return c.json({ message: 'Gagal mengubah mode' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'set_wall_mode', target: mode,
  })

  return c.json({ mode })
})

// GET /admin/wall/messages — semua pesan + isHidden (untuk moderasi)
wallAdminRoutes.get('/messages', requireAdmin, async (c) => {
  const { data, error } = await supabase
    .from('wall_messages')
    .select('id, content, session, color, is_anonymous, author_name, is_hidden, created_at')
    .order('created_at', { ascending: false })

  if (error) return c.json({ message: 'Gagal memuat pesan' }, 500)

  return c.json((data || []).map(m => ({
    id: m.id,
    content: m.content,
    session: m.session,
    color: m.color,
    isAnonymous: m.is_anonymous,
    authorName: m.author_name,
    isHidden: m.is_hidden,
    createdAt: m.created_at,
  })))
})

// PUT /admin/wall/:id/hide — toggle hide
wallAdminRoutes.put('/:id/hide', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<{ isHidden?: boolean }>()

  const { error } = await supabase
    .from('wall_messages')
    .update({ is_hidden: body.isHidden ?? true })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal mengubah status' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'hide_wall', target: id,
  })

  return c.json({ success: true })
})

// DELETE /admin/wall/:id — hapus permanen
wallAdminRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')

  const { error } = await supabase.from('wall_messages').delete().eq('id', id)

  if (error) return c.json({ message: 'Gagal menghapus pesan' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'delete_wall', target: id,
  })

  return c.json({ success: true })
})

// GET /admin/wall/export?format=csv|json — export semua pesan wall
wallAdminRoutes.get('/export', requireAdmin, async (c) => {
  const format = c.req.query('format') || 'json'

  const { data, error } = await supabase
    .from('wall_messages')
    .select('id, content, session, color, is_anonymous, author_name, is_hidden, created_at')
    .eq('is_hidden', false)
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal export' }, 500)

  const rows = (data || []).map(m => ({
    id: m.id,
    content: m.content,
    session: m.session,
    color: m.color,
    isAnonymous: m.is_anonymous,
    authorName: m.author_name || '',
    isHidden: m.is_hidden,
    createdAt: m.created_at,
  }))

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'export_wall', target: format,
  })

  if (format === 'csv') {
    const header = 'id,content,session,color,isAnonymous,authorName,isHidden,createdAt\n'
    const csvRows = rows.map(r =>
      `"${r.id}","${r.content.replace(/"/g, '""')}","${r.session}",${r.color},${r.isAnonymous},"${r.authorName.replace(/"/g, '""')}",${r.isHidden},"${r.createdAt}"`
    ).join('\n')
    c.header('Content-Type', 'text/csv')
    c.header('Content-Disposition', 'attachment; filename="wall_export.csv"')
    return c.body(header + csvRows)
  }

  return c.json(rows)
})
