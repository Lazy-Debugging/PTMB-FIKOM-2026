# Moodboard & Design Direction — PTMB Fikom 2026 PWA

---

## 1. Brand Essence

| Aspek | Arah |
|-------|------|
| **Nama** | PTMB Fikom SCU 2026 |
| **Target Audiens** | Mahasiswa baru usia 17–20 tahun |
| **Tema** | **RISE OF THE CYBERIAN** — Whimsical cyberpunk, digital realm ala Adventure Time |
| **Tone & Mood** | Energik, playful, modern, misterius (dark mode), kompetitif tapi ramah, neon-glow, whimsical |
| **Kesan Utama** | "Masuk ke dunia digital yang penuh warna dan petualangan. Ini awakening generasi baru." |

---

## 2. Color Palette

Berdasarkan design system yang sudah ditentukan:

```
Primary:        #F39C12  (Amber Orange — Warna warm utama Fikom, CTA, highlights)
Primary Light:  #F5B041  (Hover state, glow effects, gradient partner)
Primary BG:     #FEF3E2  (Rare light accent untuk badge/chip)

Secondary:      #1ABC9C  (Teal/Tosca — Warna keseimbangan, success, progress)
Secondary Light:#48C9B0  (Hover teal, secondary glow)
Secondary BG:   #E8F8F5  (Light accent untuk status completed)

Accent Neon:    #2ECC71  (Neon Green — Cyberian "awakening", energy bursts)
Accent Cyan:    #00E5FF  (Neon Cyan — Cyber digital feel, borders, scanlines)

Base Dark:      #0B0B15  (Deep Space Navy — Background utama, lebih gelap untuk kontras neon)
Base Surface:   #14142A  (Card background, elevated surfaces, subtle purple undertone)
Base Border:    #2A2A4A  (Subtle dividers, input borders, grid lines)

Warning:        #E74C3C  (Alert Red — Kode salah, error, cyber-danger)

Text Primary:   #F0F0F5  (Headings, important text)
Text Secondary: #A0A0C0  (Body, descriptions, labels — sedikit keungu)
Text Muted:     #6E6E90  (Captions, timestamps)
```

### Gradient Accents
- **Hero Glow**: `radial-gradient(circle at 50% 0%, rgba(243,156,18,0.18), transparent 70%)` — warm orange depth di atas background gelap.
- **Cyber Edge**: `linear-gradient(135deg, rgba(26,188,156,0.12), rgba(0,229,255,0.06))` — teal-to-cyan sheen pada card aktif.
- **Card Edge**: `linear-gradient(135deg, rgba(245,176,65,0.08), transparent)` — subtle orange sheen pada card.
- **Success Pulse**: `radial-gradient(circle, rgba(46,204,113,0.15), transparent)` — neon green glow saat challenge selesai.
- **Adventure Gradient**: `linear-gradient(180deg, #F39C12 0%, #1ABC9C 100%)` — playful orange-to-teal gradient untuk hero sections.

---

## 3. Typography

| Level | Font Size | Weight | Usage |
|-------|-----------|--------|-------|
| Brand/Hero | 26px | 500 | Logo lockup, greeting besar |
| Section Heading | 18px | 500 | Judul halaman, card titles |
| Body | 14px | 400 | Deskripsi, konten umum |
| Label / Caption | 12px | 400 | Badge, timestamp, helper text |

**Font Family**: Inter atau Poppins (sans-serif modern, clean, highly legible di mobile).
- **Google Fonts**: `Inter:wght@400;500;600` atau `Poppins:wght@400;500;600`

---

## 4. Layout & Spacing

- **Safe Area**: 16px padding horizontal (responsive: 20px di tablet)
- **Card Radius**: 16px (soft, modern)
- **Button Radius**: 12px (pill untuk primary CTA, 12px untuk secondary)
- **Bottom Nav Height**: 64px + safe-area-inset-bottom (iOS notch)
- **Spacing Scale**: 4px, 8px, 12px, 16px, 20px, 24px, 32px

---

## 5. Visual Style Reference

