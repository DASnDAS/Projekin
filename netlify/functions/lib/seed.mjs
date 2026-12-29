// Data awal (setara setup() pada versi GAS). Dibuat otomatis saat aplikasi pertama kali dibuka.
const iso = () => new Date().toISOString();

export const KONFIG_AWAL = {
  nama_rs: "RS Mitra Contoh",
  kota: "Banjarbaru",
  gaya_bahasa: "Hangat, sopan, profesional, dan mudah dipahami masyarakat awam.",
  model: "gemini-3.5-flash",
  effort: "low",
  thinking: false,
  max_tokens: 8000,
  batas_harian: 100,
  kurs_idr: 16500,
};

// Instruksi bawaan versi lama; dipakai untuk mengenali data lama yang perlu diperbarui.
export const INSTRUKSI_TANYA_LAMA =
`Jawab pertanyaan staf humas secara ringkas dan langsung berdasarkan dokumen pengetahuan RS.
Awali dengan jawaban inti (maksimal 5 kalimat atau poin), lalu sebutkan dokumen rujukan.
Bila diminta draf untuk publik, ikuti aturan status draf.`;

const dok = (n, kategori, judul, isi) => ({
  id: `k_seed${n}`, kategori, judul, isi, aktif: true, diperbarui: iso(),
});

export const dokumenAwal = () => [
  dok(1, "Profil", "Profil singkat RS",
`- Nama RS: [ISI: nama resmi RS]
- Kelas: RS tipe [BELUM ADA], milik [BELUM ADA]
- Layanan unggulan: [ISI: contoh hemodialisis, IGD 24 jam]
- Jam poliklinik: [ISI: hari dan jam]
- Kanal resmi: Instagram @[akun], WA pengaduan [nomor resmi RS]
- Akreditasi: [BELUM ADA]`),
  dok(2, "Strategi", "Visi, misi, dan nilai RS",
`- Visi: [ISI: salin dari dokumen resmi RS]
- Misi: [ISI: poin-poin misi]
- Nilai: [ISI: nilai budaya kerja RS]`),
  dok(3, "Strategi", "Renstra dan target tahun berjalan",
`- Periode renstra: [ISI]
- Tujuan strategis: [ISI]
- Target tahun berjalan: [ISI: angka target pelayanan dan humas]`),
  dok(4, "Stakeholder", "Peta stakeholder",
`- Internal: direksi, dokter, perawat, unit layanan. [ISI]
- Eksternal: pasien dan keluarga, BPJS, Dinas Kesehatan, media lokal, komunitas. [ISI]
- Kepentingan dan kanal komunikasi tiap kelompok: [ISI]`),
  dok(5, "Brand", "Brand and message guideline",
`- Kepribadian brand: [ISI]
- Pesan kunci: [ISI]
- Warna dan logo: [ISI]
- Hal yang dihindari: klaim "terbaik", janji kesembuhan, perbandingan dengan RS lain.`),
  dok(6, "SOP", "SOP penanganan keluhan",
`- Kanal pengaduan resmi: [ISI]
- Batas waktu respons: [ISI: jam/hari]
- Alur: terima, catat, verifikasi, tindak lanjut, tutup, laporkan. [ISI: sesuaikan SOP RS]
- Penanggung jawab: [NAMA/JABATAN]`),
  dok(7, "Media", "Media kit dan FAQ",
`- Juru bicara resmi: [NAMA JURU BICARA]
- Kontak humas: [ISI: kanal resmi, bukan nomor pribadi]
- FAQ: [ISI: pertanyaan yang sering diajukan media dan masyarakat]`),
  dok(8, "Krisis", "Crisis communication plan",
`- Level krisis: rendah, sedang, tinggi. [ISI: kriteria]
- Tim krisis dan juru bicara: [ISI]
- Waktu rilis holding statement: [ISI: contoh maksimal 2 jam]
- Persetujuan pernyataan: [ISI: pejabat yang menyetujui]`),
  dok(9, "Etika", "Checklist etika dan kepatuhan",
`- Tidak membuka identitas atau kondisi pasien tanpa persetujuan tertulis.
- Tidak ada klaim "terbaik", "paling", atau janji hasil pengobatan.
- Konten promosi mengikuti KODERSI dan peraturan yang berlaku.
- Semua materi publik disetujui pejabat RS sebelum terbit.`),
];

