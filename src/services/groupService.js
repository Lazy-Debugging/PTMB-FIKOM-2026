/**
 * Group service — list groups (user), CRUD groups (admin), list members.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_GROUPS = [
  { id: 'g1', name: 'Kelompok 1', memberCount: 2, createdAt: '2026-07-18T06:00:00Z' },
  { id: 'g2', name: 'Kelompok 2', memberCount: 1, createdAt: '2026-07-18T06:00:00Z' },
]

export const groupService = {
  async getAll() {
    if (IS_MOCK) {
      await mockDelay(300)
      return [...MOCK_GROUPS]
    }
    return apiRequest('/groups')
  },

  async getPanitiaGroups() {
    if (IS_MOCK) {
      await mockDelay(300)
      return [...MOCK_GROUPS]
    }
    return apiRequest('/groups/panitia')
  },

  async getPanitiaGroupMembers(id) {
    if (IS_MOCK) {
      await mockDelay(300)
      return { groupName: 'Kelompok 1', members: [] }
    }
    return apiRequest(`/groups/panitia/${id}/members`)
  },

  async listAdmin() {
    if (IS_MOCK) {
      await mockDelay(300)
      return [...MOCK_GROUPS]
    }
    return apiRequest('/admin/groups')
  },

  async create(name, panitiaId = null) {
    if (IS_MOCK) {
      await mockDelay(400)
      const created = {
        id: 'g' + Date.now(),
        name,
        panitiaId,
        memberCount: 0,
        createdAt: new Date().toISOString(),
      }
      MOCK_GROUPS.push(created)
      return created
    }
    return apiRequest('/admin/groups', {
      method: 'POST',
      body: JSON.stringify({ name, panitiaId }),
    })
  },

  async update(id, data) {
    if (IS_MOCK) {
      await mockDelay(300)
      const g = MOCK_GROUPS.find(g => g.id === id)
      if (g) {
        if (data.name !== undefined) g.name = data.name
        if (data.panitiaId !== undefined) g.panitiaId = data.panitiaId
      }
      return { ...g }
    }
    return apiRequest(`/admin/groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async delete(id) {
    if (IS_MOCK) {
      await mockDelay(300)
      const idx = MOCK_GROUPS.findIndex(g => g.id === id)
      if (idx >= 0) MOCK_GROUPS.splice(idx, 1)
      return { success: true }
    }
    return apiRequest(`/admin/groups/${id}`, { method: 'DELETE' })
  },

  async getMembers(id) {
    if (IS_MOCK) {
      await mockDelay(300)
      return []
    }
    return apiRequest(`/admin/groups/${id}/members`)
  },
}