### A. Overall App Vibe
Whimsical cyberpunk dark immersive — gelap tapi playful dan penuh warna:
- Cards: `background: rgba(20, 20, 42, 0.9); backdrop-filter: blur(16px); border: 1px solid rgba(42,42,74,0.8); border-radius: 16px;`
- Bottom nav: `background: rgba(11, 11, 21, 0.95); border-top: 1px solid rgba(26,188,156,0.3); box-shadow: 0 -4px 20px rgba(243,156,18,0.08);`
- Floating elements: shadow `0 8px 32px rgba(0,0,0,0.4)` + subtle neon border glow saat active
- Background: deep space navy dengan subtle **cyber grid** + **faint whimsical stars/particles** (SVG dots, opacity 0.03)
- Active states: border glow `box-shadow: 0 0 12px rgba(26,188,156,0.4)`
- Shapes: more rounded, organic blob shapes behind cards (subtle, opacity 0.05) — inspired by Adventure Time's organic world

### B. Challenge Card Component
```
┌──────────────────────────────┐
│  ┌────┐  Challenge Name      │
│  │ 🔒 │  Deskripsi singkat   │
│  └────┘  [80 pts]            │
│                              │
│  ─────────────────────────   │
│  [   🔓 Unlock Challenge   ] │
└──────────────────────────────┘
```
- Icon status besar di kiri (lock / check-circle / lock-open)
- Chip poin di kanan atas dengan warna teal/success
- Divider halus sebelum tombol aksi

### C. Leaderboard Row
```
┌──────────────────────────────┐
│ 🥇  ┌──┐  Nama Peserta   240│
│     │AB│                   pts│
└──────────────────────────────┘
```
- Rank badge: Gold/Silver/Bronze circle untuk top 3, abu-abu untuk sisanya
- Avatar inisial dengan background gradient acak dari palette purple-teal
- Highlight row "kamu" dengan border kiri 3px warna primary + background sedikit lebih terang

### D. Digital Wall (Sticky Notes)
- Background: Texture tembok bata gelap (subtle, overlay opacity 12%) + cyber grid overlay sangat tipis
- Sticky notes: Border-radius kecil (4px), rotasi acak ±2deg, bayangan lembut dengan subtle neon edge glow
- Warna note palette: warm orange `#F5D76E`, teal `#76D7C4`, neon green `#82E0AA`, cyan `#85C1E9`, soft amber `#F8C471`
- Animasi masuk: `scale(0.8) → scale(1)` + `opacity 0 → 1` + `translateY(8px) → 0`, duration 400ms, easing `cubic-bezier(0.34, 1.56, 0.64, 1)` (springy)
- Notes baru: brief neon border flash saat muncul (0.5s)

### E. Unlock Screen
- 4 input boxes besar, terpisah, rounded square dengan border neon cyan saat focus
- Background input: `rgba(20,20,42,0.8)` dengan subtle inner glow saat aktif
- Auto-focus dan auto-submit saat 4 karakter terisi
- Visual feedback kode salah: shake animation + border flash merah + subtle screen shake (2px)
- Visual feedback kode benar: border flash neon green → checkmark animasi → confetti ringan (SVG particles teal/orange mix) → redirect
- Placeholder text: monospace/digital font feel

---

## 6. Motion & Animation

| Interaksi | Animasi | Easing | Durasi |
|-----------|---------|--------|--------|
| Halaman masuk | Fade + slide up 12px | `ease-out` | 250ms |
| Card tap | Scale 0.97 → 1 | `ease-in-out` | 120ms |
| Sticky note masuk | Scale + fade spring | `cubic-bezier(0.34,1.56,0.64,1)` | 400ms |
| Kode salah | Horizontal shake (±8px) | `ease-in-out` | 300ms |
| Leaderboard update | Row slide-in dari atas | `ease-out` | 200ms |
| Bottom nav tap | Icon scale 1 → 1.2 → 1 + color transition | `ease-out` | 200ms |
| Toast notifikasi | Slide up dari bawah + fade | `ease-out` | 300ms |
| Confetti (unlock) | SVG particles falling (teal + orange mix) | `linear` | 1500ms |
| Bumper Intro | Logo + "RISE OF THE CYBERIAN" fade-in + neon glow pulse + glitch text | `ease-out` | 2500ms |
| Grid Scan | Subtle cyber grid line sweep (CSS animation) | `linear` | 8000ms (loop) |
| Neon Pulse | Border glow pulse on active elements | `ease-in-out` | 2000ms (loop) |

---

## 6.5. Bumper Intro Screen — "RISE OF THE CYBERIAN"

Saat user pertama kali membuka app (setelah splash/PWA load), tampilkan **fullscreen bumper animation** sebelum masuk ke login/home.

