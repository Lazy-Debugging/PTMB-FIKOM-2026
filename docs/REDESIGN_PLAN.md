# Rencana Perombakan Desain PTMB Fikom SCU 2026 PWA

> **Lumina Cyber Redesign** — dari tema dark cyberpunk yang "ramai" menjadi premium, elegan, dan tetap playful untuk mahasiswa baru.

---

## 1. Ringkasan Eksekutif

Tujuan perombakan: meningkatkan **kualitas visual**, ** konsistensi UI**, **aksesibilitas**, dan **pengalaman interaksi** tanpa mengubah fitur utama. Arah desain baru disebut **"Lumina Cyber"**: dark mode elegan dengan aksen neon yang lebih terkontrol, glassmorphism yang lebih halus, tipografi yang lebih jelas, dan animasi mikro yang bermakna.

---

## 2. Hasil Audit Saat Ini

### Yang Sudah Baik
- **Palette neon** (`#FFE600`, `#1E90FF`, `#00FFD1`, `#FF2D78`) sudah fun dan mengikat tema cyber.
- **BottomNav** dengan sliding pill animation sudah kelas atas — pertahankan dan polish.
- **Bumper intro** `RISE OF THE CYBERIAN` sudah cinematic.
- **Glassmorphism** sudah dipakai di banyak tempat, punya fondasi kuat.
- Struktur folder dan Vue 3 Composition API sudah rapi.

### Masalah yang Perlu Diperbaiki
1. **Konsistensi visual rendah**: efek glass, border, shadow, dan gradient di-*inline* di setiap view, sering berbeda-beda.
2. **Hierarki tipografi lemah**: judul page hanya `text-lg`, section heading `text-sm`, sulit membedakan level.
3. **Spasi dan padding tidak seragam**: `px-4`, margin, dan tinggi layout bervariasi antar page.
4. **Tidak ada komponen UI reusable**: `BaseCard`, `BaseButton`, `GlassSurface`, `BaseInput` belum ada — semua dibangun manual.
5. **Duplikasi kode**: PIN input di `AdminLoginView.vue` dan code input di `UnlockView.vue` mirip tapi terpisah.
6. **Animasi terbatas**: hanya `slide-up` global; tidak ada stagger list, page transition, atau micro-interactions saat tap.
7. **Aksesibilitas**: beberapa teks terlalu kecil (`text-[10px]`), kontras border putih tipis di atas gelap bisa lebih kuat, focus states tidak konsisten.
8. **"Visual noise" tinggi**: terlalu banyak glow, gradient, dan blur sekaligus di satu layar; perlu dikurangi untuk kesan elegan.

---

## 3. Visi Desain Baru: "Lumina Cyber"

### Karakter Desain
- **Elegan**: lebih banyak whitespace, shadow halus, warna aksen terkontrol.
- **Premium**: surface bertingkat, border tipis dengan opacity konsisten, gradient hanya di tempat strategis.
- **Playful tetap**: bottom nav sliding, bumper intro, sticky notes, dan warna neon tetap dipertahankan tapi lebih refined.
- **Konsisten**: semua komponen bangun dari design token yang sama.

### Perubahan Besar
1. Satukan semua efek glass ke dalam **komponen `GlassSurface`**.
2. Perkenalkan **sistem tipografi 6 level** yang jelas.
3. Gunakan **design tokens** baru untuk spacing, radius, shadow, dan glow.
4. Ganti class Tailwind yang *arbitrary* menjadi **token utility** yang reusable.
5. Tambahkan **page transition** dan **stagger animation** pada list.
6. Perhalus **BottomNav** (kurangi inner glow berlebihan, perbesar touch target).
7. redesign **Home**, **Challenges**, **Unlock**, **Leaderboard**, **Wall**, **QnA**, dan **AdminDashboard** berdasarkan sistem baru.

---

## 4. Design System Token Baru

