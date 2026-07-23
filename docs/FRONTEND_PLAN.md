# Frontend Design & Architecture Plan — PTMB Fikom 2026 PWA

---

## 1. Tech Stack Final

| Layer | Technology | Alasan |
|-------|------------|--------|
| Framework | Vue 3 (Composition API) | Reaktif, ringan, komponen-based |
| Build Tool | Vite 5 | Dev server cepat, HMR, bundle optimal |
| Styling | Tailwind CSS 3.4 | Utility-first, dark mode native, design system mudah diatur |
| State | Pinia 2 | Official Vue store, TypeScript-friendly, devtools support |
| Routing | Vue Router 4 | SPA navigation, lazy loading per page |
| Icons | `lucide-vue-next` | SVG icon, tree-shakeable |
| PWA | `vite-plugin-pwa` | Service worker auto, manifest, offline fallback |
| HTTP | `axios` atau native `fetch` | API calls ke backend Hono.js / Supabase |
| Animations | CSS transitions + `@vueuse/motion` | Ringan, tidak perlu library animasi berat |
| QR Scanner | `html5-qrcode` | Scan QR di browser, fallback ke input manual |
| Bumper Intro | CSS animations + Vue transitions | Fullscreen entry animation tanpa video heavy |

---

## 2. Project Folder Structure

```
ptmb-pwa/
├── public/
│   ├── manifest.json           # PWA manifest
│   └── icons/                  # icon-192x192.png, icon-512x512.png, maskable-icon.png
├── src/
│   ├── assets/
│   │   ├── css/
│   │   │   └── tailwind.css    # @tailwind directives + custom base styles
│   │   └── images/
│   │       ├── brick-wall.svg  # Background texture digital wall
│   │       ├── cyber-grid.svg  # Overlay grid pattern untuk background
│   │       ├── scanline.svg    # Optional scanline overlay
│   │       └── logo-hmpssi.png # Logo untuk bumper intro (user supply)
│   ├── components/
│   │   ├── ui/                 # Atomic reusable components
│   │   │   ├── BaseCard.vue
│   │   │   ├── BaseButton.vue
│   │   │   ├── BaseInput.vue
│   │   │   ├── AvatarInitial.vue
│   │   │   ├── RankBadge.vue
│   │   │   ├── ToastNotification.vue
│   │   │   └── ConfettiEffect.vue
│   │   ├── layout/
│   │   │   ├── AppLayout.vue      # Wrapper: background + bottom nav slot
│   │   │   ├── BottomNav.vue      # Bottom navigation 4 item
│   │   │   └── TopBar.vue         # Optional top bar (greeting, logo)
│   │   ├── challenge/
│   │   │   ├── ChallengeCard.vue
│   │   │   ├── ChallengeList.vue
│   │   │   ├── CodeInput.vue        # 4 kotak kode
│   │   │   └── QRScanner.vue        # Wrapper html5-qrcode
│   │   ├── leaderboard/
│   │   │   ├── LeaderboardRow.vue
│   │   │   ├── LeaderboardList.vue
│   │   │   └── LeaderboardPodium.vue  # Top 3 highlight (optional)
│   │   └── wall/
│   │       ├── StickyNote.vue
│   │       ├── StickyNoteGrid.vue
│   │       └── WallInput.vue        # Input pesan baru
│   │   ├── intro/
│   │       └── BumperIntro.vue      # Fullscreen bumper "RISE OF THE CYBERIAN"
│   ├── composables/
│   │   ├── useAuth.js          # Login state, user data
│   │   ├── useChallenges.js    # Fetch challenges, submit unlock
│   │   ├── useLeaderboard.js   # Realtime leaderboard subscription
│   │   ├── useWall.js          # Fetch & submit wall messages (realtime)
│   │   ├── useConfetti.js      # Trigger confetti animation
│   │   └── useBumper.js        # State intro sudah pernah dilihat atau belum
│   ├── stores/
│   │   ├── authStore.js        # Pinia: user, token, login/logout
│   │   ├── challengeStore.js   # Pinia: daftar challenge, progress user
│   │   ├── leaderboardStore.js # Pinia: ranking data
│   │   └── wallStore.js        # Pinia: messages array
│   ├── views/
│   │   ├── BumperView.vue      # Entry screen: bumper intro sebelum masuk app
│   │   ├── HomeView.vue        # Dashboard / Greeting + stats + challenge list
│   │   ├── UnlockView.vue      # Input kode + QR scanner
│   │   ├── LeaderboardView.vue # Ranking real-time
│   │   └── WallView.vue        # Digital wall + input
│   ├── router/
│   │   └── index.js            # Vue Router setup, 4 routes + lazy loading
│   ├── services/
│   │   ├── api.js              # Axios instance dengan baseURL ke Hono/Supabase
│   │   ├── challengeService.js # Endpoint challenge
│   │   ├── leaderboardService.js
│   │   └── wallService.js
│   ├── utils/
│   │   ├── constants.js        # Warna palette, config app
│   │   ├── helpers.js          # Format poin, generate avatar color, dll
│   │   └── validators.js       # Validasi kode, pesan wall
│   ├── App.vue                 # Root: layout + router-view + toast layer
│   └── main.js                 # Entry: createApp, router, pinia, pwa register
├── index.html                  # Entry HTML, font preload
├── tailwind.config.js          # Theme extension: colors, spacing, font
├── vite.config.js              # Vite + PWA plugin config
├── postcss.config.js
└── package.json
```

