<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import {
  LogOut, Target, MessageCircleQuestion, Users, Trophy,
  Plus, Trash2, Save, ChevronRight, Lock, Unlock, Eye,
  Shield, BarChart3, StickyNote, CheckCircle2, UsersRound,
  Upload, Search, Edit3, X, QrCode, Download, Camera
} from 'lucide-vue-next'
import AdminTwibbon from '@/components/admin/AdminTwibbon.vue'
import MultiSelectDropdown from '@/components/ui/MultiSelectDropdown.vue'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import StatCard from '@/components/ui/StatCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { useChallengeStore } from '@/stores/challengeStore.js'
import { useWall } from '@/composables/useWall.js'
import { useQnA } from '@/composables/useQnA.js'
import { useToast } from '@/composables/useToast.js'
import { groupService } from '@/services/groupService.js'
import { userService } from '@/services/userService.js'
import { panitiaAccountService } from '@/services/panitiaAccountService.js'
import html2canvas from 'html2canvas'
import GIF from 'gif.js'
import GifExporter from '@/components/wall/GifExporter.vue'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const challengeStore = useChallengeStore()
const { mode: wallMode, loadSettings: loadWallSettings, changeMode } = useWall()
const { sessions: qnaSessions, questions: qnaQuestions, loadSessions: loadQnASessions, loadQuestions, toggleSession, markAnswered, createSession, deleteSession } = useQnA()

const activeTab = ref('overview')

// === Groups ===
const groups = ref([])
const newGroupName = ref('')
const newGroupPanitiaId = ref('')
const showAddGroup = ref(false)
const editingGroup = ref(null)
const editGroupName = ref('')
const editGroupPanitiaId = ref('')

async function loadGroups() {
  try {
    groups.value = await groupService.listAdmin()
  } catch (e) {
    toast.error('Gagal memuat kelompok')
  }
}

async function addGroup() {
  if (!newGroupName.value.trim()) return
  try {
    const created = await groupService.create(newGroupName.value.trim(), newGroupPanitiaId.value || null)
    // append dengan panitia detail
    if (created.panitiaId) {
      created.panitia = panitiaAccounts.value.find(p => p.id === created.panitiaId) || null
    }
    groups.value.push(created)
    newGroupName.value = ''
    newGroupPanitiaId.value = ''
    showAddGroup.value = false
    toast.success('Kelompok ditambahkan')
  } catch (e) {
    toast.error(e.message || 'Gagal menambah kelompok')
  }
}

async function renameGroup(g) {
  if (!editGroupName.value.trim() || (editGroupName.value === g.name && editGroupPanitiaId.value === (g.panitiaId || ''))) {
    editingGroup.value = null
    return
  }
  try {
    const panitiaId = editGroupPanitiaId.value || null
    const updated = await groupService.update(g.id, { name: editGroupName.value.trim(), panitiaId })
    const idx = groups.value.findIndex(x => x.id === g.id)
    if (idx >= 0) { 
      groups.value[idx].name = updated.name; 
      groups.value[idx].panitiaId = updated.panitiaId; 
      groups.value[idx].panitia = updated.panitiaId ? (panitiaAccounts.value.find(p => p.id === updated.panitiaId) || null) : null; 
    }
    editingGroup.value = null
    toast.success('Kelompok diperbarui')
  } catch (e) {
    toast.error(e.message || 'Gagal mengubah kelompok')
  }
}

async function deleteGroup(g) {
  if (!confirm(`Hapus "${g.name}"? Anggota akan dilepas dari kelompok ini.`)) return
  try {
    await groupService.delete(g.id)
    groups.value = groups.value.filter(x => x.id !== g.id)
    toast.success('Kelompok dihapus')
  } catch (e) {
    toast.error(e.message || 'Gagal menghapus kelompok')
  }
}

function startEditGroup(g) {
  editingGroup.value = g.id
  editGroupName.value = g.name
  editGroupPanitiaId.value = g.panitiaId || ''
}

// === Participants ===
const participants = ref([])
const participantSearch = ref('')
const showAddParticipant = ref(false)
const newParticipant = ref({ nim: '', name: '', groupId: '' })
const showImport = ref(false)
const csvText = ref('')
const csvPreview = ref([])
const stats = ref({ totalParticipants: 0, totalGroups: 0, totalQuestions: 0, activeChallenges: 0, completedUnlocks: 0 })

async function loadParticipants() {
  try {
    const data = await userService.list({ search: participantSearch.value, perPage: 100 })
    participants.value = data.items || data
  } catch (e) {
    toast.error('Gagal memuat peserta')
  }
}

async function loadStats() {
  try {
    stats.value = await userService.getStats()
  } catch {
    // silent fail
  }
}

async function addParticipant() {
  if (!newParticipant.value.nim.trim() || !newParticipant.value.name.trim()) return
  try {
    const selectedGroup = groups.value.find((group) => group.id === newParticipant.value.groupId)
    const result = await userService.create({
      nim: newParticipant.value.nim.trim(),
      name: newParticipant.value.name.trim(),
      groupId: newParticipant.value.groupId || null,
      groupName: selectedGroup?.name || null,
      accessCode: newParticipant.value.accessCode?.trim() || undefined,
    })
    toast.success(`Peserta dibuat. Kode: ${result.accessCode}`)
    newParticipant.value = { nim: '', name: '', groupId: '', accessCode: '' }
    showAddParticipant.value = false
    loadParticipants()
    loadGroups()
  } catch (e) {
    toast.error(e.message || 'Gagal menambah peserta')
  }
}

async function deleteParticipant(p) {
  if (!confirm(`Hapus peserta ${p.name}?`)) return
  try {
    await userService.delete(p.id)
    participants.value = participants.value.filter(x => x.id !== p.id)
    toast.success('Peserta dihapus')
  } catch (e) {
    toast.error(e.message || 'Gagal menghapus peserta')
  }
}

function parseCSV() {
  const lines = csvText.value.trim().split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) {
    toast.error('CSV minimal header + 1 baris')
    return
  }
  const header = parseCsvLine(lines[0]).map((value) => value.toLowerCase())
  const nimIndex = header.indexOf('nim')
  const nameIndex = header.indexOf('nama') >= 0 ? header.indexOf('nama') : header.indexOf('name')
  const groupIndex = header.indexOf('kelompok') >= 0 ? header.indexOf('kelompok') : header.indexOf('group')
  const passwordIndex = header.indexOf('password') >= 0 ? header.indexOf('password') : header.indexOf('kode')
  
  if (nimIndex < 0 || nameIndex < 0) {
    toast.error('Header minimal berisi: nim,nama')
    return
  }
  
  const rows = lines.slice(1).map(line => {
    const parts = parseCsvLine(line)
    return {
      nim: parts[nimIndex] || '',
      name: parts[nameIndex] || '',
      groupName: groupIndex >= 0 ? parts[groupIndex] : '',
      accessCode: passwordIndex >= 0 ? parts[passwordIndex] : ''
    }
  }).filter(r => r.nim && r.name)

  csvPreview.value = rows.map(r => {
    const group = groups.value.find(g => g.name === r.groupName)
    return { ...r, groupId: group?.id || null }
  })
}

