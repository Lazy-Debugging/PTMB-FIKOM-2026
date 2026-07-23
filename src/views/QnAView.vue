﻿<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  MessageCircleQuestion, ThumbsUp, Send, X, User, HelpCircle,
  TrendingUp, Clock, Lock, Unlock, ArrowLeft, Mic
} from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { useQnA } from '@/composables/useQnA.js'

const {
  sessions, questions, isLoading,
  loadSessions, loadQuestions, askQuestion, vote,
} = useQnA()

const selectedSessionId = ref(null)
const sortBy = ref('popular')
const showAskOverlay = ref(false)
const askerName = ref('')
const newQuestion = ref('')
const isAnonim = ref(false)

onMounted(() => {
  loadSessions()
})

const activeSession = computed(() => sessions.value.find(s => s.id === selectedSessionId.value))

const currentQuestions = computed(() => {
  if (!selectedSessionId.value) return []
  const list = [...(questions.value[selectedSessionId.value] || [])]
  if (sortBy.value === 'popular') return list.sort((a, b) => b.votes - a.votes)
  return list
})

const enterSession = (id) => {
  selectedSessionId.value = id
  sortBy.value = 'popular'
  loadQuestions(id)
}

const backToSessions = () => {
  selectedSessionId.value = null
  showAskOverlay.value = false
}

const handleVote = async (qid) => {
  if (!selectedSessionId.value) return
  try {
    await vote(qid, selectedSessionId.value)
  } catch {}
}

const handleSubmit = async () => {
  if (!newQuestion.value.trim() || !selectedSessionId.value) return
  const name = isAnonim.value || !askerName.value.trim() ? null : askerName.value.trim()
  try {
    await askQuestion(selectedSessionId.value, newQuestion.value.trim(), isAnonim.value, name)
    newQuestion.value = ''
    askerName.value = ''
    isAnonim.value = false
    showAskOverlay.value = false
  } catch {}
}

const formatTime = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now - d) / 1000)
  if (diff < 60) return 'Baru saja'
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

const getInitials = (name) => {
  if (!name) return 'A'
  return name.substring(0, 1).toUpperCase()
}

