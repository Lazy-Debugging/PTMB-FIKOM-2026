<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from './components/layout/AppLayout.vue'
import Toast from './components/ui/Toast.vue'
import IosInstallPrompt from './components/ui/IosInstallPrompt.vue'
import ReloadPrompt from './components/ui/ReloadPrompt.vue'
import BadgeUnlockAnimation from './components/ui/BadgeUnlockAnimation.vue'
import { useAuthStore } from './stores/authStore.js'

const route = useRoute()
const authStore = useAuthStore()
const hideNav = computed(() => route.meta.hideNav || (authStore.isAdmin && route.path === '/panitia/dashboard'))

onMounted(async () => {
  if (authStore.token) {
    await authStore.restoreSession()
  }
})
</script>

<template>
  <AppLayout :hide-nav="hideNav">
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </AppLayout>
  <IosInstallPrompt />
  <ReloadPrompt />
  <BadgeUnlockAnimation />
  <Toast />
</template>
