# Rencana Development Stage Berikutnya — PTMB PWA 2026

> **Dari Mock ke Production** — integrasi backend, realtime, fitur lengkap, dan deployment.

---

## 1. Status Saat Ini

### Yang Sudah Selesai
- **Frontend UI/UX**: Lumina Cyber redesign lengkap (8 fase, build OK)
- **Komponen UI**: 11 komponen reusable di `src/components/ui/`
- **Layout & Navigation**: AppLayout, BottomNav, page transitions
- **Views**: 10 views (Bumper, Login, Home, Challenges, Unlock, Leaderboard, Wall, QnA, AdminLogin, AdminDashboard)
- **Stores**: 4 Pinia stores (auth, challenge, leaderboard, wall) — semua masih mock data
- **PWA**: vite-plugin-pwa terpasang, service worker auto-generate

### Yang Belum Ada / Perlu Dikerjakan
1. **Backend integration**: `src/services/` kosong, semua data hardcoded di views & stores
2. **Real authentication**: `authStore.login()` mock, tidak ada JWT/session management
3. **Route guards**: halaman protected bisa diakses tanpa login
4. **QR Scanner**: `html5-qrcode` ada di dependencies tapi tidak dipakai
5. **Realtime**: leaderboard & wall tidak ada live update
6. **Loading & error states**: tidak ada skeleton, spinner, atau error handling
7. **Toast notifications**: tidak ada feedback untuk aksi user (unlock, post wall, dll)
8. **Offline support**: PWA service worker ada tapi tidak ada offline fallback UI
9. **Composables**: hanya `useReducedMotion`, tidak ada data-fetching composables
10. **Admin features**: tidak ada CRUD challenge real, QnA management terbatas

---

## 2. Tech Stack Backend (Rekomendasi)

| Layer | Technology | Alasan |
|-------|------------|--------|
| Backend | **Supabase** (PostgreSQL + Auth + Realtime) | Gratis untuk event, realtime built-in, tidak perlu server |
| Alternative | Hono.js + Cloudflare Workers | Edge computing, low latency |
| HTTP Client | Native `fetch` + wrapper | Ringan, no dependency |
| Realtime | Supabase Realtime channels | WebSocket auto, fallback polling |
| Auth | Supabase Auth (NIM-based custom) | JWT auto, session management |

---

## 3. Arsitektur Target

```
src/
├── services/
│   ├── api.js              # Fetch wrapper, baseURL, auth header
│   ├── authService.js      # Login, logout, session
│   ├── challengeService.js # CRUD challenges, unlock
│   ├── leaderboardService.js # Fetch + realtime subscribe
│   ├── wallService.js      # Fetch + realtime subscribe
│   └── qnaService.js       # Sessions, questions, upvote
├── composables/
│   ├── useAuth.js          # Auth state + guards
│   ├── useChallenges.js    # Fetch, unlock, filter
│   ├── useLeaderboard.js   # Realtime subscription
│   ├── useWall.js          # Realtime + post message
│   ├── useQnA.js           # Sessions, questions, vote
│   ├── useToast.js         # Toast notification system
│   ├── useLoading.js       # Loading state management
│   └── useReducedMotion.js # (sudah ada)
├── stores/
│   ├── authStore.js        # (update: real API)
│   ├── challengeStore.js   # (update: real API)
│   ├── leaderboardStore.js # (update: realtime)
│   ├── wallStore.js        # (update: realtime)
│   ├── qnaStore.js         # (baru)
│   └── toastStore.js       # (baru)
├── components/
│   ├── ui/
│   │   ├── Toast.vue       # (baru) toast notification
│   │   ├── Skeleton.vue    # (baru) loading skeleton
│   │   ├── Spinner.vue     # (baru) loading spinner
│   │   ├── EmptyState.vue  # (baru) reusable empty state
│   │   └── ... (existing)
│   ├── challenge/
│   │   └── QRScanner.vue   # (baru) html5-qrcode wrapper
│   └── ... (existing)
```

---

