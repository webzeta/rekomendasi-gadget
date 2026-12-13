# Rekomendasi Gadget

Web app rekomendasi smartphone berdasarkan budget, kebutuhan, dan merek
favorit — hasilnya 3 pilihan lengkap dengan alasan tiap rekomendasi.

**Live demo:** https://rekomendasi-gadget.vercel.app

## Fitur

- Slider budget dan pilihan kebutuhan (gaming, kamera, baterai, dan lain-lain)
- Filter merek favorit
- 3 rekomendasi smartphone beserta alasan pemilihannya
- Harga ditampilkan sebagai perkiraan, bukan harga live

## Tech Stack

- Next.js (App Router + API Routes)
- React
- DeepSeek AI (opsional, OpenAI-compatible API)

## Cara Kerja

`POST /api/rekomendasi` menerima `{ budget, kebutuhan: [...], merek }`.

- **Mode AI** — jika env `DEEPSEEK_API_KEY` terisi, API memanggil DeepSeek
  (`deepseek-flash`) dan meminta 3 rekomendasi dalam JSON ketat.
  Respons ditandai `sumber: "ai"` (badge "AI DeepSeek").
- **Mode data lokal (gratis)** — jika env kosong atau panggilan AI gagal,
  rekomendasi dibuat rule-based dari dataset lokal di `lib/phones.js`
  (~26 HP). Respons ditandai `sumber: "fallback"` (badge "Mode demo").

## Menjalankan Lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000 — langsung jalan di mode data lokal tanpa
API key apa pun.

## Mengaktifkan DeepSeek (Opsional)

1. Buat API key di https://platform.deepseek.com (menu API Keys).
2. Tambahkan env `DEEPSEEK_API_KEY` di tempat deploy kamu
   (mis. Vercel → Settings → Environment Variables), atau di `.env.local`
   untuk lokal.
3. Redeploy / restart dev server. Badge berubah jadi "AI DeepSeek"
   secara otomatis.

Jangan pernah menaruh API key di kode atau commit ke repo — key hanya
dibaca dari environment variable.
