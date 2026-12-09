# Asisten Humas RS (Netlify + DeepSeek)

Adaptasi PRD "Asisten Humas RS v2.0 GAS" ke GitHub + Netlify, memakai DeepSeek API.

## Struktur
- `public/index.html` : tampilan (6 halaman)
- `netlify/functions/api.mjs` : 16 fungsi server + penyusun prompt + penyamaran data + kuota
- Data disimpan di **Netlify Blobs** (pengganti Google Sheets, otomatis tersedia)

## Cara deploy
1. Buat repo GitHub, lalu push seluruh isi folder ini.
2. Netlify → **Add new site → Import from Git** → pilih repo. Pengaturan build sudah ada di `netlify.toml`.
3. **Site configuration → Environment variables**, tambahkan:
   - `DEEPSEEK_API_KEY` = key DeepSeek (tinggal tempel)
   - `APP_PASSWORD` = kata sandi akses (sangat disarankan, agar kredit tidak dipakai orang lain)
4. **Deploys → Trigger deploy** (wajib setelah menambah variabel).
5. Buka URL situs, masukkan kata sandi, lalu isi Pengetahuan.

## Uji lokal
```
npm install
cp .env.example .env
npx netlify dev
```

## Catatan
- Harga di `HARGA` (api.mjs) per Des 2026 perlu dicek di platform.deepseek.com/pricing.
- Fungsi Netlify punya batas waktu eksekusi (default ±10–26 dtk). Pakai `deepseek-chat` dan max_tokens secukupnya; `deepseek-reasoner` bisa lebih lambat.
- Kuota harian memakai baca-tambah-tulis tanpa kunci; cukup untuk kelas, bukan untuk trafik tinggi.
