/**
 * Auth service — login, session verify, logout.
 * Mock mode: hardcoded credentials untuk development.
 */
import { apiRequest, mockDelay, IS_MOCK, getToken } from './api.js'

const MOCK_USER = {
  id: 5,
  name: 'Andi',
  nim: 'L20012345',
  role: 'participant',
  totalPoints: 240,
  badges: ['speed_demon', 'first_blood'],
}

const MOCK_ADMIN = {
  id: 1,
  name: 'Admin PTMB',
  role: 'admin',
}

const MOCK_PANITIA = {
  id: 6,
  name: 'Panitia Ice Breaking',
  role: 'panitia',
}

export const authService = {
  async login(nim, accessCode) {
    if (IS_MOCK) {
      await mockDelay(500)
      if (!nim || !accessCode) throw new Error('NIM dan kode akses wajib diisi')
      if (nim.toUpperCase().startsWith('PAN')) {
        return { token: 'mock-panitia-token', user: { ...MOCK_PANITIA, nim } }
      }
      return { token: 'mock-jwt-token', user: { ...MOCK_USER, nim } }
    }
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ nim, accessCode }),
    })
    return data
  },

  async adminLogin(pin) {
    if (IS_MOCK) {
      await mockDelay(400)
      if (pin !== 'CYBER-0X26') throw new Error('Kode Akses Sistem Ditolak')
      return { token: 'mock-admin-token', user: MOCK_ADMIN }
    }
    const data = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    })
    return data
  },

  async verifySession() {
    if (IS_MOCK) {
      await mockDelay(200)
      const storedToken = getToken()
      const restoredUser = storedToken === 'mock-admin-token'
        ? MOCK_ADMIN
        : storedToken === 'mock-panitia-token'
          ? MOCK_PANITIA
          : MOCK_USER
      return { user: restoredUser }
    }
    const data = await apiRequest('/auth/me')
    return data
  },

  async logout() {
    if (IS_MOCK) return
    await apiRequest('/auth/logout', { method: 'POST' })
  },
}