async function doImport() {
  if (!csvPreview.value.length) return
  try {
    const rows = csvPreview.value.map(r => ({
      nim: r.nim,
      name: r.name,
      groupId: r.groupId || null,
      groupName: r.groupName || null,
      accessCode: r.accessCode || null,
    }))
    const result = await userService.import(rows)
    toast.success(`${result.imported} peserta diimpor`)
    csvText.value = ''
    csvPreview.value = []
    showImport.value = false
    loadParticipants()
    loadGroups()
  } catch (e) {
    toast.error(e.message || 'Gagal import')
  }
}

const challengeDayFilter = ref('')
const filteredChallenges = computed(() => {
  if (!challengeDayFilter.value) return challengeStore.panitiaList
  return challengeStore.panitiaList.filter(c => c.sessionDay == challengeDayFilter.value)
})

// === Panitia ===
const DIVISI_OPTIONS = ['Steering Commite', 'Ketua Acara', 'Seksi Acara', 'Pemateri Kreatif', 'Seksi Keamanan dan Liaison Officer', 'Seksi Perlengkapan', 'Publikasi dan Dokumentasi', 'Co-Trainer', 'Sekretaris', 'Bendahara', 'Seksi Konsumsi dan Kesehatan'];

const showAddPanitia = ref(false)
const newPanitia = ref({ name: '', points: 50, sessionDay: '', panitiaIds: [] })
const editingPanitiaId = ref(null)

const showAddPanitiaAccount = ref(false)
const newPanitiaAccount = ref({ nim: '', name: '', divisi: '', challengeIds: [], accessCode: '' })
const panitiaAccounts = ref([])
const selectedDivisiFilter = ref('')
const filteredPanitiaAccounts = computed(() => {
  if (!selectedDivisiFilter.value) return panitiaAccounts.value
  return panitiaAccounts.value.filter(a => a.divisi === selectedDivisiFilter.value)
})
const coTrainerAccounts = computed(() => {
  return panitiaAccounts.value.filter(a => a.divisi === 'Co-Trainer' || a.divisi === 'Co Trainer')
})
const showPanitiaImport = ref(false)
const panitiaCsvText = ref('')
const panitiaCsvPreview = ref([])
const panitiaCredentials = ref([])

const togglePanitiaStatus = async (p) => {
  const newStatus = p.status === 'open' ? 'closed' : 'open'
  try {
    const { panitiaService } = await import('@/services/panitiaService.js')
    await panitiaService.updateStatus(p.id, newStatus)
    p.status = newStatus
    toast.success(newStatus === 'open' ? `${p.name} dibuka` : `${p.name} ditutup`)
  } catch (e) {
    toast.error('Gagal mengubah status')
  }
}

const addPanitia = async () => {
  if (!newPanitia.value.name.trim()) return
  try {
    const { panitiaService } = await import('@/services/panitiaService.js')
    
    if (editingPanitiaId.value) {
      const updated = await panitiaService.update(editingPanitiaId.value, {
        name: newPanitia.value.name,
        points: newPanitia.value.points,
        sessionDay: newPanitia.value.sessionDay ? parseInt(newPanitia.value.sessionDay) : undefined,
        panitiaIds: newPanitia.value.panitiaIds,
      })
      const index = challengeStore.panitiaList.findIndex(p => p.id === editingPanitiaId.value)
      if (index !== -1) {
        challengeStore.panitiaList[index] = { ...challengeStore.panitiaList[index], ...updated }
      }
      toast.success('Challenge diperbarui')
    } else {
      const created = await panitiaService.create({
        ...newPanitia.value,
        sessionDay: newPanitia.value.sessionDay ? parseInt(newPanitia.value.sessionDay) : undefined,
        status: 'closed',
        icon: 'Target',
        color: '#FF6B5C',
      })
      challengeStore.panitiaList.push(created)
      toast.success('Challenge ditambahkan')
    }
    
    newPanitia.value = { name: '', points: 50, sessionDay: '', panitiaIds: [] }
    editingPanitiaId.value = null
    showAddPanitia.value = false
  } catch (e) {
    toast.error('Gagal menyimpan challenge')
  }
}

const editPanitia = (p) => {
  editingPanitiaId.value = p.id
  newPanitia.value = {
    name: p.name,
    points: p.points,
    sessionDay: p.sessionDay || '',
    panitiaIds: (p.panitiaIds || (p.panitia || []).map(u => typeof u === 'string' ? u : u.id)) || []
  }
  showAddPanitia.value = true
}

const deletePanitia = async (id) => {
  if (!confirm('Hapus challenge ini? Semua data terkait akan ikut terhapus.')) return
  try {
    const { panitiaService } = await import('@/services/panitiaService.js')
    await panitiaService.delete(id)
    challengeStore.panitiaList = challengeStore.panitiaList.filter(p => p.id !== id)
    toast.success('Panitia dihapus')
  } catch (e) {
    toast.error('Gagal menghapus')
  }
}

async function loadPanitiaAccounts() {
  try {
    panitiaAccounts.value = await panitiaAccountService.list()
  } catch (e) {
    toast.error('Gagal memuat akun panitia')
  }
}

async function addPanitiaAccount() {
  if (!newPanitiaAccount.value.nim.trim() || !newPanitiaAccount.value.name.trim()) {
    toast.error('NIM dan nama wajib diisi')
    return
  }
  try {
    const result = await panitiaAccountService.create({
      nim: newPanitiaAccount.value.nim.trim(),
      name: newPanitiaAccount.value.name.trim(),
      divisi: newPanitiaAccount.value.divisi || undefined,
      challengeIds: newPanitiaAccount.value.challengeIds,
      accessCode: newPanitiaAccount.value.accessCode?.trim() || undefined,
    })
    panitiaCredentials.value = [result]
    newPanitiaAccount.value = { nim: '', name: '', divisi: '', challengeIds: [], accessCode: '' }
    showAddPanitiaAccount.value = false
    await loadPanitiaAccounts()
    toast.success(`Akun panitia dibuat. Kode: ${result.accessCode}`)
  } catch (e) {
    toast.error(e.message || 'Gagal menambah akun panitia')
  }
}

