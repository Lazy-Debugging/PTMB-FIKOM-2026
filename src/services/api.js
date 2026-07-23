/**
 * API wrapper — fetch dengan auth header, error handling, dan mock fallback.
 * Saat VITE_API_URL kosong, semua request fallback ke mock data.
 */

const BASE_URL = import.meta.env.VITE_API_URL || ''
const IS_MOCK = !BASE_URL

/**
 * Simpan token di localStorage untuk session persistence.
 */
const TOKEN_KEY = 'ptmb_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/**
 * Core fetch wrapper.
 * @param {string} path - endpoint path (e.g. '/panitia')
 * @param {object} options - fetch options (method, body, headers)
 * @returns {Promise<any>} - parsed JSON response
 */
export async function apiRequest(path, options = {}) {
  if (IS_MOCK) {
    throw new Error('MOCK_MODE')
  }

  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401) {
      const hasToken = !!getToken()
      if (hasToken) setToken(null)
      throw new Error(error.message || (hasToken ? 'Sesi berakhir, silakan masuk lagi' : 'NIM atau kode akses salah'))
    }
    throw new Error(error.message || `Request failed: ${response.status}`)
  }

  return response.json()
}

/**
 * Helper untuk mock delay — simulasi network latency.
 */
export function mockDelay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export { IS_MOCK }
