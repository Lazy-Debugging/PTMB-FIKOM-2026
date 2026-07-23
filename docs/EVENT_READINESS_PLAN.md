# PTMB 2026 — Event Readiness Plan

> Plan lanjutan setelah REDESIGN_PLAN.md. Fokus: audit universal, fitur admin, kesiapan user, dan kelancaran PWA saat hari-H.
> Status: `[ ]` belum · `[~]` sebagian ada · `[x]` selesai

---

## ✅ KEPUTUSAN TERKONFIRMASI

Disepakati untuk diterapkan:

| # | Keputusan | Detail di |
|---|---|---|
| 1 | Stack backend: **Supabase** | §B1 |
| 2 | **Import CSV** untuk akun peserta | §C1 |
| 3 | **Moderasi Wall & QnA** | §C8 |
| 4 | Endpoint scan QR **wajib `NetworkOnly`** (tanpa cache SW) | §A2.1 |
| 5 | **Keamanan menyeluruh** — admin & database anti-bobol | §H |
| 6 | **Export Wall** jadi kenang-kenangan | §C9 |

---

## 0. Temuan Kondisi Saat Ini (Gap Analysis)

Hasil audit cepat kode per hari ini:

| Area | Kondisi | Risiko |
|---|---|---|
| **Backend & DB** | 100% mock (`IS_MOCK = !BASE_URL` di `api.js`). Semua data hilang saat refresh | 🔴 KRITIS — tanpa backend nyata, event tidak bisa jalan multi-user |
| **Auth user** | Login NIM + kode akses, tapi mock menerima apa saja | 🔴 Butuh tabel user nyata |
| **Auth admin** | PIN hardcoded `1234` di `authService.js` | 🔴 Keamanan |
| **QR Challenge** | Token statis `QR-{timestamp}` per panitia, tidak expire, tidak divalidasi server | 🔴 Bisa difoto & disebar peserta |
| **Kode manual** | Belum ada | 🔴 Diminta user |
| **Wall lock** | Hanya boolean `isLocked` (buka/kunci), belum ada mode "Coming Soon" | 🟡 |
| **Admin tambah akun user** | Belum ada (hanya tambah panitia/challenge) | 🔴 Diminta user |
| **QnA admin** | Sudah ada: toggle sesi, lihat pertanyaan, mark answered | 🟢 Perlu recheck + moderasi |
| **Stats admin** | `totalParticipants` hardcoded `142` | 🟡 |
| **PWA** | `vite-plugin-pwa` autoUpdate + manifest + workbox sudah dikonfigurasi | 🟢 Perlu verifikasi device nyata |
| **Showcase 3D** | Sudah jalan, belum ada preset performa mobile | 🟡 |

---

## A. UNIVERSAL

### A1. Audit Front-End (fungsi + kehalusan)

**A1.1 Checklist fungsional per halaman** — uji manual semua alur:
- [ ] `/bumper` → skip, hanya muncul sekali (localStorage)
- [ ] `/login` → validasi kosong, error salah kode, loading state, redirect
- [ ] `/home` → stats, navigasi, pull data
- [ ] `/challenges` → list, status locked/active/completed, progress poin
- [ ] `/unlock` → izin kamera (Android/iOS), scan sukses, scan gagal, input manual
- [ ] `/leaderboard` → ranking, posisi user sendiri, update setelah unlock
- [ ] `/wall` → post pesan, batas karakter, mode imersif, showcase 3D, state locked
- [ ] `/qna` → kirim pertanyaan, upvote, sesi tertutup
- [ ] `/admin` + `/admin/dashboard` → semua tab, semua aksi CRUD
- [ ] Guard router: akses tanpa login, akses admin tanpa role admin

**A1.2 Audit performa animasi (target 60fps):**
- [ ] Profiling Chrome DevTools Performance di device mid-range Android — cari long task > 50ms
- [ ] Audit `backdrop-filter: blur()` — paling berat di GPU mobile; batasi maksimal 2–3 layer per viewport, ganti sisanya dengan warna semi-transparan solid
- [ ] Pastikan semua animasi hanya pakai `transform` + `opacity` (bukan `top/left/width/box-shadow` animasi)
- [ ] Tambah `prefers-reduced-motion` global: matikan animasi dekoratif, pertahankan feedback penting
- [ ] `will-change` hanya saat animasi aktif (jangan permanen — boros memori)
- [ ] Lighthouse: target Performance ≥ 85, PWA installable, A11y ≥ 90