## 3.5. Flow Challenge Baru (Konsep Panitia-QR)

**Perubahan paradigma:** challenge bukan lagi "daftar tugas dengan detail", tapi "daftar panitia/booth yang harus dikunjungi".

### Flow User
```
1. Maba buka halaman Challenges → melihat daftar panitia/booth
   - Setiap panitia punya 2 status: TERTUTUP (belum bisa) / TERBUKA (silakan datang)
   - TIDAK ada detail challenge yang ditampilkan (judul, deskripsi, poin)
   - Hanya nama panitia, lokasi/area, dan status (terbuka/tertutup/selesai)

2. Maba datang ke panitia secara fisik → ikut challenge di sana
   - Panitia menjelaskan challenge-nya secara langsung
   - App tidak perlu tahu detail challenge

3. Setelah selesai, panitia menampilkan QR code unik per panitia
   - Maba scan QR → app verifikasi → poin masuk otomatis
   - QR bersifat unik per panitia (static QR, bukan per-session)
   - 1 panitia = 1 QR = 1 challenge = sekian poin

4. Status panitia berubah menjadi "Selesai" di daftar
   - Maba tidak bisa scan QR panitia yang sama 2x
```

### Status Panitia (3 state)
| Status | Tampilan | Aksi |
|--------|----------|------|
| **Tertutup** | Icon lock, opacity rendah, label "Belum dibuka" | Tidak bisa di-tap |
| **Terbuka** | Icon unlock/active, glow brand, label "Silakan datang" | Tap → buka QR scanner |
| **Selesai** | Icon check, accent teal, label "Selesai" + poin | Tidak bisa di-tap (sudah done) |

### Perubahan dari Flow Lama
| Aspek | Flow Lama | Flow Baru |
|-------|-----------|-----------|
| Daftar | Menampilkan judul + deskripsi challenge | Hanya nama panitia + status |
| Detail | Visible di card | Tidak ditampilkan (panitia jelaskan langsung) |
| Unlock | Input kode 4 digit / scan QR | Scan QR saja (kode manual sebagai fallback) |
| QR | QR berisi kode challenge | QR unik per panitia (static, panitia punya) |
| Poin | Visible di card | Baru terlihat setelah scan berhasil |
| Lokasi | Optional | Penting — maba harus datang ke panitia |

### Implikasi Database
- Table `challenges` → rename/refactor menjadi `panitia` atau `booths`
- Field `description` tidak perlu ditampilkan (bisa tetap ada untuk admin)
- Field `unlock_code` → ganti dengan `qr_token` (unique per panitia)
- QR code panitia bersifat **static** (tidak berubah per session)
- Admin mengontrol status `open`/`closed` per panitia secara realtime

### Implikasi UI
- `ChallengeCard.vue` → refactor menjadi `PanitiaCard.vue` (atau update props)
  - Tampilkan: nama panitia, lokasi, status badge, icon
  - Sembunyikan: deskripsi, poin (kecuali setelah selesai)
- `ChallengesView.vue` → daftar panitia, bukan daftar challenge
  - Filter: Semua / Terbuka / Selesai
  - Tap panitia terbuka → langsung buka QR scanner (bukan ke UnlockView terpisah)
- `UnlockView.vue` → menjadi `ScanView.vue` atau QR scanner modal
  - Primary: QR scanner fullscreen
  - Fallback: input kode manual (jika kamera tidak available)
  - Success: confetti + toast "Challenge [Panitia] selesai! +X poin"
- `HomeView.vue` → section "Panitia" bukan "Daftar Challenge"
  - Tampilkan progress: X dari Y panitia selesai
  - 3 panitia terbuka teratas + "Lihat Semua"

---

## 4. Fase Implementasi

### Fase A: Foundation & API Layer (2-3 hari)

**A1. API Service Layer**
- Buat `src/services/api.js` — fetch wrapper dengan:
  - `baseURL` dari env (`VITE_API_URL`)
  - Auto-attach `Authorization: Bearer <token>` header
  - Response interceptor (handle 401 → logout, 500 → toast error)
  - Request/response typing (optional TypeScript JSDoc)