const getAvatarBg = (name) => {
  if (!name) return 'bg-text-muted/30 text-text-muted'
  const colors = [
    'bg-brand text-white',
    'bg-royal text-white',
    'bg-teal text-base-dark',
    'bg-pink text-white',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}
</script>

<template>
  <div class="relative h-dvh flex flex-col animate-slide-up">
    <!-- Session List -->
    <template v-if="!selectedSessionId">
      <div class="px-5 pt-5 pb-3 shrink-0 z-10">
        <div class="flex items-center gap-2 mb-1">
          <MessageCircleQuestion class="w-5 h-5 text-brand" />
          <h1 class="text-lg font-semibold text-text-primary">Tanya Pembicara</h1>
        </div>
        <p class="text-xs text-text-muted">Pilih sesi yang sedang berlangsung</p>
      </div>

      <div class="flex-1 overflow-y-auto px-5 pb-32 space-y-3">
        <GlassSurface
          v-for="s in sessions"
          :key="s.id"
          level="1"
          :interactive="s.status === 'open'"
          class="p-4"
          :class="s.status === 'open' ? '' : 'opacity-60'"
          @click="s.status === 'open' && enterSession(s.id)"
        >
          <div class="flex items-start gap-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              :class="s.status === 'open' ? 'bg-brand/10 text-brand' : 'bg-base-border/30 text-text-muted'"
            >
              <Unlock v-if="s.status === 'open'" class="w-5 h-5" />
              <Lock v-else class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm font-semibold" :class="s.status === 'open' ? 'text-text-primary' : 'text-text-muted'">{{ s.title }}</h3>
                <span
                  class="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                  :class="s.status === 'open' ? 'bg-teal/15 text-teal' : 'bg-base-border/40 text-text-muted'"
                >
                  {{ s.status === 'open' ? 'Dibuka' : 'Terkunci' }}
                </span>
              </div>
              <p class="text-xs text-text-muted mt-0.5">{{ s.speaker }} · {{ s.time }}</p>
              <p class="text-[11px] text-text-muted mt-1">{{ s.questionCount }} pertanyaan</p>
            </div>
            <div v-if="s.status === 'open'" class="self-center">
              <div class="w-7 h-7 rounded-full bg-brand/10 flex items-center justify-center">
                <ArrowLeft class="w-3.5 h-3.5 text-brand rotate-180" />
              </div>
            </div>
          </div>
        </GlassSurface>
      </div>
    </template>

    <!-- Session Detail -->
    <template v-else>
      <!-- Header -->
      <div class="px-5 pt-5 pb-3 shrink-0 z-10">
        <div class="flex items-center gap-3 mb-3">
          <button
            @click="backToSessions"
            class="w-9 h-9 rounded-full glass-1 flex items-center justify-center active:scale-90 transition-all"
          >
            <ArrowLeft class="w-4 h-4 text-text-secondary" />
          </button>
          <div class="flex-1 min-w-0">
            <h1 class="text-base font-semibold text-text-primary truncate">{{ activeSession?.title }}</h1>
            <p class="text-[11px] text-text-muted">{{ activeSession?.speaker }}</p>
          </div>
          <span class="text-xs text-text-muted">{{ currentQuestions.length }} pertanyaan</span>
        </div>

        <GlassSurface level="1" class="p-1.5 flex gap-1 w-fit">
          <button
            @click="sortBy = 'popular'"
            class="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            :class="sortBy === 'popular'
              ? 'bg-brand text-white font-semibold'
              : 'text-text-secondary hover:text-text-primary hover:bg-white/5'"
          >
            <TrendingUp class="w-3.5 h-3.5" />
            Populer
          </button>
          <button
            @click="sortBy = 'latest'"
            class="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            :class="sortBy === 'latest'
              ? 'bg-brand text-white font-semibold'
              : 'text-text-secondary hover:text-text-primary hover:bg-white/5'"
          >
            <Clock class="w-3.5 h-3.5" />
            Terbaru
          </button>
        </GlassSurface>
      </div>

      <!-- Questions List -->
      <div class="flex-1 overflow-y-auto px-5 pb-32 space-y-3">
        <GlassSurface
          v-for="(q, index) in currentQuestions"
          :key="q.id"
          level="1"
          class="p-4 transition-all"
          :class="index === 0 && sortBy === 'popular' ? 'border-brand/30 shadow-[0_0_16px_rgba(255,107,92,0.12)]' : ''"
        >
          <div class="flex items-start gap-3">
            <div
              class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
              :class="getAvatarBg(q.authorName)"
            >
              {{ getInitials(q.authorName) }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span class="text-sm font-semibold text-text-primary">{{ q.authorName || 'Anonim' }}</span>
                <span class="text-[11px] text-text-muted">· {{ formatTime(q.createdAt) }}</span>
              </div>
              <p class="text-sm text-text-secondary leading-relaxed">{{ q.content }}</p>
            </div>
          </div>
          <div class="flex items-center gap-3 mt-3 pt-3 border-t border-white/10">
            <button
              @click="handleVote(q.id)"
              :disabled="q.voted"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-base-dark border border-white/15 text-text-secondary text-xs font-medium transition-all active:scale-95 hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-70"
              :class="q.voted ? 'text-brand border-brand/40' : ''"
            >
              <ThumbsUp class="w-3.5 h-3.5 transition-transform" :class="q.voted ? 'scale-110' : ''" />
              <span>{{ q.votes }}</span>
            </button>
            <span class="text-[11px] text-text-muted">upvote agar terjawab</span>
          </div>
        </GlassSurface>

        <div v-if="currentQuestions.length === 0" class="text-center py-12">
          <Mic class="w-12 h-12 text-text-muted mx-auto mb-3 opacity-30" />
          <p class="text-sm text-text-muted">Belum ada pertanyaan di sesi ini</p>
          <p class="text-xs text-text-muted mt-1">Jadilah yang pertama!</p>
        </div>
      </div>

      <!-- Floating Ask Button -->
      <BaseButton
        variant="fab"
        class="absolute bottom-24 right-5 z-20"
        @click="showAskOverlay = true"
      >
        <Send class="w-5 h-5 text-base-dark" />
      </BaseButton>

      <!-- Ask Overlay -->
      <div
        v-if="showAskOverlay"
        class="absolute inset-0 z-30 flex flex-col justify-end bg-base-dark/80 backdrop-blur-md"
        @click.self="showAskOverlay = false"
      >
        <GlassSurface level="3" class="rounded-t-[28px] p-6 pb-10">
          <div class="w-10 h-1 rounded-full bg-base-border mx-auto mb-5"></div>
          <div class="flex items-center justify-between mb-5">
            <div>
              <h3 class="text-base font-semibold text-text-primary">Ajukan Pertanyaan</h3>
              <p class="text-[11px] text-text-muted mt-0.5">{{ activeSession?.title }}</p>
            </div>
            <button
              @click="showAskOverlay = false"
              class="w-9 h-9 rounded-full bg-base-dark flex items-center justify-center active:scale-90 transition-all"
            >
              <X class="w-4 h-4 text-text-muted" />
            </button>
          </div>

          <div class="flex items-center gap-3 mb-4">
            <BaseInput
              v-model="askerName"
              placeholder="Nama (opsional)"
              :icon="User"
              :disabled="isAnonim"
              class="flex-1"
            />
            <button
              @click="isAnonim = !isAnonim"
              class="px-3 py-2 rounded-button text-xs font-medium border transition-all whitespace-nowrap h-12"
              :class="isAnonim
                ? 'bg-brand text-white border-brand'
                : 'bg-base-dark text-text-secondary border-white/15 hover:border-royal/40'"
            >
              Anonim
            </button>
          </div>

          <BaseTextarea
            v-model="newQuestion"
            rows="3"
            maxlength="200"
            placeholder="Tulis pertanyaan untuk pembicara..."
            show-counter
          />

          <BaseButton
            variant="primary"
            size="lg"
            full-width
            class="mt-4"
            :disabled="!newQuestion.trim()"
            @click="handleSubmit"
          >
            Kirim Pertanyaan
          </BaseButton>
        </GlassSurface>
      </div>
    </template>
  </div>
</template>