**A1.3 Konsistensi state UI:**
- [ ] Setiap fetch punya 3 state: loading (skeleton), error (+ tombol retry), empty (ilustrasi + copy)
- [ ] Toast konsisten untuk semua aksi sukses/gagal
- [ ] Tidak ada layout shift saat data masuk (reserve space/skeleton ukuran sama)

### A2. Audit PWA

- [ ] **Install test nyata**: Android Chrome (WebAPK) + iOS Safari (Add to Home Screen) — icon, splash, nama
- [ ] **iOS standalone quirks**: safe-area insets (`env(safe-area-inset-*)`), `100dvh` bukan `100vh`, kamera `getUserMedia` di mode standalone (butuh iOS ≥ 14.3)
- [ ] **Update flow saat event**: `registerType: 'autoUpdate'` sudah aktif — verifikasi user dapat versi baru setelah deploy tanpa reinstall; tambah indikator versi kecil di halaman login untuk debugging ("v1.0.3")
- [ ] **A2.1 ✅ WAJIB — Strategi cache per endpoint** (revisi `vite.config.js`):
  - `auth`, `unlock`, `scan`, `challenges/:id/qr` → **`NetworkOnly`** (jangan pernah cache) — validasi QR 1 menit rusak jika dilayani cache; rule `NetworkOnly` harus ditaruh SEBELUM rule `NetworkFirst` (urutan `runtimeCaching` menentukan prioritas)
  - `leaderboard`, `qna` → `NetworkFirst` timeout pendek (3s)
  - `wall` → `NetworkFirst` (sudah ok)
  - Aset statis → precache (sudah ok)
  - Test verifikasi: matikan server → scan QR harus GAGAL dengan error jelas, bukan "sukses" dari cache
- [ ] **Offline UX**: banner "Koneksi terputus" + auto-retry saat online kembali (venue WiFi sering jelek)
- [ ] **Test jaringan lambat**: throttle 3G di DevTools, pastikan app tetap usable

---

## B. FONDASI BACKEND & DATABASE ⭐ (prasyarat semua fitur di bawah)

> **Ini gap terbesar.** Semua service sudah berpola `IS_MOCK ? mock : apiRequest(...)`, jadi migrasi = isi `VITE_API_URL` + bangun API yang kontraknya sama.

### B1. Stack: Supabase ✅ DIPUTUSKAN

Postgres + Auth + Realtime + RLS + Edge Functions. Free tier cukup untuk 80–150 user.

**Arsitektur yang dipakai:**

| Kebutuhan | Solusi Supabase |
|---|---|
| Database | Postgres + Row Level Security (RLS) di SEMUA tabel |
| Baca data (challenges, wall, qna, leaderboard) | Client `supabase-js` + RLS / RPC function |
| Operasi sensitif (login, scan QR, generate QR, import CSV, moderasi) | **Edge Functions** — `service_role` hanya hidup di server |
| Realtime leaderboard/wall/qna | Supabase Realtime (`postgres_changes`) + fallback polling |
| Leaderboard agregat | SQL View / RPC `get_leaderboard()` (hitung server-side) |

**Langkah setup:**
- [ ] Buat project Supabase + kredensial di `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — pastikan `.env` masuk `.gitignore`
- [ ] `service_role` key TIDAK PERNAH ada di kode client/repo — hanya di secret Edge Functions
- [ ] Install `@supabase/supabase-js`; buat `src/services/supabase.js` (satu instance client)
- [ ] Adaptasi layer service: pertahankan pola `IS_MOCK` agar dev offline tetap bisa
- [x] Aktifkan RLS semua tabel sejak migration pertama (deny-by-default) — `supabase/migrations/00002_rls_policies.sql`

### B2. Skema database

```
users            (id, nim, name, access_code_hash, role, group_name, created_at)
challenges       (id, name, location, points, session_day, status[open|closed],
                  qr_secret, manual_code, icon, color, created_at)
unlocks          (id, user_id, challenge_id, unlocked_at)  UNIQUE(user_id, challenge_id)
wall_messages    (id, user_id, author_name, content, session[kesan|pesan], color,
                  is_anonymous, created_at, is_hidden)
qna_sessions     (id, title, speaker, time, status[open|locked], day, created_at)
qna_questions    (id, session_id, user_id, author_name, content, is_anonymous,
                  upvotes, is_answered, is_hidden, created_at)
