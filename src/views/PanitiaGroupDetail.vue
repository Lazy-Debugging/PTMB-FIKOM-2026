<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Users, Trophy, Target } from 'lucide-vue-next'
import { groupService } from '@/services/groupService.js'
import GlassSurface from '@/components/ui/GlassSurface.vue'

const route = useRoute()
const router = useRouter()

const isLoading = ref(true)
const error = ref('')
const groupName = ref('')
const members = ref([])

const sortedMembers = computed(() => {
  return [...members.value].sort((a, b) => b.totalPoints - a.totalPoints)
})

async function loadData() {
  isLoading.value = true
  error.value = ''
  try {
    const data = await groupService.getPanitiaGroupMembers(route.params.id)
    groupName.value = data.groupName
    members.value = data.members
  } catch (e) {
    error.value = e.message || 'Gagal memuat data kelompok'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="px-5 pt-6 pb-20 animate-slide-up">
    <!-- Header -->
    <div class="flex items-center justify-between mb-5">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-2xl bg-pink/10 border border-pink/25 flex items-center justify-center">
          <Users class="w-5 h-5 text-pink" />
        </div>
        <div>
          <p class="text-[10px] uppercase tracking-widest text-pink font-semibold">
            Detail Kelompok
          </p>
          <h1 class="text-lg font-semibold text-text-primary">
            {{ isLoading ? 'Memuat...' : groupName }}
          </h1>
        </div>
      </div>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3 py-2 rounded-full glass-1 text-xs text-text-secondary hover:text-text-primary transition-all"
        @click="router.back()"
      >
        <ArrowLeft class="w-3.5 h-3.5" />
        Kembali
      </button>
    </div>

    <!-- Error state -->
    <div v-if="error" class="text-center py-10">
      <p class="text-sm text-warning">{{ error }}</p>
      <button class="mt-4 px-4 py-2 bg-white/10 rounded-full text-sm" @click="loadData">Coba lagi</button>
    </div>

    <!-- Loading -->
    <div v-else-if="isLoading" class="space-y-3">
      <div v-for="i in 5" :key="i" class="h-20 rounded-2xl bg-white/5 animate-pulse"></div>
    </div>

    <!-- Content -->
    <template v-else>
      <div class="flex items-center justify-between px-1 mb-3">
        <h3 class="text-sm font-semibold text-text-primary">Anggota Kelompok</h3>
        <p class="text-xs text-text-muted">{{ members.length }} Peserta</p>
      </div>

      <div v-if="members.length === 0" class="text-center py-10">
        <p class="text-sm text-text-secondary">Belum ada anggota di kelompok ini.</p>
      </div>

      <div v-else class="space-y-3">
        <GlassSurface
          v-for="(member, index) in sortedMembers"
          :key="member.id"
          level="1"
          class="p-4"
        >
          <div class="flex items-start gap-3">
            <div
              class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-1"
              :class="
                index === 0 ? 'bg-[#FFD700]/20 text-[#FFD700]' :
                index === 1 ? 'bg-[#C0C0C0]/20 text-[#C0C0C0]' :
                index === 2 ? 'bg-[#CD7F32]/20 text-[#CD7F32]' :
                'bg-white/5 text-text-muted'
              "
            >
              #{{ index + 1 }}
            </div>
            
            <div class="flex-1 min-w-0">
              <h4 class="text-sm font-semibold text-text-primary truncate">{{ member.name }}</h4>
              <p class="text-[11px] text-text-muted mb-2">{{ member.nim }}</p>
              
              <div class="flex items-center gap-4">
                <div class="flex items-center gap-1.5 text-xs">
                  <Trophy class="w-3.5 h-3.5 text-warning" />
                  <span class="font-medium text-white">{{ member.totalPoints }}</span>
                </div>
                <div class="flex items-center gap-1.5 text-xs">
                  <Target class="w-3.5 h-3.5 text-brand" />
                  <span class="font-medium text-white">{{ member.challengeCount }}</span>
                  <span class="text-[10px] text-text-muted hidden sm:inline">Tugas</span>
                </div>
              </div>
            </div>
          </div>
        </GlassSurface>
      </div>
    </template>
  </div>
</template>
