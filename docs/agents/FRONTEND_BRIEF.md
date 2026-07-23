# Frontend Brief — Kimi

> Role: semua pekerjaan front-end. Acuan: `docs/EVENT_READINESS_PLAN.md` §A, §C (sisi UI), §D, §E, §G4, §G8 + `docs/agents/API_CONTRACT.md` (WAJIB PATUH).

## Wilayah Kerja

- BOLEH: `src/**`, `vite.config.js`, `public/**`, `index.html`, `.env.example`.
- DILARANG: `supabase/**`, mengubah `API_CONTRACT.md` sepihak, mengubah shape response di service tanpa kontrak.

## Konteks Teknis

- Vue 3 `<script setup>` + Vite + Tailwind (token custom: `brand`, `base-dark`, `text-primary`, dst — lihat komponen yang ada), lucide-vue-next, vite-plugin-pwa.
- Service layer `src/services/*.js` pola `IS_MOCK ? mock : apiRequest(path)` — PERTAHANKAN pola ini. Mock harus mengikuti shape kontrak persis, supaya saat `VITE_API_URL` diisi semuanya langsung jalan.
- Desain: dark, glassmorphism ringan, mobile-first 390px. JANGAN tambah `backdrop-blur` baru berlebihan (maks 2–3 layer/viewport, plan §A1.2).
- `WallShowcase.vue` baru saja di-refactor (tur per-kelompok, speed control, skip, swipe) — jangan diubah kecuali bug.

## Urutan Tugas

### Sprint 1 — Admin & Wall mode (semua terhadap mock dulu)
1. Update service layer agar mock = kontrak: `wallService` (`getSettings`/`mode` 3-state menggantikan `lock-status`), `panitiaService` (hapus `qrToken` dari `getAll` mock, tambah `unlockManual`), tambah `userService` (list/create/import/reset/delete/stats) + `settingsService` + `groupService` (list/create/rename/delete/members).
2. Tab **"Kelompok"** di `AdminDashboard` (§C1): CRUD kelompok — list dengan member count, form tambah kelompok, rename, hapus (konfirmasi unlink). Lihat `GET /admin/groups`, `POST/PATCH/DELETE /admin/groups`.
3. Tab **"Peserta"** di `AdminDashboard` (§C1): tabel + cari, form tambah 1 peserta dengan **dropdown pilih kelompok** (fetch `GET /admin/groups`), **import CSV** (parse client-side → preview + validasi duplikat/kosong → kirim rows dengan `groupId`), tombol export CSV `nim,nama,kelompok,kode`.
4. Wall 3 mode (§C6): halaman user — `hidden` → layar "Coming Soon", `open` → normal, `locked` → read-only + showcase tetap bisa. Admin: segmented control 3 mode.
5. Stats Overview ambil dari `GET /admin/stats` (ganti hardcode `142`).
6. **Leaderboard grup** (§B2): halaman leaderboard — toggle tab "Individual" / "Kelompok". Tab Kelompok: list `GET /leaderboard/groups` dengan poin akumulasi + memberCount, klik kelompok → expand detail `GET /leaderboard/groups/:id` menampilkan anggota + poin individual. Tab Individual: tambah kolom `groupName` dari `GET /leaderboard`.
7. **`eventDay` UI adaptation** (§G4): fetch `GET /settings` saat app load; saat `eventDay = 1` → sembunyikan nav Wall (atau tampilkan Coming Soon), saat `eventDay = 2` → tampilkan Wall normal. Simpan di store global (Pinia/composable).
8. **Maintenance mode UI** (§E): saat `maintenance = true` dari `GET /settings`, tampilkan layar maintenance full-screen (logo + copy "Aplikasi sedang dalam pemeliharaan, mohon tunggu..."). Cek flag saat app load + saat fetch gagal 503.

### Sprint 2 — Gameplay UI
9. Layar QR admin (§C3): fullscreen, QR besar (lib `qrcode` render payload dari `GET /admin/panitia/:id/qr`), countdown ring 60 dtk, auto-refetch, kode manual kecil di bawah, tombol regenerate.
10. `/unlock` (§C3): tab "Input Kode Manual" (pilih challenge + 6 char input) di samping kamera; handle error 400/409/410/423 dengan pesan jelas + rate-limit feedback.
11. **CRUD challenge UI** (§C4): form **edit** challenge (sekarang hanya add/delete) — pre-fill field dari `GET /admin/panitia`, submit via `PATCH /admin/panitia/:id`. **Validasi poin client-side** (§C5): min 5, max 500, kelipatan 5 — tampilkan error sebelum submit.
12. Moderasi UI (§C8): tab Wall admin — list pesan + toggle hide + delete; QnA admin — sama per sesi (pakai `GET /admin/qna/:sessionId/questions` yang include `isHidden`). Optimistic update + undo toast.
13. QnA admin (§C2/C7): buat sesi baru (`POST /admin/qna/sessions`), hapus sesi (`DELETE /admin/qna/sessions/:id`), sort upvote, filter answered/unanswered, tombol export.

