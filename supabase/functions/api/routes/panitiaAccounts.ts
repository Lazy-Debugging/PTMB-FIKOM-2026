import { Hono } from 'hono'
import { supabase } from '../_shared/supabase.ts'
import { requireAdmin, getUser } from '../_shared/auth.ts'
import { generateAccessCode, sanitize } from '../_shared/validation.ts'

export const panitiaAccountRoutes = new Hono()

type PanitiaImportRow = {
  nim?: string
  name?: string
  divisi?: string
  challenge?: string
  challengeName?: string
  challengeIds?: string[]
  accessCode?: string
}

function splitChallenges(value: string | undefined) {
  return (value || '')
    .split(/[;|]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

async function hashCode(accessCode: string) {
  const { data, error } = await supabase.rpc('hash_access_code', { p_code: accessCode })
  if (error || !data) return null
  return data
}

async function getChallengeMap() {
  const { data, error } = await supabase
    .from('challenges')
    .select('id, name, location, status')
    .order('session_day', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) return { data: [], error }
  return { data: data || [], error: null }
}

function resolveChallengeIds(row: PanitiaImportRow, challenges: { id: string; name: string }[]) {
  const byId = new Map(challenges.map((challenge) => [challenge.id, challenge]))
  const byName = new Map(challenges.map((challenge) => [challenge.name.trim().toLowerCase(), challenge]))
  const requested = [
    ...(Array.isArray(row.challengeIds) ? row.challengeIds : []),
    ...splitChallenges(row.challengeName || row.challenge),
  ]
  const resolved = requested.map((value) => byId.get(value) || byName.get(value.toLowerCase())).filter(Boolean)
  const unique = [...new Map(resolved.map((challenge) => [challenge.id, challenge])).values()]
  const missing = requested.filter((value) => !byId.has(value) && !byName.has(value.toLowerCase()))
  return { resolved: unique, missing }
}

async function createPanitiaAccount(row: PanitiaImportRow, challenges: { id: string; name: string }[]) {
  const nim = row.nim?.trim()
  const name = row.name?.trim()
  if (!nim || !name) return { error: 'NIM atau nama kosong' }

  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('nim', nim)
    .limit(1)

  if (existing?.length) return { error: 'NIM sudah terdaftar' }

  const { resolved, missing } = resolveChallengeIds(row, challenges)
  // Challenge opsional
  if (missing.length > 0) return { error: `Challenge tidak ditemukan: ${missing.join(', ')}` }

  const accessCode = row.accessCode?.trim() || generateAccessCode(6)
  const accessCodeHash = await hashCode(accessCode)
  if (!accessCodeHash) return { error: 'Gagal generate kode akses' }

  const email = `${nim}@student.unika.ac.id`

  const { data: user, error: userError } = await supabase
    .from('users')
    .insert({
      nim,
      name: sanitize(name, 100),
      email,
      divisi: row.divisi ? sanitize(row.divisi, 50) : null,
      access_code_hash: accessCodeHash,
      role: 'panitia',
    })
    .select('id, nim, name, role, divisi, created_at')
    .single()

  if (userError || !user) return { error: 'Gagal membuat akun panitia' }

  const { error: assignmentError } = await supabase
    .from('panitia_challenge_assignments')
    .insert(resolved.map((challenge) => ({ user_id: user.id, challenge_id: challenge.id })))

  if (assignmentError) {
    await supabase.from('users').delete().eq('id', user.id).eq('role', 'panitia')
    return { error: 'Gagal menyimpan assignment challenge' }
  }

  return {
    account: {
      id: user.id,
      nim: user.nim,
      name: user.name,
      role: user.role,
      divisi: user.divisi,
      challengeIds: resolved.map((challenge) => challenge.id),
      challengeNames: resolved.map((challenge) => challenge.name),
      createdAt: user.created_at,
    },
    accessCode,
  }
}

async function listAccounts() {
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, nim, name, role, divisi, created_at')
    .eq('role', 'panitia')
    .order('created_at', { ascending: false })

  if (usersError) return { items: [], error: usersError }
  const userIds = (users || []).map((user) => user.id)
  const { data: assignments, error: assignmentsError } = userIds.length
    ? await supabase
      .from('panitia_challenge_assignments')
      .select('user_id, challenge_id, challenges(id, name, location, status)')
      .in('user_id', userIds)
    : { data: [], error: null }

  if (assignmentsError) return { items: [], error: assignmentsError }

  const assignmentMap: Record<string, any[]> = {}
  for (const assignment of assignments || []) {
    const challenge = Array.isArray(assignment.challenges) ? assignment.challenges[0] : assignment.challenges
    if (!assignmentMap[assignment.user_id]) assignmentMap[assignment.user_id] = []
    if (challenge) assignmentMap[assignment.user_id].push(challenge)
  }

  return {
    items: (users || []).map((user) => ({
      id: user.id,
      nim: user.nim,
      name: user.name,
      role: user.role,
      divisi: user.divisi,
      challengeIds: (assignmentMap[user.id] || []).map((challenge) => challenge.id),
      challenges: assignmentMap[user.id] || [],
      createdAt: user.created_at,
    })),
    error: null,
  }
}

panitiaAccountRoutes.get('/', requireAdmin, async (c) => {
  const result = await listAccounts()
  if (result.error) return c.json({ message: 'Gagal memuat akun panitia' }, 500)
  return c.json({ items: result.items })
})

panitiaAccountRoutes.post('/', requireAdmin, async (c) => {
  const body = await c.req.json<PanitiaImportRow>()
  const { data: challenges, error: challengesError } = await getChallengeMap()
  if (challengesError) return c.json({ message: 'Gagal memuat challenge' }, 500)

  const result = await createPanitiaAccount(body, challenges)
  if ('error' in result) return c.json({ message: result.error }, 400)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'create_panitia_account',
    target: result.account.nim,
  })

  return c.json(result, 201)
})

panitiaAccountRoutes.post('/import', requireAdmin, async (c) => {
  const body = await c.req.json<{ rows?: PanitiaImportRow[] }>()
  const rows = body.rows
  if (!Array.isArray(rows) || !rows.length) return c.json({ message: 'Data import kosong' }, 400)
  if (rows.length > 500) return c.json({ message: 'Maksimal 500 baris per import' }, 400)

  const { data: challenges, error: challengesError } = await getChallengeMap()
  if (challengesError) return c.json({ message: 'Gagal memuat challenge' }, 500)

  const created: any[] = []
  const skipped: { nim: string; reason: string }[] = []
  for (const row of rows) {
    const result = await createPanitiaAccount(row, challenges)
    if ('error' in result) {
      skipped.push({ nim: row.nim?.trim() || '(kosong)', reason: result.error || 'Gagal memproses' })
    } else {
      created.push(result)
    }
  }

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'import_panitia_accounts',
    target: `${created.length} created, ${skipped.length} skipped`,
  })

  return c.json({ created, skipped })
})

panitiaAccountRoutes.delete('/:id', requireAdmin, async (c) => {
  const id = c.req.param('id')
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id)
    .eq('role', 'panitia')

  if (error) return c.json({ message: 'Gagal menghapus akun panitia' }, 500)

  const admin = getUser(c)
  await supabase.from('admin_logs').insert({
    admin_id: admin.sub,
    action: 'delete_panitia_account',
    target: id,
  })

  return c.json({ success: true })
})