---

## 3. Tailwind Config (Design Token)

```js
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#F39C12',
          light: '#F5B041',
          bg: '#FEF3E2',
        },
        cyber: {
          teal: '#1ABC9C',
          'teal-light': '#48C9B0',
          'teal-bg': '#E8F8F5',
          neon: '#2ECC71',
          cyan: '#00E5FF',
        },
        base: {
          dark: '#0B0B15',
          surface: '#14142A',
          border: '#2A2A4A',
        },
        success: {
          DEFAULT: '#1ABC9C',
          bg: '#E8F8F5',
        },
        warning: '#E74C3C',
        text: {
          primary: '#F0F0F5',
          secondary: '#A0A0C0',
          muted: '#6E6E90',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'sans-serif'],
      },
      borderRadius: {
        'card': '16px',
        'button': '12px',
      },
      animation: {
        'shake': 'shake 0.3s ease-in-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'spring-in': 'springIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'neon-pulse': 'neonPulse 2s ease-in-out infinite',
        'glitch': 'glitch 0.3s ease-in-out',
        'grid-scan': 'gridScan 8s linear infinite',
        'fade-out': 'fadeOut 0.5s ease-out forwards',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-8px)' },
          '75%': { transform: 'translateX(8px)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        springIn: {
          '0%': { opacity: '0', transform: 'scale(0.8) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        neonPulse: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(243,156,18,0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(243,156,18,0.6)' },
        },
        glitch: {
          '0%, 100%': { transform: 'translateX(0)', textShadow: 'none' },
          '20%': { transform: 'translateX(-2px)', textShadow: '2px 0 #00E5FF, -2px 0 #E74C3C' },
          '40%': { transform: 'translateX(2px)', textShadow: '-2px 0 #00E5FF, 2px 0 #E74C3C' },
          '60%': { transform: 'translateX(-1px)', textShadow: '1px 0 #00E5FF, -1px 0 #E74C3C' },
        },
        gridScan: {
          '0%': { backgroundPosition: '0% 0%' },
          '100%': { backgroundPosition: '0% 100%' },
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0', visibility: 'hidden' },
        },
      },
    },
  },
  plugins: [],
}
```

---

## 4. Page-by-Page Design Specification

### Page 1: Home (Dashboard)

**Purpose**: Ringkasan progress peserta di satu layar.

```
┌──────────────────────────────┐
│  Halo, Andi! 👋              │  ← Greeting, text-primary 18px medium
│  Semangat PTMB-nya!          │  ← Subtext, text-secondary 14px
│                              │
│  ┌────────────┐ ┌──────────┐ │  ← Stats row, 2 kolom
│  │   ⭐ 240   │ │  🏆 #5   │ │  ← BaseCard, icon + number besar
│  │    Poin    │ │  Ranking │ │  ← Label 12px muted
│  └────────────┘ └──────────┘ │
│                              │
│  Progress Kamu               │  ← Section heading 18px
│  ████████░░ 4/7              │  ← Progress bar (teal), text secondary
│                              │
│  Daftar Challenge            │  ← Section heading 18px
│  ┌────────────────────────┐  │
│  │ [🔒] Ice Breaking      │  │  ← ChallengeCard, status locked
│  │    80 pts              │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ [✅] Campus Tour       │  │  ← ChallengeCard, status done (teal)
│  │    120 pts             │  │
│  └────────────────────────┘  │
│                              │
│  [🔓 Buka Challenge Baru]   │  ← Primary CTA, fixed atau scroll-to
│                              │
│  ═══════════════════════════ │  ← Bottom nav separator
│  🏠  🔓  🏆  📝              │  ← BottomNav, active: brand color
└──────────────────────────────┘
```