function parseCsvLine(line) {
  const values = []
  let value = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"' && line[index + 1] === '"' && quoted) {
      value += '"'
      index += 1
    } else if (char === '"') {
      quoted = !quoted
    } else if (char === ',' && !quoted) {
      values.push(value.trim())
      value = ''
    } else {
      value += char
    }
  }
  values.push(value.trim())
  return values
}

function parsePanitiaCSV() {
  const lines = panitiaCsvText.value.trim().split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) {
    toast.error('CSV akun panitia minimal header + 1 baris')
    return
  }
  const header = parseCsvLine(lines[0]).map((value) => value.toLowerCase())
  const nimIndex = header.indexOf('nim')
  const nameIndex = header.indexOf('nama') >= 0 ? header.indexOf('nama') : header.indexOf('name')
  const divisiIndex = header.indexOf('divisi')
  const challengeIndex = header.indexOf('challenge') >= 0 ? header.indexOf('challenge') : header.indexOf('game')
  const passwordIndex = header.indexOf('password') >= 0 ? header.indexOf('password') : header.indexOf('kode')
  if (nimIndex < 0 || nameIndex < 0) {
    toast.error('Header harus berisi minimal: nim,nama')
    return
  }

  panitiaCsvPreview.value = lines.slice(1).map((line) => {
    const parts = parseCsvLine(line)
    const challengeNames = (parts[challengeIndex] || '').split(/[;|]/).map((value) => value.trim()).filter(Boolean)
    const challengeIds = challengeNames.map((name) => {
      const challenge = challengeStore.panitiaList.find((item) => item.id === name || item.name.toLowerCase() === name.toLowerCase())
      return challenge?.id
    }).filter(Boolean)
    return {
      nim: parts[nimIndex] || '',
      name: parts[nameIndex] || '',
      divisi: divisiIndex >= 0 ? parts[divisiIndex] : '',
      challengeNames,
      challengeIds,
      accessCode: passwordIndex >= 0 ? parts[passwordIndex] : '',
      missingChallenges: challengeNames.filter((name) => !challengeStore.panitiaList.some((item) => item.id === name || item.name.toLowerCase() === name.toLowerCase())),
    }
  }).filter((row) => row.nim && row.name)
}

async function handlePanitiaFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  panitiaCsvText.value = await file.text()
  parsePanitiaCSV()
  event.target.value = ''
}

async function importPanitiaAccounts() {
  const rows = panitiaCsvPreview.value.filter((row) => row.nim && row.name)
  if (!rows.length) {
    toast.error('Tidak ada baris akun panitia yang valid')
    return
  }
  try {
    const result = await panitiaAccountService.import(rows)
    panitiaCredentials.value = result.created || []
    toast.success(`${result.created?.length || 0} akun panitia diimpor`)
    panitiaCsvText.value = ''
    panitiaCsvPreview.value = []
    showPanitiaImport.value = false
    await loadPanitiaAccounts()
  } catch (e) {
    toast.error(e.message || 'Gagal import akun panitia')
  }
}

function getAccountChallengeNames(account) {
  if (account.divisi) {
    if (!account.challenges?.length) return `Divisi: ${account.divisi} · Tidak ada challenge`
    const names = account.challenges.map(c => c.name).join(' · ')
    return `Divisi: ${account.divisi} · ${names}`
  }
  return (account.challenges || []).map((challenge) => challenge.name).join(' · ') || 'Tanpa challenge'
}

function getChallengePanitiaNames(challenge) {
  return (challenge.panitia || []).map((account) => account.name).join(' · ')
}

async function deletePanitiaAccount(account) {
  if (!confirm(`Hapus akun panitia ${account.name}?`)) return
  try {
    await panitiaAccountService.delete(account.id)
    panitiaAccounts.value = panitiaAccounts.value.filter((item) => item.id !== account.id)
    toast.success('Akun panitia dihapus')
  } catch (e) {
    toast.error(e.message || 'Gagal menghapus akun panitia')
  }
}

// === Wall mode ===
const wallModes = [
  { value: 'hidden', label: 'Hidden', icon: Eye, color: 'text-text-muted' },
  { value: 'open', label: 'Open', icon: Unlock, color: 'text-teal' },
  { value: 'locked', label: 'Locked', icon: Lock, color: 'text-warning' },
]

const handleWallMode = async (mode) => {
  try {
    await changeMode(mode)
  } catch (err) {
    error.value = err.message
  }
}

const isExportingWall = ref(false)
const isExportingGif = ref(false)
const gifProgress = ref(0)
const wallMessagesForGif = ref([])
const gifExporterRef = ref(null)

const downloadWallCsv = async () => {
  isExportingWall.value = true
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/wall/export?format=csv`, {
      headers: { 'Authorization': `Bearer ${authStore.token}` }
    })
    if (!response.ok) throw new Error('Gagal mengunduh CSV')
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `digital_wall_${new Date().toISOString().slice(0,10)}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  } catch (err) {
    alert(err.message)
  } finally {
    isExportingWall.value = false
  }
}

