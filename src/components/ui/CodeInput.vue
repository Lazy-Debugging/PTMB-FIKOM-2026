<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  length: { type: Number, default: 4 },
  error: { type: Boolean, default: false },
  success: { type: Boolean, default: false },
  type: { type: String, default: 'text' }, // text | password
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'complete'])

const digits = ref(Array(props.length).fill(''))
const inputRefs = ref([])

watch(() => props.modelValue, (val) => {
  const chars = val?.toString().split('') || []
  digits.value = Array.from({ length: props.length }, (_, i) => chars[i] || '')
}, { immediate: true })

watch(digits, () => {
  const code = digits.value.join('')
  emit('update:modelValue', code)
  if (code.length === props.length) {
    emit('complete', code)
  }
}, { deep: true })

const focusNext = (index) => {
  if (index < props.length - 1 && digits.value[index]) {
    inputRefs.value[index + 1]?.focus()
  }
}

const handleBackspace = (index, event) => {
  if (event.key === 'Backspace' && !digits.value[index] && index > 0) {
    inputRefs.value[index - 1]?.focus()
  }
}

const handleInput = (index, event) => {
  const val = event.target.value
  const lastChar = val.slice(-1).toUpperCase()

  // Allow alphanumeric only for text type, numeric for password
  const isValid = props.type === 'password'
    ? /^[0-9]$/.test(lastChar)
    : /^[A-Za-z0-9]$/.test(lastChar)

  digits.value[index] = isValid ? lastChar : ''

  nextTick(() => {
    if (digits.value[index] && index < props.length - 1) {
      inputRefs.value[index + 1]?.focus()
    }
  })
}

const handlePaste = (event) => {
  event.preventDefault()
  const paste = event.clipboardData.getData('text').slice(0, props.length).toUpperCase()
  const valid = props.type === 'password'
    ? paste.replace(/[^0-9]/g, '')
    : paste.replace(/[^A-Za-z0-9]/g, '')

  valid.split('').forEach((char, i) => {
    if (i < props.length) digits.value[i] = char
  })

  nextTick(() => {
    const nextEmpty = digits.value.findIndex(d => !d)
    const focusIndex = nextEmpty === -1 ? props.length - 1 : nextEmpty
    inputRefs.value[focusIndex]?.focus()
  })
}

const handleFocus = (index) => {
  inputRefs.value[index]?.select()
}
</script>

<template>
  <div class="flex items-center gap-3">
    <input
      v-for="(_, index) in digits"
      :key="index"
      ref="inputRefs"
      v-model="digits[index]"
      :type="type"
      :inputmode="type === 'password' ? 'numeric' : 'text'"
      maxlength="1"
      :disabled="disabled"
      class="w-14 h-[68px] text-center text-2xl font-bold rounded-input bg-base-surface border-2 transition-all duration-200 uppercase caret-brand font-mono"
      :class="[
        error
          ? 'border-warning text-warning animate-shake shadow-[0_0_16px_rgba(255,71,87,0.25)]'
          : success
            ? 'border-success text-success shadow-[0_0_16px_rgba(53,196,190,0.30)]'
            : digits[index]
              ? 'border-brand text-text-primary shadow-[inset_0_0_12px_rgba(255,107,92,0.14),0_0_12px_rgba(255,107,92,0.22)]'
              : 'border-white/15 text-text-primary hover:border-white/25',
      ]"
      @input="handleInput(index, $event)"
      @keydown="handleBackspace(index, $event)"
      @paste="handlePaste"
      @focus="handleFocus(index)"
    />
  </div>
</template>
