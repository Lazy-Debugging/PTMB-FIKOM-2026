# Plan Update Color Palette — PTMB PWA 2026
## Berdasarkan MB PDD (PTMB 26).png

---

## 1. Color Extraction dari Gambar

Dari analisis gambar merchandise/badge PTMB 2026, berikut warna dominan yang teridentifikasi:

| Warna | Hex Code | Peran | Penggunaan |
|-------|----------|-------|------------|
| Deep Navy Blue | `#1B2B4D` | Primary Background | Base dark, navbar bg, card bg |
| Royal Blue | `#2E5B9E` | Secondary / Surface | Card surface, borders, hover states |
| Gold / Amber | `#C9A227` | Primary Accent | Buttons, active nav, highlights, icons |
| Soft Gold / Cream | `#E8D5A3` | Light Accent | Badges, tags, subtle highlights |
| White / Off-white | `#F5F5F0` | Text Primary | Headings, primary text |
| Light Gray-Blue | `#8FA3C7` | Text Secondary | Descriptions, muted text |
| Success Green | `#4CAF50` | Success State | Completed challenges, success feedback |
| Error Red | `#E53935` | Warning / Error | Wrong code, error states |

---

## 2. Pemetaan ke Design Token Saat Ini

### Token yang BERUBAH (major update)

| Token Lama | Hex Lama | Token Baru | Hex Baru | Catatan |
|------------|----------|------------|----------|---------|
| `--color-base-dark` | `#0B0B15` | `--color-base-dark` | `#1B2B4D` | Lebih "blue" dari space navy |
| `--color-base-surface` | `#14142A` | `--color-base-surface` | `#243252` | Lighter, lebih royal blue |
| `--color-base-border` | `#2A2A4A` | `--color-base-border` | `#3D5A8C` | Blue border, tidak ungu lagi |
| `--color-brand` | `#F39C12` | `--color-brand` | `#C9A227` | Gold lebih "elegant", tidak orange |
| `--color-brand-light` | `#F5B041` | `--color-brand-light` | `#D4B84A` | Lighter gold |
| `--color-brand-bg` | `#FEF3E2` | `--color-brand-bg` | `#F5ECD0` | Cream background for badges |
| `--color-text-primary` | `#F0F0F5` | `--color-text-primary` | `#F5F5F0` | Warm white (off-white) |
| `--color-text-secondary` | `#A0A0C0` | `--color-text-secondary` | `#8FA3C7` | Blue-gray, bukan ungu-gray |
| `--color-text-muted` | `#6E6E90` | `--color-text-muted` | `#6B7FA3` | Muted blue-gray |

### Token yang TETAP / minimal change

| Token | Hex | Alasan |
|-------|-----|--------|
| `--color-cyber-teal` | `#1ABC9C` | Teal masih cocok dengan blue palette |
| `--color-cyber-teal-light` | `#48C9B0` | Tetap sebagai secondary accent |
| `--color-cyber-neon` | `#2ECC71` | Tetap untuk success |
| `--color-cyber-cyan` | `#00E5FF` | Tetap untuk glow effects |
| `--color-success` | `#1ABC9C` | Sama dengan cyber-teal |
| `--color-warning` | `#E53935` | Slight adjustment to match badge red |

### Token BARU yang ditambahkan

| Token | Hex | Penggunaan |
|-------|-----|------------|
| `--color-royal-blue` | `#2E5B9E` | Secondary surface, borders |
| `--color-gold-glow` | `rgba(201,162,39,0.3)` | Box shadows, neon pulse |
| `--color-blue-glow` | `rgba(46,91,158,0.3)` | Secondary glow effects |

---

## 3. File yang Perlu Diubah

### A. Core Design Tokens (1 file)
- [ ] `src/assets/css/tailwind.css` — Update semua `@theme` color variables

### B. Layout & Global (2 files)
- [ ] `src/components/layout/AppLayout.vue` — Blob colors, grid overlay opacity
- [ ] `src/components/layout/BottomNav.vue` — Active indicator color, border color

### C. Pages / Views (6 files)
- [ ] `src/views/BumperView.vue` — Background, title glow, logo glow
- [ ] `src/views/LoginView.vue` — Card bg, button color, input focus
- [ ] `src/views/HomeView.vue` — Hero gradient, stat cards, progress bar, challenge cards
- [ ] `src/views/UnlockView.vue` — Lock icon bg, code input glow, confetti colors
- [ ] `src/views/LeaderboardView.vue` — Row bg, rank badges, avatar colors
- [ ] `src/views/WallView.vue` — Note shadows, input focus, send button

### D. Configuration (3 files)
- [ ] `vite.config.js` — PWA manifest theme_color, background_color
- [ ] `index.html` — Meta theme-color
- [ ] `docs/MOODBOARD.md` — Update color palette documentation
- [ ] `docs/FRONTEND_PLAN.md` — Update color tokens section

### E. Utilities (1 file)
- [ ] `src/utils/constants.js` — Update COLORS object

---

## 4. Implementasi Phase

### Phase 1: Core Tokens (30 menit)
1. Update `tailwind.css` @theme variables
2. Update `constants.js`
3. Update `vite.config.js` dan `index.html` manifest colors
4. Rebuild & verify tokens compile

### Phase 2: Layout & Navigation (20 menit)
1. Update `AppLayout.vue` — adjust blob colors ke blue palette
2. Update `BottomNav.vue` — active indicator gold, border blue

### Phase 3: Pages (60 menit)
1. Update `BumperIntro.vue` — title glow gold → navy, dual glow blue+gold
2. Update `LoginView.vue` — card surface blue, button gold
3. Update `HomeView.vue` — hero gradient navy→blue, stat card icons gold
4. Update `UnlockView.vue` — lock glow gold, success glow green (tetap)
5. Update `LeaderboardView.vue` — rank badge colors
6. Update `WallView.vue` — minimal changes (note colors tetap warm)

### Phase 4: Documentation (15 menit)
1. Update `MOODBOARD.md` color palette section
2. Update `FRONTEND_PLAN.md` Tailwind config section

**Total Estimasi: ~2 jam aktif coding + testing**

---

## 5. Preview Perubahan Visual (Expected)

### Before (Space Navy + Orange)
- Background: very dark `#0B0B15` (hampir hitam)
- Accent: bright orange `#F39C12`
- Vibe: Cyberpunk, neon, edgy

### After (Navy Blue + Elegant Gold)
- Background: deep navy `#1B2B4D` (warm blue)
- Accent: elegant gold `#C9A227`
- Vibe: Premium, elegant, official org feel
- Masih dark mode, masih modern, tapi lebih "institutional"

---

## 6. Decision Points (butuh konfirmasi)

1. **Apakah cyber-teal `#1ABC9C` tetap dipertahankan?** — Cocok dengan blue, tapi bisa diganti soft gold untuk konsistensi.
2. **Apakah cyan glow `#00E5FF` tetap dipertahankan?** — Bisa diganti royal blue glow untuk konsistensi palette.
3. **Apakah dark mode tetap?** — Yes, tetap dark mode (badge PTMB juga dark).
4. **Apakah emoji di challenge cards diganti Lucide icons?** — Yes, untuk konsistensi gold/blue palette.
