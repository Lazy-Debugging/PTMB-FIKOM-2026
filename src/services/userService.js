/**
 * User service — admin CRUD for participants + stats.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_USERS = [
  { id: 1, nim: 'L20012345', name: 'Andi Saputra', groupId: null, groupName: 'Kelompok 1', createdAt: '2026-07-18T06:00:00Z' },
  { id: 2, nim: 'L20012346', name: 'Budi Hartono', groupId: null, groupName: 'Kelompok 1', createdAt: '2026-07-18T06:00:00Z' },
  { id: 3, nim: 'L20012347', name: 'Citra Lestari', groupId: null, groupName: 'Kelompok 2', createdAt: '2026-07-18T06:00:00Z' },
]

const MOCK_STATS = {
  totalParticipants: 3,
  totalGroups: 2,
  totalQuestions: 5,
  totalWallMessages: 12,
  activeChallenges: 3,
  completedUnlocks: 1,
}

export const userService = {
  async list(params = {}) {
    if (IS_MOCK) {
      await mockDelay(400)
      let result = [...MOCK_USERS]
      if (params.search) {
        const q = params.search.toLowerCase()
        result = result.filter(u =>
          u.name.toLowerCase().includes(q) || u.nim.toLowerCase().includes(q)
        )
      }
      const page = params.page || 1
      const perPage = params.perPage || 20
      const start = (page - 1) * perPage
      return {
        items: result.slice(start, start + perPage),
        total: result.length,
        page,
        perPage,
        totalPages: Math.ceil(result.length / perPage),
      }
    }
    const query = new URLSearchParams()
    if (params.page) query.set('page', params.page)
    if (params.perPage) query.set('perPage', params.perPage)
    if (params.search) query.set('search', params.search)
    const qs = query.toString()
    return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`)
  },

  async create(data) {
    if (IS_MOCK) {
      await mockDelay(500)
      const created = {
        id: Date.now(),
        ...data,
        createdAt: new Date().toISOString(),
      }
      MOCK_USERS.push(created)
      return { user: created, accessCode: 'MOCK12' }
    }
    return apiRequest('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async import(rows) {
    if (IS_MOCK) {
      await mockDelay(800)
      const results = rows.map(r => ({
        nim: r.nim,
        name: r.name,
        groupId: r.groupId || null,
        accessCode: 'MOCK' + Math.random().toString(36).substring(2, 6).toUpperCase(),
        status: 'created',
      }))
      return { imported: results.length, users: results, skipped: [] }
    }
    const data = await apiRequest('/admin/users/import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    })
    return {
      imported: data.created?.length || 0,
      users: data.created || [],
      skipped: data.skipped || [],
    }
  },

  async reset(id) {
    if (IS_MOCK) {
      await mockDelay(300)
      return { accessCode: 'MOCK12' }
    }
    return apiRequest(`/admin/users/${id}/reset-code`, { method: 'POST' })
  },

  async delete(id) {
    if (IS_MOCK) {
      await mockDelay(300)
      const idx = MOCK_USERS.findIndex(u => u.id === id)
      if (idx >= 0) MOCK_USERS.splice(idx, 1)
      return { success: true }
    }
    return apiRequest(`/admin/users/${id}`, { method: 'DELETE' })
  },

  async getStats() {
    if (IS_MOCK) {
      await mockDelay(300)
      return { ...MOCK_STATS }
    }
    return apiRequest('/admin/stats')
  },
}