- Buat service files per domain: `authService`, `challengeService`, `leaderboardService`, `wallService`, `qnaService`

**A2. Composables**
- `useAuth()` — login, logout, session restore, computed `isAuthenticated`
- `usePanitia()` — fetch list panitia, scan QR untuk verifikasi, filter by status
- `useLeaderboard()` — fetch + realtime subscribe/unsubscribe
- `useWall()` — fetch + realtime + post message
- `useQnA()` — fetch sessions, questions, upvote, submit question
- `useToast()` — show/dismiss toasts (success, error, info)
- `useLoading()` — global loading state untuk skeleton/spinner

**A3. Update Pinia Stores**
- Connect semua stores ke service layer
- Replace mock data dengan API calls
- Add loading & error state di setiap store
- `authStore`: simpan token di localStorage, auto-restore saat reload

**A4. Environment Config**
- Buat `.env` dan `.env.example` dengan `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Update `vite.config.js` jika perlu

---

### Fase B: Auth & Route Guards (1-2 hari)

**B1. Real Login Flow**
- `LoginView`: connect ke `useAuth().login(nim, accessCode)`
- Error handling: NIM tidak ditemukan, kode akses salah, server error
- Loading state di tombol login
- Simpan session, redirect ke `/home`

**B2. Route Guards**
- Tambah `meta: { requiresAuth: true }` di route home, challenges, unlock, leaderboard, wall, qna
- Tambah `meta: { requiresAdmin: true }` di route admin dashboard
- `router.beforeEach`: cek `authStore.isAuthenticated`, redirect ke `/login` jika belum
- Admin guard: cek role user, redirect ke `/admin` jika bukan admin

**B3. Session Persistence**
- Auto-restore session saat app load (cek token di localStorage)
- Auto-logout saat token expired (interceptor 401)
- Redirect ke login dengan toast "Sesi berakhir"

---

### Fase C: Core Features Integration (3-4 hari)

**C1. Panitia & QR Scan**
- `ChallengesView` → refactor menjadi daftar panitia:
  - Fetch dari `usePanitia()`, loading skeleton, error state
  - Tampilkan nama panitia, lokasi, status (tertutup/terbuka/selesai)
  - TIDAK menampilkan detail challenge atau poin di card
  - Filter: Semua / Terbuka / Selesai
  - Tap panitia "Terbuka" → buka QR scanner langsung
- `UnlockView` → refactor menjadi `ScanView` / QR scanner modal:
  - Primary: QR scanner fullscreen dengan `html5-qrcode`
  - QR berisi token unik per panitia → submit ke `panitiaStore.verifyScan(qrToken)`
  - Fallback: input kode manual jika kamera tidak available
  - Success: confetti + toast "Challenge [Nama Panitia] selesai! +X poin"
  - Error: toast "QR tidak valid" atau "Kamu sudah scan panitia ini"
- `PanitiaCard.vue` (refactor dari `ChallengeCard.vue`):
  - Props: namaPanitia, lokasi, status, points (only shown when completed)
  - Status: tertutup (lock, muted) / terbuka (unlock, glow) / selesai (check, teal)
  - Tap hanya untuk status "terbuka"
- `HomeView` update: section "Panitia" dengan progress + 3 terbuka teratas
- Realtime: status panitia (open/closed) sync dari admin ke semua client

**C2. Leaderboard Realtime**
- `LeaderboardView`: fetch dari `useLeaderboard()`
- Subscribe Supabase realtime channel `leaderboard`
- Auto-update ranking saat ada perubahan
- Highlight user's row, auto-scroll ke posisi user
- Loading skeleton saat fetch awal

**C3. Digital Wall Realtime**
- `WallView`: fetch dari `useWall()`
- Subscribe realtime channel `wall_messages`
- New message muncul otomatis dengan animasi `spring-in`
- Post message via `wallStore.addMessage()`
- Wall lock/unlock sync dengan admin (realtime atau polling)

**C4. QnA System**
- `QnAView`: fetch sessions & questions dari `useQnA()`
- Upvote: optimistic update + sync ke server
- Submit question: anonim atau dengan nama
- Session status (open/locked) sync dengan admin

---

### Fase D: Admin Dashboard Integration (2 hari)

**D1. Admin Auth**
- Admin login dengan PIN atau Supabase admin role
- Session terpisah dari user biasa
- Route guard `requiresAdmin`

**D2. Challenge Management**
- CRUD challenges: tambah, edit status, hapus
- Generate kode challenge otomatis
- Realtime update ke semua client saat status berubah

**D3. QnA Session Control**
- Buka/tutup sesi QnA
- Tandai pertanyaan sebagai "terjawab"
- Realtime sync ke client

**D4. Wall Control**
- Lock/unlock wall dari admin
- Realtime sync ke semua client
- (Optional) Hapus pesan tidak pantas

---

### Fase E: UX Polish & Reliability (2-3 hari)

**E1. Loading States**
- `Skeleton.vue` — shimmer loading untuk cards, list, stats
- `Spinner.vue` — untuk button loading & page transition
- Skeleton di Home, Challenges, Leaderboard, Wall, QnA

**E2. Error Handling**
- `EmptyState.vue` — reusable empty state dengan icon & action
- Error boundary: catch API error, show retry button
- Offline indicator: banner "Kamu offline" saat tidak ada koneksi
- Retry mechanism untuk failed requests

**E3. Toast System**
- `Toast.vue` — bottom-center toast dengan variant (success, error, info, warning)
- Auto-dismiss 3 detik
- Swipe-to-dismiss
- Stack multiple toasts

**E4. Pull-to-Refresh**
- Implementasi di list pages (Challenges, Leaderboard, Wall)
- Visual feedback: spinner brand saat pull down
- Trigger refetch data

---

### Fase F: PWA Offline-First & Performance (3-4 hari)

**F1. Offline-First Architecture**

Pendekatan: app tetap beroperasi saat offline, bukan sekadar fallback page.

**F1a. Service Worker (Workbox) — `vite.config.js`**
- API GET requests: `NetworkFirst` — coba network, fallback ke cache
- Static assets (JS/CSS/fonts): `CacheFirst` — serve dari cache langsung
- API POST/PUT/DELETE: `BackgroundSyncPlugin` — queue ke IndexedDB, replay saat online
- Navigation requests: `NetworkFirst` dengan offline fallback ke `/index.html`

```js
// vite.config.js — vite-plugin-pwa config
workbox: {
  globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webp}'],
  runtimeCaching: [
    {
      urlPattern: /\/api\/(challenges|leaderboard|wall|qna)/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        expiration: { maxEntries: 50, maxAgeSeconds: 86400 },
        networkTimeoutSeconds: 5,
      }
    },
    {
      urlPattern: /\/api\/(wall|qna|challenges\/unlock)/,
      method: 'POST',
      handler: 'NetworkOnly',
      options: {
        backgroundSync: {
          name: 'offline-write-queue',
          maxRetentionTime: 24 * 60, // 24 jam dalam menit
        }
      }
    }
  ],
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/api/]
}
```

**F1b. Client-Side Offline Middleware — `src/composables/useOfflineAware.js`**

Composable yang membungkus semua API calls:

```js
// src/composables/useOfflineAware.js
import { ref, onMounted, onUnmounted } from 'vue'

