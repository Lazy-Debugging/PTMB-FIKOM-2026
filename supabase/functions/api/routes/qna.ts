import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireParticipantOrAdmin, requireAdmin, getUser } from '../_shared/auth.ts'
import { sanitize, containsProfanity } from '../_shared/validation.ts'

// ========== USER ROUTES ==========
export const qnaRoutes = new Hono()

// GET /qna/sessions — list semua sesi
qnaRoutes.get('/sessions', requireParticipantOrAdmin, async (c) => {
  const { data: sessions, error } = await supabase
    .from('qna_sessions')
    .select('id, title, speaker, time, status, day')
    .order('day', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat sesi' }, 500)

  // Hitung question count per session
  const sessionIds = (sessions || []).map(s => s.id)
  let questionCounts: Record<string, number> = {}
  if (sessionIds.length > 0) {
    const { data: counts } = await supabase
      .from('qna_questions')
      .select('session_id')
      .eq('is_hidden', false)
      .in('session_id', sessionIds)

    for (const q of counts || []) {
      questionCounts[q.session_id] = (questionCounts[q.session_id] || 0) + 1
    }
  }

  return c.json((sessions || []).map(s => ({
    id: s.id,
    title: s.title,
    speaker: s.speaker,
    time: s.time,
    status: s.status,
    questionCount: questionCounts[s.id] || 0,
  })))
})

// GET /qna/sessions/:id — detail sesi tunggal
qnaRoutes.get('/sessions/:id', requireParticipantOrAdmin, async (c) => {
  const id = c.req.param('id')

  const { data: session, error } = await supabase
    .from('qna_sessions')
    .select('id, title, speaker, time, status, day')
    .eq('id', id)
    .single()

  if (error || !session) return c.json({ message: 'Sesi tidak ditemukan' }, 404)

  const { count } = await supabase
    .from('qna_questions')
    .select('id', { count: 'exact', head: true })
    .eq('session_id', id)
    .eq('is_hidden', false)

  return c.json({
    id: session.id,
    title: session.title,
    speaker: session.speaker,
    time: session.time,
    status: session.status,
    questionCount: count || 0,
  })
})

// GET /qna/:sessionId/questions — list pertanyaan (exclude hidden)
qnaRoutes.get('/:sessionId/questions', requireParticipantOrAdmin, async (c) => {
  const sessionId = c.req.param('sessionId')

  const { data, error } = await supabase
    .from('qna_questions')
    .select('id, session_id, content, author_name, is_anonymous, upvotes, is_answered, created_at')
    .eq('session_id', sessionId)
    .eq('is_hidden', false)
    .order('upvotes', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat pertanyaan' }, 500)

  return c.json((data || []).map(q => ({
    id: q.id,
    sessionId: q.session_id,
    content: q.content,
    authorName: q.author_name,
    isAnonymous: q.is_anonymous,
    votes: q.upvotes,
    isAnswered: q.is_answered,
    createdAt: q.created_at,
  })))
})

// POST /qna/:sessionId/questions — submit pertanyaan
qnaRoutes.post('/:sessionId/questions', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const sessionId = c.req.param('sessionId')

  // Cek session status
  const { data: session } = await supabase
    .from('qna_sessions')
    .select('status')
    .eq('id', sessionId)
    .single()

  if (!session) return c.json({ message: 'Sesi tidak ditemukan' }, 404)
  if (session.status !== 'open') {
    return c.json({ message: 'Sesi sedang terkunci' }, 423)
  }

  const body = await c.req.json<{ content?: string, isAnonymous?: boolean, authorName?: string }>()
  const content = sanitize(body.content || '', 300)

  if (!content) return c.json({ message: 'Pertanyaan wajib diisi' }, 400)
  if (content.length > 300) return c.json({ message: 'Pertanyaan maksimal 300 karakter' }, 400)

  const isAnonymous = body.isAnonymous ?? false
  let authorName = isAnonymous ? null : sanitize(body.authorName || user.name || '', 50)

  if (!isAnonymous && !authorName) {
    const { data: userData } = await supabase
      .from('users').select('name').eq('id', user.sub).single()
    authorName = userData?.name || 'Anonim'
  }

  const hasProfanity = containsProfanity(content)

  const { data, error } = await supabase
    .from('qna_questions')
    .insert({
      session_id: sessionId,
      user_id: user.sub,
      author_name: isAnonymous ? null : authorName,
      content,
      is_anonymous: isAnonymous,
      is_hidden: hasProfanity,
    })
    .select('id, session_id, content, author_name, is_anonymous, upvotes, is_answered, created_at')
    .single()

  if (error) return c.json({ message: 'Gagal mengirim pertanyaan' }, 500)

  if (hasProfanity) {
    return c.json({ message: 'Pertanyaan mengandung kata yang tidak pantas dan sedang dalam moderasi' }, 422)
  }

  return c.json({
    id: data.id,
    sessionId: data.session_id,
    content: data.content,
    authorName: data.author_name,
    isAnonymous: data.is_anonymous,
    votes: data.upvotes,
    isAnswered: data.is_answered,
    createdAt: data.created_at,
  }, 201)
})

// POST /qna/:questionId/vote — upvote pertanyaan
qnaRoutes.post('/:questionId/vote', requireParticipantOrAdmin, async (c) => {
  const user = getUser(c)
  const questionId = c.req.param('questionId')

  // Cek existing vote
  const { data: existing } = await supabase
    .from('qna_votes')
    .select('id')
    .eq('question_id', questionId)
    .eq('user_id', user.sub)
    .single()

  if (existing) {
    return c.json({ message: 'Kamu sudah vote pertanyaan ini' }, 409)
  }

  // Insert vote
  const { error: voteError } = await supabase
    .from('qna_votes')
    .insert({ question_id: questionId, user_id: user.sub })

  if (voteError) {
    if (voteError.code === '23505') {
      return c.json({ message: 'Kamu sudah vote pertanyaan ini' }, 409)
    }
    return c.json({ message: 'Gagal memberikan vote' }, 500)
  }

  // Increment upvotes
  const { data: question } = await supabase
    .from('qna_questions')
    .select('upvotes')
    .eq('id', questionId)
    .single()

  const newVotes = (question?.upvotes || 0) + 1

  await supabase
    .from('qna_questions')
    .update({ upvotes: newVotes })
    .eq('id', questionId)

  return c.json({ success: true, votes: newVotes })
})

// ========== ADMIN ROUTES ==========
export const qnaAdminRoutes = new Hono()

// POST /admin/qna/sessions — buat sesi baru
qnaAdminRoutes.post('/sessions', requireAdmin, async (c) => {
  const body = await c.req.json<{ title?: string, speaker?: string, time?: string }>()
  const title = sanitize(body.title || '', 200)
  const speaker = sanitize(body.speaker || '', 100)
  const time = sanitize(body.time || '', 20)

  if (!title) return c.json({ message: 'Judul sesi wajib diisi' }, 400)

  const { data, error } = await supabase
    .from('qna_sessions')
    .insert({ title, speaker, time, status: 'locked' })
    .select('id, title, speaker, time, status, day, created_at')
    .single()

  if (error) return c.json({ message: 'Gagal membuat sesi' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'create_qna_session', target: data.id,
  })

  return c.json({
    id: data.id, title: data.title, speaker: data.speaker,
    time: data.time, status: data.status, day: data.day,
    createdAt: data.created_at,
  }, 201)
})

// DELETE /admin/qna/sessions/:id — hapus sesi + semua pertanyaannya
qnaAdminRoutes.delete('/sessions/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')

  // Hapus votes dulu (cascade manual)
  const { data: questions } = await supabase
    .from('qna_questions')
    .select('id')
    .eq('session_id', id)

  const questionIds = (questions || []).map(q => q.id)
  if (questionIds.length > 0) {
    await supabase.from('qna_votes').delete().in('question_id', questionIds)
  }

  // Hapus questions
  await supabase.from('qna_questions').delete().eq('session_id', id)

  // Hapus session
  const { error } = await supabase.from('qna_sessions').delete().eq('id', id)

  if (error) return c.json({ message: 'Gagal menghapus sesi' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'delete_qna_session', target: id,
  })

  return c.json({ success: true })
})

