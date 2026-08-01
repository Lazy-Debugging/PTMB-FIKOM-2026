import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAdmin } from '../_shared/auth.ts'

export const settingsRoutes = new Hono()

// GET /settings — public
settingsRoutes.get('/', async (c) => {
  const { data, error } = await supabase
    .from('app_settings')
    .select('key, value')

  if (error) {
    return c.json({ message: 'Gagal mengambil settings' }, 500)
  }

  const settings: Record<string, string | number | boolean> = {}
  for (const row of data || []) {
    const key = row.key
    let value: string | number | boolean = row.value
    if (key === 'event_day') value = parseInt(value)
    if (key === 'maintenance') value = value === 'true'
    settings[key] = value
  }

  return c.json({
    wallMode: settings.wall_mode || 'hidden',
    eventDay: settings.event_day || 1,
    maintenance: settings.maintenance || false,
    twibbonCaptionPeserta: settings.twibbon_caption_peserta || 'Halo! Saya siap mengikuti PTMB FIKOM SCU 2026! 🚀✨\n\n#PTMBFIKOM2026 #FIKOMSCU #MabaFIKOM2026',
    twibbonCaptionPanitia: settings.twibbon_caption_panitia || 'Halo! Saya panitia siap bertugas di PTMB FIKOM SCU 2026! 🔥✨\n\n#PTMBFIKOM2026 #FIKOMSCU',
  })
})

// PUT /admin/settings
settingsRoutes.put('/', requireAdmin, async (c) => {
  const body = await c.req.json<{
    wallMode?: string
    eventDay?: number
    maintenance?: boolean
    twibbonCaptionPeserta?: string
    twibbonCaptionPanitia?: string
  }>()

  const updates: { key: string; value: string }[] = []

  if (body.wallMode && ['hidden', 'open', 'locked'].includes(body.wallMode)) {
    updates.push({ key: 'wall_mode', value: body.wallMode })
  }
  if (body.eventDay && [1, 2].includes(body.eventDay)) {
    updates.push({ key: 'event_day', value: String(body.eventDay) })
  }
  if (typeof body.maintenance === 'boolean') {
    updates.push({ key: 'maintenance', value: String(body.maintenance) })
  }
  if (body.twibbonCaptionPeserta !== undefined) {
    updates.push({ key: 'twibbon_caption_peserta', value: body.twibbonCaptionPeserta })
  }
  if (body.twibbonCaptionPanitia !== undefined) {
    updates.push({ key: 'twibbon_caption_panitia', value: body.twibbonCaptionPanitia })
  }

  for (const update of updates) {
    await supabase
      .from('app_settings')
      .upsert({ key: update.key, value: update.value }, { onConflict: 'key' })
  }

  // Return updated settings
  const { data } = await supabase.from('app_settings').select('key, value')
  const settings: Record<string, string | number | boolean> = {}
  for (const row of data || []) {
    if (row.key === 'event_day') settings[row.key] = parseInt(row.value)
    else if (row.key === 'maintenance') settings[row.key] = row.value === 'true'
    else settings[row.key] = row.value
  }

  return c.json({
    wallMode: settings.wall_mode || 'hidden',
    eventDay: settings.event_day || 1,
    maintenance: settings.maintenance || false,
    twibbonCaptionPeserta: settings.twibbon_caption_peserta || 'Halo! Saya siap mengikuti PTMB FIKOM SCU 2026! 🚀✨\n\n#PTMBFIKOM2026 #FIKOMSCU #MabaFIKOM2026',
    twibbonCaptionPanitia: settings.twibbon_caption_panitia || 'Halo! Saya panitia siap bertugas di PTMB FIKOM SCU 2026! 🔥✨\n\n#PTMBFIKOM2026 #FIKOMSCU',
  })
})