### 4.1 Warna
Palette dasar tetap, tapi ditambahkan nuansa surface bertingkat dan warna semantik yang lebih jelas.

```
Brand    : #FFE600 (primary action, accent utama)
Royal    : #1E90FF (informasi, link, secondary accent)
Teal     : #00FFD1 (success, completion)
Pink     : #FF2D78 (admin, error, warning)

Dark     : #0B1020 (background utama, lebih dalam dari #0D1B2A)
Surface  : #111831 (card/elevated surface)
Surface+ : #162544 (input background, hover)
Border   : rgba(255,255,255,0.10) (border halus)
Border+  : rgba(255,255,255,0.18) (border hover/active)

Text     : #FFFFFF (primary)
Text 2   : #B8C6E3 (secondary)
Text 3   : #7A8CB0 (muted/tertiary)
```

### 4.2 Tipografi
Inter + Poppins tetap; tambahkan font weight yang lebih jelas.

| Token | Size | Weight | Line | Penggunaan |
|---|---|---|---|---|
| `display` | 28px | 700 | 1.2 | Page title besar (Leaderboard, Wall) |
| `heading` | 22px | 600 | 1.3 | Page title standar (Home, Challenges) |
| `title` | 17px | 600 | 1.4 | Card title, section header |
| `body` | 14px | 400 | 1.5 | Body text |
| `label` | 12px | 500 | 1.4 | Label, badge, caption |
| `micro` | 11px | 500 | 1.3 | Metadata, counter (minimum, jangan lebih kecil) |

### 4.3 Spacing & Radius
- Base spacing: `4px` grid.
- Page horizontal padding: `20px` (bukan `16px` agar lebih lega).
- Section gap: `24px`.
- Card radius: `20px` (rounded-2xl), lebih besar dari `16px`.
- Button radius: `14px`.
- Pill radius: `999px`.
- Input radius: `12px`.

### 4.4 Elevation (Shadow & Glow)
Hanya 3 level shadow untuk menghindari kekacauan:

```
Level 1 (card): 0 4px 16px rgba(0,0,0,0.18)
Level 2 (modal): 0 12px 40px rgba(0,0,0,0.35)
Level 3 (FAB): 0 6px 24px rgba(0,0,0,0.25)

Glow Brand: 0 0 24px rgba(255,230,0,0.25)
Glow Royal: 0 0 24px rgba(30,144,255,0.25)
Glow Teal:  0 0 24px rgba(0,255,209,0.25)
```

---

## 5. Komponen UI Baru (Atomic)

Buat folder `src/components/ui/` dan `src/components/layout/` yang lebih terstruktur.

### 5.1 `GlassSurface.vue`
Wrapper glassmorphism tunggal untuk semua card, sheet, dan panel.

**Props:**
- `level`: `1 | 2 | 3` (default `1`) — menentukan background opacity dan shadow.
- `accent`: `'none' | 'brand' | 'royal' | 'teal' | 'pink'` — border-top glow halus.
- `hover`: boolean — efek hover ringan.
- `class`: string tambahan.

### 5.2 `BaseButton.vue`
Tombol seragam untuk seluruh app.

**Variants:**
- `primary` — background brand, teks dark, glow brand saat hover.
- `secondary` — outline putih tipis, background surface.
- `ghost` — tanpa background, hanya teks/icon.
- `danger` — pink untuk aksi admin/hapus.

**Props:** `variant`, `size` (`sm`, `md`, `lg`), `disabled`, `loading`, `fullWidth`.

### 5.3 `BaseInput.vue` & `BaseTextarea.vue`
Input seragam dengan label, placeholder, focus ring, dan helper text.

### 5.4 `SectionHeader.vue`
Header section dengan title, subtitle, dan optional action.

### 5.5 `StatCard.vue`
Card statistik 2 kolom (poin & ranking) dengan icon dan label.

### 5.6 `ChallengeCard.vue`
Kartu challenge tunggal, reusable di HomeView dan ChallengesView.

