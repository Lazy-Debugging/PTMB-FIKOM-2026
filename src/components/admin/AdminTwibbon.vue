<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Trash2, Save, X, Camera, Palette, Upload, Loader2, Image as ImageIcon } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { twibbonService } from '@/services/twibbonService.js'
import { useToast } from '@/composables/useToast.js'
import { groupService } from '@/services/groupService.js'

const toast = useToast()

const frames = ref([])
const filters = ref([])
const groups = ref([])
const isLoading = ref(false)

// UI State
const activeSubTab = ref('frames') // 'frames' or 'filters'
const showFrameModal = ref(false)
const showFilterModal = ref(false)
const isSaving = ref(false)
const isSavingCaption = ref(false)

// Caption State
const twibbonCaptionPeserta = ref('')
const twibbonCaptionPanitia = ref('')

// Form State
const defaultFrame = { name: '', videoUrl: '', targetRole: 'all', targetGroupId: '' }
const defaultFilter = { name: '', cssFilter: 'none', overlayUrl: '', arPlacement: 'forehead', arScale: 1.0, modelUrl: '', modelScale: 1.0, modelOffsetY: 0, targetRole: 'all', targetGroupId: '' }
const frameForm = ref({ ...defaultFrame })
const filterForm = ref({ ...defaultFilter })
const editingFrameId = ref(null)
const editingFilterId = ref(null)
const uploadProgress = ref(false)

async function loadData() {
  isLoading.value = true
  try {
    const [framesData, filtersData, groupsData, settingsData] = await Promise.all([
      twibbonService.adminGetFrames(),
      twibbonService.adminGetFilters(),
      groupService.listAdmin(),
      twibbonService.getSettings(),
    ])
    frames.value = framesData
    filters.value = filtersData
    groups.value = groupsData
    if (settingsData) {
      if (settingsData.twibbonCaptionPeserta) twibbonCaptionPeserta.value = settingsData.twibbonCaptionPeserta
      if (settingsData.twibbonCaptionPanitia) twibbonCaptionPanitia.value = settingsData.twibbonCaptionPanitia
    }
  } catch (e) {
    toast.error('Gagal memuat data twibbon')
  } finally {
    isLoading.value = false
  }
}

// ===== FRAMES =====
function openFrameModal(frame = null) {
  if (frame) {
    editingFrameId.value = frame.id
    frameForm.value = { ...frame, targetGroupId: frame.targetGroupId || '' }
  } else {
    editingFrameId.value = null
    frameForm.value = { ...defaultFrame }
  }
  showFrameModal.value = true
}

async function handleFileUpload(e) {
  const file = e.target.files[0]
  if (!file) return

  if (file.size > 50 * 1024 * 1024) {
    return toast.error('File terlalu besar (Maks 50MB)')
  }

  uploadProgress.value = true
  try {
    const res = await twibbonService.uploadFile(file)
    frameForm.value.videoUrl = res.url
    toast.success('File berhasil diupload')
  } catch (error) {
    toast.error(error.message)
  } finally {
    uploadProgress.value = false
    e.target.value = ''
  }
}

async function handleFilterUpload(e) {
  const file = e.target.files[0]
  if (!file) return

  if (file.size > 50 * 1024 * 1024) {
    return toast.error('File terlalu besar (Maks 50MB)')
  }

  uploadProgress.value = true
  try {
    const res = await twibbonService.uploadFile(file)
    filterForm.value.overlayUrl = res.url
    toast.success('File AR Filter berhasil diupload')
  } catch (error) {
    toast.error(error.message)
  } finally {
    uploadProgress.value = false
    e.target.value = ''
  }
}

async function handleModelUpload(e) {
  const file = e.target.files[0]
  if (!file) return

  if (file.size > 50 * 1024 * 1024) {
    return toast.error('File terlalu besar (Maks 50MB)')
  }

  uploadProgress.value = true
  try {
    const res = await twibbonService.uploadFile(file)
    filterForm.value.modelUrl = res.url
    toast.success('File Model 3D berhasil diupload')
  } catch (error) {
    toast.error(error.message)
  } finally {
    uploadProgress.value = false
    e.target.value = ''
  }
}

