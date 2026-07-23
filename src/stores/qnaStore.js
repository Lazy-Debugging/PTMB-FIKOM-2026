import { defineStore } from 'pinia'
import { ref } from 'vue'
import { qnaService } from '@/services/qnaService.js'

export const useQnAStore = defineStore('qna', () => {
  const sessions = ref([])
  const questions = ref({})
  const isLoading = ref(false)
  const error = ref(null)

  async function fetchSessions() {
    isLoading.value = true
    error.value = null
    try {
      sessions.value = await qnaService.getSessions()
    } catch (e) {
      error.value = e.message
    } finally {
      isLoading.value = false
    }
  }

  async function fetchQuestions(sessionId) {
    try {
      const qs = await qnaService.getQuestions(sessionId)
      questions.value[sessionId] = qs
    } catch (e) {
      error.value = e.message
    }
  }

  async function submitQuestion(sessionId, content, isAnonymous = true, authorName = null) {
    try {
      const q = await qnaService.submitQuestion(sessionId, content, isAnonymous, authorName)
      if (!questions.value[sessionId]) questions.value[sessionId] = []
      questions.value[sessionId].push(q)
      const session = sessions.value.find((s) => s.id === sessionId)
      if (session) session.questionCount = (session.questionCount || 0) + 1
      return q
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function upvote(questionId, sessionId) {
    try {
      const result = await qnaService.upvote(questionId)
      const list = questions.value[sessionId]
      if (list) {
        const q = list.find((q) => q.id === questionId)
        if (q) {
          q.votes = result.votes
          q.voted = true
        }
      }
      return result
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function toggleSession(sessionId, status) {
    try {
      await qnaService.toggleSession(sessionId, status)
      const session = sessions.value.find((s) => s.id === sessionId)
      if (session) session.status = status
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function markAnswered(questionId, sessionId, isAnswered = true) {
    try {
      await qnaService.markAnswered(questionId, isAnswered)
      const list = questions.value[sessionId]
      if (list) {
        const q = list.find((q) => q.id === questionId)
        if (q) q.isAnswered = isAnswered
      }
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function createSession(title, speaker, time) {
    try {
      const s = await qnaService.createSession(title, speaker, time)
      sessions.value.push(s)
      return s
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function deleteSession(sessionId) {
    try {
      await qnaService.deleteSession(sessionId)
      sessions.value = sessions.value.filter(s => s.id !== sessionId)
      delete questions.value[sessionId]
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  return {
    sessions, questions, isLoading, error,
    fetchSessions, fetchQuestions, submitQuestion, upvote,
    toggleSession, markAnswered, createSession, deleteSession,
  }
})
