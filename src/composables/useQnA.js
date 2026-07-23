import { storeToRefs } from 'pinia'
import { useQnAStore } from '@/stores/qnaStore.js'
import { useToast } from '@/composables/useToast.js'

/**
 * QnA composable — sessions, questions, upvote, submit.
 */
export function useQnA() {
  const store = useQnAStore()
  const toast = useToast()
  const { sessions, questions, isLoading, error } = storeToRefs(store)

  async function loadSessions() {
    await store.fetchSessions()
    if (store.error) toast.error('Gagal memuat sesi QnA')
  }

  async function loadQuestions(sessionId) {
    await store.fetchQuestions(sessionId)
  }

  async function askQuestion(sessionId, content, isAnonymous, authorName) {
    try {
      await store.submitQuestion(sessionId, content, isAnonymous, authorName)
      toast.success('Pertanyaan terkirim!')
    } catch (e) {
      toast.error(e.message || 'Gagal mengirim pertanyaan')
      throw e
    }
  }

  async function vote(questionId, sessionId) {
    try {
      await store.upvote(questionId, sessionId)
    } catch (e) {
      toast.error('Gagal memberi vote')
      throw e
    }
  }

  async function toggleSession(sessionId, status) {
    try {
      await store.toggleSession(sessionId, status)
      toast.success(status === 'open' ? 'Sesi dibuka' : 'Sesi dikunci')
    } catch (e) {
      toast.error('Gagal mengubah status sesi')
      throw e
    }
  }

  async function markAnswered(questionId, sessionId, isAnswered = true) {
    try {
      await store.markAnswered(questionId, sessionId, isAnswered)
    } catch (e) {
      toast.error('Gagal memperbarui status pertanyaan')
      throw e
    }
  }

  async function createSession(title, speaker, time) {
    try {
      await store.createSession(title, speaker, time)
      toast.success('Sesi berhasil dibuat')
    } catch (e) {
      toast.error('Gagal membuat sesi QnA')
      throw e
    }
  }

  async function deleteSession(sessionId) {
    try {
      await store.deleteSession(sessionId)
      toast.success('Sesi berhasil dihapus')
    } catch (e) {
      toast.error('Gagal menghapus sesi QnA')
      throw e
    }
  }

  return {
    sessions,
    questions,
    isLoading,
    error,
    loadSessions,
    loadQuestions,
    askQuestion,
    vote,
    toggleSession,
    markAnswered,
    createSession,
    deleteSession,
  }
}
