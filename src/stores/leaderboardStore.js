import { defineStore } from 'pinia'
import { ref } from 'vue'
import { leaderboardService } from '@/services/leaderboardService.js'

export const useLeaderboardStore = defineStore('leaderboard', () => {
  const rankings = ref([])
  const groupRankings = ref([])
  const expandedGroup = ref(null)
  const isLoading = ref(false)
  const error = ref(null)

  async function fetchRankings() {
    isLoading.value = true
    error.value = null
    try {
      rankings.value = await leaderboardService.getAll()
    } catch (e) {
      error.value = e.message
    } finally {
      isLoading.value = false
    }
  }

  async function fetchGroupRankings() {
    isLoading.value = true
    error.value = null
    try {
      groupRankings.value = await leaderboardService.getGroups()
    } catch (e) {
      error.value = e.message
    } finally {
      isLoading.value = false
    }
  }

  async function expandGroup(id) {
    if (expandedGroup.value?.id === id) {
      expandedGroup.value = null
      return
    }
    try {
      const detail = await leaderboardService.getGroupDetail(id)
      expandedGroup.value = detail
    } catch (e) {
      error.value = e.message
    }
  }

  return { rankings, groupRankings, expandedGroup, isLoading, error, fetchRankings, fetchGroupRankings, expandGroup }
})
