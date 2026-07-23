# Backend Brief — GLM (Max Thinking)

> Role: bangun seluruh backend Supabase. Acuan: `docs/EVENT_READINESS_PLAN.md` §B, §H1–H5, §C1–C9, §E, §G4 (sisi server) + `docs/agents/API_CONTRACT.md` (WAJIB PATUH).

## Wilayah Kerja

- BOLEH: `supabase/**` (migrations, edge functions, seed), `.env.example` (tambah key), `docs/` (update checkbox plan).
- DILARANG: mengubah apa pun di `src/**`, mengubah `API_CONTRACT.md` sepihak.

## Konteks Teknis

- App: Vue 3 PWA, service layer di `src/services/*.js` berpola `IS_MOCK ? mock : apiRequest(path)` — kontrak path & shape SUDAH FINAL di `API_CONTRACT.md`.
- Skala: ±80–150 user, 2 hari event, WiFi venue tidak stabil.
- Stack diputuskan: **Supabase** (Postgres + RLS + Edge Functions). Semua endpoint diimplementasikan sebagai **satu Edge Function router** (mis. Hono) di `supabase/functions/api/` supaya `VITE_API_URL` cukup satu.

## Urutan Tugas

### Sprint 1 — Fondasi
1. Init `supabase/` project structure + migration pertama: tabel `users, challenges, unlocks, wall_messages, qna_sessions, qna_questions, qna_votes, app_settings, admin_logs` (skema di plan §B2 — **PATUHI nama kolom persis**: `challenges.name` bukan `title`, `wall_messages.content` bukan `text`, `wall_messages.session` [kesan|pesan], `wall_messages.is_anonymous`, `qna_questions.content` bukan `text`, `qna_questions.is_anonymous`, `qna_questions.upvotes` [JSON: `votes`], `qna_sessions.speaker` + `qna_sessions.time`).
2. RLS deny-by-default SEMUA tabel (§H1). View `challenges_public` tanpa `qr_secret`/`manual_code`.
3. Auth (§H2): login peserta (NIM + kode akses hash argon2/bcrypt) → JWT custom claim `role`; login admin (passphrase hash, BUKAN `1234`); rate limit 5 gagal/menit.
4. Endpoint C1: CRUD users + `POST /admin/users/import` (upsert by NIM, generate kode 6 char tanpa `0/O/1/I`, return plaintext sekali) + `GET /admin/stats`. **Pagination**: `GET /admin/users` return `{ items, total, page, perPage, totalPages }`.
5. Seed script + reset script (untuk gladi bersih, plan §E).
6. **Aktifkan Supabase Realtime** untuk tabel `wall_messages`, `qna_questions`, `unlocks`, `app_settings` (enable replication di dashboard — FE pakai ini untuk update live, fallback polling 10–15 dtk jika gagal).
7. **Deliverable checkpoint**: URL + anon key + 1 akun admin + 3 akun peserta dummy → serahkan ke FE.

### Sprint 2 — Gameplay
8. **CRUD challenge dasar** (§C4): `GET /admin/panitia` (list semua dengan `manualCode`, tanpa `qrSecret`), `POST /admin/panitia`, `PATCH /admin/panitia/:id` (edit field termasuk `points`), `PUT /admin/panitia/:id/toggle`, `DELETE /admin/panitia/:id`. **Validasi poin**: min 5, max 500, kelipatan 5 → 422 jika tidak sesuai (§C5).
9. QR rotasi (§C3): `GET /admin/panitia/:id/qr` → payload `PTMB2026:{id}:{slot}:{sig}` (HMAC-SHA256 `qr_secret`, slot 60 dtk); validasi scan slot sekarang & slot−1; kode manual + regenerate; rate limit unlock-manual 5x/menit (§H3).
10. `POST /panitia/scan` & `/panitia/unlock-manual`: validasi server-side penuh, `UNIQUE(user_id, challenge_id)`, error codes sesuai kontrak (400/409/410/423).
11. Leaderboard: SQL view/RPC `get_leaderboard()` dari `unlocks JOIN challenges`.
12. Wall mode 3-state di `app_settings` + moderasi wall/QnA (§C8): endpoint hide/delete, filter kata kasar saat insert (daftar kata Indonesia → auto-hide + flag review).
13. **QnA vote** (§C2): `POST /qna/:questionId/vote` — cek `UNIQUE(question_id, user_id)` di `qna_votes`, 409 jika sudah; increment `qna_questions.upvotes`.
14. **QnA session CRUD** (§C2): `POST /admin/qna/sessions` (buat sesi baru), `DELETE /admin/qna/sessions/:id` (hapus sesi + semua pertanyaannya), `GET /qna/sessions/:id` (detail tunggal), `GET /admin/qna/:sessionId/questions` (list termasuk `isHidden` untuk moderasi admin).
15. **`eventDay` server-side enforcement** (§G4): saat `eventDay = 1`, `POST /wall` ditolak 423, `GET /wall` return `[]`. Saat `eventDay = 2`, wall mengikuti `wallMode`.
16. **Maintenance mode server-side** (§E): saat `maintenance = true` di `app_settings`, semua endpoint non-admin return 503 (kecuali `GET /settings` dan `POST /auth/admin/login`).

### Sprint 3 — Pelengkap
17. Export: `GET /admin/wall/export`, `GET /admin/qna/:id/export` (§C9, C7).
18. Validasi input server-side semua endpoint (§H4): panjang (wall ≤200, QnA ≤300, nama ≤50), tipe, bentuk payload.
19. CORS dibatasi ke domain app; audit log aksi admin ke `admin_logs` (§H5).
20. **Backup DB** (§H5): dokumentasi prosedur `pg_dump` sebelum & sesudah tiap hari event; opsional: cron job Supabase dashboard.
21. **Load test** (§E): script `k6` atau `artillery` sederhana — simulasi 80 user concurrent (post wall + scan QR) selama 5 menit; dokumentasi di `supabase/functions/api/LOAD_TEST.md`.
22. **Error monitoring** (§E): tambah `try/catch` global di Edge Function router → log error ke tabel `error_logs` (id, endpoint, error, payload_summary, at) atau Sentry integration; minimal `console.error` terstruktur untuk debugging hari-H.

## Definition of Done (per endpoint)

- [ ] Sesuai kontrak persis (path, shape, error format `{ message }` + status code).
- [ ] RLS/authz dicek: peserta tidak bisa akses admin route, secret tidak pernah bocor di response.
- [ ] Ada test curl di `supabase/functions/api/TESTING.md` (contoh request + expected response).
- [ ] Checkbox terkait di `EVENT_READINESS_PLAN.md` dicentang.

## Eskalasi

Kontrak kurang/ambigu, atau butuh keputusan arsitektur (mis. struktur JWT, strategi realtime) → JANGAN putuskan sendiri, tulis `[USULAN]` dan bawa ke percakapan Arsitek.

---

## Kickoff Prompt (paste ke percakapan baru dengan model GLM)

```
Kamu adalah Backend Agent proyek PTMB 2026 PWA.
Baca dan patuhi: docs/agents/BACKEND_BRIEF.md, docs/agents/API_CONTRACT.md,
dan docs/EVENT_READINESS_PLAN.md (bagian B, H, C1-C9, E, G4).
Wilayah kerjamu HANYA supabase/** — jangan sentuh src/**.
Mulai dari Sprint 1 tugas #1 (struktur supabase + migration skema + RLS).
Patuhi nama kolom di skema §B2 persis (challenges.name bukan title, wall_messages.content bukan text, dll).
Kerjakan berurutan, verifikasi tiap langkah, dan centang checkbox plan setiap tugas selesai.
```