// PUT /admin/qna/:sessionId/toggle — open/lock sesi
qnaAdminRoutes.put('/:sessionId/toggle', requireAdmin, async (c) => {
  const id = c.req.param('sessionId')
  const body = await c.req.json<{ status?: string }>()
  const status = body.status

  if (status !== 'open' && status !== 'locked') {
    return c.json({ message: 'Status harus "open" atau "locked"' }, 400)
  }

  const { error } = await supabase
    .from('qna_sessions')
    .update({ status })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal mengubah status' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'toggle_qna_session', target: id,
  })

  return c.json({ success: true })
})

// GET /admin/qna/:sessionId/questions — list termasuk isHidden
qnaAdminRoutes.get('/:sessionId/questions', requireAdmin, async (c) => {
  const sessionId = c.req.param('sessionId')

  const { data, error } = await supabase
    .from('qna_questions')
    .select('id, session_id, content, author_name, is_anonymous, upvotes, is_answered, is_hidden, created_at')
    .eq('session_id', sessionId)
    .order('upvotes', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal memuat pertanyaan' }, 500)

  return c.json((data || []).map(q => ({
    id: q.id,
    sessionId: q.session_id,
    content: q.content,
    authorName: q.author_name,
    isAnonymous: q.is_anonymous,
    votes: q.upvotes,
    isAnswered: q.is_answered,
    isHidden: q.is_hidden,
    createdAt: q.created_at,
  })))
})

// PUT /admin/qna/:questionId/answered — toggle answered
qnaAdminRoutes.put('/:questionId/answered', requireAdmin, async (c) => {
  const id = c.req.param('questionId')
  const body = await c.req.json<{ isAnswered?: boolean }>()

  const { error } = await supabase
    .from('qna_questions')
    .update({ is_answered: body.isAnswered ?? true })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal mengubah status' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'mark_answered', target: id,
  })

  return c.json({ success: true })
})