**Interactions**:
- Pull-to-refresh: reload challenge list & stats
- Tap challenge card: expand detail (bottom sheet) atau navigasi ke Unlock
- Scroll: header compress, greeting jadi compact

---

### Page 2: Unlock Challenge

**Purpose**: Input kode 4 karakter atau scan QR.

```
┌──────────────────────────────┐
│  ←  Buka Challenge           │  ← Top bar (jika di-push dari home)
│                              │
│        ┌────────┐            │
│        │  🔓🔓  │            │  ← Large lock icon, animasi saat unlock
│        └────────┘            │
│  Masukkan Kode Challenge     │  ← Heading 18px
│  Dapatkan dari panitia ya!   │  ← Subtext 14px secondary
│                              │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐        │  ← CodeInput: 4 kotak terpisah
│  │ A│ │ B│ │ 1│ │ 2│        │     Width 56px each, height 64px
│  └──┘ └──┘ └──┘ └──┘        │     Border brand saat focus, auto-advance
│                              │
│  [   🔓 Buka Challenge   ]   │  ← BaseButton primary, disabled sampai 4 char
│                              │
│  ───────  atau  ───────      │  ← Divider with text
│                              │
│  [  📷 Scan QR Code      ]   │  ← BaseButton secondary/outline
│                              │
│  (QR Scanner overlay)        │  ← Fullscreen overlay saat scan aktif
│                              │
│  ═══════════════════════════ │
│  🏠  🔓  🏆  📝              │
└──────────────────────────────┘
```

**Interactions**:
- Input auto-focus kotak 1 → setelah 1 char, focus kotak 2 → ... → auto-submit kotak 4
- Backspace: hapus & kembali ke kotak sebelumnya
- Kode salah: shake animation pada CodeInput + toast error merah
- Kode benar: icon lock → checkmark + confetti ringan + toast sukses + auto-redirect ke Home
- QR scan sukses: langsung submit, bypass input manual

---

### Page 3: Leaderboard

**Purpose**: Ranking kompetitif real-time.

```
┌──────────────────────────────┐
│  🏆  Leaderboard             │  ← Heading + trophy icon
│  Siapa yang paling jago?     │  ← Subtext playful
│                              │
│  ┌────────────────────────┐  │
│  │ 🥇  ┌──┐  Rina     420│  │  ← 1st place, row height 64px
│  │     │RI│              │  │     Avatar: gradient gold bg
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ 🥈  ┌──┐  Budi     380│  │  ← 2nd place
│  │     │BU│              │  │     Avatar: gradient silver bg
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ 🥉  ┌──┐  Citra    350│  │  ← 3rd place
│  │     │CI│              │  │     Avatar: gradient bronze bg
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ 4   ┌──┐  Dodi     310│  │  ← Normal row, rank abu-abu
│  │     │DO│              │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ 5   ┌──┐  ⭐ Andi   240│  │  ← "You" — border kiri 3px brand
│  │     │AN│              │  │     Background: base-surface terang sedikit
│  └────────────────────────┘  │
│  ...                         │
│                              │
│  ═══════════════════════════ │
│  🏠  🔓  🏆  📝              │
└──────────────────────────────┘
```

**Interactions**:
- Realtime update: row baru muncul dengan animasi slide-in
- Tap row: highlight sesaat (no action needed, hanya visual feedback)
- Scroll: lazy load jika peserta >50 (untuk event ini mungkin tidak perlu)
- Auto-scroll ke posisi "kamu": saat masuk halaman, scroll ke row user

---

### Page 4: Digital Wall

**Purpose**: Anonim expression space dengan aesthetic sticky notes.

```
┌──────────────────────────────┐
│  📝  Digital Wall            │  ← Heading
│  128 pesan sudah ditulis     │  ← Counter, text-secondary
│                              │
│  ┌────────────────────────┐  │
│  │   [sticky notes grid]  │  │  ← Scrollable area, masonry-like
│  │ 🟨 Halo semua!         │  │     Background: brick-wall.svg opacity 15%
│  │    #kesan              │  │
│  │   🟪 Semangat PTMB!   │  │
│  │    #pesan              │  │
│  │     🟩 Fikom keren    │  │
│  │      #kesan            │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ 📝 Tulis pesan...      │  │  ← Input fixed di bottom
│  │ [Kirim]                │  │     Max 80 karakter, counter
│  └────────────────────────┘  │
│                              │
│  ═══════════════════════════ │
│  🏠  🔓  🏆  📝              │
└──────────────────────────────┘
```

