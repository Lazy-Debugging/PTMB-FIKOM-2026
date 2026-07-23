/**
 * QnA service — sessions, questions, upvote, submit.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_SESSIONS = [
  { id: 1, title: 'Talk Show: Industri Kreatif', speaker: 'Pak Andi', time: '09:00 - 10:30', status: 'open', questionCount: 12 },
  { id: 2, title: 'Workshop Content Creation', speaker: 'Bu Sari', time: '11:00 - 12:30', status: 'open', questionCount: 8 },
  { id: 3, title: 'Panel Discussion: AI & Media', speaker: 'Pak Budi', time: '13:00 - 14:30', status: 'locked', questionCount: 0 },
]

const MOCK_QUESTIONS = {
  1: [
    { id: 1, sessionId: 1, content: 'Bagaimana cara memulai karir di industri kreatif?', authorName: null, isAnonymous: true, votes: 5, isAnswered: false, createdAt: '2026-06-22T08:30:00Z' },
    { id: 2, sessionId: 1, content: 'Apa skill yang paling dibutuhkan?', authorName: 'Eka', isAnonymous: false, votes: 3, isAnswered: true, createdAt: '2026-06-22T08:35:00Z' },
    { id: 3, sessionId: 1, content: 'Apakah portfolio lebih penting dari IPK?', authorName: null, isAnonymous: true, votes: 7, isAnswered: false, createdAt: '2026-06-22T08:40:00Z' },
  ],
  2: [
    { id: 4, sessionId: 2, content: 'Tools apa yang recommended untuk pemula?', authorName: 'Fajar', isAnonymous: false, votes: 2, isAnswered: false, createdAt: '2026-06-22T10:30:00Z' },
  ],
  3: [],
}

export const qnaService = {
  async getSessions() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_SESSIONS
    }
    return apiRequest('/qna/sessions')
  },

  async getQuestions(sessionId) {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_QUESTIONS[sessionId] || []
    }
    return apiRequest(`/qna/${sessionId}/questions`)
  },

  async submitQuestion(sessionId, content, isAnonymous = true, authorName = null) {
    if (IS_MOCK) {
      await mockDelay(500)
      const q = {
        id: Date.now(),
        sessionId,
        content: content.trim(),
        authorName: isAnonymous ? null : authorName,
        isAnonymous,
        votes: 0,
        isAnswered: false,
        createdAt: new Date().toISOString(),
      }
      if (!MOCK_QUESTIONS[sessionId]) MOCK_QUESTIONS[sessionId] = []
      MOCK_QUESTIONS[sessionId].push(q)
      return q
    }
    return apiRequest(`/qna/${sessionId}/questions`, {
      method: 'POST',
      body: JSON.stringify({ content, isAnonymous, authorName }),
    })
  },

  async upvote(questionId) {
    if (IS_MOCK) {
      await mockDelay(200)
      for (const sid in MOCK_QUESTIONS) {
        const q = MOCK_QUESTIONS[sid].find((q) => q.id === questionId)
        if (q) {
          q.votes += 1
          return { success: true, votes: q.votes }
        }
      }
      throw new Error('Pertanyaan tidak ditemukan')
    }
    return apiRequest(`/qna/${questionId}/vote`, { method: 'POST' })
  },

  async toggleSession(sessionId, status) {
    if (IS_MOCK) {
      await mockDelay(300)
      const s = MOCK_SESSIONS.find((s) => s.id === sessionId)
      if (s) s.status = status
      return { success: true }
    }
    return apiRequest(`/admin/qna/${sessionId}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
  },

  async markAnswered(questionId, isAnswered = true) {
    if (IS_MOCK) {
      await mockDelay(200)
      for (const sid in MOCK_QUESTIONS) {
        const q = MOCK_QUESTIONS[sid].find((q) => q.id === questionId)
        if (q) {
          q.isAnswered = isAnswered
          return { success: true }
        }
      }
    }
    return apiRequest(`/admin/qna/${questionId}/answered`, {
      method: 'PUT',
      body: JSON.stringify({ isAnswered }),
    })
  },

  async createSession(title, speaker, time) {
    if (IS_MOCK) {
      await mockDelay(300)
      const s = { id: Date.now(), title, speaker, time, status: 'locked', questionCount: 0 }
      MOCK_SESSIONS.push(s)
      return s
    }
    return apiRequest('/admin/qna/sessions', {
      method: 'POST',
      body: JSON.stringify({ title, speaker, time })
    })
  },

  async deleteSession(sessionId) {
    if (IS_MOCK) {
      await mockDelay(300)
      const index = MOCK_SESSIONS.findIndex((s) => s.id === sessionId)
      if (index >= 0) MOCK_SESSIONS.splice(index, 1)
      return { success: true }
    }
    return apiRequest(`/admin/qna/sessions/${sessionId}`, { method: 'DELETE' })
  },
}