### 5.7 `CodeInput.vue` (refactor)
Input 4 digit yang reusable untuk kode challenge dan PIN admin.

### 5.8 `LeaderboardRow.vue`
Baris leaderboard tunggal dengan podium styling untuk top 3.

### 5.9 `StickyNote.vue`
Sticky note untuk Wall dengan tape, rotasi, dan badge sesi.

---

## 6. Redesain Per Page

### 6.1 AppLayout & BottomNav
- Ganti background blobs dari 4 menjadi 2 blob besar yang lebih soft dan bergerak pelan (CSS animation `float`).
- Kurangi opacity scanline dari `0.03` menjadi `0.02`.
- **BottomNav**:
  - Pertahankan sliding pill.
  - Kurangi inner gradient haze, pertahankan 1 top highlight tipis.
  - Touch target icon: `min-w-[44px] min-h-[44px]`.
  - Pill aktif: gunakan warna `rgba(255,230,0,0.15)` dengan border `rgba(255,230,0,0.25)` agar lebih "premium gold".
  - Tambahkan label teks kecil muncul saat aktif (optional, cek keberesan di 6 tab).

### 6.2 BumperIntro
- Pertahankan timeline animasi.
- Ganti text-shadow RGB yang keras menjadi versi lebih soft.
- Tambahkan subtle particle sparkle di background (CSS only, 8–12 titik).

### 6.3 LoginView
- Perbesar form card: padding `28px`, radius `24px`.
- Gunakan `GlassSurface` level 2.
- Logo dengan glow lebih soft dan terfokus.
- Tambahkan footer link ke admin panel yang lebih visible.
- Input label gunakan `text-label`, fokus ring brand/royal.

### 6.4 HomeView
- Hero banner diubah menjadi **welcome card** compact dengan nama, subtitle, dan avatar inisial.
- Stat cards: gunakan `StatCard` dengan icon circular, angka `display`-size kecil, label `text-label`.
- Progress bar: lebih tebal (`h-3`), gradient brand-to-royal, glow lembut.
- Section header: `Daftar Challenge` pakai `SectionHeader` dengan icon Target.
- Challenge list: gunakan `ChallengeCard` dengan status icon, title, poin badge, dan accent strip di sisi kiri.
- Kurangi jumlah challenge yang tampil di home menjadi 3 item + "Lihat Semua" link.

### 6.5 ChallengesView
- Header: `heading` + progress ringkas di bawahnya.
- Filter chips: pindahkan ke dalam `GlassSurface` level 1 horizontal scroll; tab aktif lebih kontras.
- Challenge cards: gunakan `ChallengeCard` dengan accent strip warna sesuai sesi, icon circular, badge status, dan lokasi.
- Empty state: ilustrasi icon + teks, jangan hanya teks.

### 6.6 UnlockView
- Center layout, gunakan `GlassSurface` level 2 untuk area input.
- Lock icon: ganti emoji menjadi `Lock` / `Unlock` Lucide dengan animasi scale + glow.
- CodeInput: refactor ke `CodeInput.vue` reusable, box lebih besar, focus glow brand, error shake + glow pink.
- Success state: konfeti lebih halus (8–10 particle), checkmark `CircleCheck` dari Lucide, redirect tetap 1.5s.
- QR scanner: overlay fullscreen dengan scan frame, corners, dan pulse animation.

### 6.7 LeaderboardView
- Header: `Trophy` icon + `heading` + subtitle.
- **Podium Top 3**: buat komponen `LeaderboardPodium.vue` dengan 3 card besar, icon medali, avatar, nama, dan poin.
- List di bawah podium: gunakan `LeaderboardRow`, row user diberi highlight surface+ dengan border kiri brand.
- Animasi: list muncul stagger `0.05s`, row user dapat pulse lembut saat pertama kali masuk viewport.

