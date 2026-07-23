/**
 * Leaderboard service — fetch rankings.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_RANKINGS = [
  { id: 1, name: 'Rina', points: 420, nim: 'L20012301', groupId: 'g1', groupName: 'Kelompok 1', badges: ['king_of_the_hill', 'completionist'] },
  { id: 2, name: 'Budi', points: 380, nim: 'L20012302', groupId: 'g1', groupName: 'Kelompok 1', badges: ['speed_demon'] },
  { id: 3, name: 'Citra', points: 350, nim: 'L20012303', groupId: 'g2', groupName: 'Kelompok 2', badges: [] },
  { id: 4, name: 'Dodi', points: 310, nim: 'L20012304', groupId: 'g2', groupName: 'Kelompok 2', badges: ['speed_demon'] },
  { id: 5, name: 'Andi', points: 240, nim: 'L20012345', groupId: 'g1', groupName: 'Kelompok 1', badges: ['speed_demon', 'first_blood'] },
  { id: 6, name: 'Eka', points: 210, nim: 'L20012306', groupId: 'g3', groupName: 'Kelompok 3', badges: [] },
  { id: 7, name: 'Fajar', points: 180, nim: 'L20012307', groupId: 'g3', groupName: 'Kelompok 3', badges: ['first_blood'] },
  { id: 8, name: 'Gita', points: 150, nim: 'L20012308', groupId: 'g4', groupName: 'Kelompok 4', badges: [] },
  { id: 9, name: 'Hadi', points: 120, nim: 'L20012309', groupId: 'g4', groupName: 'Kelompok 4', badges: [] },
  { id: 10, name: 'Ira', points: 90, nim: 'L20012310', groupId: 'g5', groupName: 'Kelompok 5', badges: [] },
]

const MOCK_GROUP_RANKINGS = [
  { id: 'g1', name: 'Kelompok 1', points: 1040, memberCount: 3 },
  { id: 'g2', name: 'Kelompok 2', points: 660, memberCount: 2 },
  { id: 'g3', name: 'Kelompok 3', points: 390, memberCount: 2 },
  { id: 'g4', name: 'Kelompok 4', points: 270, memberCount: 2 },
  { id: 'g5', name: 'Kelompok 5', points: 90, memberCount: 1 },
]

const MOCK_GROUP_DETAIL = {
  g1: { id: 'g1', name: 'Kelompok 1', points: 1040, memberCount: 3, members: [
    { id: 1, name: 'Rina', nim: 'L20012301', points: 420 },
    { id: 2, name: 'Budi', nim: 'L20012302', points: 380 },
    { id: 5, name: 'Andi', nim: 'L20012345', points: 240 },
  ]},
}

export const leaderboardService = {
  async getAll() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_RANKINGS
    }
    return apiRequest('/leaderboard')
  },

  async getGroups() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_GROUP_RANKINGS
    }
    return apiRequest('/leaderboard/groups')
  },

  async getGroupDetail(id) {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_GROUP_DETAIL[id] || { id, name: 'Unknown', points: 0, memberCount: 0, members: [] }
    }
    return apiRequest(`/leaderboard/groups/${id}`)
  },
}