export function useOfflineAware() {
  const isOnline = ref(navigator.onLine)
  const pendingQueue = ref([])

  const updateOnlineStatus = () => {
    const wasOffline = !isOnline.value
    isOnline.value = navigator.onLine
    if (wasOffline && isOnline.value) {
      // Online kembali → replay queue
      replayQueue()
    }
  }

  // Wrapper untuk GET: coba API, fallback ke IndexedDB cache
  const offlineGet = async (key, apiFn) => {
    if (isOnline.value) {
      try {
        const data = await apiFn()
        await cacheToIndexedDB(key, data) // simpan ke IndexedDB
        return { data, stale: false }
      } catch (e) {
        const cached = await getFromIndexedDB(key)
        return cached ? { data: cached, stale: true } : { data: null, stale: false, error: e }
      }
    } else {
      const cached = await getFromIndexedDB(key)
      return cached ? { data: cached, stale: true } : { data: null, stale: true }
    }
  }

  // Wrapper untuk POST/PUT: optimistic + queue saat offline
  const offlineWrite = async (key, apiFn, optimisticData) => {
    if (isOnline.value) {
      return await apiFn() // langsung ke server
    } else {
      // Queue ke IndexedDB, return optimistic result
      await addToQueue(key, apiFn, optimisticData)
      return { success: true, offline: true, ...optimisticData }
    }
  }

  const replayQueue = async () => {
    const queue = await getQueueFromIndexedDB()
    for (const item of queue) {
      try {
        await item.apiFn()
        await removeFromQueue(item.id)
      } catch (e) {
        // Tetap di queue, retry nanti
      }
    }
    pendingQueue.value = await getQueueFromIndexedDB()
  }

  onMounted(() => {
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
  })
  onUnmounted(() => {
    window.removeEventListener('online', updateOnlineStatus)
    window.removeEventListener('offline', updateOnlineStatus)
  })

  return { isOnline, pendingQueue, offlineGet, offlineWrite, replayQueue }
}
```

**F1c. IndexedDB Cache Layer — `src/services/offlineCache.js`**

```js
// src/services/offlineCache.js
// Simple IndexedDB wrapper untuk cache + write queue
import { openDB } from 'idb' // atau manual IndexedDB API

