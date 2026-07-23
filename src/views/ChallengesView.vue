<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Trophy, Lock, Unlock, CheckCircle2, MapPin, Users, Zap, Search, MessageCircle, Target } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { usePanitia } from '@/composables/usePanitia.js'

const router = useRouter()
const { panitiaList, isLoading, error, totalPoints, completedCount, totalCount, openCount, loadPanitia, getPanitiaStatus } = usePanitia()

const filter = ref('all')

const filterTabs = [
  { key: 'all', label: 'Semua' },
  { key: 'active', label: 'Terbuka' },
  { key: 'completed', label: 'Selesai' },
]

const iconMap = { Users, MapPin, Zap, Search, MessageCircle, Target }

const filteredPanitia = computed(() => {
  if (filter.value === 'all') return panitiaList.value
  return panitiaList.value.filter((p) => getPanitiaStatus(p) === filter.value)
})

const progressPercent = computed(() =>
  totalCount.value > 0 ? Math.round((completedCount.value / totalCount.value) * 100) : 0
)

const statusConfig = {
  completed: {
    icon: CheckCircle2,
    iconClass: 'text-teal',
    bgClass: 'bg-teal/10',
    borderClass: 'border-teal/30',
    titleClass: 'text-teal',
    statusLabel: 'Selesai',
    statusClass: 'bg-teal/15 text-teal',
  },
  active: {
    icon: Unlock,
    iconClass: 'text-brand',
    bgClass: 'bg-brand/10',
    borderClass: 'border-brand/30 hover:border-brand/50',
    titleClass: 'text-text-primary',
    statusLabel: 'Silakan datang',
    statusClass: 'bg-brand/15 text-brand',
  },
  locked: {
    icon: Lock,
    iconClass: 'text-text-muted',
    bgClass: 'bg-white/5',
    borderClass: 'border-white/10 border-dashed',
    titleClass: 'text-text-secondary',
    statusLabel: 'Belum dibuka',
    statusClass: 'bg-base-border/30 text-text-muted',
  },
}

function getStatus(panitia) {
  return statusConfig[getPanitiaStatus(panitia)] || statusConfig.locked
}

function handleTap(panitia) {
  const status = getPanitiaStatus(panitia)
  if (status === 'active') {
    router.push('/unlock')
  }
}

onMounted(() => {
  loadPanitia()
})
</script>

<template>
  <div class="px-5 pt-6 pb-4 animate-slide-up">
    <!-- Header with progress -->
    <GlassSurface level="1" accent="brand" class="mb-5 p-5">
      <div class="flex items-center gap-2 mb-2">
        <Trophy class="w-5 h-5 text-brand" />
        <h1 class="text-lg font-semibold text-text-primary">Panitia & Challenge</h1>
      </div>
      <p class="text-sm text-text-secondary">{{ completedCount }} dari {{ totalCount }} panitia selesai</p>

      <div class="mt-3 h-3 rounded-full bg-base-border/40 overflow-hidden">
        <div
          class="h-full rounded-full bg-gradient-to-r from-brand to-teal transition-all duration-700"
          :style="{ width: progressPercent + '%', boxShadow: '0 0 12px rgba(255,107,92,0.30)' }"
        ></div>
      </div>
      <div class="flex items-center justify-between mt-2">
        <p class="text-xs text-text-muted">{{ progressPercent }}% progress</p>
        <p class="text-xs font-semibold text-brand">{{ totalPoints }} poin</p>
      </div>
    </GlassSurface>

    <!-- Filter tabs -->
    <GlassSurface level="1" class="mb-5 p-2 flex gap-1 overflow-x-auto scrollbar-hide">
      <button
        v-for="tab in filterTabs"
        :key="tab.key"
        @click="filter = tab.key"
        class="px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap"
        :class="filter === tab.key
          ? 'bg-brand text-white font-semibold'
          : 'text-text-secondary hover:text-text-primary hover:bg-white/5'"
      >
        {{ tab.label }}
        <span v-if="tab.key === 'active'" class="ml-1 opacity-70">({{ openCount }})</span>
      </button>
    </GlassSurface>

    <!-- Panitia cards -->
    <div class="space-y-3">
      <GlassSurface
        v-for="p in filteredPanitia"
        :key="p.id"
        level="1"
        :accent="getPanitiaStatus(p) === 'active' ? 'brand' : getPanitiaStatus(p) === 'completed' ? 'teal' : 'none'"
        :interactive="getPanitiaStatus(p) === 'active'"
        class="p-4 transition-all duration-200"
        :class="[
          getStatus(p).borderClass,
          getPanitiaStatus(p) === 'locked' ? 'opacity-70' : ''
        ]"
        @click="handleTap(p)"
      >
        <div class="flex items-center gap-3">
          <!-- Icon -->
          <div
            class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all"
            :class="getStatus(p).bgClass"
          >
            <component
              :is="iconMap[p.icon] || getStatus(p).icon"
              class="w-5 h-5"
              :class="getStatus(p).iconClass"
              :style="getPanitiaStatus(p) === 'completed' ? {} : { color: p.color }"
            />
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-1 flex-wrap">
              <h3 class="text-sm font-semibold" :class="getStatus(p).titleClass">
                {{ p.name }}
              </h3>
              <span
                class="text-[10px] font-medium px-2 py-0.5 rounded-full"
                :class="getStatus(p).statusClass"
              >
                {{ getStatus(p).statusLabel }}
              </span>
            </div>
            <p v-if="p.panitia?.length" class="text-[10px] text-text-muted mt-0.5 mb-1.5 leading-tight">
              Penjaga: {{ p.panitia.map(a => a.name + (a.divisi ? ` (${a.divisi})` : '')).join(', ') }}
            </p>

            <div class="flex items-center gap-3">
              <span v-if="p.location" class="text-[10px] text-text-muted flex items-center gap-1">
                <MapPin class="w-3 h-3" />
                {{ p.location }}
              </span>
              <span
                v-if="getPanitiaStatus(p) === 'completed'"
                class="text-[10px] font-bold px-2 py-1 rounded-lg bg-teal text-white"
              >
                +{{ p.points }} poin
              </span>
            </div>
          </div>

          <!-- Arrow for active -->
          <div v-if="getPanitiaStatus(p) === 'active'" class="shrink-0">
            <div class="w-8 h-8 rounded-full bg-brand/15 flex items-center justify-center">
              <Unlock class="w-4 h-4 text-brand" />
            </div>
          </div>
        </div>
      </GlassSurface>
    </div>

    <!-- Empty state -->
    <div v-if="filteredPanitia.length === 0 && !isLoading" class="text-center py-12">
      <div class="w-16 h-16 rounded-full bg-base-surface flex items-center justify-center mx-auto mb-4">
        <Target class="w-8 h-8 text-text-muted" />
      </div>
      <p class="text-sm text-text-secondary">Tidak ada panitia di kategori ini</p>
      <p class="text-xs text-text-muted mt-1">Coba filter lain</p>
    </div>

    <!-- Error state -->
    <ErrorState
      v-if="error && !isLoading"
      title="Gagal memuat panitia"
      :message="error"
      @retry="loadPanitia"
    />

    <!-- Loading state -->
    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="h-16 rounded-2xl bg-white/5 animate-pulse"></div>
    </div>
  </div>
</template>
