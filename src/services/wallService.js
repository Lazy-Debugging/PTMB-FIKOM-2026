/**
 * Wall service — fetch messages, post message, lock status.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'
import { updateMockWallMode } from './settingsService.js'

/* Mock demo: 80 pesan untuk review showcase skala penuh */
const KESAN_SAMPLES = [
  'Halo semua! Semangat PTMB!',
  'Seru banget hari ini, kakak-kakaknya asik semua',
  'Gak nyesel masuk Fikom',
  'Awalnya deg-degan, ternyata seru parah',
  'Games tadi kocak banget, ketawa terus',
  'Dapat banyak teman baru hari ini',
  'Materinya kece, gak bikin ngantuk',
  'PTMB tahun ini beda, keren konsepnya',
  'Suka banget sama sesi sharing tadi',
  'Capek tapi puas, worth it!',
  'Kelompokku paling kompak sih ini',
  'Pertama kali presentasi langsung pede',
  'Ice breaking-nya pecah abis',
  'Bangga jadi bagian Fikom SCU',
]
const PESAN_SAMPLES = [
  'Fikom keren banget!',
  'Terima kasih panitia!',
  'Semoga makin solid angkatan kita',
  'Sukses terus buat kakak panitia',
  'Jangan lupa istirahat ya semuanya',
  'Semoga tahun depan makin seru lagi',
  'Tetap semangat kuliahnya teman-teman',
  'Kita lulus bareng-bareng ya!',
  'Semoga ilmunya berkah semua',
  'Panitia keren, acaranya rapi banget',
  'Semangat menggapai mimpi di Fikom',
  'Jaga kekompakan sampai wisuda',
  'Semoga jadi angkatan paling berprestasi',
  'Buat adik tingkat nanti, nikmati prosesnya',
]
const MOCK_EMOJIS = ['🔥', '✨', '🎉', '💙', '😄', '🙌', '💪', '🌟']

const MOCK_MESSAGES = Array.from({ length: 80 }, (_, i) => {
  const isKesan = i % 2 === 0
  const pool = isKesan ? KESAN_SAMPLES : PESAN_SAMPLES
  return {
    id: i + 1,
    content: `${pool[i % pool.length]} ${MOCK_EMOJIS[i % MOCK_EMOJIS.length]}`,
    session: isKesan ? 'kesan' : 'pesan',
    color: i % 6,
    isAnonymous: i % 3 !== 0,
    authorName: i % 3 === 0 ? ['Eka', 'Fajar', 'Sinta', 'Rama', 'Dewi'][i % 5] : null,
    createdAt: new Date(Date.UTC(2026, 5, 22, 8, i * 7 % 600)).toISOString(),
  }
})

let mockMode = 'open'

export const wallService = {
  async getMessages() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_MESSAGES
    }
    return apiRequest('/wall')
  },

  async postMessage(content, session, isAnonymous = true, authorName = null) {
    if (IS_MOCK) {
      await mockDelay(500)
      if (mockMode !== 'open') throw new Error('Wall sedang tidak menerima pesan')
      const msg = {
        id: Date.now(),
        content: content.trim(),
        session,
        color: Math.floor(Math.random() * 5),
        isAnonymous,
        authorName: isAnonymous ? null : authorName,
        createdAt: new Date().toISOString(),
      }
      MOCK_MESSAGES.unshift(msg)
      return msg
    }
    return apiRequest('/wall', {
      method: 'POST',
      body: JSON.stringify({ content, session, isAnonymous, authorName }),
    })
  },

  async getSettings() {
    if (IS_MOCK) {
      await mockDelay(200)
      return { mode: mockMode }
    }
    return apiRequest('/wall/settings')
  },

  async setMode(mode) {
    if (IS_MOCK) {
      await mockDelay(300)
      mockMode = mode
      updateMockWallMode(mode)
      return { mode }
    }
    return apiRequest('/admin/wall/mode', {
      method: 'PUT',
      body: JSON.stringify({ mode }),
    })
  },

  async getAdminMessages() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_MESSAGES.map(m => ({ ...m, isHidden: false }))
    }
    return apiRequest('/admin/wall/messages')
  },

  async toggleHide(id, isHidden) {
    if (IS_MOCK) {
      await mockDelay(200)
      return { success: true }
    }
    return apiRequest(`/admin/wall/${id}/hide`, {
      method: 'PUT',
      body: JSON.stringify({ isHidden }),
    })
  },

  async deleteMessage(id) {
    if (IS_MOCK) {
      await mockDelay(200)
      return { success: true }
    }
    return apiRequest(`/admin/wall/${id}`, { method: 'DELETE' })
  },

  async exportMessages(format = 'json') {
    if (IS_MOCK) {
      await mockDelay(500)
      return MOCK_MESSAGES
    }
    return apiRequest(`/admin/wall/export?format=${format}`)
  },
}