const DB_NAME = 'ptmb-offline'
const DB_VERSION = 1

const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    db.createObjectStore('cache')      // key-value cache untuk GET responses
    db.createObjectStore('writeQueue', { keyPath: 'id' }) // queue untuk POST/PUT
  }
})

export async function cacheToIndexedDB(key, data) { ... }
export async function getFromIndexedDB(key) { ... }
export async function addToQueue(key, apiFn, data) { ... }
export async function getQueueFromIndexedDB() { ... }
export async function removeFromQueue(id) { ... }
```

**F1d. Integrasi ke Stores**

Setiap store menggunakan `offlineGet` untuk fetch dan `offlineWrite` untuk mutations:

```js
// challengeStore.js (updated)
const { offlineGet, offlineWrite, isOnline } = useOfflineAware()

const fetchChallenges = async () => {
  loading.value = true
  const { data, stale } = await offlineGet('challenges', () =>
    challengeService.getAll()
  )
  challenges.value = data || []
  isStaleData.value = stale
  loading.value = false
}

const unlockChallenge = async (code) => {
  const result = await offlineWrite('unlock', () =>
    challengeService.unlock(code),
    { success: true, points: 0, offline: true }
  )
  if (result.offline) {
    // Optimistic: tampilkan toast "Akan diproses saat online"
    toastStore.info('Challenge akan diverifikasi saat kamu online kembali')
  }
  return result
}
```

**F1e. UI Offline Indicators**
- Banner tipis di top: "Kamu offline — menampilkan data tersimpan" (warna pink/amber)
- Badge "Offline" di header setiap page saat `!isOnline`
- Toast saat write di-queue: "Pesan akan dikirim saat online"
- Toast saat online kembali + queue replayed: "Data tersinkronisasi"
- Stale data indicator: label "Data lama" di Leaderboard/Wall jika cache > 5 menit

**F1f. Yang Bisa Beroperasi Offline**

| Fitur | Offline? | Strategi |
|-------|----------|----------|
| Read challenges | ✅ Full | IndexedDB cache |
| Read leaderboard | ✅ Stale | IndexedDB cache + label "data lama" |
| Read wall | ✅ Full | IndexedDB cache |
| Read QnA | ✅ Stale | IndexedDB cache |
| Unlock challenge | ⚠️ Queue | BackgroundSync + optimistic toast |
| Post wall message | ✅ Queue | BackgroundSync + optimistic UI |
| Upvote QnA | ✅ Queue | BackgroundSync + optimistic count |
| Submit QnA question | ✅ Queue | BackgroundSync + optimistic list |
| Login | ❌ | Butuh server validation |
| Admin dashboard | ❌ | Butuh real-time server access |

**F2. Install Prompt**
- Custom install prompt (bukan browser default)
- "Install PTMB App" banner di Home atau setelah login
- beforeinstallprompt event handling
- Deferred prompt: tampilkan setelah user selesai 1 challenge (moment yang tepat)

**F3. Performance Audit**
- Lighthouse audit: target PWA > 90, Performance > 85
- Bundle analysis: pastikan gzipped JS < 150KB
- Lazy load QR scanner library (dynamic import)
- Image optimization: logo PNG → WebP/AVIF
- Font: preload Inter, subset untuk ID locale
- IndexedDB: gunakan library `idb` (2KB) untuk DX yang lebih baik, atau manual API (0KB)

---

### Fase G: Testing & Deployment (2-3 hari)

**G1. Testing**
- Unit test stores & composables (Vitest)
- Component test untuk komponen UI utama (Vue Test Utils)
- E2E test flow: login → unlock → leaderboard (Playwright, optional)
- Mobile testing: iOS Safari, Android Chrome, responsive check

**G2. Bug Fixes**
- Regression test semua flow
- Edge case: empty data, network timeout, invalid input
- Accessibility audit: screen reader, keyboard navigation, contrast

**G3. Deployment**
- Build production: `npm run build`
- Deploy ke target platform (Netlify/Vercel/Cloudflare Pages)
- Set environment variables di deployment platform
- Test production build: PWA install, offline mode, realtime

---

## 5. Database Schema (Supabase/PostgreSQL)

```sql
-- Users (peserta)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nim VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) DEFAULT 'participant', -- participant | admin
  total_points INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Access codes untuk login peserta