export const modesAwal = () => ({
  tanya: {
    mode: "tanya", label: "Tanya jawab", ikon: "💬",
    instruksi:
`Jawab pertanyaan staf humas dengan lengkap dan jelas, seperti asisten AI yang berpengetahuan dan enak diajak berdiskusi.
Awali dengan jawaban inti, lalu uraikan penjelasan, alasan, langkah praktis, dan contoh yang sesuai dengan konteks RS. Sebutkan dokumen rujukan bila dipakai.
Untuk sapaan atau obrolan ringan, balas dengan hangat dan natural. Tutup dengan tawaran lanjutan yang spesifik hanya bila berguna.
Bila diminta draf untuk publik, ikuti aturan status draf.`,
    saran: [
      "Apa kanal resmi pengaduan RS kita dan berapa batas waktu responsnya?",
      "Ringkas visi, misi, dan nilai RS dalam 5 poin.",
      "Siapa saja stakeholder utama RS dan kanal komunikasinya?",
      "Hal apa saja yang tidak boleh ditulis dalam konten promosi RS?",
    ],
  },
  rencana: {
    mode: "rencana", label: "Susun PR plan", ikon: "🗂️",
    instruksi:
`Susun rencana program PR dengan kerangka RACE (Research, Action, Communication, Evaluation).
Tujuan harus SMART. Sajikan dalam tabel: tujuan, target terukur, audiens, pesan kunci, kanal, jadwal, penanggung jawab, indikator KPI.
Kaitkan setiap tujuan dengan visi, misi, dan tujuan strategis RS. Anggaran yang belum diketahui ditulis [BELUM ADA].`,
    saran: [
      "Susun PR plan 3 bulan untuk memperkenalkan layanan hemodialisis.",
      "Buat rencana program PR untuk meningkatkan kepuasan pasien rawat jalan.",
      "Rancang program edukasi kesehatan bersama komunitas lokal selama satu semester.",
    ],
  },
  konten: {
    mode: "konten", label: "Produksi konten", ikon: "✍️",
    instruksi:
`Buat konten humas sesuai permintaan: press release (5W1H, piramida terbalik), caption media sosial (maksimal 120 kata beserta tagar), naskah video pendek, atau kalender konten.
Ikuti brand and message guideline RS. Hindari klaim berlebihan dan jangan menyebut identitas pasien.
Tutup setiap draf publik dengan status draf.`,
    saran: [
      "Buat caption Instagram tentang jam pelayanan poliklinik.",
      "Tulis press release peresmian layanan baru [NAMA LAYANAN].",
      "Buat kalender konten satu minggu untuk Hari Kesehatan Nasional.",
      "Susun naskah video 45 detik tentang cuci tangan yang benar.",
    ],
  },
  krisis: {
    mode: "krisis", label: "Krisis & isu", ikon: "🚨",
    instruksi:
`Tangani isu atau krisis dengan urutan: (1) penilaian: level krisis, dampak, stakeholder terdampak; (2) holding statement maksimal 5 kalimat yang empatik, berbasis fakta terverifikasi, tidak menyalahkan, tanpa identitas pasien; (3) antisipasi pertanyaan media beserta jawaban singkat; (4) tindakan 24 jam pertama dan juru bicara.
Rujuk crisis communication plan RS. Bila fakta belum jelas, tulis [PERLU VERIFIKASI].`,
    saran: [
      "Ada unggahan viral yang mengeluhkan lamanya antrean IGD. Apa langkah kita?",
      "Buat holding statement untuk keluhan pelayanan yang sedang ramai di media sosial.",
      "Wartawan menelepon menanyakan kabar dugaan malapraktik. Bagaimana menjawabnya?",
    ],
  },
  evaluasi: {
    mode: "evaluasi", label: "Evaluasi KPI", ikon: "📊",
    instruksi:
`Analisis tabel KPI yang dilampirkan di akhir pesan. Hitung capaian (realisasi ÷ target × 100%) dan kelompokkan: tercapai (100% atau lebih), mendekati (80–99%), perlu perhatian (di bawah 80%).
Sajikan dalam tabel, beri 2–3 kemungkinan penyebab yang ditandai sebagai hipotesis, lalu 3 rekomendasi prioritas beserta penanggung jawab.
Jangan menebak data yang tidak ada pada tabel.`,
    saran: [
      "Analisis capaian KPI humas bulan terakhir.",
      "Indikator mana yang paling perlu perhatian dan apa rekomendasinya?",
      "Buat ringkasan capaian KPI untuk rapat direksi.",
    ],
  },
});

export const kpiAwal = () => [
  { bulan: "2026-10", indikator: "Pengikut baru Instagram", target: 500, realisasi: 430, satuan: "akun", sumber: "Contoh" },
  { bulan: "2026-10", indikator: "Skor kepuasan pasien", target: 85, realisasi: 88, satuan: "poin", sumber: "Contoh" },
  { bulan: "2026-10", indikator: "Keluhan ditanggapi dalam 24 jam", target: 90, realisasi: 72, satuan: "%", sumber: "Contoh" },
  { bulan: "2026-11", indikator: "Publikasi media positif", target: 8, realisasi: 9, satuan: "berita", sumber: "Contoh" },
];