### 6.8 WallView
- Header: `display` + counter `text-label` + icon focus mode.
- Session chips: lebih compact, active chip dengan glow brand.
- Sticky notes grid: gunakan `StickyNote` component; rotasi lebih subtle (-1.5° s/d 1.5°).
- Floating write button: tetap FAB, tapi gunakan `BaseButton` variant FAB dengan shadow level 3.
- Write overlay: sheet `rounded-t-[28px]`, padding lebih lega, session chips lebih jelas.
- Locked state: badge di tengah bawah dengan icon Lock + teks.

### 6.9 QnAView
- Session list: card dengan `GlassSurface`, icon status, waktu, dan jumlah pertanyaan.
- Session detail: header dengan back button, title, subtitle, dan sort chips.
- Question card: avatar, nama/anonim, teks, waktu, dan upvote button.
- Upvote: animasi `+1` saat tap.
- Floating ask button: FAB seragam dengan WallView.
- Ask overlay: seragam dengan write overlay WallView.

### 6.10 AdminDashboard
- Gunakan tabs lebih elegan di dalam `GlassSurface` horizontal bar.
- Stats overview: 4 `StatCard` seragam, icon circular.
- Quick actions: card list dengan icon, title, dan ChevronRight.
- Challenges tab: form tambah dalam `GlassSurface` level 2, list dengan tombol aksi kanan yang lebih besar.
- QnA tab: status toggle dengan switch-style button, list pertanyaan dengan badge "Terjawab".
- Logout: pindahkan ke bawah sebagai menu item, jadi tidak di top bar.

---

## 7. Animasi & Interaksi

### 7.1 Global Animations
Tambahkan ke `tailwind.css`:

```css
@keyframes fadeIn { 0% { opacity:0; } 100% { opacity:1; } }
@keyframes slideUp { 0% { opacity:0; transform:translateY(16px); } 100% { opacity:1; transform:translateY(0); } }
@keyframes pop { 0% { transform:scale(0.95); } 50% { transform:scale(1.02); } 100% { transform:scale(1); } }
@keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-12px); } }
@keyframes shimmer { 0% { background-position:-200% 0; } 100% { background-position:200% 0; } }
```

Class utility:
- `animate-fade-in`
- `animate-slide-up`
- `animate-pop`
- `animate-float`
- `animate-shimmer` (untuk skeleton loading)

### 7.2 Page Transitions
Tambahkan transisi `fade` + `slide-up` antar route di `App.vue`:

```vue
<router-view v-slot="{ Component }">
  <transition name="page" mode="out-in">
    <component :is="Component" />
  </transition>
</router-view>
```

### 7.3 List Stagger
Saat list muncul, tiap item dapat delay `0.03s`–`0.05s`. Implementasi dengan CSS `animation-delay` dinamis atau transition group.

### 7.4 Micro-interactions
- Tap card: `scale-[0.98]` + `active:bg-surface+`.
- Tap button: `active:scale-95`.
- Tap FAB: `active:rotate-12` + scale.
- Input focus: border + ring glow.
- Tab switch: sliding pill (sudah ada).
- Upvote: icon scale + color change + `+1` float.

---

## 8. Aksesibilitas & Mobile Polish

1. **Kontras**: minimal `4.5:1` untuk teks body; `3:1` untuk large text/icon.
2. **Touch target**: semua interactive element minimal `44×44px`.
3. **Focus visible**: ring `2px` dengan offset `2px` untuk keyboard navigation.
4. **Font size**: tidak ada teks di bawah `11px`.
5. **Safe areas**: `env(safe-area-inset-*)` sudah dipakai di bottom nav; tambahkan juga ke top padding jika perlu.
6. **Reduced motion**: `@media (prefers-reduced-motion: reduce)` mematikan animasi non-esensial.
7. **Status bar**: theme-color `#0B1020` agar match dengan background baru.
8. **Pull-to-refresh**: tambahkan visual feedback (spinner brand) saat user pull down di list.