CREATE TABLE access_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  used_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Panitia / Booth (challenge station)
CREATE TABLE panitia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,         -- nama panitia/booth (e.g. "Panitia Ice Breaking")
  description TEXT,                    -- untuk admin only, tidak ditampilkan ke maba
  qr_token VARCHAR(100) UNIQUE NOT NULL, -- token unik per panitia untuk QR verification
  points INT NOT NULL DEFAULT 50,      -- poin yang didapat setelah scan
  status VARCHAR(20) DEFAULT 'closed', -- closed | open (admin controlled)
  location VARCHAR(100),               -- lokasi panitia (penting untuk maba datang)
  icon VARCHAR(50),                    -- icon identifier (Lucide icon name)
  color VARCHAR(7),                    -- accent color hex
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Panitia scans (tracking siapa sudah scan panitia mana)
CREATE TABLE panitia_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) NOT NULL,
  panitia_id UUID REFERENCES panitia(id) NOT NULL,
  scanned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, panitia_id) -- 1 maba hanya bisa scan 1 panitia 1x
);

-- Wall messages
CREATE TABLE wall_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content VARCHAR(120) NOT NULL,
  session VARCHAR(50) NOT NULL,
  color VARCHAR(7),
  is_anonymous BOOLEAN DEFAULT TRUE,
  author_name VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QnA sessions
CREATE TABLE qna_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(100) NOT NULL,
  speaker VARCHAR(100),
  time VARCHAR(50),
  status VARCHAR(20) DEFAULT 'locked', -- open | locked
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QnA questions
CREATE TABLE qna_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES qna_sessions(id) NOT NULL,
  content VARCHAR(200) NOT NULL,
  author_name VARCHAR(100),
  is_anonymous BOOLEAN DEFAULT TRUE,
  votes INT DEFAULT 0,
  is_answered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Wall lock state (admin controlled)
