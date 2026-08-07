import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAuth, requireAdmin, getUser } from '../_shared/auth.ts'

export const twibbonRoutes = new Hono()
export const twibbonAdminRoutes = new Hono()

// ==================== USER / PANITIA ROUTES ====================

// GET /twibbon/frames — get frames matching user's role & group
twibbonRoutes.get('/frames', requireAuth, async (c) => {
  const user = getUser(c)

  let query = supabase
    .from('twibbon_frames')
    .select('id, name, video_url, thumbnail_url, target_role, target_group_id, is_active')
    .eq('is_active', true)

  // Filter by role
  if (user.role === 'participant') {
    query = query.in('target_role', ['participant', 'all'])
  } else if (user.role === 'panitia') {
    query = query.in('target_role', ['panitia', 'all'])
  }
  // admin sees all active frames

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) return c.json({ message: 'Gagal memuat frame twibbon' }, 500)

  // Filter by group — show frames that match user's group OR have no group restriction
  const userGroupId = user.groupId || null
  const filtered = data.filter(f => !f.target_group_id || f.target_group_id === userGroupId)

  return c.json(filtered.map(f => ({
    id: f.id,
    name: f.name,
    videoUrl: f.video_url,
    thumbnailUrl: f.thumbnail_url,
    targetRole: f.target_role,
    targetGroupId: f.target_group_id,
  })))
})

// GET /twibbon/filters — get filters matching user's role & group
twibbonRoutes.get('/filters', requireAuth, async (c) => {
  const user = getUser(c)

  let query = supabase
    .from('twibbon_filters')
    .select('id, name, css_filter, overlay_url, target_role, target_group_id, is_active, ar_placement, ar_scale, model_url, model_scale, model_offset_y')
    .eq('is_active', true)

  if (user.role === 'participant') {
    query = query.in('target_role', ['participant', 'all'])
  } else if (user.role === 'panitia') {
    query = query.in('target_role', ['panitia', 'all'])
  }

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) return c.json({ message: 'Gagal memuat filter' }, 500)

  // Fetch actual user's group_id from database because JWT doesn't contain it
  let userGroupId = null
  if (user.role === 'participant') {
    const { data: userData } = await supabase
      .from('users')
      .select('group_id')
      .eq('id', user.sub)
      .single()
    if (userData) userGroupId = userData.group_id
  }

  const filtered = data.filter(f => !f.target_group_id || f.target_group_id === userGroupId)

  return c.json(filtered.map(f => ({
    id: f.id,
    name: f.name,
    cssFilter: f.css_filter,
    overlayUrl: f.overlay_url,
    arPlacement: f.ar_placement,
    arScale: f.ar_scale,
    modelUrl: f.model_url,
    modelScale: f.model_scale,
    modelOffsetY: f.model_offset_y,
    targetRole: f.target_role,
    targetGroupId: f.target_group_id,
  })))
})


// ==================== ADMIN ROUTES ====================

// GET /admin/twibbon/frames
twibbonAdminRoutes.get('/frames', requireAdmin, async (c) => {
  const { data, error } = await supabase
    .from('twibbon_frames')
    .select('*, groups:target_group_id(name)')
    .order('created_at', { ascending: false })

  if (error) return c.json({ message: 'Gagal memuat frame' }, 500)

  return c.json(data.map(f => ({
    id: f.id,
    name: f.name,
    videoUrl: f.video_url,
    thumbnailUrl: f.thumbnail_url,
    targetRole: f.target_role,
    targetGroupId: f.target_group_id,
    targetGroupName: f.groups?.name || null,
    isActive: f.is_active,
    createdAt: f.created_at,
  })))
})

// POST /admin/twibbon/frames — create frame (accepts JSON with pre-uploaded video_url)
twibbonAdminRoutes.post('/frames', requireAdmin, async (c) => {
  const body = await c.req.json<{
    name?: string
    videoUrl?: string
    thumbnailUrl?: string
    targetRole?: string
    targetGroupId?: string
  }>()

  const name = body.name?.trim()
  const videoUrl = body.videoUrl?.trim()
  if (!name || !videoUrl) {
    return c.json({ message: 'Nama dan video URL wajib diisi' }, 400)
  }

  const { data, error } = await supabase
    .from('twibbon_frames')
    .insert({
      name,
      video_url: videoUrl,
      thumbnail_url: body.thumbnailUrl?.trim() || null,
      target_role: body.targetRole || 'all',
      target_group_id: body.targetGroupId || null,
      is_active: true,
    })
    .select()
    .single()

  if (error) return c.json({ message: 'Gagal membuat frame: ' + error.message }, 500)
  return c.json(data, 201)
})

// PUT /admin/twibbon/frames/:id
twibbonAdminRoutes.put('/frames/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<{
    name?: string
    videoUrl?: string
    thumbnailUrl?: string
    targetRole?: string
    targetGroupId?: string | null
    isActive?: boolean
  }>()

  const updates: Record<string, unknown> = {}
  if (body.name !== undefined) updates.name = body.name.trim()
  if (body.videoUrl !== undefined) updates.video_url = body.videoUrl.trim()
  if (body.thumbnailUrl !== undefined) updates.thumbnail_url = body.thumbnailUrl?.trim() || null
  if (body.targetRole !== undefined) updates.target_role = body.targetRole
  if (body.targetGroupId !== undefined) updates.target_group_id = body.targetGroupId || null
  if (body.isActive !== undefined) updates.is_active = body.isActive

  const { data, error } = await supabase
    .from('twibbon_frames')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return c.json({ message: 'Gagal mengupdate frame' }, 500)
  return c.json(data)
})

