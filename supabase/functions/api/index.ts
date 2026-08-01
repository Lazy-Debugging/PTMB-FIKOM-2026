import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { authRoutes } from './routes/auth.ts'
import { userRoutes } from './routes/users.ts'
import { settingsRoutes } from './routes/settings.ts'
import { panitiaRoutes, panitiaAdminRoutes } from './routes/panitia.ts'
import { panitiaAccountRoutes } from './routes/panitiaAccounts.ts'
import { wallRoutes, wallAdminRoutes } from './routes/wall.ts'
import { qnaRoutes, qnaAdminRoutes } from './routes/qna.ts'
import { groupRoutes, groupAdminRoutes } from './routes/groups.ts'
import { leaderboardRoutes } from './routes/leaderboard.ts'
import { twibbonRoutes, twibbonAdminRoutes } from './routes/twibbon.ts'
import { supabase } from './_shared/supabase.ts'

const app = new Hono()

// CORS — batasi ke domain app (production: ganti dengan URL deploy)
app.use('*', cors({
  origin: (origin) => origin || '*', // Dynamic reflect untuk menghindari masalah CORS gateway
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
  credentials: true,
}))

// Health check
app.get('/health', (c) => c.json({ ok: true, timestamp: new Date().toISOString() }))

// Maintenance mode check (non-admin endpoints)
app.use('*', async (c, next) => {
  // Skip maintenance check untuk health, settings, dan admin login
  const path = c.req.path
  if (path === '/health' || path === '/settings' || path === '/auth/admin/login') {
    await next()
    return
  }

  const { data } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'maintenance')
    .single()

  if (data?.value === 'true') {
    // Admin bisa lewat saat maintenance — cek token
    const { verifyToken } = await import('./_shared/jwt.ts')
    const payload = await verifyToken(c.req.header('Authorization'))
    if (payload?.role === 'admin') {
      await next()
      return
    }
    return c.json({ message: 'Aplikasi sedang dalam pemeliharaan' }, 503)
  }

  await next()
})

// Routes
app.route('/auth', authRoutes)
app.route('/admin/users', userRoutes)
app.route('/settings', settingsRoutes)
app.route('/panitia', panitiaRoutes)
app.route('/admin/panitia', panitiaAdminRoutes)
app.route('/admin/panitia-accounts', panitiaAccountRoutes)
app.route('/wall', wallRoutes)
app.route('/admin/wall', wallAdminRoutes)
app.route('/qna', qnaRoutes)
app.route('/admin/qna', qnaAdminRoutes)
app.route('/groups', groupRoutes)
app.route('/admin/groups', groupAdminRoutes)
app.route('/leaderboard', leaderboardRoutes)
app.route('/twibbon', twibbonRoutes)
app.route('/admin/twibbon', twibbonAdminRoutes)

// /admin/stats — dipasang terpisah agar tidak konflik dengan /admin/users/:id
app.get('/admin/stats', async (c) => {
  const { requireAdmin, getUser } = await import('./_shared/auth.ts')
  // Manual admin check
  const { verifyToken } = await import('./_shared/jwt.ts')
  const payload = await verifyToken(c.req.header('Authorization'))
  if (!payload) return c.json({ message: 'Token tidak valid' }, 401)
  if (payload.role !== 'admin') return c.json({ message: 'Akses ditolak — admin only' }, 403)

  const { count: totalParticipants } = await supabase
    .from('users').select('id', { count: 'exact', head: true }).eq('role', 'participant')
  const { count: totalUnlocks } = await supabase
    .from('unlocks').select('id', { count: 'exact', head: true })
  const { count: wallMessages } = await supabase
    .from('wall_messages').select('id', { count: 'exact', head: true }).eq('is_hidden', false)
  const { count: activeChallenges } = await supabase
    .from('challenges').select('id', { count: 'exact', head: true }).eq('status', 'open')

  return c.json({
    totalParticipants: totalParticipants || 0,
    totalUnlocks: totalUnlocks || 0,
    wallMessages: wallMessages || 0,
    activeChallenges: activeChallenges || 0,
  })
})

// Global error handler
app.onError((err, c) => {
  console.error(`[ERROR] ${c.req.method} ${c.req.path}:`, err.message)

  // Log ke error_logs
  supabase.from('error_logs').insert({
    endpoint: `${c.req.method} ${c.req.path}`,
    error: err.message,
    payload_summary: '',
  }).then(() => {})

  return c.json({ message: 'Terjadi kesalahan server' }, 500)
})

// 404 handler
app.notFound((c) => {
  return c.json({ message: 'Endpoint tidak ditemukan' }, 404)
})

// Supabase Edge Functions v2 — strip /api prefix sebelum pass ke Hono
Deno.serve(async (req: Request) => {
  const url = new URL(req.url)
  const path = url.pathname
  
  // Supabase menambahkan /api prefix ke semua path
  // Strip agar Hono routes match (e.g. /api/health → /health)
  let newPath = path
  if (newPath.startsWith('/api')) {
    newPath = newPath.slice(4) || '/'
  }
  
  // Reconstruct URL dengan path yang sudah di-strip + preserve query string
  const newUrl = new URL(newPath + url.search, url.origin)
  const newReq = new Request(newUrl, req)
  
  return app.fetch(newReq)
})
