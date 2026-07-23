# Backup & Restore — PTMB 2026 Database

## Sebelum Event (Hari 0)

```bash
# Full backup via Supabase CLI
supabase db dump --data-only > backups/pre_event_data.sql

# Atau via pg_dump (jika punya direct access)
pg_dump "postgresql://postgres:[PASSWORD]@db.njixdzjmenqteoxuflhj.supabase.co:5432/postgres" \
  --data-only --no-owner > backups/pre_event_data.sql
```

## Sebelum Hari 1 & Sebelum Hari 2

```bash
# Snapshot sebelum mulai tiap hari
supabase db dump --data-only > backups/before_day1.sql
supabase db dump --data-only > backups/before_day2.sql
```

## Setelah Event (Post-event)

```bash
# Backup final untuk arsip
supabase db dump --data-only > backups/post_event_final.sql
```

## Restore (jika diperlukan)

```bash
# Restore via Supabase SQL Editor: paste isi .sql file
# Atau via psql:
psql "postgresql://postgres:[PASSWORD]@db.njixdzjmenqteoxuflhj.supabase.co:5432/postgres" \
  -f backups/before_day1.sql
```

## Reset untuk Gladi Bersih

```bash
# Jalankan reset script di SQL Editor
# File: supabase/scripts/reset.sql
# Ini akan: truncate semua tabel data, re-seed data dummy
```

## Otomatisasi (Opsional)

Supabase Dashboard → Database → Backups:
- **Automatic backups**: enabled by default (retention 7 days)
- **PITR (Point-in-Time Recovery)**: available di Pro plan
- Manual snapshot sebelum event disarankan sebagai backup tambahan