// DELETE /admin/twibbon/frames/:id
twibbonAdminRoutes.delete('/frames/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')

  // Get the frame to find the video file path
  const { data: frame } = await supabase.from('twibbon_frames').select('video_url').eq('id', id).single()

  // Delete from DB
  const { error } = await supabase.from('twibbon_frames').delete().eq('id', id)
  if (error) return c.json({ message: 'Gagal menghapus frame' }, 500)

  // Try to delete file from storage (best effort)
  if (frame?.video_url) {
    try {
      const url = new URL(frame.video_url)
      const pathParts = url.pathname.split('/storage/v1/object/public/twibbon-assets/')
      if (pathParts[1]) {
        await supabase.storage.from('twibbon-assets').remove([pathParts[1]])
      }
    } catch { /* ignore storage errors */ }
  }

  return c.json({ message: 'Frame dihapus' })
})

// GET /admin/twibbon/filters
twibbonAdminRoutes.get('/filters', requireAdmin, async (c) => {
  const { data, error } = await supabase
    .from('twibbon_filters')
    .select('*, groups:target_group_id(name)')
    .order('created_at', { ascending: false })

  if (error) return c.json({ message: 'Gagal memuat filter' }, 500)

  return c.json(data.map(f => ({
    id: f.id,
    name: f.name,
    cssFilter: f.css_filter,
    overlayUrl: f.overlay_url,
    arPlacement: f.ar_placement,
    arScale: f.ar_scale,
    modelUrl: f.model_url,
    modelScale: f.model_scale,
    modelOffsetY: f.model_offset_y,
    targetRole: f.target_role,
    targetGroupId: f.target_group_id,
    targetGroupName: f.groups?.name || null,
    isActive: f.is_active,
    createdAt: f.created_at,
  })))
})

// POST /admin/twibbon/filters
twibbonAdminRoutes.post('/filters', requireAdmin, async (c) => {
  const body = await c.req.json<{
    name?: string
    cssFilter?: string
    overlayUrl?: string
    arPlacement?: string
    arScale?: number
    modelUrl?: string
    modelScale?: number
    modelOffsetY?: number
    targetRole?: string
    targetGroupId?: string
  }>()

  const name = body.name?.trim()
  if (!name) return c.json({ message: 'Nama filter wajib diisi' }, 400)

  const { data, error } = await supabase
    .from('twibbon_filters')
    .insert({
      name,
      css_filter: body.cssFilter?.trim() || 'none',
      overlay_url: body.overlayUrl?.trim() || null,
      ar_placement: body.arPlacement?.trim() || 'forehead',
      ar_scale: body.arScale || 1.0,
      model_url: body.modelUrl?.trim() || null,
      model_scale: body.modelScale || 1.0,
      model_offset_y: body.modelOffsetY || 0,
      target_role: body.targetRole || 'all',
      target_group_id: body.targetGroupId || null,
      is_active: true,
    })
    .select()
    .single()

  if (error) return c.json({ message: 'Gagal membuat filter: ' + error.message }, 500)
  return c.json(data, 201)
})

// PUT /admin/twibbon/filters/:id
twibbonAdminRoutes.put('/filters/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json<{
    name?: string
    cssFilter?: string
    overlayUrl?: string | null
    arPlacement?: string
    arScale?: number
    modelUrl?: string | null
    modelScale?: number
    modelOffsetY?: number
    targetRole?: string
    targetGroupId?: string | null
    isActive?: boolean
  }>()

  const updates: Record<string, unknown> = {}
  if (body.name !== undefined) updates.name = body.name.trim()
  if (body.cssFilter !== undefined) updates.css_filter = body.cssFilter.trim()
  if (body.overlayUrl !== undefined) updates.overlay_url = body.overlayUrl?.trim() || null
  if (body.arPlacement !== undefined) updates.ar_placement = body.arPlacement.trim()
  if (body.arScale !== undefined) updates.ar_scale = body.arScale
  if (body.modelUrl !== undefined) updates.model_url = body.modelUrl?.trim() || null
  if (body.modelScale !== undefined) updates.model_scale = body.modelScale
  if (body.modelOffsetY !== undefined) updates.model_offset_y = body.modelOffsetY
  if (body.targetRole !== undefined) updates.target_role = body.targetRole
  if (body.targetGroupId !== undefined) updates.target_group_id = body.targetGroupId || null
  if (body.isActive !== undefined) updates.is_active = body.isActive

  const { data, error } = await supabase
    .from('twibbon_filters')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return c.json({ message: 'Gagal mengupdate filter' }, 500)
  return c.json(data)
})

// DELETE /admin/twibbon/filters/:id
twibbonAdminRoutes.delete('/filters/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const { error } = await supabase.from('twibbon_filters').delete().eq('id', id)
  if (error) return c.json({ message: 'Gagal menghapus filter' }, 500)
  return c.json({ message: 'Filter dihapus' })
})

// POST /admin/twibbon/upload — upload file to storage bucket
twibbonAdminRoutes.post('/upload', requireAdmin, async (c) => {
  const formData = await c.req.formData()
  const file = formData.get('file') as File | null

  if (!file) return c.json({ message: 'File tidak ditemukan' }, 400)

  const ext = file.name.split('.').pop() || 'webm'
  const fileName = `${crypto.randomUUID()}.${ext}`

  const { data, error } = await supabase.storage
    .from('twibbon-assets')
    .upload(fileName, file, {
      contentType: file.type || 'video/webm',
      upsert: false,
    })

  if (error) return c.json({ message: 'Gagal upload file: ' + error.message }, 500)

  const { data: urlData } = supabase.storage
    .from('twibbon-assets')
    .getPublicUrl(data.path)

  return c.json({ url: urlData.publicUrl, path: data.path })
})