### Sprint 3 — Integrasi & polish
14. D1: isi `VITE_API_URL` dari BE → smoke test semua alur nyata; polling 10–15 dtk (leaderboard/wall/qna) dengan pause saat tab hidden; optimistic post + rollback; banner offline + auto-retry. **Uji 2 device bersamaan** (§D1): unlock challenge → leaderboard device lain terupdate ≤ 15 detik.
15. §A2.1: revisi `vite.config.js` runtimeCaching — `auth|scan|unlock|qr` `NetworkOnly` DI URUTAN PERTAMA; verifikasi scan gagal (bukan sukses palsu) saat offline.
16. §A2 PWA install test: install nyata Android Chrome (WebAPK) + iOS Safari (Add to Home Screen) — verifikasi icon, splash, nama. Cek iOS standalone quirks: `env(safe-area-inset-*)`, `100dvh`, kamera `getUserMedia` di mode standalone. Verifikasi update flow `autoUpdate` — user dapat versi baru setelah deploy tanpa reinstall. Throttle 3G test.
17. **Indikator versi app** (§G8): label kecil `v{version}` di halaman login (baca dari `package.json` atau `__APP_VERSION__` inject via Vite define) — memudahkan troubleshooting hari-H.
18. D2 showcase mobile: preset low-end (kurangi sparkle, matikan tekstur), test landscape proyektor 16:9. Verifikasi: `drop-shadow` → `box-shadow` per note, `prefers-reduced-motion` → **grid statis + crossfade** (bukan hanya percepat animasi), iOS fullscreen fallback di iPhone nyata (notch/safe-area landscape). Test target: Android 4GB RAM + iPhone X/11, 80 note ≥ 30fps.
19. A1.1: **checklist fungsional 10-item** (plan §A1.1) — uji manual semua halaman: bumper, login, home, challenges, unlock, leaderboard, wall, qna, admin, router guards.
20. A1.2: **audit performa** (plan §A1.2) — Chrome DevTools profiling di Android mid-range (long task > 50ms), audit `backdrop-filter: blur()` (maks 2–3 layer/viewport), pastikan animasi hanya `transform`+`opacity`, `will-change` hanya saat aktif, Lighthouse Performance ≥ 85, PWA installable, A11y ≥ 90.
21. A1.3: audit 3 state (loading/error/empty) semua halaman + `prefers-reduced-motion` global.

## Definition of Done (per fitur)

- [ ] Jalan di mock DAN siap kontrak nyata (shape sama persis).
- [ ] 3 state UI lengkap, mobile 390px tidak overflow, tap target ≥ 44px.
- [ ] `npx vite build` hijau.
- [ ] Checkbox terkait di `EVENT_READINESS_PLAN.md` dicentang.

## Eskalasi

Kontrak kurang (butuh endpoint/field baru), keputusan UX besar, atau bug lintas layer → tulis `[USULAN]`/`[MASALAH]` dan bawa ke percakapan Arsitek. Jangan improvisasi shape sendiri.

---

## Kickoff Prompt (paste ke percakapan baru dengan model Kimi)

```
Kamu adalah Frontend Agent proyek PTMB 2026 PWA (Vue 3 + Vite + Tailwind).
Baca dan patuhi: docs/agents/FRONTEND_BRIEF.md, docs/agents/API_CONTRACT.md,
dan docs/EVENT_READINESS_PLAN.md (bagian A, C, D, E, G4, G8).
Wilayah kerjamu HANYA src/**, vite.config.js, public/** — jangan sentuh supabase/**.
Pertahankan pola IS_MOCK di service layer; mock harus sama persis dengan kontrak.
Mulai dari Sprint 1 tugas #1 (sinkronkan service layer dengan kontrak).
Kerjakan berurutan, jalankan build tiap selesai, centang checkbox plan.
```