async function saveFrame() {
  if (!frameForm.value.name || !frameForm.value.videoUrl) {
    return toast.error('Nama dan Video URL wajib diisi')
  }
  
  isSaving.value = true
  try {
    const payload = {
      name: frameForm.value.name,
      videoUrl: frameForm.value.videoUrl,
      targetRole: frameForm.value.targetRole,
      targetGroupId: frameForm.value.targetGroupId || null
    }

    if (editingFrameId.value) {
      await twibbonService.adminUpdateFrame(editingFrameId.value, payload)
      toast.success('Frame diperbarui')
    } else {
      await twibbonService.adminCreateFrame(payload)
      toast.success('Frame ditambahkan')
    }
    showFrameModal.value = false
    loadData()
  } catch (error) {
    toast.error(error.message)
  } finally {
    isSaving.value = false
  }
}

async function deleteFrame(id, name) {
  if (!confirm(`Hapus frame "${name}"?`)) return
  try {
    await twibbonService.adminDeleteFrame(id)
    toast.success('Frame dihapus')
    loadData()
  } catch (error) {
    toast.error(error.message)
  }
}

// ===== FILTERS =====
function openFilterModal(filter = null) {
  if (filter) {
    editingFilterId.value = filter.id
    filterForm.value = { ...filter, targetGroupId: filter.targetGroupId || '' }
  } else {
    editingFilterId.value = null
    filterForm.value = { ...defaultFilter }
  }
  showFilterModal.value = true
}

async function saveFilter() {
  if (!filterForm.value.name) return toast.error('Nama wajib diisi')
  
  isSaving.value = true
  try {
    const payload = {
      name: filterForm.value.name,
      cssFilter: filterForm.value.cssFilter,
      overlayUrl: filterForm.value.overlayUrl || null,
      arPlacement: filterForm.value.arPlacement,
      arScale: filterForm.value.arScale,
      modelUrl: filterForm.value.modelUrl || null,
      modelScale: filterForm.value.modelScale,
      modelOffsetY: filterForm.value.modelOffsetY,
      targetRole: filterForm.value.targetRole,
      targetGroupId: filterForm.value.targetGroupId || null
    }

    if (editingFilterId.value) {
      await twibbonService.adminUpdateFilter(editingFilterId.value, payload)
      toast.success('Filter diperbarui')
    } else {
      await twibbonService.adminCreateFilter(payload)
      toast.success('Filter ditambahkan')
    }
    showFilterModal.value = false
    loadData()
  } catch (error) {
    toast.error(error.message)
  } finally {
    isSaving.value = false
  }
}

async function deleteFilter(id, name) {
  if (!confirm(`Hapus filter "${name}"?`)) return
  try {
    await twibbonService.adminDeleteFilter(id)
    toast.success('Filter dihapus')
    loadData()
  } catch (error) {
    toast.error(error.message)
  }
}

async function toggleFrameStatus(id, currentStatus) {
  try {
    await twibbonService.adminUpdateFrame(id, { isActive: !currentStatus })
    loadData()
  } catch (e) {}
}

async function toggleFilterStatus(id, currentStatus) {
  try {
    await twibbonService.adminUpdateFilter(id, { isActive: !currentStatus })
    loadData()
  } catch (e) {}
}

