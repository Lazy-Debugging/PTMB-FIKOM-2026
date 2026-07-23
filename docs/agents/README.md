# Multi-Agent Orchestration — PTMB 2026 PWA

> Acuan utama: `docs/EVENT_READINESS_PLAN.md`. Dokumen ini mengatur pembagian kerja 3 agent paralel agar tidak saling tabrak.

## Pembagian Role & Model

| Role | Model | Kapan dipakai | Brief |
|---|---|---|---|
| **Arsitek / Problem Solver** | Claude (max thinking) | HANYA saat ada masalah: konflik kontrak, bug lintas-layer, keputusan desain, review keamanan | `ARCHITECT_BRIEF.md` |
| **Backend & Database** | GLM (max thinking) | Supabase: schema, RLS, Edge Functions, auth, QR rotasi | `BACKEND_BRIEF.md` |
| **Frontend** | Kimi | Semua di `src/`: wiring service, UI admin, halaman user, polish | `FRONTEND_BRIEF.md` |

## Cara Menjalankan

1. Buka **3 percakapan Cascade terpisah** (tab baru), pilih model sesuai tabel.
2. Paste **kickoff prompt** (ada di bagian bawah tiap brief) ke percakapan masing-masing.
3. Backend & Frontend jalan **paralel** — keduanya WAJIB patuh `API_CONTRACT.md`.
4. Arsitek hanya dibuka saat ada eskalasi (lihat template di `ARCHITECT_BRIEF.md`).

## Kepemilikan File (JANGAN dilanggar)

| Path | Pemilik | Catatan |
|---|---|---|
| `supabase/**` (migrations, functions, seed) | Backend | Frontend dilarang edit |
| `src/**` | Frontend | Backend dilarang edit, KECUALI `src/services/api.js` base URL — itu pun cukup lewat `.env` |
| `docs/agents/API_CONTRACT.md` | Arsitek | BE/FE dilarang mengubah sepihak — ajukan eskalasi |
| `docs/EVENT_READINESS_PLAN.md` | Bersama | Update checkbox `[x]` saat tugas selesai |
| `vite.config.js`, `.env.example` | Frontend | Perubahan cache SW ikut plan §A2.1 |

## Aturan Main

1. **`API_CONTRACT.md` = hukum.** Kalau BE atau FE merasa kontrak salah/kurang → berhenti, eskalasi ke Arsitek, JANGAN improvisasi endpoint/shape sendiri.
2. **FE tidak menunggu BE.** Pola `IS_MOCK` dipertahankan — FE develop terhadap mock yang shape-nya = kontrak. Integrasi nyata = tinggal isi `VITE_API_URL`.
3. **BE tidak menyentuh UI.** Test pakai `curl`/REST client, bukan lewat halaman.
4. **Commit kecil & sering**, prefix pesan: `[BE]`, `[FE]`, `[ARCH]`.
5. Selesai satu tugas → centang di `EVENT_READINESS_PLAN.md` supaya agent lain tahu progres.

## Urutan & Sinkronisasi (dari plan §F)

```
Sprint 1: BE: B1–B3, H1–H2, C1-backend   | FE: C1-UI (tab Peserta, mock), C6-UI (3 mode wall)
Sprint 2: BE: C3 (QR rotasi), H3, C8-be  | FE: C3-UI (layar QR admin + tab kode manual), C8-UI moderasi
Sprint 3: BE: C9 export, polish          | FE: D1 (wiring nyata, hapus mock-only path), D2, C2, C7
Sprint 4: Bersama: A1, A2, E, H4–H5 — QA silang: FE test endpoint nyata, BE load test
```

**Titik sinkron (integration checkpoint):** akhir Sprint 1 — BE deploy Supabase + share `VITE_API_URL` & anon key → FE smoke test login + list challenges nyata. Kalau shape tidak cocok → eskalasi Arsitek.
