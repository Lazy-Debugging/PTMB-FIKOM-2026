import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'

const routes = [
  {
    path: '/',
    redirect: '/bumper'
  },
  {
    path: '/bumper',
    name: 'Bumper',
    component: () => import('../views/BumperView.vue'),
    meta: { hideNav: true }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { hideNav: true }
  },
  {
    path: '/home',
    name: 'Home',
    component: () => import('../views/HomeView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'admin'] }
  },
  {
    path: '/unlock',
    name: 'Unlock',
    component: () => import('../views/UnlockView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'admin'] }
  },
  {
    path: '/leaderboard',
    name: 'Leaderboard',
    component: () => import('../views/LeaderboardView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'panitia', 'admin'] }
  },
  {
    path: '/wall',
    name: 'Wall',
    component: () => import('../views/WallView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'panitia', 'admin'] }
  },
  {
    path: '/challenges',
    name: 'Challenges',
    component: () => import('../views/ChallengesView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'admin'] }
  },
  {
    path: '/qna',
    name: 'QnA',
    component: () => import('../views/QnAView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'admin'] }
  },
  {
    path: '/twibbon',
    name: 'Twibbon',
    component: () => import('../views/TwibbonView.vue'),
    meta: { requiresAuth: true, roles: ['participant', 'panitia', 'admin'] }
  },
  {
    path: '/panitia/dashboard',
    name: 'PanitiaDashboard',
    component: () => import('../views/PanitiaDashboard.vue'),
    meta: { requiresAuth: true, roles: ['panitia', 'admin'] }
  },
  {
    path: '/panitia/group/:id',
    name: 'PanitiaGroupDetail',
    component: () => import('../views/PanitiaGroupDetail.vue'),
    meta: { requiresAuth: true, roles: ['panitia', 'admin'] }
  },
  {
    path: '/admin/dashboard',
    name: 'AdminDashboard',
    component: () => import('../views/AdminDashboard.vue'),
    meta: { hideNav: true, requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, from, next) => {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
  const hasSeenBumper = localStorage.getItem('ptmb_has_seen_bumper')

  if (to.path === '/bumper' && (hasSeenBumper || isStandalone)) {
    next('/login')
    return
  }

  const authStore = useAuthStore()

  if (to.meta.requiresAuth) {
    if (!authStore.isLoggedIn) {
      const restored = await authStore.restoreSession()
      if (!restored) {
        next('/login')
        return
      }
    }

    if (to.meta.requiresAdmin && !authStore.isAdmin) {
      // Secret protection: If non-admin tries to access dashboard, bounce them to home without revealing login
      next('/home')
      return
    }

    if (to.meta.roles && !to.meta.roles.includes(authStore.user?.role)) {
      next(authStore.user?.role === 'panitia' ? '/panitia/dashboard' : authStore.isAdmin ? '/admin/dashboard' : '/home')
      return
    }
  }

  next()
})

export default router
