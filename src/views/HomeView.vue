<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Trophy, Zap, Target, Lock, Unlock, CheckCircle2, MapPin, LogOut } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import StatCard from '@/components/ui/StatCard.vue'
import SectionHeader from '@/components/ui/SectionHeader.vue'
import BadgeIcon from '@/components/ui/BadgeIcon.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { usePanitia } from '@/composables/usePanitia.js'
import { useLeaderboard } from '@/composables/useLeaderboard.js'

const router = useRouter()
const authStore = useAuthStore()
const { panitiaList, totalPoints, completedCount, totalCount, loadPanitia, getPanitiaStatus } = usePanitia()
const { rankings, loadRankings } = useLeaderboard()

const userName = computed(() => authStore.user?.name || 'Peserta')
const currentRank = computed(() => {
  const idx = rankings.value.findIndex((r) => r.id === authStore.user?.id)
  return idx >= 0 ? idx + 1 : '-'
})

const userBadges = computed(() => authStore.user?.badges || [])

const progressPercent = computed(() =>
  totalCount.value > 0 ? Math.round((completedCount.value / totalCount.value) * 100) : 0
)

const homePanitia = computed(() => panitiaList.value.slice(0, 3))

const statusIcon = { completed: CheckCircle2, active: Unlock, locked: Lock }

function logout() {
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  loadPanitia()
  loadRankings()
})
</script>

<template>
  <div class="px-5 pt-6 pb-4 animate-slide-up">
    <!-- Welcome card -->
    <GlassSurface level="1" accent="brand" class="mb-6 p-5">
      <div class="flex items-center gap-4">
        <div class="w-12 h-12 rounded-full bg-gradient-to-br from-brand to-royal flex items-center justify-center text-base-dark font-bold text-lg shrink-0">
          {{ userName.substring(0, 2).toUpperCase() }}
        </div>
        <div class="flex-1 min-w-0">
          <h1 class="text-lg font-semibold text-text-primary truncate">Halo, {{ userName }}! 👋</h1>
          <p v-if="authStore.user?.groupName" class="text-xs text-brand font-medium mt-0.5 truncate">
            {{ authStore.user.groupName }} <span v-if="authStore.user?.coTrainerName" class="text-text-secondary">• CT: {{ authStore.user.coTrainerName }}</span>
          </p>
          <p v-else-if="!userBadges.length" class="text-sm text-text-secondary mt-0.5">Semangat PTMB-nya!</p>
          <div v-else class="flex gap-1.5 mt-2 flex-wrap">
            <BadgeIcon
              v-for="badgeId in userBadges"
              :key="badgeId"
              :badge-id="badgeId"
              size="sm"
            />
          </div>
        </div>
        <button
          type="button"
          class="w-10 h-10 rounded-full glass-1 flex items-center justify-center text-text-muted hover:text-warning hover:border-warning/40 transition-all active:scale-90 shrink-0"
          title="Keluar"
          aria-label="Keluar dari akun"
          @click="logout"
        >
          <LogOut class="w-4 h-4" />
        </button>
      </div>
    </GlassSurface>

    <!-- Stats row -->
    <div class="grid grid-cols-2 gap-3 mb-6">
      <StatCard
        :value="totalPoints"
        label="Poin"
        :icon="Zap"
        accent="brand"
      />
      <StatCard
        :value="`#${currentRank}`"
        label="Ranking"
        :icon="Trophy"
        accent="royal"
      />
    </div>

    <!-- Progress -->
    <GlassSurface level="1" class="mb-6 p-4">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          <div class="w-1 h-4 rounded-full bg-royal"></div>
          <h2 class="text-sm font-semibold text-text-primary">Progress Kamu</h2>
        </div>
        <span class="text-xs text-text-muted font-mono">{{ completedCount }}/{{ totalCount }}</span>
      </div>
      <div class="h-3 rounded-full bg-base-border/40 overflow-hidden">
        <div
          class="h-full rounded-full bg-gradient-to-r from-brand to-teal transition-all duration-700"
          :style="{ width: progressPercent + '%', boxShadow: '0 0 12px rgba(255,107,92,0.30)' }"
        ></div>
      </div>
      <p class="text-xs text-text-muted mt-2">{{ progressPercent }}% panitia selesai</p>
    </GlassSurface>

    <!-- Panitia -->
    <div>
      <SectionHeader
        title="Panitia & Challenge"
        subtitle="Kunjungi panitia untuk challenge"
        :icon="Target"
        accent="brand"
        action-label="Lihat Semua"
        action-to="/challenges"
      />
      <div class="space-y-3">
        <GlassSurface
          v-for="p in homePanitia"
          :key="p.id"
          level="1"
          :interactive="getPanitiaStatus(p) === 'active'"
          class="p-4 transition-all"
          @click="getPanitiaStatus(p) === 'active' && router.push('/unlock')"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              :class="getPanitiaStatus(p) === 'completed' ? 'bg-teal/10' : getPanitiaStatus(p) === 'active' ? 'bg-brand/10' : 'bg-white/5'"
            >
              <component
                :is="statusIcon[getPanitiaStatus(p)]"
                class="w-5 h-5"
                :class="getPanitiaStatus(p) === 'completed' ? 'text-teal' : getPanitiaStatus(p) === 'active' ? 'text-brand' : 'text-text-muted'"
              />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-semibold text-text-primary truncate">{{ p.name }}</h3>
              <div class="flex items-center gap-2 mt-0.5">
                <span v-if="p.location" class="text-[10px] text-text-muted flex items-center gap-1">
                  <MapPin class="w-3 h-3" />
                  {{ p.location }}
                </span>
                <span
                  class="text-[10px] font-medium px-2 py-0.5 rounded-full"
                  :class="getPanitiaStatus(p) === 'completed' ? 'bg-teal/15 text-teal' : getPanitiaStatus(p) === 'active' ? 'bg-brand/15 text-brand' : 'bg-base-border/30 text-text-muted'"
                >
                  {{ getPanitiaStatus(p) === 'completed' ? 'Selesai' : getPanitiaStatus(p) === 'active' ? 'Terbuka' : 'Tertutup' }}
                </span>
              </div>
            </div>
          </div>
        </GlassSurface>
      </div>
    </div>
  </div>
</template>