async function saveCaption() {
  isSavingCaption.value = true
  try {
    await twibbonService.adminUpdateSettings({ 
      twibbonCaptionPeserta: twibbonCaptionPeserta.value,
      twibbonCaptionPanitia: twibbonCaptionPanitia.value
    })
    toast.success('Caption berhasil disimpan')
  } catch (e) {
    toast.error('Gagal menyimpan caption')
  } finally {
    isSavingCaption.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="space-y-6 animate-slide-up">
    <!-- Header & SubTabs -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex bg-white/5 p-1 rounded-xl w-max border border-white/10">
        <button 
          @click="activeSubTab = 'frames'" 
          class="px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          :class="activeSubTab === 'frames' ? 'bg-brand text-white shadow-lg shadow-brand/20' : 'text-text-muted hover:text-white'"
        >
          <Camera class="w-4 h-4" />
          Video Frames
        </button>
        <button 
          @click="activeSubTab = 'filters'" 
          class="px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          :class="activeSubTab === 'filters' ? 'bg-brand text-white shadow-lg shadow-brand/20' : 'text-text-muted hover:text-white'"
        >
          <Palette class="w-4 h-4" />
          Filters
        </button>
      </div>

      <BaseButton 
        v-if="activeSubTab === 'frames'"
        @click="openFrameModal()" 
        variant="primary" 
        icon="Plus"
      >
        Tambah Frame
      </BaseButton>
      <BaseButton 
        v-else
        @click="openFilterModal()" 
        variant="primary" 
        icon="Plus"
      >
        Tambah Filter
      </BaseButton>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="py-12 flex justify-center">
      <Loader2 class="w-8 h-8 text-brand animate-spin" />
    </div>

    <!-- Caption Setting -->
    <GlassSurface v-if="!isLoading" level="1" class="p-4 border border-white/10">
      <h3 class="text-sm font-semibold text-text-primary mb-3">Format Caption Instagram</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">Caption Peserta</label>
          <textarea 
            v-model="twibbonCaptionPeserta" 
            rows="4" 
            class="w-full p-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none resize-y"
            placeholder="Ketik caption peserta di sini..."
          ></textarea>
        </div>
        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">Caption Panitia</label>
          <textarea 
            v-model="twibbonCaptionPanitia" 
            rows="4" 
            class="w-full p-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none resize-y"
            placeholder="Ketik caption panitia di sini..."
          ></textarea>
        </div>
      </div>
      <div class="flex justify-end">
        <BaseButton @click="saveCaption" variant="secondary" size="sm" :loading="isSavingCaption">
          Simpan Caption
        </BaseButton>
      </div>
    </GlassSurface>

    <!-- FRAMES LIST -->
    <div v-if="!isLoading && activeSubTab === 'frames'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <GlassSurface v-if="frames.length === 0" level="1" class="p-8 text-center col-span-full border border-white/10">
        <Camera class="w-12 h-12 text-text-muted mx-auto mb-3" />
        <p class="text-text-muted text-sm">Belum ada frame twibbon</p>
      </GlassSurface>

      <GlassSurface v-for="frame in frames" :key="frame.id" level="1" class="overflow-hidden border border-white/10 flex flex-col">
        <!-- Video Preview -->
        <div class="aspect-square bg-black/40 relative" @contextmenu.prevent style="-webkit-touch-callout: none;">
          <video :src="frame.videoUrl" muted loop autoplay playsinline class="w-full h-full object-cover pointer-events-none select-none" crossorigin="anonymous" draggable="false" oncontextmenu="return false;" />
          <div class="absolute top-2 right-2 flex gap-1">
            <span class="px-2 py-1 text-[10px] font-bold rounded bg-black/60 text-white backdrop-blur">
              {{ frame.targetRole.toUpperCase() }}
            </span>
            <span v-if="frame.targetGroupName" class="px-2 py-1 text-[10px] font-bold rounded bg-royal/80 text-white backdrop-blur">
              {{ frame.targetGroupName }}
            </span>
          </div>
        </div>
        <!-- Info & Actions -->
        <div class="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h3 class="font-semibold text-text-primary mb-1">{{ frame.name }}</h3>
            <p class="text-xs text-text-muted break-all line-clamp-1" :title="frame.videoUrl">{{ frame.videoUrl }}</p>
          </div>
          
          <div class="flex items-center justify-between pt-3 border-t border-white/10">
            <button 
              @click="toggleFrameStatus(frame.id, frame.isActive)"
              class="text-xs font-medium px-2 py-1 rounded"
              :class="frame.isActive ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'"
            >
              {{ frame.isActive ? 'Aktif' : 'Nonaktif' }}
            </button>
            <div class="flex gap-2">
              <button @click="openFrameModal(frame)" class="p-1.5 text-text-muted hover:text-brand hover:bg-white/5 rounded transition-colors">
                <Plus class="w-4 h-4 rotate-45" style="transform: rotate(0) /* using Edit icon metaphorically if Edit icon isn't imported, but wait I can import Edit3 */"/>
                <!-- Using text for edit since Edit3 might not be imported -->
                <span class="text-xs">Edit</span>
              </button>
              <button @click="deleteFrame(frame.id, frame.name)" class="p-1.5 text-text-muted hover:text-red-400 hover:bg-white/5 rounded transition-colors">
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </GlassSurface>
    </div>

    <!-- FILTERS LIST -->
    <div v-if="!isLoading && activeSubTab === 'filters'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <GlassSurface v-if="filters.length === 0" level="1" class="p-8 text-center col-span-full border border-white/10">
        <Palette class="w-12 h-12 text-text-muted mx-auto mb-3" />
        <p class="text-text-muted text-sm">Belum ada filter warna</p>
      </GlassSurface>

      <GlassSurface v-for="filter in filters" :key="filter.id" level="1" class="p-4 border border-white/10 flex flex-col gap-4">
        <div class="flex gap-4 items-center">
          <!-- Preview Circle -->
          <div 
            class="w-16 h-16 shrink-0 rounded-full bg-gradient-to-br from-brand to-pink border border-white/20"
            :style="{ filter: filter.cssFilter }"
          />
          <div class="flex-1 min-w-0">
            <h3 class="font-semibold text-text-primary truncate">{{ filter.name }}</h3>
            <p class="text-xs font-mono text-text-muted truncate mt-1">CSS: {{ filter.cssFilter }}</p>
            <p v-if="filter.overlayUrl" class="text-xs text-brand truncate mt-0.5">AR: {{ filter.arPlacement }} ({{ filter.arScale }}x)</p>
            <div class="flex gap-1 mt-2">
              <span class="px-2 py-0.5 text-[9px] font-bold rounded bg-white/10 text-white">
                {{ filter.targetRole.toUpperCase() }}
              </span>
              <span v-if="filter.targetGroupName" class="px-2 py-0.5 text-[9px] font-bold rounded bg-royal/40 text-white truncate max-w-[80px]">
                {{ filter.targetGroupName }}
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-3 border-t border-white/10">
          <button 
            @click="toggleFilterStatus(filter.id, filter.isActive)"
            class="text-xs font-medium px-2 py-1 rounded"
            :class="filter.isActive ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'"
          >
            {{ filter.isActive ? 'Aktif' : 'Nonaktif' }}
          </button>
          <div class="flex gap-2">
            <button @click="openFilterModal(filter)" class="p-1.5 text-text-muted hover:text-brand hover:bg-white/5 rounded transition-colors text-xs">
              Edit
            </button>
            <button @click="deleteFilter(filter.id, filter.name)" class="p-1.5 text-text-muted hover:text-red-400 hover:bg-white/5 rounded transition-colors">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>
      </GlassSurface>
    </div>
  </div>

  <!-- FRAME MODAL -->
  <div v-if="showFrameModal" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
    <GlassSurface level="2" class="w-full max-w-md p-6 border border-white/10">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-bold text-white">{{ editingFrameId ? 'Edit' : 'Tambah' }} Frame</h3>
        <button @click="showFrameModal = false" class="text-text-muted hover:text-white p-1"><X class="w-5 h-5"/></button>
      </div>

      <div class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">Nama Frame</label>
          <input v-model="frameForm.name" type="text" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none" placeholder="Twibbon Hari 1" />
        </div>

        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">File Video (.webm transparan)</label>
          <div v-if="frameForm.videoUrl" class="mb-2 p-2 rounded-lg bg-black/30 border border-white/10 flex items-center justify-between">
            <span class="text-xs text-white truncate max-w-[250px]">{{ frameForm.videoUrl }}</span>
            <button @click="frameForm.videoUrl = ''" class="text-red-400 hover:text-red-300 p-1"><X class="w-4 h-4"/></button>
          </div>
          <div v-else class="relative h-20 rounded-lg border-2 border-dashed border-white/20 hover:border-brand/50 transition-colors flex flex-col items-center justify-center bg-black/20">
            <input type="file" accept="video/webm" @change="handleFileUpload" :disabled="uploadProgress" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait" />
            <Loader2 v-if="uploadProgress" class="w-5 h-5 text-brand animate-spin mb-1" />
            <Upload v-else class="w-5 h-5 text-text-muted mb-1" />
            <span class="text-xs text-text-muted font-medium">{{ uploadProgress ? 'Mengupload...' : 'Klik atau drag file .webm' }}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">Target Role</label>
            <select v-model="frameForm.targetRole" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none appearance-none">
              <option value="all">Semua (Peserta & Panitia)</option>
              <option value="participant">Peserta Saja</option>
              <option value="panitia">Panitia Saja</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">Target Kelompok</label>
            <select v-model="frameForm.targetGroupId" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none appearance-none">
              <option value="">Tidak Terkait Kelompok Siapapun (Semua)</option>
              <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
          </div>
        </div>

        <BaseButton @click="saveFrame" variant="primary" class="w-full mt-4" :loading="isSaving">
          {{ editingFrameId ? 'Simpan Perubahan' : 'Tambah Frame' }}
        </BaseButton>
      </div>
    </GlassSurface>
  </div>

  <!-- FILTER MODAL -->
  <div v-if="showFilterModal" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
    <GlassSurface level="2" class="w-full max-w-md p-6 border border-white/10">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-bold text-white">{{ editingFilterId ? 'Edit' : 'Tambah' }} Filter</h3>
        <button @click="showFilterModal = false" class="text-text-muted hover:text-white p-1"><X class="w-5 h-5"/></button>
      </div>

      <div class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">Nama Filter</label>
          <input v-model="filterForm.name" type="text" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none" placeholder="Ex: Warm Vintage" />
        </div>

        <div>
          <label class="block text-xs font-medium text-text-muted mb-1">CSS Filter Value</label>
          <input v-model="filterForm.cssFilter" type="text" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm font-mono text-white focus:border-brand focus:outline-none" placeholder="sepia(0.5) saturate(1.2)" />
          <p class="text-[10px] text-text-muted mt-1">Preview:</p>
          <div class="h-12 rounded bg-gradient-to-r from-brand to-royal mt-1" :style="{ filter: filterForm.cssFilter }" />
        </div>

        <div class="p-3 bg-white/5 rounded-lg border border-white/10 space-y-3">
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">File Overlay AR 2D (.png transparan)</label>
            <div v-if="filterForm.overlayUrl" class="mb-2 p-2 rounded-lg bg-black/30 border border-white/10 flex items-center justify-between">
              <span class="text-xs text-white truncate max-w-[200px]">{{ filterForm.overlayUrl }}</span>
              <button @click="filterForm.overlayUrl = ''" class="text-red-400 hover:text-red-300 p-1"><X class="w-4 h-4"/></button>
            </div>
            <div v-else class="relative h-16 rounded-lg border-2 border-dashed border-white/20 hover:border-brand/50 transition-colors flex flex-col items-center justify-center bg-black/20">
              <input type="file" accept="image/png" @change="handleFilterUpload" :disabled="uploadProgress" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait" />
              <Loader2 v-if="uploadProgress" class="w-4 h-4 text-brand animate-spin" />
              <Upload v-else class="w-4 h-4 text-text-muted" />
              <span class="text-[10px] text-text-muted mt-1">{{ uploadProgress ? 'Mengupload...' : 'Pilih file PNG' }}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3" v-if="filterForm.overlayUrl">
            <div>
              <label class="block text-xs font-medium text-text-muted mb-1">Posisi (Placement)</label>
              <select v-model="filterForm.arPlacement" class="w-full h-8 px-2 rounded-lg bg-black/30 border border-white/10 text-xs text-white focus:border-brand outline-none appearance-none">
                <option value="forehead">Dahi (Forehead)</option>
                <option value="eyes">Mata (Eyes)</option>
                <option value="nose">Hidung (Nose)</option>
                <option value="mouth">Mulut (Mouth)</option>
                <option value="full_face">Full Face</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-text-muted mb-1">Scale (Default 1.0)</label>
              <input v-model.number="filterForm.arScale" type="number" step="0.1" class="w-full h-8 px-2 rounded-lg bg-black/30 border border-white/10 text-xs text-white focus:border-brand outline-none" />
            </div>
          </div>
        </div>

        <div class="p-3 bg-white/5 rounded-lg border border-white/10 space-y-3">
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">File Model 3D AR (.glb)</label>
            <div v-if="filterForm.modelUrl" class="mb-2 p-2 rounded-lg bg-black/30 border border-white/10 flex items-center justify-between">
              <span class="text-xs text-white truncate max-w-[200px]">{{ filterForm.modelUrl }}</span>
              <button @click="filterForm.modelUrl = ''" class="text-red-400 hover:text-red-300 p-1"><X class="w-4 h-4"/></button>
            </div>
            <div v-else class="relative h-16 rounded-lg border-2 border-dashed border-white/20 hover:border-brand/50 transition-colors flex flex-col items-center justify-center bg-black/20">
              <input type="file" accept=".glb,model/gltf-binary" @change="handleModelUpload" :disabled="uploadProgress" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait" />
              <Loader2 v-if="uploadProgress" class="w-4 h-4 text-brand animate-spin" />
              <Upload v-else class="w-4 h-4 text-text-muted" />
              <span class="text-[10px] text-text-muted mt-1">{{ uploadProgress ? 'Mengupload...' : 'Pilih file .glb' }}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3" v-if="filterForm.modelUrl">
            <div>
              <label class="block text-xs font-medium text-text-muted mb-1">Offset Y (Tinggi)</label>
              <input v-model.number="filterForm.modelOffsetY" type="number" step="0.1" class="w-full h-8 px-2 rounded-lg bg-black/30 border border-white/10 text-xs text-white focus:border-brand outline-none" />
            </div>
            <div>
              <label class="block text-xs font-medium text-text-muted mb-1">Scale (Default 1.0)</label>
              <input v-model.number="filterForm.modelScale" type="number" step="0.1" class="w-full h-8 px-2 rounded-lg bg-black/30 border border-white/10 text-xs text-white focus:border-brand outline-none" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">Target Role</label>
            <select v-model="filterForm.targetRole" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none appearance-none">
              <option value="all">Semua</option>
              <option value="participant">Peserta Saja</option>
              <option value="panitia">Panitia Saja</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-muted mb-1">Target Kelompok</label>
            <select v-model="filterForm.targetGroupId" class="w-full h-10 px-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white focus:border-brand focus:outline-none appearance-none">
              <option value="">Tidak Terkait Kelompok Siapapun (Semua)</option>
              <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
          </div>
        </div>

        <BaseButton @click="saveFilter" variant="primary" class="w-full mt-4" :loading="isSaving">
          {{ editingFilterId ? 'Simpan Perubahan' : 'Tambah Filter' }}
        </BaseButton>
      </div>
    </GlassSurface>
  </div>
</template>
