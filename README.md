# Asisten Humas RS (Netlify + Gemini)
1. Ekstrak zip, unggah ke repositori GitHub, lalu di Netlify: Add new project > Import from Git.
   (Atau: `npm install && npx netlify-cli deploy --prod`. Drag-and-drop folder tidak disarankan.)
2. Project configuration > Environment variables: `GEMINI_API_KEY` dan `APP_PASSWORD`.
3. Deploy ulang, buka URL, masukkan kata sandi.

Perbedaan dari PRD: GAS > Netlify Functions, Sheets > Netlify Blobs, Claude > Gemini, GALAT_CLAUDE > GALAT_AI,
Uji.gs tidak berlaku. Harga token di `HARGA` perlu diperiksa berkala.
Batas waktu panggilan AI 27 detik. Edit data serentak oleh banyak orang: simpanan terakhir yang menang.
