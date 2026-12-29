# Asisten Humas RS v2.0 (Netlify + Gemini)

Port dari PRD "Asisten Humas RS v2.0 GAS". Seluruh perilaku inti PRD dipertahankan: 16 fungsi server, 5 mode, penyamaran data pribadi, system prompt dua blok, kuota harian, log, ekspor/impor, dan enam halaman.

## Perbedaan dari PRD (GAS → Netlify)

| PRD (GAS) | Versi ini |
|---|---|
| Google Apps Script + `google.script.run` | Netlify Function `/api/<namaFungsi>` (`fetch`) |
| Google Sheets (5 sheet) | Netlify Blobs: `config`, `pengetahuan`, `modes`, `kpi`, `log:*`, `kuota:*` |
| Script Properties `ANTHROPIC_API_KEY` | Environment variable `GEMINI_API_KEY` |
| Claude API | Gemini API (`generateContent`) |
| `panggilClaude_` | `panggilGemini_` (satu permintaan HTTP, pengulangan di pemanggil) |
| Execute as / access Only myself | Opsional `APP_PASSWORD` (sangat disarankan, URL Netlify bersifat publik) |
| `Uji.gs` | `npm test` (22 uji, Gemini ditiru, gratis) |

Kontrak hasil `{ok:true,data}` / `{ok:false,kode,error}` tetap. Kode galat Claude diganti `GALAT_GEMINI`; ada tambahan `TIDAK_AUTENTIK` dan `GALAT_SERVER`.

## Tampilan

Bergaya dashboard (sidebar gelap berkelompok, topbar dengan menu, pencarian, status, dan avatar, pita ungu, kartu statistik). Halaman: Dashboard, Asisten, Pengetahuan, Instruksi mode, Data KPI, Evaluasi, Pengaturan. Pencarian di topbar membuka halaman Pengetahuan dengan kata kunci tersebut.

## Fitur tambahan

- **Impor PDF** (halaman Pengetahuan): teks dibaca di browser dengan pdf.js (pdf.js dimuat dari cdnjs hanya saat dipakai; PDF tidak diunggah ke server). Bisa memilih rentang halaman, kategori, dan judul. Teks panjang otomatis dipecah menjadi beberapa dokumen (maks 20.000 karakter per dokumen) dan tetap tunduk pada batas 150.000 karakter. PDF hasil pindai tanpa lapisan teks tidak dapat dibaca (tanpa OCR).
- **Riwayat percakapan** (halaman Evaluasi): daftar percakapan di kiri dan tampilan chat di kanan, lengkap dengan pencarian, Unduh, umpan balik, dan "Lanjutkan di Asisten". Tampilan tabel dan unduhan CSV tetap ada. Percakapan dikelompokkan lewat ID sesi (argumen opsional ke-4 `kirimPesan`).

## Deploy

1. Dapatkan API key di https://aistudio.google.com/apikey
2. Unggah folder ini ke GitHub, lalu di Netlify: **Add new site → Import from Git**. (Atau `npm i -g netlify-cli && netlify deploy --prod`.)
   Build command kosong, publish directory `public` (sudah di `netlify.toml`).
3. **Site configuration → Environment variables**, tambahkan:
   - `GEMINI_API_KEY` = key Anda
   - `APP_PASSWORD` = kata sandi untuk membuka aplikasi
4. Deploy ulang (Deploys → Trigger deploy) agar variabel terbaca. Buka URL situs.

Uji lokal: `npm install && cp .env.example .env && npx netlify dev`.

## Hal yang perlu diperhatikan

- **Model dan harga.** Default `gemini-3.5-flash` ($1,50 masuk / $9 keluar / $0,15 cache per 1 juta token; alternatif lebih murah `gemini-3.5-flash-lite`). Situs lama otomatis disetel ke model ini satu kali; setelah itu pilihan di halaman Pengaturan dipertahankan. Sejak model ini ditandai usang, Google mengalihkan permintaannya ke `gemini-3.6-flash`. Tabel harga ada di `HARGA` pada `netlify/functions/lib/core.mjs`; cocokkan dengan https://ai.google.dev/gemini-api/docs/pricing. Pengaturan thinking dikirim sebagai `thinkingLevel` untuk Gemini 3.x (`thinkingBudget` untuk 2.5). Model sebelum 2.5 dapat menolaknya dengan galat 400.
- **Gemini sibuk.** Galat 429/5xx/jaringan dicoba ulang hingga 5 kali dengan jeda bertahap, bergantian dengan model cadangan `gemini-3.5-flash-lite` (`MODEL_CADANGAN` di `core.mjs`), maksimal sekitar 50 detik.
- **Cache.** Gemini memakai implicit caching otomatis; token cache terbaca dari `cachedContentTokenCount`. Tidak ada biaya "tulis cache" terpisah (nilainya 0).
- **Batas waktu fungsi Netlify.** Fungsi sinkron dibatasi 60 detik. Gunakan effort `low`, thinking nonaktif, dan `max_tokens` secukupnya agar jawaban selesai tepat waktu.
- **Kuota harian** memakai Netlify Blobs tanpa kunci terdistribusi: antrean hanya berlaku dalam satu instance fungsi. Untuk tugas kuliah ini cukup; pada beban tinggi hitungan bisa meleset sedikit.
- **Data.** Disimpan di Netlify Blobs milik situs Anda (bukan spreadsheet). Berbagi antar-anggota tim lewat Ekspor/Impor.
- **Keamanan.** API key hanya ada di sisi server; `infoAplikasi` hanya mengembalikan `apiKeyTerpasang`. Jawaban AI dibersihkan DOMPurify sebelum ditampilkan.
- Contoh dokumen bawaan memuat penanda `[ISI: …]`; ganti dengan data RS mitra sebelum demo.
