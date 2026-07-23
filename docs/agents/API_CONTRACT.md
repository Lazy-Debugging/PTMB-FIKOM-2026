# API Contract — Sumber Kebenaran BE ↔ FE

> Pemilik: Arsitek. BE & FE dilarang mengubah sepihak.
> Base URL: `VITE_API_URL` → Supabase Edge Function router (mis. `https://<project>.supabase.co/functions/v1/api`).
> Auth: header `Authorization: Bearer <jwt>`. 401 → client hapus token & redirect login.
> Terminologi: "panitia" = challenge/pos game (mengikuti kode FE yang sudah ada — JANGAN rename path).
> Konvensi: JSON camelCase. Error: `{ "message": "..." }` + HTTP status yang benar.

## Auth

| Endpoint | Body | Response 200 |
|---|---|---|
| `POST /auth/login` | `{ nim, accessCode }` | `{ token, user: { id, name, nim, role: "participant", totalPoints } }` |
| `POST /auth/admin/login` | `{ pin }` | `{ token, user: { id, name, role: "admin" } }` |
| `GET /auth/me` | — | `{ user: { id, name, nim, role, totalPoints } }` |
| `POST /auth/logout` | — | `{ success: true }` |

Rate limit login: 5 gagal/menit per NIM & per IP → 429.

## Challenges (panitia) — user

| Endpoint | Body | Response 200 |
|---|---|---|
| `GET /panitia` | — | `[{ id, name, location, status: "open"\|"closed", points, icon, color, scanned }]` — `scanned` = user ini sudah unlock. **TANPA `qrToken`/`manualCode`** (§H3) |
| `POST /panitia/scan` | `{ qrToken }` — payload hasil scan `PTMB2026:{id}:{slot}:{sig}` | `{ success: true, panitia: { id, name, points }, totalPoints }` |
| `POST /panitia/unlock-manual` | `{ challengeId, manualCode }` | sama seperti scan. Rate limit 5x/menit → 429 |

Error scan: 400 `QR tidak valid` · 410 `QR kedaluwarsa` · 409 `Kamu sudah scan panitia ini` · 423 `Challenge sedang ditutup`.

## Challenges — admin

| Endpoint | Body | Response |
|---|---|---|
| `GET /admin/panitia` | — | `[{ id, name, location, points, sessionDay, status, icon, color, manualCode, createdAt }]` — semua challenge untuk manajemen admin (TANPA `qrSecret`) |
| `POST /admin/panitia` | `{ name, location, points, icon, color, sessionDay? }` | objek challenge (tanpa secret). **Validasi poin: min 5, max 500, kelipatan 5** → 422 jika tidak sesuai |
| `PATCH /admin/panitia/:id` | field parsial (sama, termasuk `points` dengan validasi yang sama) | objek challenge |
| `PUT /admin/panitia/:id/toggle` | `{ status: "open"\|"closed" }` | `{ success: true }` |
| `DELETE /admin/panitia/:id` | — | `{ success: true }` |
| `GET /admin/panitia/:id/qr` | — | `{ payload: "PTMB2026:...", expiresInSec, manualCode }` — dipanggil ulang tiap 60 dtk oleh layar QR |
| `POST /admin/panitia/:id/regenerate-code` | — | `{ manualCode }` |

## Users (peserta) — admin (plan §C1)

| Endpoint | Body | Response |
|---|---|---|
| `GET /admin/users?search=&page=&perPage=` | — | `{ items: [{ id, nim, name, groupId, groupName, totalPoints, createdAt }], total, page, perPage, totalPages }` — `page` 1-indexed, default `perPage=20` |
| `POST /admin/users` | `{ nim, name, groupId?, groupName? }` | `{ user: { id, nim, name, groupId, groupName }, accessCode }` — kode plaintext HANYA di response ini |
| `POST /admin/users/import` | `{ rows: [{ nim, name, groupId?, groupName? }] }` | `{ created: [{ nim, name, groupName, accessCode }], skipped: [{ nim, reason }] }` — upsert by NIM |
| `POST /admin/users/:id/reset-code` | — | `{ accessCode }` |
| `DELETE /admin/users/:id` | — | `{ success: true }` |
| `GET /admin/stats` | — | `{ totalParticipants, totalUnlocks, wallMessages, activeChallenges }` |

## Leaderboard

| Endpoint | Response |
|---|---|
| `GET /leaderboard` | `[{ id, name, nim, groupId, groupName, points }]` — sorted desc, dihitung server dari `unlocks JOIN challenges` |
| `GET /leaderboard/groups` | `[{ id, name, points, memberCount }]` — akumulasi poin per kelompok, sorted desc |
| `GET /leaderboard/groups/:id` | `{ id, name, points, memberCount, members: [{ id, name, nim, points }] }` — detail kelompok + anggota dengan poin individual |

## Groups (kelompok)

