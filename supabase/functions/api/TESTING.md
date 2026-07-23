# PTMB 2026 — API Testing Manual (curl)

> Base URL: `https://<project>.supabase.co/functions/v1/api`
> Jalankan migration 00001–00004 + seed sebelum test.

## 1. Health Check

```bash
curl https://<URL>/health
# Expected: { "ok": true, "timestamp": "..." }
```

## 2. Settings (public)

```bash
curl https://<URL>/settings
# Expected: { "wallMode": "hidden", "eventDay": 1, "maintenance": false }
```

## 3. Auth — Login Peserta

```bash
curl -X POST https://<URL>/auth/login \
  -H "Content-Type: application/json" \
  -d '{"nim":"L20012345","accessCode":"ABC123"}'
# Expected 200: { "token": "eyJ...", "user": { "id":"...", "name":"Andi Saputra", ... } }
# Expected 401: { "message": "NIM atau kode akses salah" }
```

## 4. Auth — Login Admin

```bash
curl -X POST https://<URL>/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"pin":"1234"}'
# Expected 200: { "token": "eyJ...", "user": { "id":"...", "name":"Admin PTMB", "role":"admin" } }
```

## 5. Auth — Me (butuh token peserta)

```bash
TOKEN="<token dari step 3>"
curl https://<URL>/auth/me \
  -H "Authorization: Bearer $TOKEN"
# Expected 200: { "user": { "id":"...", "name":"Andi Saputra", "nim":"L20012345", ... } }
```

## 6. Admin — List Users (butuh token admin)

```bash
ADMIN_TOKEN="<token dari step 4>"
curl "https://<URL>/admin/users?page=1&perPage=20" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected 200: { "items": [...], "total": 3, "page": 1, "perPage": 20, "totalPages": 1 }
```

## 7. Admin — Create User

```bash
curl -X POST https://<URL>/admin/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"nim":"L20012348","name":"Dewi Anggraini","groupName":"Kelompok 2"}'
# Expected 201: { "user": { "id":"...", "nim":"L20012348", ... }, "accessCode": "XYZ789" }
```

## 8. Admin — Import CSV (bulk)

```bash
curl -X POST https://<URL>/admin/users/import \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"rows":[{"nim":"L20012350","name":"Eka Putra","groupName":"Kelompok 3"},{"nim":"L20012351","name":"Fajar Nugraha","groupName":"Kelompok 3"}]}'
# Expected 200: { "created": [...], "skipped": [] }
```

## 9. Admin — Reset Code

```bash
USER_ID="<id dari step 7>"
curl -X POST "https://<URL>/admin/users/$USER_ID/reset-code" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected 200: { "accessCode": "NEWCODE" }
```

## 10. Admin — Delete User

```bash
curl -X DELETE "https://<URL>/admin/users/$USER_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected 200: { "success": true }
```

## 11. Admin — Stats

```bash
curl https://<URL>/admin/stats \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected 200: { "totalParticipants": 3, "totalUnlocks": 0, "wallMessages": 0, "activeChallenges": 3 }
```

## 12. Leaderboard

```bash
curl https://<URL>/leaderboard
# Expected 200: [{ "id":"...", "name":"Andi Saputra", "nim":"L20012345", "points": 0 }, ...]
```

## 13. Settings — Update (admin)

```bash
curl -X PUT https://<URL>/settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"wallMode":"open","eventDay":2}'
# Expected 200: { "wallMode": "open", "eventDay": 2, "maintenance": false }
```

## 14. Error Cases

```bash
# 401 — no token
curl https://<URL>/auth/me
# Expected: { "message": "Token tidak valid atau kedaluwarsa" }

# 403 — non-admin accessing admin route
curl https://<URL>/admin/users \
  -H "Authorization: Bearer $TOKEN"
# Expected: { "message": "Akses ditolak — admin only" }

# 409 — duplicate NIM
curl -X POST https://<URL>/admin/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"nim":"L20012345","name":"Duplicate","groupName":"X"}'
# Expected: { "message": "NIM sudah terdaftar" }

# 503 — maintenance mode (set maintenance=true via PUT /settings first)
curl https://<URL>/leaderboard
# Expected: { "message": "Aplikasi sedang dalam pemeliharaan" }
```

## Setup Hash Passwords (jalankan sekali di Supabase SQL Editor)

```sql
-- Hash kode akses peserta dummy
update users set access_code_hash = crypt('ABC123', gen_salt('bf', 10)) where nim = 'L20012345';
update users set access_code_hash = crypt('DEF456', gen_salt('bf', 10)) where nim = 'L20012346';
update users set access_code_hash = crypt('GHI789', gen_salt('bf', 10)) where nim = 'L20012347';

-- Hash PIN admin (4 digit, GANTI saat production!)
update users set access_code_hash = crypt('1234', gen_salt('bf', 10)) where nim = 'ADMIN001';
```
