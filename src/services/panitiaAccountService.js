import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_ACCOUNTS = [
  {
    id: 'panitia-1',
    nim: 'PANITIA001',
    name: 'Panitia Ice Breaking',
    challengeIds: [1],
    challenges: [{ id: 1, name: 'Pos 1 — Ice Breaking', status: 'open' }],
  },
]

export const panitiaAccountService = {
  async list() {
    if (IS_MOCK) {
      await mockDelay(300)
      return [...MOCK_ACCOUNTS]
    }
    const data = await apiRequest('/admin/panitia-accounts')
    return data.items || data
  },

  async create(payload) {
    if (IS_MOCK) {
      await mockDelay(400)
      const account = {
        id: Date.now(),
        nim: payload.nim,
        name: payload.name,
        challengeIds: payload.challengeIds || [],
        challenges: [],
      }
      MOCK_ACCOUNTS.push(account)
      return { account, accessCode: 'MOCK12' }
    }
    return apiRequest('/admin/panitia-accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async import(rows) {
    if (IS_MOCK) {
      await mockDelay(700)
      const created = rows.map((row, index) => ({
        account: {
          id: Date.now() + index,
          nim: row.nim,
          name: row.name,
          challengeIds: row.challengeIds || [],
          challengeNames: row.challengeNames || [],
        },
        accessCode: 'MOCK' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      }))
      MOCK_ACCOUNTS.push(...created.map((item) => item.account))
      return { created, skipped: [] }
    }
    return apiRequest('/admin/panitia-accounts/import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    })
  },

  async getQr(challengeId) {
    if (IS_MOCK) {
      await mockDelay(250)
      const token = `PTMB2026:${challengeId}:1:mock-signature`
      const appUrl = window.location.origin
      return {
        payload: `${appUrl}/unlock?qr=${encodeURIComponent(token)}`,
        expiresInSec: 60,
      }
    }
    const data = await apiRequest(`/panitia/${challengeId}/qr`)
    // Wrap raw token in a deep-link URL if backend returns plain token
    if (data.payload && !data.payload.startsWith('http')) {
      const appUrl = window.location.origin
      data.payload = `${appUrl}/unlock?qr=${encodeURIComponent(data.payload)}`
    }
    return data
  },

  async delete(id) {
    if (IS_MOCK) {
      await mockDelay(200)
      const index = MOCK_ACCOUNTS.findIndex((account) => account.id === id)
      if (index >= 0) MOCK_ACCOUNTS.splice(index, 1)
      return { success: true }
    }
    return apiRequest(`/admin/panitia-accounts/${id}`, { method: 'DELETE' })
  },
}
