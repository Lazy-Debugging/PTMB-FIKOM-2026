import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { registerSW } from 'virtual:pwa-register'
import router from './router'
import './assets/css/tailwind.css'
import App from './App.vue'
import { initPwaInstall } from './composables/usePwaInstall.js'

const app = createApp(App)

app.use(createPinia())
app.use(router)

initPwaInstall()
registerSW({ immediate: true })

app.mount('#app')
