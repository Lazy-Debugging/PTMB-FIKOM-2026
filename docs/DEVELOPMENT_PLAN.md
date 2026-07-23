# PTMB PWA 2026 — Development Plan

## Current Status (Checkpoint)

- [x] Cheerful neon color palette (gold #FFE600, blue #1E90FF, teal #00FFD1, pink #FF2D78)
- [x] Logo PTMB (transparent) di BumperIntro, LoginView, HomeView
- [x] Liquid glass navbar + hazy dreamy blobs
- [x] Digital Wall fullscreen focus mode + session tabs
- [x] Dedicated Challenges page (Quest) dengan filter & progress
- [x] Focus mode Digital Wall (hide UI, show only notes)
- [x] Build berhasil, PWA configured

---

## Phase 1 — Core Experience (Week 1)

### 1.1 HomeView Refinement
- [ ] Link challenge cards ke `/challenges` detail page
- [ ] Add "Lihat Semua" button di Daftar Challenge
- [ ] Notifikasi badge untuk challenge baru/milestone
- [ ] Live points update animation

### 1.2 Challenges Detail Page
- [ ] Individual challenge detail view (`/challenges/:id`)
- [ ] Challenge steps/sub-tasks checklist
- [ ] QR code scanner integration untuk unlock challenge
- [ ] Photo upload proof of completion
- [ ] Progress bar per challenge

### 1.3 Digital Wall Enhancement
- [ ] Real-time updates (WebSocket / polling)
- [ ] Like/react on messages
- [ ] Message pinning untuk admin
- [ ] Auto-refresh saat focus mode

---

## Phase 2 — Gamification & Social (Week 2)

### 2.1 Leaderboard
- [ ] Better visual ranking (podium top 3)
- [ ] Live rank indicator untuk current user
- [ ] Weekly/monthly filter
- [ ] Achievement badges (First Blood, Speedster, dll)

### 2.2 Profile Page
- [ ] User profile (`/profile`)
- [ ] Edit nama, avatar
- [ ] History challenges completed
- [ ] Badges collection showcase
- [ ] Share card (export image)

### 2.3 Unlock Challenge Flow
- [ ] QR scanner with camera (vue-qrcode-reader)
- [ ] Geolocation check (must be on location)
- [ ] Animated unlock sequence
- [ ] Confetti + sound effect

---

## Phase 3 — Event Day Features (Week 3)

### 3.1 Schedule/Timeline
- [ ] `/schedule` page dengan timeline hari H
- [ ] Session countdown timer
- [ ] Push notification reminder
- [ ] Live status (sedang berlangsung, selesai, next)

### 3.2 Photo Gallery
- [ ] `/gallery` page
- [ ] Upload photo per session
- [ ] Masonry grid
- [ ] Moderation untuk inappropriate content

### 3.3 Announcements
- [ ] `/announcements` page
- [ ] Admin-only broadcast
- [ ] Urgent pinned notice (overlay popup)
- [ ] Push notification support

---

## Phase 4 — Polish & Production (Week 4)

### 4.1 Performance
- [ ] Lazy loading images
- [ ] Virtual scroll untuk wall messages
- [ ] Service worker caching strategy
- [ ] Reduce bundle size

### 4.2 Accessibility
- [ ] ARIA labels
- [ ] Keyboard navigation
- [ ] Reduced motion support
- [ ] Screen reader compatibility

### 4.3 Backend Integration
- [ ] Supabase/Firebase setup
- [ ] Authentication (real)
- [ ] Real-time database
- [ ] Admin dashboard

### 4.4 PWA Final
- [ ] Splash screen
- [ ] App icon (maskable)
- [ ] Install prompt
- [ ] Offline page

---

## Design System Notes

### Color Tokens (Active)
```
Brand:        #FFE600 (Neon Yellow)
Brand Light:  #FFF04D
Royal:        #1E90FF (Electric Blue)
Royal Light:  #5CADFF
Teal:         #00FFD1 (Neon Cyan)
Pink:         #FF2D78 (Hot Pink)
Success:      #00FFD1
Warning:      #FF4757
Dark:         #0D1B2A
Surface:      #162544
Border:       #1E3359
Text Primary: #FFFFFF
Text Sec:     #C8DBFF
Text Muted:   #8BA4D0
```

### UI Patterns
- **Liquid Glass**: `backdrop-filter: blur(32px) saturate(200%)`, white/25 border
- **Hazy Glow**: radial-gradient blur behind elements
- **Card**: rounded-card (16px), subtle border, hover lift
- **Button**: rounded-button (12px), active:scale-97
- **Badge**: solid color, bold uppercase, shadow glow

---

## Next Immediate Priority

1. **Challenge Detail Page** — klik challenge card → detail dengan steps
2. **QR Scanner** — unlock challenge dengan scan QR dari panitia
3. **Profile Page** — basic profile + history
4. **Leaderboard Polish** — podium top 3, achievement badges

**Diskusikan: Mau mulai dari mana?**