| Endpoint | Body | Response |
|---|---|---|
| `GET /groups` | — | `[{ id, name, createdAt }]` — list semua kelompok (peserta) |
| `GET /admin/groups` | — | `[{ id, name, memberCount, createdAt }]` — list dengan jumlah anggota |
| `POST /admin/groups` | `{ name }` | `{ id, name, memberCount: 0, createdAt }` — 409 jika nama duplikat |
| `PATCH /admin/groups/:id` | `{ name }` | `{ id, name, createdAt }` — rename |
| `DELETE /admin/groups/:id` | — | `{ success: true }` — unlink users lalu hapus |
| `GET /admin/groups/:id/members` | — | `[{ id, nim, name, groupName, totalPoints, createdAt }]` — anggota kelompok |

## Wall (plan §C6, §C8, §C9)

| Endpoint | Body | Response |
|---|---|---|
| `GET /wall` | — | `[{ id, content, session: "kesan"\|"pesan", color: 0-5, isAnonymous, authorName, createdAt }]` — otomatis exclude `isHidden` |
| `POST /wall` | `{ content ≤200, session, isAnonymous, authorName? }` | `{ id, content, session, color, isAnonymous, authorName, createdAt }` — sama shape dengan item `GET /wall`. 423 jika mode ≠ `open` |
| `GET /wall/settings` | — | `{ mode: "hidden"\|"open"\|"locked" }` — menggantikan `/wall/lock-status` lama |
| `PUT /admin/wall/mode` | `{ mode }` | `{ mode }` |
| `GET /admin/wall/messages` | — | semua pesan + `isHidden` (untuk moderasi) |
| `PUT /admin/wall/:id/hide` | `{ isHidden }` | `{ success: true }` |
| `DELETE /admin/wall/:id` | — | `{ success: true }` (hapus permanen) |
| `GET /admin/wall/export?format=json\|csv` | — | file download semua pesan `isHidden=false` |

## QnA (plan §C2, §C7, §C8)

| Endpoint | Body | Response |
|---|---|---|
| `GET /qna/sessions` | — | `[{ id, title, speaker, time, status: "open"\|"locked", questionCount }]` |
| `GET /qna/:sessionId/questions` | — | `[{ id, sessionId, content, authorName, isAnonymous, votes, isAnswered, createdAt }]` — exclude hidden |
| `POST /qna/:sessionId/questions` | `{ content ≤300, isAnonymous, authorName? }` | objek pertanyaan. 423 jika sesi locked |
| `POST /qna/:questionId/vote` | — | `{ success: true, votes }` — 1 user 1 vote per pertanyaan (409 jika sudah) |
| `GET /qna/sessions/:id` | — | `{ id, title, speaker, time, status, questionCount }` — detail sesi tunggal (untuk deep link) |
| `POST /admin/qna/sessions` | `{ title, speaker, time }` | objek sesi |
| `DELETE /admin/qna/sessions/:id` | — | `{ success: true }` — hapus sesi + semua pertanyaannya |
| `PUT /admin/qna/:sessionId/toggle` | `{ status }` | `{ success: true }` |
| `GET /admin/qna/:sessionId/questions` | — | `[{ id, sessionId, content, authorName, isAnonymous, votes, isAnswered, isHidden, createdAt }]` — **termasuk `isHidden=true`** untuk moderasi admin |
| `PUT /admin/qna/:questionId/answered` | `{ isAnswered }` | `{ success: true }` |
| `PUT /admin/qna/:questionId/hide` | `{ isHidden }` | `{ success: true }` |
| `GET /admin/qna/:sessionId/export?format=csv` | — | file download |

## Settings

| Endpoint | Response |
|---|---|
| `GET /settings` | `{ wallMode, eventDay: 1\|2, maintenance: false }` — public, dipanggil saat app load |
| `PUT /admin/settings` | body parsial → `{ ...settings }` |

> **Server-side enforcement:**
> - `eventDay = 1` → `POST /wall` ditolak 423 (wall belum dibuka); `GET /wall` return array kosong. `eventDay = 2` → wall mengikuti `wallMode`.
> - `maintenance = true` → semua endpoint non-admin return 503 `{ message: "Aplikasi sedang dalam pemeliharaan" }` (kecuali `GET /settings` dan `POST /auth/admin/login`).

## Polling (baseline — Realtime opsional belakangan)

- Leaderboard, QnA questions, Wall: FE poll 10–15 dtk saat halaman aktif.
- Endpoint `auth`, `panitia/scan`, `panitia/unlock-manual`, `admin/panitia/:id/qr` WAJIB `NetworkOnly` di SW (plan §A2.1).

## Perubahan Kontrak

Ajukan ke Arsitek dengan format: `[USULAN] endpoint, alasan, dampak ke sisi lain`. Setelah disetujui, Arsitek update file ini + beri tahu kedua agent.