const downloadWallGif = async () => {
  if (isExportingGif.value) return
  isExportingGif.value = true
  gifProgress.value = 0
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/wall/export?format=json`, {
      headers: { 'Authorization': `Bearer ${authStore.token}` }
    })
    if (!response.ok) throw new Error('Gagal memuat pesan')
    const msgs = await response.json()
    wallMessagesForGif.value = msgs.slice(-30).reverse()

    await nextTick()
    
    const exporter = gifExporterRef.value
    if (!exporter) throw new Error('GifExporter tidak ditemukan')
    
    exporter.startRenderMode()
    await nextTick()
    await new Promise(r => setTimeout(r, 500))

    const gif = new GIF({
      workers: 2,
      quality: 10,
      width: 1080,
      height: 1080,
      workerScript: '/gif.worker.js',
      debug: false
    })

    const totalSlides = exporter.slidesCount
    if (totalSlides === 0) {
      throw new Error('Tidak ada pesan untuk dirender')
    }
    
    for (let i = 0; i < totalSlides; i++) {
      exporter.setSlide(i)
      await nextTick()
      await new Promise(r => setTimeout(r, 100))
      
      const canvas = await html2canvas(exporter.renderEl, {
        scale: 1, 
        useCORS: true,
        backgroundColor: '#211713',
        logging: false
      })
      gif.addFrame(canvas, { delay: 2500 })
      gifProgress.value = Math.round(((i + 1) / totalSlides) * 50)
    }

    exporter.endRenderMode()

    gif.on('progress', p => {
      gifProgress.value = 50 + Math.round(p * 50)
    })

    gif.on('finished', (blob) => {
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `digital_wall_${new Date().toISOString().slice(0,10)}.gif`
      a.click()
      window.URL.revokeObjectURL(url)
      isExportingGif.value = false
      gifProgress.value = 0
    })

    gif.render()
  } catch (err) {
    alert(err.message)
    isExportingGif.value = false
    gifProgress.value = 0
    if (gifExporterRef.value) gifExporterRef.value.endRenderMode()
  }
}

// QnA State
const viewingSession = ref(null)
const showAddQnA = ref(false)
const newQnA = ref({ title: '', speaker: '', time: '' })

const handleToggleQnA = (id, currentStatus) => {
  const newStatus = currentStatus === 'open' ? 'locked' : 'open'
  toggleSession(id, newStatus)
}

const handleMarkAnswered = (sid, qid) => {
  markAnswered(qid, sid, true)
}

const addQnASession = async () => {
  if (!newQnA.value.title.trim()) return
  try {
    await createSession(newQnA.value.title.trim(), newQnA.value.speaker.trim(), newQnA.value.time.trim())
    newQnA.value = { title: '', speaker: '', time: '' }
    showAddQnA.value = false
  } catch (e) {
  }
}

const handleDeleteQnA = async (s) => {
  if (!confirm(`Hapus sesi "${s.title}" beserta seluruh pertanyaannya?`)) return
  try {
    await deleteSession(s.id)
  } catch (e) {
  }
}

// === Computed ===
const totalQuestions = computed(() => qnaSessions.value.reduce((sum, s) => sum + (s.questionCount || 0), 0))
const activeChallenges = computed(() => challengeStore.panitiaList.filter(p => p.status === 'open').length)
const completedChallenges = computed(() => challengeStore.panitiaList.filter(p => p.scanned).length)

const tabs = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'challenges', label: 'Challenges', icon: Target },
  { id: 'panitia', label: 'Panitia', icon: Shield },
  { id: 'groups', label: 'Kelompok', icon: UsersRound },
  { id: 'peserta', label: 'Peserta', icon: Users },
  { id: 'twibbon', label: 'Twibbon', icon: Camera },
  { id: 'qna', label: 'QnA', icon: MessageCircleQuestion },
]

onMounted(async () => {
  if (!authStore.isLoggedIn || !authStore.isAdmin) {
    router.push('/admin')
    return
  }
  await challengeStore.fetchPanitia()
  loadWallSettings()
  loadQnASessions()
  loadGroups()
  loadParticipants()
  loadPanitiaAccounts()
  loadStats()
})

const logout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-dvh flex flex-col animate-slide-up">
    <div class="px-5 pt-5 pb-3 shrink-0 flex items-center justify-between z-10">
      <div class="flex items-center gap-2">
        <Shield class="w-5 h-5 text-pink" />
        <h1 class="text-lg font-semibold text-text-primary">Admin Panel</h1>
      </div>
      <button
        @click="logout"
        class="flex items-center gap-1.5 px-3 py-2 rounded-full glass-1 text-xs text-text-secondary hover:text-warning transition-all"
      >
        <LogOut class="w-3.5 h-3.5" />
        Keluar
      </button>
    </div>

    <GlassSurface level="1" class="mx-5 mb-4 p-1.5 flex gap-1 overflow-x-auto scrollbar-hide">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="activeTab = tab.id"
        class="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all"
        :class="activeTab === tab.id
          ? 'bg-brand text-white font-semibold'
          : 'text-text-secondary hover:text-text-primary hover:bg-white/5'"
      >
        <component :is="tab.icon" class="w-3.5 h-3.5" />
        {{ tab.label }}
      </button>
    </GlassSurface>

    <div class="flex-1 overflow-y-auto px-5 pb-24 pt-2">
      <div v-if="activeTab === 'overview'" class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <StatCard :value="stats.totalParticipants" label="Peserta" :icon="Users" accent="royal" />
          <StatCard :value="stats.totalGroups || groups.length" label="Kelompok" :icon="UsersRound" accent="pink" />
          <StatCard :value="totalQuestions" label="Pertanyaan" :icon="MessageCircleQuestion" accent="pink" />
          <StatCard :value="activeChallenges" label="Challenge Aktif" :icon="Target" accent="brand" />
        </div>

        <GlassSurface level="1" class="p-4">
          <h3 class="text-sm font-semibold text-text-primary mb-3">Aksi Cepat</h3>
          <div class="space-y-2">
            <button
              v-for="action in [
                { id: 'challenges', icon: Target, label: 'Kelola Challenges', color: 'brand' },
                { id: 'panitia', icon: Shield, label: 'Kelola Akun Panitia', color: 'royal' },
                { id: 'groups', icon: UsersRound, label: 'Kelola Kelompok', color: 'pink' },
                { id: 'peserta', icon: Users, label: 'Kelola Peserta', color: 'royal' },
                { id: 'qna', icon: MessageCircleQuestion, label: 'Kontrol Sesi QnA', color: 'pink' },
              ]"
              :key="action.id"
              @click="activeTab = action.id"
              class="w-full flex items-center justify-between p-3 rounded-xl glass-1 text-left transition-all hover:border-base-border-plus active:scale-[0.98]"
            >
              <div class="flex items-center gap-3">
                <component :is="action.icon" class="w-4 h-4" :class="action.color === 'brand' ? 'text-brand' : action.color === 'pink' ? 'text-pink' : 'text-royal'" />
                <span class="text-sm text-text-secondary">{{ action.label }}</span>
              </div>
              <ChevronRight class="w-4 h-4 text-text-muted" />
            </button>
          </div>
        </GlassSurface>

        <GlassSurface level="1" class="p-4">
          <div class="flex items-center gap-2 mb-3">
            <StickyNote class="w-4 h-4 text-brand" />
            <h3 class="text-sm font-semibold text-text-primary">Digital Wall Mode</h3>
          </div>
          <div class="flex gap-2">
            <button
              v-for="m in wallModes"
              :key="m.value"
              @click="handleWallMode(m.value)"
              class="flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all active:scale-95"
              :class="wallMode === m.value
                ? 'bg-brand/10 border-brand/40'
                : 'glass-1 border-white/10 hover:border-white/20'"
            >
              <component :is="m.icon" class="w-4 h-4" :class="wallMode === m.value ? m.color : 'text-text-muted'" />
              <span class="text-xs font-medium" :class="wallMode === m.value ? m.color : 'text-text-muted'">{{ m.label }}</span>
            </button>
          </div>
          
          <div class="mt-4 pt-4 border-t border-white/5">
            <button
              @click="authStore.triggerBadgeAnimation(['king_of_the_hill', 'speed_demon'])"
              class="w-full py-3 px-4 bg-purple-500/20 text-purple-400 font-bold rounded-xl hover:bg-purple-500/30 transition-colors"
            >
              Test Animasi Badge
            </button>
          </div>
          
          <div class="flex gap-2 mt-3">
            <BaseButton 
              variant="secondary" 
              size="sm" 
              class="flex-1"
              :disabled="isExportingWall || isExportingGif"
              @click="downloadWallCsv"
            >
              <Download class="w-3.5 h-3.5 mr-1.5" />
              CSV
            </BaseButton>
            <BaseButton 
              variant="secondary" 
              size="sm" 
              class="flex-1 overflow-hidden relative"
              :disabled="isExportingWall || isExportingGif"
              @click="downloadWallGif"
            >
              <!-- Progress bar background -->
              <div 
                v-if="isExportingGif" 
                class="absolute inset-y-0 left-0 bg-brand/30 transition-all duration-300"
                :style="{ width: `${gifProgress}%` }"
              ></div>
              <span class="relative z-10 flex items-center justify-center">
                <Download class="w-3.5 h-3.5 mr-1.5" />
                {{ isExportingGif ? `GIF (${gifProgress}%)` : 'GIF' }}
              </span>
            </BaseButton>
          </div>
        </GlassSurface>
        
        <!-- Komponen rahasia untuk merender GIF (off-screen) -->
        <GifExporter ref="gifExporterRef" :messages="wallMessagesForGif" />
      </div>

      <!-- Panitia / Challenges -->
      <div v-if="activeTab === 'challenges'" class="space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <h2 class="text-sm font-semibold text-text-primary">Daftar Challenges</h2>
            <select v-model="challengeDayFilter" class="h-8 px-2 rounded-lg bg-base-dark border border-white/15 text-xs text-text-primary focus:border-brand focus:outline-none transition-all">
              <option value="">Semua Hari</option>
              <option :value="1">Hari 1</option>
              <option :value="2">Hari 2</option>
              <option :value="3">Hari 3</option>
            </select>
          </div>
          <BaseButton
            variant="primary"
            size="sm"
            @click="() => { editingPanitiaId = null; newPanitia = { name: '', points: 50, sessionDay: '', panitiaIds: [] }; showAddPanitia = !showAddPanitia }"
          >
            <Plus class="w-3.5 h-3.5" />
            Tambah
          </BaseButton>
        </div>

        <GlassSurface v-if="showAddPanitia" level="2" class="p-4 space-y-3" :overflow-visible="true">
          <input
            v-model="newPanitia.name"
            placeholder="Nama challenge (e.g. Ice Breaking)"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1.5">Tugaskan ke panitia</label>
            <MultiSelectDropdown
              v-model="newPanitia.panitiaIds"
              :options="panitiaAccounts.map(a => ({ value: a.id, label: `${a.name} · ${a.nim}` }))"
              placeholder="Pilih panitia..."
            />
            <p v-if="!panitiaAccounts.length" class="text-[10px] text-warning mt-1">Buat akun panitia terlebih dahulu agar challenge dapat ditugaskan.</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <input
              v-model.number="newPanitia.points"
              type="number"
              step="5"
              min="5"
              max="500"
              placeholder="Poin"
              class="w-20 h-10 px-3 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all shrink-0"
            />
            <select
              v-model="newPanitia.sessionDay"
              class="min-w-[130px] flex-1 h-10 px-3 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none transition-all"
              title="Hari Pelaksanaan"
            >
              <option value="">Pilih Hari</option>
              <option :value="1">Hari 1</option>
              <option :value="2">Hari 2</option>
              <option :value="3">Hari 3</option>
            </select>
            <div class="flex gap-2 flex-1">
              <BaseButton variant="primary" full-width @click="addPanitia">
                <Save class="w-4 h-4 inline mr-1" />
                Simpan
              </BaseButton>
              <BaseButton variant="secondary" @click="showAddPanitia = false">Batal</BaseButton>
            </div>
          </div>
        </GlassSurface>

        <GlassSurface
          v-for="p in filteredChallenges"
          :key="p.id"
          level="1"
          class="p-4"
        >
          <div class="flex items-start gap-3">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <h3 class="text-sm font-semibold text-text-primary">{{ p.name }}</h3>
                <span
                  class="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                  :class="p.scanned ? 'bg-teal text-white' : p.status === 'open' ? 'bg-brand text-white' : 'bg-base-border/40 text-text-muted'"
                >
                  {{ p.scanned ? 'selesai' : p.status === 'open' ? 'terbuka' : 'tertutup' }}
                </span>
              </div>
              <p v-if="p.location" class="text-xs text-text-muted">{{ p.location }}</p>
              <div class="flex items-center gap-3 mt-2">
                <span class="text-xs text-text-muted">{{ p.points }} pts</span>
                <span v-if="p.sessionDay" class="text-xs text-text-muted font-medium bg-white/5 px-2 py-0.5 rounded-full">Hari {{ p.sessionDay }}</span>
              </div>
              <p v-if="getChallengePanitiaNames(p)" class="text-[10px] text-royal mt-2 truncate">
                Panitia: {{ getChallengePanitiaNames(p) }}
              </p>
            </div>
            <div class="flex flex-col gap-2">
              <button
                @click="togglePanitiaStatus(p)"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-brand/40 active:scale-90"
                title="Buka/Tutup challenge"
              >
                <component :is="p.status === 'open' ? Unlock : Lock" class="w-4 h-4" :class="p.status === 'open' ? 'text-brand' : 'text-text-muted'" />
              </button>
              <button
                @click="router.push({ path: '/panitia/dashboard', query: { challengeId: p.id } })"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-brand/40 active:scale-90"
                title="Tampilkan QR"
              >
                <QrCode class="w-4 h-4 text-brand" />
              </button>
              <button
                @click="editPanitia(p)"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-brand/40 active:scale-90"
                title="Edit challenge"
              >
                <Edit3 class="w-4 h-4 text-brand" />
              </button>
              <button
                @click="deletePanitia(p.id)"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-warning/40 active:scale-90"
              >
                <Trash2 class="w-4 h-4 text-warning" />
              </button>
            </div>
          </div>
        </GlassSurface>

      </div>

      <div v-if="activeTab === 'panitia'" class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold text-text-primary">Akun Panitia</h2>
            <p class="text-[11px] text-text-muted">Tambah akun dan kaitkan dengan challenge.</p>
          </div>
          <div class="flex gap-2">
            <BaseButton variant="secondary" size="sm" @click="showPanitiaImport = !showPanitiaImport">
              <Upload class="w-3.5 h-3.5" />
              Import
            </BaseButton>
            <BaseButton variant="primary" size="sm" @click="showAddPanitiaAccount = !showAddPanitiaAccount">
              <Plus class="w-3.5 h-3.5" />
              Tambah
            </BaseButton>
          </div>
        </div>

        <div class="flex items-center gap-2 mb-1">
          <select v-model="selectedDivisiFilter" class="h-8 w-full px-2 rounded-lg bg-base-dark border border-white/15 text-xs text-text-primary focus:border-brand focus:outline-none transition-all">
            <option value="">Semua Divisi</option>
            <option v-for="div in DIVISI_OPTIONS" :key="div" :value="div">{{ div }}</option>
          </select>
        </div>

        <GlassSurface v-if="showAddPanitiaAccount" level="2" class="p-4 space-y-3" :overflow-visible="true">
          <input
            v-model="newPanitiaAccount.nim"
            placeholder="NIM akun panitia"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <input
            v-model="newPanitiaAccount.name"
            placeholder="Nama panitia"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <select
            v-model="newPanitiaAccount.divisi"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none transition-all"
          >
            <option value="">(Opsional) Pilih Divisi</option>
            <option v-for="div in DIVISI_OPTIONS" :key="div" :value="div">{{ div }}</option>
          </select>
          <input
            v-model="newPanitiaAccount.accessCode"
            placeholder="Kode Akses / Password (Opsional)"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <div>
            <label class="block text-xs font-medium text-text-secondary mb-1.5">Challenge yang ditugaskan</label>
            <MultiSelectDropdown
              v-model="newPanitiaAccount.challengeIds"
              :options="challengeStore.panitiaList.map(c => ({ value: c.id, label: c.name }))"
              placeholder="Pilih challenge..."
            />
          </div>
          <div class="flex gap-2">
            <BaseButton variant="primary" full-width @click="addPanitiaAccount">
              <Save class="w-4 h-4" />
              Simpan akun
            </BaseButton>
            <BaseButton variant="secondary" @click="showAddPanitiaAccount = false">Batal</BaseButton>
          </div>
        </GlassSurface>

        <GlassSurface v-if="showPanitiaImport" level="2" class="p-4 space-y-3">
          <div class="flex items-center gap-2">
            <Upload class="w-4 h-4 text-royal" />
            <h3 class="text-sm font-semibold text-text-primary">Import CSV Akun Panitia</h3>
          </div>
          <p class="text-xs text-text-muted mb-4">
          Format: <code class="bg-white/10 px-1 rounded text-brand">nim,nama,divisi,challenge,password</code>. Pisahkan beberapa challenge dengan <code class="bg-white/10 px-1 rounded text-brand">;</code>.
        </p>  <input
            type="file"
            accept=".csv,text/csv"
            class="block w-full text-xs text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-brand/15 file:px-3 file:py-2 file:text-xs file:font-medium file:text-brand"
            @change="handlePanitiaFile"
          />
          <textarea
            v-model="panitiaCsvText"
            rows="5"
            placeholder="nim,nama,challenge,password&#10;PAN001,Andi,Pos 1 — Ice Breaking,rahasia123&#10;PAN002,Budi,Pos 2 — Games Tebak;Pos 3 — Photo Challenge,"
            class="w-full p-3 rounded-input bg-base-dark border border-white/15 text-xs text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all font-mono"
          ></textarea>
          <div class="flex gap-2">
            <BaseButton variant="secondary" size="sm" @click="parsePanitiaCSV">Preview</BaseButton>
            <BaseButton v-if="panitiaCsvPreview.length" variant="primary" size="sm" @click="importPanitiaAccounts">
              Import {{ panitiaCsvPreview.length }} akun
            </BaseButton>
            <BaseButton variant="secondary" @click="showPanitiaImport = false; panitiaCsvText = ''; panitiaCsvPreview = []">Batal</BaseButton>
          </div>
          <div v-if="panitiaCsvPreview.length" class="space-y-1 max-h-44 overflow-y-auto">
            <div v-for="(row, index) in panitiaCsvPreview" :key="index" class="p-2 rounded-lg bg-white/5 text-xs">
              <div class="flex items-center gap-2">
                <span class="font-mono text-text-muted">{{ row.nim }}</span>
                <span class="text-text-secondary">{{ row.name }}</span>
              </div>
              <p class="mt-1 text-[10px]" :class="row.missingChallenges.length ? 'text-warning' : 'text-teal'">
                {{ row.missingChallenges.length ? `Challenge tidak ditemukan: ${row.missingChallenges.join(', ')}` : row.challengeNames.join(' · ') }}
              </p>
            </div>
          </div>
        </GlassSurface>

        <GlassSurface v-if="panitiaCredentials.length" level="2" class="p-4">
          <h3 class="text-sm font-semibold text-text-primary mb-2">Kode akun baru</h3>
          <p class="text-[11px] text-warning mb-3">Simpan atau bagikan kode ini sekarang. Kode tidak ditampilkan ulang.</p>
          <div v-for="(credential, index) in panitiaCredentials" :key="index" class="flex items-center gap-2 py-2 border-b border-white/10 last:border-0">
            <span class="text-xs text-text-secondary flex-1">{{ credential.account?.name || credential.name }}</span>
            <span class="font-mono text-xs text-brand">{{ credential.account?.nim || credential.nim }}</span>
            <span class="font-mono text-xs font-semibold text-teal">{{ credential.accessCode }}</span>
          </div>
        </GlassSurface>

        <GlassSurface v-for="account in filteredPanitiaAccounts" :key="account.id" level="1" class="p-3">
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-xl bg-royal/10 flex items-center justify-center shrink-0">
              <Shield class="w-4 h-4 text-royal" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-semibold text-text-primary truncate">{{ account.name }}</h3>
                <span class="text-[10px] font-mono text-text-muted">{{ account.nim }}</span>
              </div>
              <p class="text-[10px] text-text-muted mt-1">{{ getAccountChallengeNames(account) }}</p>
            </div>
            <button type="button" class="w-8 h-8 rounded-full glass-1 flex items-center justify-center" @click="deletePanitiaAccount(account)">
              <Trash2 class="w-3.5 h-3.5 text-warning" />
            </button>
          </div>
        </GlassSurface>
      </div>

      <!-- Kelompok -->
      <div v-if="activeTab === 'groups'" class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-text-primary">Daftar Kelompok</h2>
          <BaseButton variant="primary" size="sm" @click="showAddGroup = !showAddGroup">
            <Plus class="w-3.5 h-3.5" />
            Tambah
          </BaseButton>
        </div>

        <GlassSurface v-if="showAddGroup" level="2" class="p-4 space-y-3">
          <input
            v-model="newGroupName"
            placeholder="Nama kelompok (e.g. Kelompok 1)"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
            @keyup.enter="addGroup"
          />
          <select
            v-model="newGroupPanitiaId"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none transition-all"
          >
            <option value="">(Opsional) Pilih Pendamping (Co-Trainer)</option>
            <option v-for="account in coTrainerAccounts" :key="account.id" :value="account.id">
              {{ account.name }}
            </option>
          </select>
          <div class="flex gap-2">
            <BaseButton variant="primary" full-width @click="addGroup">
              <Save class="w-4 h-4 inline mr-1" />
              Simpan
            </BaseButton>
            <BaseButton variant="secondary" @click="showAddGroup = false">Batal</BaseButton>
          </div>
        </GlassSurface>

        <GlassSurface
          v-for="g in groups"
          :key="g.id"
          level="1"
          class="p-4"
        >
          <div class="flex items-center gap-3">
            <div class="flex-1 min-w-0">
              <div v-if="editingGroup === g.id" class="flex items-center gap-2 flex-wrap">
                <input
                  v-model="editGroupName"
                  class="flex-1 min-w-[120px] h-9 px-3 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none"
                  @keyup.enter="renameGroup(g)"
                />
                <select
                  v-model="editGroupPanitiaId"
                  class="flex-1 min-w-[120px] h-9 px-3 rounded-input bg-base-dark border border-white/15 text-xs text-text-primary focus:border-brand focus:outline-none"
                >
                  <option value="">Tanpa Pendamping</option>
                  <option v-for="account in coTrainerAccounts" :key="account.id" :value="account.id">
                    {{ account.name }}
                  </option>
                </select>
                <button @click="renameGroup(g)" class="w-9 h-9 shrink-0 rounded-full bg-teal/15 flex items-center justify-center active:scale-90">
                  <CheckCircle2 class="w-4 h-4 text-teal" />
                </button>
                <button @click="editingGroup = null" class="w-9 h-9 shrink-0 rounded-full glass-1 flex items-center justify-center active:scale-90">
                  <X class="w-4 h-4 text-text-muted" />
                </button>
              </div>
              <template v-else>
                <h3 class="text-sm font-semibold text-text-primary">{{ g.name }}</h3>
                <p class="text-xs text-text-muted mt-0.5">{{ g.memberCount }} anggota</p>
                <p v-if="g.panitia" class="text-[10px] text-brand mt-1 flex items-center gap-1">
                  <Shield class="w-3 h-3" />
                  Pendamping: {{ g.panitia.name }} {{ g.panitia.divisi ? `(${g.panitia.divisi})` : '' }}
                </p>
              </template>
            </div>
            <div v-if="editingGroup !== g.id" class="flex gap-2">
              <button
                @click="activeTab = 'peserta'; participantSearch = g.name; loadParticipants()"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-royal/40 active:scale-90"
                title="Lihat anggota"
              >
                <Users class="w-4 h-4 text-royal" />
              </button>
              <button
                @click="startEditGroup(g)"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-royal/40 active:scale-90"
                title="Ubah nama"
              >
                <Edit3 class="w-4 h-4 text-royal" />
              </button>
              <button
                @click="deleteGroup(g)"
                class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-warning/40 active:scale-90"
                title="Hapus kelompok"
              >
                <Trash2 class="w-4 h-4 text-warning" />
              </button>
            </div>
          </div>
        </GlassSurface>

        <div v-if="!groups.length" class="text-center py-8">
          <p class="text-sm text-text-muted">Belum ada kelompok</p>
        </div>
      </div>

      <!-- Peserta -->
      <div v-if="activeTab === 'peserta'" class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-text-primary">Daftar Peserta</h2>
          <div class="flex gap-2">
            <BaseButton variant="secondary" size="sm" @click="showImport = !showImport">
              <Upload class="w-3.5 h-3.5" />
              Import
            </BaseButton>
            <BaseButton variant="primary" size="sm" @click="showAddParticipant = !showAddParticipant">
              <Plus class="w-3.5 h-3.5" />
              Tambah
            </BaseButton>
          </div>
        </div>

        <div class="relative">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            v-model="participantSearch"
            @input="loadParticipants"
            placeholder="Cari nama atau NIM..."
            class="w-full h-10 pl-10 pr-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
        </div>

        <GlassSurface v-if="showAddParticipant" level="2" class="p-4 space-y-3">
          <input
            v-model="newParticipant.nim"
            placeholder="NIM (e.g. 24.N1.0001)"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <input
            v-model="newParticipant.name"
            placeholder="Nama lengkap"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <input
            v-model="newParticipant.accessCode"
            placeholder="Kode Akses / Password (Opsional)"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
          />
          <select
            v-model="newParticipant.groupId"
            class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none transition-all"
          >
            <option value="">Tanpa kelompok</option>
            <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
          <p class="text-[10px] text-teal mt-1">
            * Email kredensial akan otomatis dikirim ke: <span class="font-mono">{{ newParticipant.nim ? newParticipant.nim + '@student.unika.ac.id' : '[NIM]@student.unika.ac.id' }}</span>
          </p>
          <div class="flex gap-2">
            <BaseButton variant="primary" full-width @click="addParticipant">
              <Save class="w-4 h-4 inline mr-1" />
              Simpan
            </BaseButton>
            <BaseButton variant="secondary" @click="showAddParticipant = false">Batal</BaseButton>
          </div>
        </GlassSurface>

        <GlassSurface v-if="showImport" level="2" class="p-4 space-y-3">
          <div class="flex items-center gap-2">
            <Upload class="w-4 h-4 text-royal" />
            <h3 class="text-sm font-semibold text-text-primary">Import CSV</h3>
          </div>
          <p class="text-xs text-text-muted mb-4">
          Format: <code class="bg-white/10 px-1 rounded text-brand">nim,nama,kelompok,password</code>. Pisahkan dengan koma.<br>
          <span class="text-[10px] text-teal block mt-1">* Email berisi kredensial akan otomatis dikirimkan ke <code>[NIM]@student.unika.ac.id</code> untuk setiap baris.</span>
        </p>
          <textarea
            v-model="csvText"
            rows="5"
            placeholder="nim,nama,kelompok,password&#10;L20012345,Andi Saputra,Kelompok 1,rahasia123&#10;L20012346,Budi Hartono,Kelompok 1,"
            class="w-full p-3 rounded-input bg-base-dark border border-white/15 text-xs text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all font-mono"
          ></textarea>
          <div class="flex gap-2">
            <BaseButton variant="secondary" size="sm" @click="parseCSV">Preview</BaseButton>
            <BaseButton v-if="csvPreview.length" variant="primary" size="sm" @click="doImport">
              Import {{ csvPreview.length }} peserta
            </BaseButton>
            <BaseButton variant="secondary" @click="showImport = false; csvText = ''; csvPreview = []">Batal</BaseButton>
          </div>
          <div v-if="csvPreview.length" class="space-y-1 max-h-40 overflow-y-auto">
            <div
              v-for="(r, i) in csvPreview"
              :key="i"
              class="flex items-center gap-2 text-xs p-2 rounded-lg bg-white/5"
            >
              <span class="font-mono text-text-muted">{{ r.nim }}</span>
              <span class="text-text-secondary">{{ r.name }}</span>
              <span class="text-text-muted ml-auto">{{ r.groupName || 'tanpa kelompok' }}</span>
            </div>
          </div>
        </GlassSurface>

        <GlassSurface
          v-for="p in participants"
          :key="p.id"
          level="1"
          class="p-3"
        >
          <div class="flex items-center gap-3">
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-semibold text-text-primary">{{ p.name }}</h3>
              <div class="flex items-center gap-2 mt-0.5">
                <span class="text-xs font-mono text-text-muted">{{ p.nim }}</span>
                <span v-if="p.groupName" class="text-[10px] px-2 py-0.5 rounded-full bg-royal/15 text-royal">{{ p.groupName }}</span>
              </div>
            </div>
            <button
              @click="deleteParticipant(p)"
              class="w-9 h-9 rounded-full glass-1 flex items-center justify-center transition-all hover:border-warning/40 active:scale-90"
            >
              <Trash2 class="w-4 h-4 text-warning" />
            </button>
          </div>
        </GlassSurface>

        <div v-if="!participants.length" class="text-center py-8">
          <p class="text-sm text-text-muted">Belum ada peserta</p>
        </div>
      </div>

      <!-- QnA -->
      <div v-if="activeTab === 'qna'" class="space-y-4">
        <template v-if="!viewingSession">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-text-primary">Kontrol Sesi QnA</h2>
            <BaseButton
              variant="primary"
              size="sm"
              @click="showAddQnA = !showAddQnA"
            >
              <Plus class="w-3.5 h-3.5" />
              Tambah
            </BaseButton>
          </div>

          <GlassSurface v-if="showAddQnA" level="2" class="p-4 space-y-3">
            <input
              v-model="newQnA.title"
              placeholder="Judul Sesi"
              class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
            />
            <input
              v-model="newQnA.speaker"
              placeholder="Pembicara"
              class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
            />
            <input
              v-model="newQnA.time"
              placeholder="Waktu (e.g. 09:00 - 10:30)"
              class="w-full h-10 px-4 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary placeholder-text-muted focus:border-brand focus:outline-none transition-all"
            />
            <div class="flex gap-2">
              <BaseButton variant="primary" full-width @click="addQnASession">
                <Save class="w-4 h-4 inline mr-1" />
                Simpan
              </BaseButton>
              <BaseButton variant="secondary" @click="showAddQnA = false">Batal</BaseButton>
            </div>
          </GlassSurface>
          <GlassSurface
            v-for="s in qnaSessions"
            :key="s.id"
            level="1"
            class="p-4"
          >
            <div class="flex items-start gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 class="text-sm font-semibold text-text-primary">{{ s.title }}</h3>
                  <span
                    class="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                    :class="s.status === 'open' ? 'bg-teal/15 text-teal' : 'bg-base-border/40 text-text-muted'"
                  >
                    {{ s.status === 'open' ? 'Dibuka' : 'Terkunci' }}
                  </span>
                </div>
                <p class="text-xs text-text-muted">{{ s.speaker }} · {{ s.time }}</p>
                <p class="text-[11px] text-text-muted mt-1">{{ s.questionCount }} pertanyaan</p>
              </div>
              <div class="flex flex-col gap-2">
                <button
                  @click="handleToggleQnA(s.id, s.status)"
                  class="w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95"
                  :class="s.status === 'open'
                    ? 'bg-teal/10 border border-teal/30 hover:bg-teal/20'
                    : 'bg-warning/10 border border-warning/30 hover:bg-warning/20'"
                >
                  <component :is="s.status === 'open' ? Unlock : Lock" class="w-4 h-4" :class="s.status === 'open' ? 'text-teal' : 'text-warning'" />
                </button>
                  <button
                  @click="viewingSession = s.id; loadQuestions(s.id)"
                  class="w-10 h-10 rounded-full glass-1 flex items-center justify-center transition-all hover:border-royal/40 active:scale-90"
                >
                  <Eye class="w-4 h-4 text-royal" />
                </button>
                <button
                  @click="handleDeleteQnA(s)"
                  class="w-10 h-10 rounded-full glass-1 flex items-center justify-center transition-all hover:border-warning/40 active:scale-90"
                >
                  <Trash2 class="w-4 h-4 text-warning" />
                </button>
              </div>
            </div>
          </GlassSurface>
        </template>

        <template v-else>
          <div class="flex items-center gap-3 mb-3">
            <button
              @click="viewingSession = null"
              class="w-9 h-9 rounded-full glass-1 flex items-center justify-center active:scale-90"
            >
              <ChevronRight class="w-4 h-4 text-text-secondary rotate-180" />
            </button>
            <div>
              <h2 class="text-sm font-semibold text-text-primary">
                {{ qnaSessions.find(s => s.id === viewingSession)?.title }}
              </h2>
              <p class="text-[11px] text-text-muted">Pertanyaan peserta</p>
            </div>
          </div>

          <div class="space-y-2">
            <GlassSurface
              v-for="q in (qnaQuestions[viewingSession] || [])"
              :key="q.id"
              level="1"
              class="p-3 transition-all"
              :class="q.isAnswered ? 'border-teal/20 opacity-60' : ''"
            >
              <div class="flex items-start gap-2">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="text-xs font-semibold" :class="q.isAnswered ? 'text-text-muted' : 'text-text-primary'">
                      {{ q.authorName || 'Anonim' }}
                    </span>
                    <span class="text-[10px] text-text-muted">{{ q.votes }} upvote</span>
                  </div>
                  <p class="text-xs text-text-secondary" :class="q.isAnswered && 'line-through'">{{ q.content }}</p>
                </div>
                <button
                  v-if="!q.isAnswered"
                  @click="handleMarkAnswered(viewingSession, q.id)"
                  class="px-2 py-1.5 rounded-md bg-teal/10 text-teal text-[10px] font-medium transition-all hover:bg-teal/20 active:scale-95"
                >
                  Sudah
                </button>
                <span v-else class="flex items-center gap-1 text-[10px] text-teal">
                  <CheckCircle2 class="w-3 h-3" />
                  Terjawab
                </span>
              </div>
            </GlassSurface>

            <div v-if="!((qnaQuestions[viewingSession] || []).length)" class="text-center py-8">
              <p class="text-sm text-text-muted">Belum ada pertanyaan</p>
            </div>
          </div>
        </template>
      </div>

      <!-- TAB: Twibbon -->
      <div v-else-if="activeTab === 'twibbon'">
        <AdminTwibbon />
      </div>
    </div>
  </div>
</template>