**Interactions**:
- Input: auto-expand textarea, counter karakter ("45/80")
- Kirim: button disabled saat kosong atau >80 char
- Sukses: note baru munc langsung di grid dengan animasi spring-in
- Long-press note: highlight (untuk mode proyektor, tidak ada info identitas)
- Mode Proyektor: toggle di header, notes lebih besar, animasi loop random highlight

---

## 5. Component API Spec (Key Components)

### `CodeInput.vue`
```vue
<!-- Props -->
modelValue: string       // 4-char code
error: boolean           // trigger shake animation

<!-- Emits -->
update:modelValue        // v-model sync
complete(code: string)  // fired when 4th char entered

<!-- Behavior -->
- 4 <input maxlength="1"> elements
- Only alphanumeric (regex /[A-Za-z0-9]/)
- Auto-focus next on input
- Backspace moves to previous & clears
- Paste: distribute chars across 4 boxes
```

### `ChallengeCard.vue`
```vue
<!-- Props -->
title: string
description: string
points: number
status: 'locked' | 'active' | 'completed'

<!-- Styling -->
- locked: icon lock, text muted, border dashed
- active: icon lock-open, text primary, border solid, CTA visible
- completed: icon check-circle (teal), opacity 0.9, strikethrough title
```

### `StickyNote.vue`
```vue
<!-- Props -->
content: string
tag: 'kesan' | 'pesan'
colorIndex: number (0-4)  // maps to color palette
deg: number (-2 to +2)    // rotation

<!-- Styling -->
- Random rotation applied via inline style transform
- Color from curated palette
- Tag badge kecil di bawah
- "Anonim 👻" label 10px muted
```

---

## 6. State Management Flow (Pinia)

```
┌──────────────┐     ┌─────────────────┐     ┌─────────────┐
│   Auth Store │────▶│  User login NIM │────▶│  JWT token  │
└──────────────┘     └─────────────────┘     └─────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│                     API Service Layer                    │
│  (axios instance dengan Authorization header + baseURL) │
└─────────────────────────────────────────────────────────┘
         │
    ┌────┴────┬────────────┬─────────────┐
    ▼         ▼            ▼             ▼
┌────────┐ ┌─────────┐ ┌──────────┐ ┌──────────┐
│Challenge│ │Leaderboard│ │  Wall    │ │  User    │
│ Store  │ │  Store   │ │  Store   │ │  Profile │
└────────┘ └─────────┘ └──────────┘ └──────────┘
```

**Realtime (Supabase/Hono SSE)**:
- `leaderboardStore` → subscribe `INSERT/UPDATE` on `challenge_completions` → re-sort rankings
- `wallStore` → subscribe `INSERT` on `wall_messages` → push new `StickyNote` to array

---

## 7. PWA Configuration

```js
// vite.config.js — vite-plugin-pwa
VitePWA({
  registerType: 'autoUpdate',
  manifest: {
    name: 'PTMB Fikom SCU 2026',
    short_name: 'PTMB 2026',
    description: 'Pembekalan Terpadu Mahasiswa Baru Fikom SCU',
    theme_color: '#0B0B15',
    background_color: '#0B0B15',
    display: 'standalone',
    orientation: 'portrait',
    icons: [
      { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: '/maskable-icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/your-api\.com\/api/,
        handler: 'NetworkFirst',
        options: { cacheName: 'api-cache' }
      }
    ],
    // Fallback saat offline
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/api/]
  }
})
```

---

## 8. API Integration (Hono.js Backend)

Base endpoint: `https://api-ptmb.fikom-scu.my.id` (contoh)

| Endpoint | Method | Desc |
|----------|--------|------|
| `/auth/login` | POST | `{ nim, accessCode }` → `{ token, user }` |
| `/challenges` | GET | List semua challenge + status user |
| `/challenges/unlock` | POST | `{ code }` → `{ success, challenge, points }` |
| `/leaderboard` | GET | Current rankings (polling fallback) |
| `/wall` | GET | List messages (paginated) |
| `/wall` | POST | `{ content, tag }` → `{ id, colorIndex }` |