qna_votes        (id, question_id, user_id, created_at)  UNIQUE(question_id, user_id)
app_settings     (key, value)  → wall_mode, event_day, maintenance
admin_logs       (id, admin_id, action, target, created_at)
```

> **Catatan mapping DB → JSON (camelCase di API):**
> `name` → `name` · `session_day` → `sessionDay` · `group_name` → `groupName` ·
> `author_name` → `authorName` · `is_anonymous` → `isAnonymous` · `is_hidden` → `isHidden` ·
> `is_answered` → `isAnswered` · `upvotes` → `votes` · `created_at` → `createdAt`

- [x] Buat skema + seed script (bisa reset cepat saat gladi bersih) — `supabase/migrations/00001–00004` + `supabase/scripts/reset.sql`
- [x] Poin leaderboard dihitung **server-side** dari `unlocks JOIN challenges` (jangan percaya angka dari client) — SQL view `public.leaderboard`

### B3. Endpoint (kontrak mengikuti service yang ada — implementasi via Edge Functions / RPC Supabase)

- [x] `POST /auth/login` (nim + accessCode) · `POST /auth/admin/login` · `GET /auth/me` · `POST /auth/logout` — `supabase/functions/api/routes/auth.ts`
- [x] `GET /panitia` · `POST/PATCH/DELETE /admin/panitia/:id` (admin) · `PUT /admin/panitia/:id/toggle` — `supabase/functions/api/routes/panitia.ts` (Sprint 2)
- [x] `GET /admin/panitia/:id/qr` (admin — token rotasi 60dtk, HMAC-SHA256) · `POST /panitia/scan` · `POST /panitia/unlock-manual` — `panitia.ts` (Sprint 2)
- [x] `GET /leaderboard` · `GET /leaderboard/groups` · `GET /leaderboard/groups/:id` — `leaderboard.ts` (individual + group leaderboard)
- [x] `GET/POST /wall` · `GET /wall/settings` · `PUT /admin/wall/mode` · `GET /admin/wall/messages` · `PUT /admin/wall/:id/hide` · `DELETE /admin/wall/:id` · `GET /admin/wall/export` — `wall.ts` (Sprint 2+3)
- [x] `GET/POST /qna/sessions` · `GET/POST /qna/:sessionId/questions` · `POST /qna/:questionId/vote` · admin toggle/answered/hide/delete · `GET /admin/qna/:sessionId/export` — `qna.ts` (Sprint 2+3)
- [x] `GET/POST /users` (admin) + `POST /users/import` (bulk CSV) + `GET/POST/PATCH/DELETE /admin/groups` — `users.ts` + `groups.ts`
- [ ] **Realtime/polling**: leaderboard, wall, QnA → Supabase Realtime subscription, atau fallback polling 10–15 detik

---

## C. SISI ADMIN

### C1. Manajemen akun user + Import CSV ✅ `[ ]`
- [ ] Tab baru **"Peserta"** di AdminDashboard
- [ ] Form tambah 1 peserta: nama, NIM, kelompok → kode akses **auto-generate** (6 karakter, mudah diketik, hindari karakter ambigu `0/O/1/I`)
- [ ] **Bulk import CSV** (KONFIRMASI) — format: `nim,nama,kelompok` (header wajib, UTF-8):
  - Upload di tab Peserta → **preview tabel + validasi** (NIM duplikat, baris kosong, kolom kurang) SEBELUM commit
  - Proses via Edge Function: generate kode akses semua baris → simpan **hash**-nya → kembalikan daftar `nim → kode` sekali saja
  - Hasil: tombol unduh CSV `nim,nama,kelompok,kode_akses` untuk dicetak/dibagikan per kelompok
  - Import ulang = **upsert by NIM** (tidak menduplikasi peserta)
- [ ] Export daftar peserta + kode akses ke CSV → untuk dicetak jadi kartu login / dibagikan per kelompok
- [ ] Aksi: reset kode akses, hapus peserta, cari/filter
- [ ] Stats "Total Peserta" di Overview ambil dari DB (ganti hardcode `142`)

### C2. Sesi QnA — recheck `[~]` (dasar sudah ada)
- [ ] Verifikasi ulang alur: buka sesi → user kirim → tampil di admin → mark answered → tutup sesi
- [ ] Tambah: buat sesi baru dari admin (sekarang hanya toggle sesi yang sudah ada di mock)
- [ ] Tambah: hapus/sembunyikan pertanyaan tidak pantas (moderasi — detail §C8)
- [ ] Sort pertanyaan: upvote terbanyak dulu (untuk dibacakan MC)

### C3. QR per challenge — rotasi 1 menit + kode manual `[ ]` ⭐ desain ulang dari QR statis
**Desain token rotasi (TOTP-style):**
```
slot   = floor(unix_now / 60)                  → ganti tiap 60 detik
sig    = HMAC-SHA256(challenge.qr_secret, slot) → ambil 8 char pertama
payload= "PTMB2026:{challengeId}:{slot}:{sig}"
```
- [ ] Server validasi: hitung ulang sig untuk `slot` sekarang **dan slot−1** (toleransi jeda scan ±60 detik); di luar itu → "QR kedaluwarsa"
- [ ] QR **tidak perlu koneksi dari HP admin ke server tiap menit** — server yang generate; layar admin fetch `GET /challenges/:id/qr` tiap 60 detik
- [ ] **Layar tampil QR admin**: fullscreen, QR besar (mudah discan dari jarak 1–2 m), countdown ring 60 detik, auto-refresh, nama challenge + poin
- [ ] **Kode manual unik per challenge**: `manual_code` statis 6 karakter, tampil kecil di bawah QR di layar admin (hanya panitia yang lihat), tombol regenerate jika bocor
- [ ] Sisi user: `/unlock` sudah punya kamera — tambah tab "Input Kode Manual"
- [ ] **Anti-cheat**: `UNIQUE(user_id, challenge_id)` di DB, rate-limit percobaan kode manual (mis. 5x/menit), semua validasi di server

### C4. CRUD Challenge + buka/tutup `[~]` (dasar sudah ada: add/delete/toggle panitia)
- [ ] Tambah **edit** challenge (sekarang hanya add/delete)
- [ ] Field form: nama, lokasi, **poin**, hari/sesi, ikon & warna
- [ ] Toggle buka/tutup per challenge sudah ada → pastikan tersambung DB nyata dan status langsung terlihat user (realtime/polling)

### C5. Poin bervariasi per challenge `[~]`
- [ ] Field `points` sudah ada di form add — pastikan tersimpan di DB dan leaderboard menghitung dari server
- [ ] Validasi input poin (min 5, max 500, kelipatan 5)

### C6. Digital Wall — mode "Coming Soon" `[ ]`
- [ ] Ganti boolean `isLocked` menjadi **3 mode** di `app_settings.wall_mode`:
  - `hidden` → user lihat layar **"Coming Soon"** (default sampai hari ke-2)
  - `open` → bisa post + lihat (sesi kesan & pesan)
  - `locked` → read-only (setelah sesi selesai, tetap bisa dilihat + showcase)
- [ ] UI Coming Soon: ilustrasi + copy "Digital Wall dibuka pada sesi Kesan & Pesan — Hari ke-2 🎉" (tanpa bocorin isi)
- [ ] Admin: segmented control 3 mode di tab Wall/Overview
- [ ] Icon Wall di bottom-nav user tetap terlihat tapi menuju Coming Soon (biar penasaran) — atau disembunyikan; **keputusan produk, saran: tetap terlihat**

### C7. List QnA per sesi `[~]` (viewingSession sudah ada)
- [ ] Daftar sesi + jumlah pertanyaan + status
- [ ] Detail per sesi: semua pertanyaan, filter answered/unanswered, sort upvote
- [ ] Export pertanyaan per sesi ke CSV (arsip acara)

### C8. Moderasi Wall & QnA ✅ `[ ]`
- [ ] Kolom `is_hidden` di `wall_messages` & `qna_questions` (**soft-delete** — data tidak hilang, bisa di-restore)
- [ ] Admin tab Wall: list semua pesan + tombol sembunyikan/tampilkan + hapus permanen
- [ ] Admin tab QnA: sama, per sesi
- [ ] Query user otomatis filter `is_hidden = false` via RLS/view — **user tidak bisa bypass dari client**
- [ ] **Filter kata kasar** sisi server (Edge Function saat insert): daftar kata Indonesia + variasi umum; pesan tertangkap → auto `is_hidden = true` + masuk antrean review admin (bukan ditolak mentah — hindari false positive)
- [ ] Pesan tersembunyi juga hilang dari showcase 3D & mode imersif
- [ ] Realtime: saat admin menyembunyikan pesan, layar user/proyektor ikut terupdate

### C9. Export Wall — kenang-kenangan ✅ `[ ]`
- [ ] Tombol **Export** di admin tab Wall:
  - CSV/JSON mentah (`author, text, color, waktu`) — arsip himpunan
  - **PDF kolase**: render sticky notes ke halaman A4/A3 grid (opsi: `jsPDF` + render off-screen, atau print stylesheet + `window.print()`)
- [ ] Hanya pesan `is_hidden = false` yang diexport
- [ ] Cover: logo PTMB FIKOM + judul + tanggal event
- [ ] Dijalankan SETELAH sesi kesan & pesan selesai (wall mode `locked`)

---

## D. SISI USER

### D1. FE–BE–DB mulus `[ ]`
- [ ] Sambungkan semua service ke API nyata (hapus ketergantungan mock) — smoke test tiap alur
- [ ] Optimistic update untuk post wall & QnA (langsung tampil, rollback jika gagal)
- [ ] Retry otomatis + toast jelas saat request gagal
- [ ] Session persist: refresh halaman tidak logout (token di localStorage + `GET /auth/me`)
- [ ] Uji 2 device bersamaan: unlock challenge → leaderboard device lain terupdate ≤ 15 detik

### D2. Showcase 3D di HP Android & iOS `[ ]`
- [ ] **Preset kualitas mobile** (deteksi `matchMedia('(max-width: 768px)')` + `navigator.hardwareConcurrency ≤ 4`):
  - Ganti `filter: drop-shadow()` per note → `box-shadow` (jauh lebih murah di GPU mobile)
  - Kurangi jumlah sparkle finale (mis. 24 → 10)
  - Durasi transisi fly-through lebih pendek (hemat waktu & baterai)
  - Nonaktifkan paper texture / efek dekoratif di note saat showcase
- [ ] `prefers-reduced-motion`: langsung mode grid statis + crossfade sederhana
- [ ] **Pause otomatis** saat app di-background (`visibilitychange`) — lanjut saat kembali
- [ ] **Kontrol sentuh**: swipe kiri/kanan = prev/next note, tap = pause/lanjut (sekarang hanya tombol + keyboard)
- [ ] iOS: fullscreen API tidak ada → fallback overlay imersif (sudah ada di `useFullscreen`) — **verifikasi di iPhone nyata**, cek notch/safe-area saat landscape
- [ ] Test target: Android mid-range (RAM 4GB) + iPhone lama (iPhone X/11) — 80 note harus tetap ≥ 30fps
- [ ] Fallback darurat: tombol "Lewati animasi" langsung ke grid akhir (sudah ada skip? verifikasi)

---

## E. QA & HARI-H

- [ ] **Matriks device**: Android Chrome (low & mid-end), iOS Safari (iPhone lama & baru), tablet panitia
- [ ] **Load test ringan**: simulasi 80 user post wall + scan dalam 5 menit (k6/artillery sederhana)
- [ ] **Gladi bersih H-1** dengan data dummy → lalu jalankan **script reset** ke kondisi bersih
- [ ] Error monitoring: Sentry free tier (atau minimal `window.onerror` → kirim ke endpoint log)
- [ ] **Runbook hari-H**: siapa pegang admin, apa yang dilakukan jika WiFi mati (hotspot backup), laptop cadangan untuk layar QR & showcase
- [ ] Maintenance mode flag di `app_settings` (kill switch jika ada masalah)

---

## F. URUTAN EKSEKUSI

| Sprint | Isi | Kenapa duluan |
|---|---|---|
| **1. Backend foundation** | B1–B3 (Supabase) + H1–H2 (RLS & auth) + C1 (akun peserta + import CSV) | Semua fitur lain bergantung ini |
| **2. Fitur admin** | C3 (QR rotasi + kode manual) + H3 (anti-cheat), C4–C6, C8 (moderasi) | Inti gameplay event |
| **3. Polish user** | D1, D2 (showcase mobile), C2, C7, C9 (export wall) | Pengalaman peserta |
| **4. Audit + QA** | A1, A2 (termasuk A2.1 cache QR), E, H4–H5 (final security check) | Verifikasi menyeluruh sebelum hari-H |

---

## G. SARAN TAMBAHAN (di luar daftar permintaan)

1. ~~**Backend = prioritas #1.**~~ ✅ DIADOPSI → Supabase, lihat §B1.
2. ~~**Bulk import peserta + kartu login.**~~ ✅ DIADOPSI → lihat §C1.
3. ~~**Moderasi konten** wall & QnA.~~ ✅ DIADOPSI → lihat §C8.
4. **Feature flag per hari event** (`event_day` di settings): hari 1 = challenges + QnA, hari 2 = + wall. Sekali toggle, semua UI menyesuaikan.
5. ~~**Keamanan admin**.~~ ✅ DIADOPSI & DIPERLUAS → keamanan menyeluruh, lihat §H.
6. ~~**Scan QR tidak boleh dilayani cache SW**.~~ ✅ DIADOPSI → lihat §A2.1.
7. ~~**Export wall jadi kenang-kenangan**.~~ ✅ DIADOPSI → lihat §C9.
8. **Indikator versi app** di halaman login — memudahkan cek "HP kamu sudah versi terbaru belum?" saat troubleshooting hari-H.
9. **Mode proyektor showcase**: showcase akan dipresentasikan di layar besar — test landscape 16:9 di laptop + proyektor, bukan hanya HP.
10. **Batas karakter & sanitasi input** di semua form (wall, QnA) — cegah pesan super panjang merusak layout showcase. (tercakup di §H4)

---

## H. KEAMANAN MENYELURUH ✅ (admin & database anti-bobol)

> Prinsip utama: **client TIDAK PERNAH dipercaya.** Semua penulisan poin, validasi QR, dan operasi admin terjadi di server (Edge Function / RLS). Guard router di client hanya kosmetik.

### H1. Database (Supabase RLS)
- [ ] RLS aktif di SEMUA tabel, **deny-by-default**
- [ ] `users`: user hanya bisa baca barisnya sendiri; `access_code_hash` tidak pernah ter-SELECT dari client
- [ ] `challenges`: client hanya bisa SELECT kolom publik — buat VIEW `challenges_public` TANPA `qr_secret` & `manual_code`
- [ ] `unlocks`: INSERT hanya via Edge Function; user hanya bisa baca miliknya sendiri
- [ ] `wall_messages` / `qna_questions`: INSERT hanya saat sesi `open` (dicek di policy/function); UPDATE/DELETE hanya admin
- [ ] `app_settings`: hanya admin yang bisa menulis

### H2. Autentikasi & sesi
- [ ] Kode akses peserta disimpan sebagai **hash** (bcrypt/argon2), bukan plaintext
- [ ] Login via Edge Function → JWT dengan claim `role` (`participant`/`admin`); expiry wajar (mis. 48 jam — cukup sampai event selesai)
- [ ] Admin: ganti PIN mock `1234` → passphrase kuat + hash di DB; **rate-limit login admin** (5x gagal → cooldown 15 menit)
- [ ] Setiap endpoint admin memverifikasi role **di server**
- [ ] Token expired → redirect ke login dengan mulus (tidak crash / stuck)

### H3. Anti-cheat & rahasia QR
- [ ] `qr_secret` & `manual_code` TIDAK PERNAH dikirim ke client peserta (hanya Edge Function yang membaca)
- [ ] Validasi scan & kode manual 100% server-side + constraint `UNIQUE(user_id, challenge_id)`
- [ ] Rate-limit percobaan kode manual per user (mis. 5x/menit) + log percobaan gagal
- [ ] Poin & leaderboard dihitung dari tabel `unlocks` di server — client tidak pernah mengirim angka poin

### H4. Input & konten
- [ ] Batas panjang divalidasi server-side: wall ≤ 200 char, pertanyaan ≤ 300 char, nama ≤ 50 char
- [ ] Semua konten user dirender sebagai plain text (interpolasi `{{ }}` Vue aman — **JANGAN pernah `v-html`** untuk konten user)
- [ ] Edge Function memvalidasi tipe & bentuk payload (tolak payload tidak sesuai skema)

### H5. Infrastruktur
- [ ] `.env` tidak pernah di-commit; audit riwayat git — pastikan tidak ada secret bocor
- [ ] HTTPS only (Vercel/Netlify/Cloudflare Pages — otomatis)
- [ ] **Backup DB** sebelum & sesudah tiap hari event (Supabase dashboard / `pg_dump`)
- [ ] Batasi CORS Edge Functions hanya ke domain app
- [ ] (Opsional) Audit log aksi admin: tabel `admin_logs (admin_id, action, target, at)`
