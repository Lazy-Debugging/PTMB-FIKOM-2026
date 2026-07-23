# Load Test — PTMB 2026 Edge Function

## Prerequisites

```bash
npm install -g k6
```

## Menjalankan Test

```bash
# Set base URL
export BASE_URL=https://njixdzjmenqteoxuflhj.supabase.co/functions/v1/api

# Jalankan (80 virtual users, 5 menit)
k6 run supabase/functions/api/load-test.js
```

## Skenario

1. **Login peserta** — 80 user login dengan NIM berbeda
2. **GET /panitia** — list challenges setiap 30 detik
3. **GET /leaderboard** — polling setiap 15 detik
4. **POST /wall** — post pesan setiap 60 detik (jika eventDay=2)
5. **POST /panitia/scan** — scan QR dengan token valid

## Target

- **P95 latency** < 2000ms
- **Error rate** < 1%
- **Throughput** > 50 req/sec
- 80 concurrent users selama 5 menit tanpa 503

## Hasil yang Diharapkan

Supabase Edge Functions + Postgres connection pool harus mampu menangani 80 user concurrent. Jika ada bottleneck:
- Naikkan Supabase plan (Pro: 8GB RAM, connection pool 200)
- Aktifkan connection pooling (PgBouncer)
- Cache GET /leaderboard dan GET /panitia di Edge Function (in-memory, TTL 15dtk)
