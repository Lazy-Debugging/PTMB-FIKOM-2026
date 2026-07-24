<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ChevronDown, Check } from 'lucide-vue-next'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  options: {
    type: Array,
    required: true,
    // each option should have { value: String/Number, label: String }
  },
  placeholder: {
    type: String,
    default: 'Pilih opsi'
  }
})

const emit = defineEmits(['update:modelValue'])

const isOpen = ref(false)
const dropdownRef = ref(null)

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const toggleOption = (optionValue) => {
  const newValue = [...props.modelValue]
  const index = newValue.indexOf(optionValue)
  if (index === -1) {
    newValue.push(optionValue)
  } else {
    newValue.splice(index, 1)
  }
  emit('update:modelValue', newValue)
}

const isSelected = (optionValue) => {
  return props.modelValue.includes(optionValue)
}

const displayValue = computed(() => {
  if (props.modelValue.length === 0) return props.placeholder
  if (props.modelValue.length === 1) {
    const selectedOpt = props.options.find(o => o.value === props.modelValue[0])
    return selectedOpt ? selectedOpt.label : '1 item terpilih'
  }
  return `${props.modelValue.length} item terpilih`
})

// Close dropdown when clicking outside
const handleClickOutside = (event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div class="relative w-full" ref="dropdownRef">
    <!-- Dropdown Toggle Button -->
    <div 
      class="w-full min-h-10 px-4 py-2 rounded-input bg-base-dark border border-white/15 text-sm text-text-primary flex items-center justify-between cursor-pointer focus-within:border-brand transition-all"
      @click="toggleDropdown"
    >
      <span :class="{ 'text-text-muted': modelValue.length === 0 }">{{ displayValue }}</span>
      <ChevronDown class="w-4 h-4 text-text-muted transition-transform duration-200" :class="{ 'rotate-180': isOpen }" />
    </div>

    <!-- Dropdown Menu -->
    <div 
      v-if="isOpen"
      class="absolute z-50 w-full mt-1 bg-base-card border border-base-border rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl"
    >
      <div class="max-h-60 overflow-y-auto py-1 custom-scrollbar">
        <div v-if="options.length === 0" class="px-4 py-3 text-sm text-text-muted text-center">
          Tidak ada opsi
        </div>
        <div 
          v-for="option in options" 
          :key="option.value"
          @click="toggleOption(option.value)"
          class="px-4 py-2.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
        >
          <span class="text-sm text-text-primary truncate pr-4">{{ option.label }}</span>
          <div 
            class="w-5 h-5 rounded border shrink-0 flex items-center justify-center transition-colors"
            :class="isSelected(option.value) ? 'bg-brand border-brand' : 'border-white/20'"
          >
            <Check v-if="isSelected(option.value)" class="w-3.5 h-3.5 text-white" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