### Sequence Animasi (total ~2.5–3 detik)

```
[0.0s]  Layar hitam pekat #0B0B15
[0.2s]  Cyber grid lines fade-in (opacity 0 → 0.3), horizontal scanline sweep dari atas ke bawah
[0.5s]  Logo/icon HMPSSI atau PTMB scale-up dari 0.5 → 1.0 + opacity 0 → 1
[0.8s]  Text "RISE OF THE CYBERIAN" glitch-in letter by letter
        — Efek glitch: slight horizontal offset ±2px + brief cyan/orange color split (0.1s)
[1.2s]  Subtitle "PTMB Fikom SCU 2026" fade-in + slide up 8px
[1.5s]  Neon glow pulse pada text utama (orange glow → fade)
[2.0s]  Grid lines fade-out, semua elemen fade to black
[2.3s]  Transition ke Login/HomeView (fade out bumper → fade in app)
```

### Styling Bumper
- Background: solid `#0B0B15` + cyber grid overlay (opacity 0.2)
- Title font: Bold sans-serif 32px, color `#F39C12` dengan text-shadow glow `0 0 20px rgba(243,156,18,0.5)`
- Glitch effect: CSS-only menggunakan `text-shadow` offset + `clip-path` atau `transform` pseudo-elements
- Scanline: repeating-linear-gradient overlay (opacity 0.05)
- No external video — pure CSS/JS animation untuk keep bundle kecil

### Assets yang Perlu Disiapkan User
- Logo/icon HMPSSI versi PNG/SVG transparan (512px)
- Variasi: user bisa menyediakan file video `.mp4`/`.webm` pendek (~3 detik) sebagai fallback jika bumper CSS dirasa kurang

---

## 7. Iconography

Gunakan **Lucide Icons** (lightweight, SVG, konsisten):
- Home: `lucide:home`
- Unlock: `lucide:lock-open`
- Ranking: `lucide:trophy`
- Wall: `lucide:sticky-note`
- Lock: `lucide:lock`
- Check: `lucide:check-circle`
- Ghost (anonim): `lucide:ghost`
- Send: `lucide:send`
- Scan QR: `lucide:scan-line`

---

## 8. Inspiration References

| Sumber | Yang Diambil |
|--------|--------------|
| Spotify Mobile | Dark mode mastery, card hierarchy, subtle gradients |
| Duolingo | Gamification yang playful, progress ring, rewarding animations |
| Discord Mobile | Dark surface layering, bottom nav clarity, icon weight |
| Strava | Leaderboard clean layout, rank badges, personal highlight |
| Pinterest Idea Pins | Sticky note chaos yang teratur, visual delight |
| Cyberpunk 2077 UI | Neon glow borders, scanline effects, futuristic typography |
| GitHub Mobile Dark | Deep dark surfaces, high contrast code-like elements |
| Instagram Stories | Fullscreen bumper/intro flow, immersive entry experience |
| **Adventure Time** | **Playful whimsical shapes, bold vibrant gradients, quirky organic UI, fantasy-meets-digital aesthetic** |
| Monument Valley | Clean geometric shapes, pastel neon on dark, dreamy atmosphere |
| Genshin Impact UI | Vibrant colors on dark bg, playful card borders, glowing accents |

---

## 9. Responsive Breakpoints

| Breakpoint | Target | Adjustment |
|------------|--------|------------|
| Default | Mobile portrait (320–480px) | Base layout, bottom nav |
| `sm` (640px) | Large phones | Slightly larger cards |
| `md` (768px) | Tablet / landscape | Grid 2 kolom challenge, wall lebih lebar |
| `lg` (1024px) | Desktop / projector mode | Wall fullscreen, sidebar nav, leaderboard expanded |

---

## 10. Accessibility

- **Contrast ratio**: Minimal 4.5:1 untuk body text, 3:1 untuk large text/UI elements
- **Touch target**: Minimal 44×44px untuk semua interactive elements
- **Focus states**: Outline 2px `#7F77DD` untuk keyboard navigation
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` — matikan animasi non-essential
- **Color tidak satu-satunya indikator**: Icon + text untuk status (jangan hanya warna hijau/merah)

---

*Dokumen ini menjadi acuan visual untuk semua komponen yang akan diimplementasikan di Vue 3 + Tailwind CSS.*
