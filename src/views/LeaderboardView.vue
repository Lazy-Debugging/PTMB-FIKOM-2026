<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Trophy, UsersRound, ChevronDown, ChevronUp } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import SectionHeader from '@/components/ui/SectionHeader.vue'
import LeaderboardPodium from '@/components/ui/LeaderboardPodium.vue'
import LeaderboardRow from '@/components/ui/LeaderboardRow.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { useLeaderboard } from '@/composables/useLeaderboard.js'
import { useAuthStore } from '@/stores/authStore.js'

const authStore = useAuthStore()
const { rankings, groupRankings, expandedGroup, isLoading, error, loadRankings, loadGroupRankings, toggleGroup } = useLeaderboard()

const currentUserId = computed(() => authStore.user?.id || 0)
const viewMode = ref('individual')

const topThree = computed(() => rankings.value.slice(0, 3))
const rest = computed(() => rankings.value.slice(3))
const userRank = computed(() => rankings.value.findIndex((u) => u.id === currentUserId.value) + 1)

watch(viewMode, (mode) => {
  if (mode === 'groups' && !groupRankings.value.length) {
    loadGroupRankings()
  }
})

onMounted(() => {
  loadRankings()
})
</script>

<template>
  <div class="px-5 pt-6 pb-4 animate-slide-up">
    <SectionHeader
      title="Leaderboard"
      subtitle="Siapa yang paling jago?"
      :icon="Trophy"
      accent="brand"
    />

    <!-- Toggle Individual / Kelompok -->
    <GlassSurface level="1" class="mb-4 p-1.5 flex gap-1">
      <button
        @click="viewMode = 'individual'"
        class="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-medium transition-all"
        :class="viewMode === 'individual'
          ? 'bg-brand text-white font-semibold'
          : 'text-text-secondary hover:text-text-primary'"
      >
        <Trophy class="w-3.5 h-3.5" />
        Individual
      </button>
      <button
        @click="viewMode = 'groups'"
        class="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-medium transition-all"
        :class="viewMode === 'groups'
          ? 'bg-brand text-white font-semibold'
          : 'text-text-secondary hover:text-text-primary'"
      >
        <UsersRound class="w-3.5 h-3.5" />
        Kelompok
      </button>
    </GlassSurface>

    <!-- Individual Leaderboard -->
    <template v-if="viewMode === 'individual'">
      <GlassSurface v-if="rankings.length > 0" level="1" class="mb-4 p-4">
        <LeaderboardPodium :top-three="topThree" :current-user-id="currentUserId" />
      </GlassSurface>

      <div v-if="userRank > 0" class="text-center mb-4">
        <p class="text-xs text-text-muted">
          Kamu berada di peringkat
          <span class="text-brand font-semibold">#{{ userRank }}</span>
        </p>
      </div>

      <div v-if="!isLoading" class="space-y-2">
        <LeaderboardRow
          v-for="(user, index) in rankings"
          :key="user.id"
          :rank="index + 1"
          :name="user.name"
          :points="user.points"
          :badges="user.badges"
          :is-current-user="user.id === currentUserId"
          :initials="user.name.substring(0, 2).toUpperCase()"
          class="stagger-item"
          :style="{ animationDelay: `${index * 0.05}s` }"
        />
      </div>
    </template>

    <!-- Group Leaderboard -->
    <template v-if="viewMode === 'groups'">
      <div v-if="!isLoading && groupRankings.length" class="space-y-2">
        <GlassSurface
          v-for="(group, index) in groupRankings"
          :key="group.id"
          level="1"
          class="overflow-hidden"
        >
          <button
            @click="toggleGroup(group.id)"
            class="w-full flex items-center gap-3 p-4 text-left transition-all hover:bg-white/5 active:scale-[0.99]"
          >
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
              :class="index === 0 ? 'bg-gold text-base-dark' : index === 1 ? 'bg-silver text-base-dark' : index === 2 ? 'bg-bronze text-white' : 'bg-white/10 text-text-secondary'"
            >
              {{ index + 1 }}
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-semibold text-text-primary">{{ group.name }}</h3>
              <p class="text-xs text-text-muted">{{ group.memberCount }} anggota</p>
            </div>
            <div class="text-right">
              <p class="text-base font-bold text-brand">{{ group.points }}</p>
              <p class="text-[10px] text-text-muted">pts</p>
            </div>
            <component
              :is="expandedGroup?.id === group.id ? ChevronUp : ChevronDown"
              class="w-4 h-4 text-text-muted shrink-0"
            />
          </button>

          <!-- Expanded members -->
          <div v-if="expandedGroup?.id === group.id" class="px-4 pb-3 space-y-1 animate-slide-up">
            <div class="h-px bg-white/10 mb-2"></div>
            <div
              v-for="(m, i) in (expandedGroup.members || [])"
              :key="m.id"
              class="flex items-center gap-2 py-1.5"
            >
              <span class="text-xs text-text-muted w-5">{{ i + 1 }}</span>
              <span class="text-xs text-text-secondary flex-1">{{ m.name }}</span>
              <span class="text-xs font-mono text-text-muted">{{ m.nim }}</span>
              <span class="text-xs font-semibold text-brand">{{ m.points }}</span>
            </div>
            <div v-if="!(expandedGroup.members || []).length" class="text-center py-2">
              <p class="text-xs text-text-muted">Belum ada anggota</p>
            </div>
          </div>
        </GlassSurface>
      </div>
    </template>

    <!-- Loading -->
    <div v-if="isLoading" class="space-y-2">
      <div v-for="i in 7" :key="i" class="h-14 rounded-2xl bg-white/5 animate-pulse"></div>
    </div>

    <!-- Error -->
    <ErrorState
      v-if="error && !isLoading"
      title="Gagal memuat leaderboard"
      :message="error"
      @retry="viewMode === 'groups' ? loadGroupRankings() : loadRankings()"
    />
  </div>
</template>