**Realtime alternative** (Supabase Realtime):
- Supabase client JS langsung subscribe channel `leaderboard` & `wall`
- Fallback ke HTTP polling setiap 10 detik jika WebSocket gagal

---

## 9. Performance Budget

| Metric | Target |
|--------|--------|
| First Contentful Paint (FCP) | < 1.5s |
| Largest Contentful Paint (LCP) | < 2.5s |
| Time to Interactive (TTI) | < 3.5s |
| Total JS Bundle (gzipped) | < 150 KB |
| CSS Bundle (gzipped) | < 20 KB |
| Lighthouse PWA Score | > 90 |

**Strategi**:
- Code-split per view (`() => import('@/views/HomeView.vue')`)
- Lazy load QR scanner library hanya di UnlockView
- Preload critical assets (font, hero icon)
- Gunakan SVG bukan image bitmap untuk icons & illustrations
- Service worker cache static assets untuk offline

---

## 10. Implementation Phases

| Fase | Durasi | Deliverable |
|------|--------|-------------|
| **1. Scaffold** | 1 hari | Vite + Vue + Tailwind + Pinia + Router setup, folder structure, manifest |
| **2. Design Token** | 0.5 hari | Tailwind config (Cyberian colors), BaseCard, BaseButton, BottomNav, AppLayout, cyber grid bg |
| **2.5. Bumper Intro** | 0.5 hari | BumperView + BumperIntro component, CSS glitch animation, logo placement, transition ke app |
| **3. Auth & Home** | 1 hari | Login page, HomeView, ChallengeCard, Stats component |
| **4. Unlock** | 1 hari | CodeInput (neon style), QRScanner, unlock flow, toast notifications |
| **5. Leaderboard** | 1 hari | LeaderboardRow, real-time subscription, podium highlight |
| **6. Digital Wall** | 1 hari | StickyNote (neon palette), masonry grid, input form, wall subscription |
| **7. PWA Polish** | 1 hari | Service worker, offline fallback, install prompt, animations fine-tune |
| **8. Testing** | 1 hari | Mobile testing, performance audit, bug fixes |

**Total estimasi**: ~7.5 hari kerja aktif (dapat diparalelkan jika tim >1 orang)

---

## 11. Tema "RISE OF THE CYBERIAN" Implementation Notes

### Bumper Intro Routing
- Router guard: cek localStorage `ptmb_has_seen_bumper`
- Jika belum: redirect ke `/bumper` → setelah animasi selesai, set flag + redirect ke `/login` atau `/home`
- Jika sudah: langsung ke `/login` atau `/home`
- Bumper tidak muncul lagi sampai user clear app data

### Cyber Visual Effects (CSS-Only)
- **Cyber Grid Background**: `repeating-linear-gradient` pada `::before` body/wrapper — opacity sangat rendah (0.03–0.05)
- **Scanline Overlay**: `repeating-linear-gradient` horizontal stripes, opacity 0.02–0.04
- **Neon Border Glow**: `box-shadow` dengan warna brand/teal saat element active/focus
- **Glitch Text**: Pure CSS menggunakan `text-shadow` offset + `@keyframes` — tidak perlu library

### Asset Checklist (User Supply)
- [ ] **Logo PTMB Fikom SCU** transparan PNG/SVG (untuk bumper & app icon)
- [ ] Bumper video (optional, fallback jika CSS animation dirasa kurang) — `.mp4` atau `.webm` max 3 detik
- [ ] App icon set: 192×192, 512×512, maskable
- [ ] Brick wall texture (atau gunakan generated SVG pattern)

### Aesthetic Notes: Adventure Time × Cyberpunk
"RISE OF THE CYBERIAN" terinspirasi visual **Adventure Time** — dunia digital yang terasa whimsical, playful, dan penuh warna meski di atas background gelap. Bedanya dengan cyberpunk gritty klasik:
- **Shapes**: Rounded, organic, blob-like — bukan rigid geometric
- **Colors**: Gradient bold orange-to-teal yang fun — bukan monotone dark
- **Mood**: Petualangan yang excited dan inviting — bukan dystopian depressing
- **Icons/Illustrations**: Bisa gunakan SVG illustrations playful (stars, floating shapes) di background
- Implementation: tambahkan `organic-blobs.svg` atau CSS `border-radius: 40% 60% 70% 30% / 40% 50% 60% 50%` untuk background shapes

*Plan ini siap dieksekusi. Langkah selanjutnya: scaffold project Vite + Vue 3 sesuai folder structure di atas.*