---

## 9. Struktur File yang Diubah

### File Baru
```
src/components/ui/
  ├── GlassSurface.vue
  ├── BaseButton.vue
  ├── BaseInput.vue
  ├── BaseTextarea.vue
  ├── SectionHeader.vue
  ├── StatCard.vue
  ├── CodeInput.vue
  ├── ChallengeCard.vue
  ├── LeaderboardRow.vue
  ├── LeaderboardPodium.vue
  └── StickyNote.vue

src/composables/
  └── useReducedMotion.js
```

### File Diperbarui
```
src/assets/css/tailwind.css
src/utils/constants.js
src/App.vue
src/components/layout/AppLayout.vue
src/components/layout/BottomNav.vue
src/components/intro/BumperIntro.vue
src/views/LoginView.vue
src/views/HomeView.vue
src/views/ChallengesView.vue
src/views/UnlockView.vue
src/views/LeaderboardView.vue
src/views/WallView.vue
src/views/QnAView.vue
src/views/AdminLoginView.vue
src/views/AdminDashboard.vue
index.html
```

---

## 10. Fase Implementasi

| Fase | Durasi | Tugas | Deliverable |
|---|---|---|---|
| **1. Token & Foundation** | 0.5 hari | Update `tailwind.css`, `constants.js`, buat `GlassSurface`, `BaseButton`, `BaseInput`. | Design system dasar berfungsi. |
| **2. Layout & Nav** | 0.5 hari | Update `AppLayout`, polish `BottomNav`, page transitions. | Layout dan navigasi baru. |
| **3. Auth & Intro** | 0.5 hari | Redesign `BumperIntro`, `LoginView`, `AdminLoginView`. | Entry experience baru. |
| **4. Core Pages** | 1 hari | Redesign `HomeView`, `ChallengesView`, `UnlockView` dengan komponen reusable. | 3 page utama baru. |
| **5. Social Pages** | 1 hari | Redesign `LeaderboardView`, `WallView`, `QnAView`. | Leaderboard, Wall, QnA baru. |
| **6. Admin** | 0.5 hari | Redesign `AdminDashboard` dengan tab dan quick actions. | Admin panel baru. |
| **7. Animation & Polish** | 0.5 hari | Stagger, micro-interactions, reduced motion, skeleton loading hint. | App terasa hidup dan halus. |
| **8. Audit Final** | 0.5 hari | Cek konsistensi, aksesibilitas, mobile test, build. | Siap production. |

**Total estimasi**: ~5 hari kerja aktif (jika 1 orang). Dapat diparalelkan menjadi 2–3 hari jika ada 2 orang.

---

## 11. Kriteria Sukses

- [ ] Tidak ada inline style duplikat untuk glassmorphism; semua pakai `GlassSurface`.
- [ ] Semua page menggunakan spacing dan radius konsisten.
- [ ] Touch target semua interactive element ≥ 44px.
- [ ] Tidak ada teks di bawah 11px.
- [ ] Animasi halus, tidak berlebihan, dan mematuhi `prefers-reduced-motion`.
- [ ] Build `npm run build` berhasil tanpa error.
- [ ] Lighthouse accessibility score ≥ 90.

---

## 12. Catatan Penting

- **Jangan ubah struktur data/state** jika tidak perlu; fokus pada visual dan UX.
- **Jangan hapus fitur** yang sudah ada (wall lock, QnA sessions, admin PIN, QR scanner, dll).
- **Tetap gunakan emoji** yang sudah familiar (🔒, ✅, 🔓, 🥇, 🥈, 🥉, 👻) agar tidak kehilangan karakter playful.
- **Rilis bertahap**: fase 1–2 dulu agar desain system stabil, baru lanjut ke page-by-page redesign.

---

*Rencana ini siap dieksekusi. Langkah selanjutnya: persetujuan desain arah, lalu mulai fase 1 (Token & Foundation).*
