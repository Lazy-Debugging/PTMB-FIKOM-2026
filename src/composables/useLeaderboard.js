import { storeToRefs } from 'pinia'
import { useLeaderboardStore } from '@/stores/leaderboardStore.js'

/**
 * Leaderboard composable — individual + group rankings.
 */
export function useLeaderboard() {
  const store = useLeaderboardStore()
  const { rankings, groupRankings, expandedGroup, isLoading, error } = storeToRefs(store)

  async function loadRankings() {
    await store.fetchRankings()
  }

  async function loadGroupRankings() {
    await store.fetchGroupRankings()
  }

  async function toggleGroup(id) {
    await store.expandGroup(id)
  }

  return {
    rankings,
    groupRankings,
    expandedGroup,
    isLoading,
    error,
    loadRankings,
    loadGroupRankings,
    toggleGroup,
  }
}