// PUT /admin/qna/:questionId/hide — toggle hide
qnaAdminRoutes.put('/:questionId/hide', requireAdmin, async (c) => {
  const id = c.req.param('questionId')
  const body = await c.req.json<{ isHidden?: boolean }>()

  const { error } = await supabase
    .from('qna_questions')
    .update({ is_hidden: body.isHidden ?? true })
    .eq('id', id)

  if (error) return c.json({ message: 'Gagal mengubah status' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'hide_qna', target: id,
  })

  return c.json({ success: true })
})

// GET /admin/qna/:sessionId/export?format=csv|json — export pertanyaan sesi
qnaAdminRoutes.get('/:sessionId/export', requireAdmin, async (c) => {
  const sessionId = c.req.param('sessionId')
  const format = c.req.query('format') || 'json'

  // Get session info
  const { data: session } = await supabase
    .from('qna_sessions')
    .select('title, speaker, time')
    .eq('id', sessionId)
    .single()

  if (!session) return c.json({ message: 'Sesi tidak ditemukan' }, 404)

  const { data, error } = await supabase
    .from('qna_questions')
    .select('id, content, author_name, is_anonymous, upvotes, is_answered, is_hidden, created_at')
    .eq('session_id', sessionId)
    .order('upvotes', { ascending: false })
    .order('created_at', { ascending: true })

  if (error) return c.json({ message: 'Gagal export' }, 500)

  const rows = (data || []).map(q => ({
    id: q.id,
    content: q.content,
    authorName: q.author_name || '',
    isAnonymous: q.is_anonymous,
    votes: q.upvotes,
    isAnswered: q.is_answered,
    isHidden: q.is_hidden,
    createdAt: q.created_at,
  }))

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub, action: 'export_qna', target: sessionId,
  })

  if (format === 'csv') {
    const header = 'id,content,authorName,isAnonymous,votes,isAnswered,isHidden,createdAt\n'
    const csvRows = rows.map(r =>
      `"${r.id}","${r.content.replace(/"/g, '""')}","${r.authorName.replace(/"/g, '""')}",${r.isAnonymous},${r.votes},${r.isAnswered},${r.isHidden},"${r.createdAt}"`
    ).join('\n')
    c.header('Content-Type', 'text/csv')
    c.header('Content-Disposition', `attachment; filename="qna_${sessionId}.csv"`)
    return c.body(header + csvRows)
  }

  return c.json({
    session: { title: session.title, speaker: session.speaker, time: session.time },
    questions: rows,
  })
})