CREATE TABLE app_settings (
  key VARCHAR(50) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Row: { key: 'wall_locked', value: { locked: false } }
```

**Realtime policies (RLS):**
- `wall_messages`: SELECT untuk semua, INSERT untuk authenticated
- `qna_questions`: SELECT untuk authenticated, INSERT untuk authenticated, UPDATE votes
- `challenges`: SELECT untuk authenticated, INSERT/UPDATE/DELETE untuk admin only
- `leaderboard`: computed dari `challenge_completions` + `users.total_points`

---

## 6. API Endpoints (Target)

| Endpoint | Method | Auth | Desc |
|----------|--------|------|------|
| `/auth/login` | POST | - | `{ nim, accessCode }` → `{ token, user }` |
| `/auth/me` | GET | user | Verify session, return user data |
| `/panitia` | GET | user | List panitia + user's scan status (tertutup/terbuka/selesai) |
| `/panitia/scan` | POST | user | `{ qrToken }` → `{ success, panitia, points }` |
| `/panitia/:id` | GET | user | Detail panitia (nama, lokasi, status) |
| `/leaderboard` | GET | user | Rankings list |
| `/wall` | GET | user | Wall messages (paginated) |
| `/wall` | POST | user | `{ content, session, isAnonymous }` |
| `/qna/sessions` | GET | user | List QnA sessions |
| `/qna/:sessionId/questions` | GET | user | Questions in session |
| `/qna/:sessionId/questions` | POST | user | Submit question |
| `/qna/:questionId/vote` | POST | user | Upvote question |
| `/admin/panitia` | GET/POST/PUT/DELETE | admin | CRUD panitia (nama, qr_token, points, status, lokasi) |
| `/admin/panitia/:id/toggle` | PUT | admin | Buka/tutup panitia (open/closed) |
| `/admin/qna/:sessionId/toggle` | PUT | admin | Open/lock QnA session |
| `/admin/qna/:questionId/answered` | PUT | admin | Mark answered |
| `/admin/wall/toggle` | PUT | admin | Lock/unlock wall |

---

## 7. Estimasi Timeline

| Fase | Durasi | Dependency |
|------|--------|------------|
| **A. Foundation & API** | 2-3 hari | Backend schema ready |
| **B. Auth & Guards** | 1-2 hari | Fase A |
| **C. Core Features** | 3-4 hari | Fase A + B |
| **D. Admin Integration** | 2 hari | Fase C |
| **E. UX Polish** | 2-3 hari | Fase C + D |
| **F. PWA Offline-First & Performance** | 3-4 hari | Fase E |
| **G. Testing & Deploy** | 2-3 hari | Fase F |

**Total estimasi**: 15-21 hari kerja aktif (3 minggu untuk 1 orang).

Bisa dipercepat jika backend (Supabase schema + RLS) disiapkan paralel dengan Fase A.

---

## 8. Prioritas & Quick Wins

Jika waktu terbatas, urutkan berdasarkan impact:

1. **Must-have**: Fase A (API) + B (Auth) + C1 (Challenges/Unlock) — inti aplikasi
2. **Should-have**: C2 (Leaderboard) + C3 (Wall) + C4 (QnA) — fitur sosial
3. **Nice-to-have**: D (Admin) + E (Polish) + F (PWA Offline-First) — operasional & polish

---

## 9. Risiko & Mitigasi

| Risiko | Mitigasi |
|--------|----------|
| Backend belum ada | Mulai dengan Supabase (gratis, cepat setup) |
| Realtime kompleks | Fallback ke polling 10s jika WebSocket gagal |
| QR scanner tidak jalan di iOS | Fallback ke manual input selalu tersedia |
| Offline mode terbatas | Offline-first middleware: IndexedDB cache + BackgroundSync queue |
| IndexedDB complexity | Gunakan library `idb` (2KB) atau manual API, wrap di `offlineCache.js` |
| BackgroundSync tidak support iOS | Fallback: client-side replay queue saat `online` event fires |
| Data conflict saat sync | Server-side timestamp comparison, last-write-wins untuk wall/vote |
| Performa mobile | Lazy load, code-split, optimize images |

---

*Rencana ini siap dieksekusi. Langkah selanjutnya: konfirmasi pilihan backend (Supabase vs custom), lalu mulai Fase A.*
