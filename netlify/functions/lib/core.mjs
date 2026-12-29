import { KONFIG_AWAL, INSTRUKSI_TANYA_LAMA, dokumenAwal, modesAwal, kpiAwal } from "./seed.mjs";

export const VERSI = "2.0";
export const KATEGORI = ["Profil", "Strategi", "Brand", "Stakeholder", "SOP", "Krisis", "Etika", "Media", "Lainnya"];
export const MODE_KEYS = ["tanya", "rencana", "konten", "krisis", "evaluasi"];
export const BATAS_TOTAL = 150000;
export const FUNGSI = [
  "infoAplikasi", "getKonfigurasi", "simpanKonfigurasi", "getPengetahuan", "simpanDokumen",
  "hapusDokumen", "getModes", "simpanMode", "getKpi", "simpanKpi", "kirimPesan",
  "pratinjauPrompt", "simpanUmpanBalik", "getLog", "eksporData", "imporData",
];

// Harga USD per 1 juta token. Periksa ulang di https://ai.google.dev/gemini-api/docs/pricing
export const HARGA = {
  "gemini-3.5-flash-lite": { masuk: 0.3, keluar: 2.5, tulis: 0, baca: 0.03 }, // harga cache lite: perkiraan, periksa ulang
  "gemini-3.5-flash": { masuk: 1.5, keluar: 9, tulis: 0, baca: 0.15 },
  "gemini-3-pro": { masuk: 2, keluar: 12, tulis: 0, baca: 0.2 },
  "gemini-3-flash": { masuk: 0.5, keluar: 3, tulis: 0, baca: 0.05 },
  "gemini-2.5-pro": { masuk: 1.25, keluar: 10, tulis: 0, baca: 0.125 },
  "gemini-2.5-flash-lite": { masuk: 0.1, keluar: 0.4, tulis: 0, baca: 0.01 },
  "gemini-2.5-flash": { masuk: 0.3, keluar: 2.5, tulis: 0, baca: 0.03 },
};
export function hargaModel(model) {
  const k = Object.keys(HARGA).sort((a, b) => b.length - a.length).find((x) => String(model).startsWith(x));
  return HARGA[k || "gemini-2.5-flash"];
}

const ATURAN = [
  "Selalu jawab dalam Bahasa Indonesia yang baik dan mengalir, seperti rekan kerja ahli yang antusias membantu. Beri jawaban yang lengkap: jawab intinya, lalu jelaskan alasan, langkah, dan contoh yang relevan. Jangan menjawab hanya satu-dua kalimat untuk pertanyaan yang butuh penjelasan. Sesuaikan panjangnya: sapaan atau pertanyaan sederhana cukup dibalas hangat dan singkat, tanpa pengulangan atau basa-basi. Pakai subjudul, poin, atau tabel bila memudahkan pembaca.",
  "Dasarkan jawaban pada DOKUMEN PENGETAHUAN RS di bawah. Sebutkan judul dokumen yang kamu rujuk, contoh: (Rujukan: Renstra 2025–2029).",
  'Bila informasi tidak ada di dokumen, katakan terus terang "belum ada di dokumen RS" cukup dalam satu kalimat, lalu tetap bantu sepenuhnya dengan penjelasan atau contoh umum yang ditandai [SARAN UMUM]. Jangan berhenti hanya pada "belum ada".',
  "Jangan mengarang angka, nama pejabat, tanggal, atau data RS. Gunakan placeholder seperti [NAMA DIREKTUR] bila belum diketahui.",
  "Jangan meminta, menyimpan, atau menampilkan identitas pasien (nama, NIK, No. RM, diagnosis). Ingatkan pengguna bila mereka menuliskannya.",
  'Patuhi kerahasiaan medis, UU Kesehatan, UU Pelindungan Data Pribadi, dan KODERSI. Jangan membuat klaim promosi berlebihan (mis. "terbaik", "pasti sembuh").',
  'Semua draf untuk publik adalah DRAF yang wajib disetujui atasan/direksi sebelum terbit. Tutup draf publik dengan baris: "Status: DRAF — perlu persetujuan".',
  "Kaitkan rencana dan rekomendasi dengan visi, misi, dan tujuan strategis RS.",
];

const POLA_SAMAR = [
  [/\b\d{16}\b/g, "[NIK DISAMARKAN]"],
  [/(\+62|62|0)8\d{1,3}[-\s]?\d{3,4}[-\s]?\d{3,5}\b/g, "[NO HP DISAMARKAN]"],
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, "[EMAIL DISAMARKAN]"],
  [/\b(no\.?\s*)?(rm|rekam\s*medis)[\s.:#-]*\d{4,}\b/gi, "[NO RM DISAMARKAN]"],
];

export function samarkan(teks) {
  let n = 0;
  let out = String(teks ?? "");
  for (const [re, ganti] of POLA_SAMAR) out = out.replace(re, () => (n++, ganti));
  return { teks: out, jumlah: n };
}

export class Galat extends Error {
  constructor(kode, pesan) { super(pesan); this.kode = kode; }
}
const V = (m) => new Galat("VALIDASI", m);

const fmt = (n) => n.toLocaleString("id-ID");
function teks(v, min, max, nama, { trim = true } = {}) {
  if (typeof v !== "string") throw V(`${nama} harus berupa teks.`);
  const t = trim ? v.trim() : v;
  if (t.length < min || t.length > max) throw V(min === 0 ? `${nama} maksimal ${fmt(max)} karakter.` : `${nama} wajib diisi, ${fmt(min)}–${fmt(max)} karakter.`);
  if (min > 0 && !v.trim()) throw V(`${nama} wajib diisi.`);
  return t;
}
function angka(v, min, max, nama, bulat) {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || (bulat && !Number.isInteger(n)) || n < min || n > max)
    throw V(`${nama} harus ${bulat ? "bilangan bulat" : "angka"} ${fmt(min)}–${fmt(max)}.`);
  return n;
}
function boolean(v, nama) {
  if (v === true || v === "true") return true;
  if (v === false || v === "false") return false;
  throw V(`${nama} harus bernilai true atau false.`);
}

const VALID_KONFIG = {
  nama_rs: (v) => teks(v, 1, 100, "nama_rs"),
  kota: (v) => teks(v, 0, 100, "kota"),
  gaya_bahasa: (v) => teks(v, 0, 500, "gaya_bahasa"),
  model: (v) => {
    const t = teks(v, 1, 100, "model");
    if (!/^gemini-[a-z0-9._-]+$/i.test(t)) throw V("model harus berawalan gemini-, contoh: gemini-2.5-flash.");
    return t;
  },
  effort: (v) => { if (!["low", "medium", "high"].includes(v)) throw V("effort harus low, medium, atau high."); return v; },
  thinking: (v) => boolean(v, "thinking"),
  max_tokens: (v) => angka(v, 1000, 16000, "max_tokens", true),
  batas_harian: (v) => angka(v, 1, 1000, "batas_harian", true),
  kurs_idr: (v) => angka(v, 1000, 100000, "kurs_idr", false),
};

function validasiPatchKonfig(patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) throw V("Pengaturan harus berupa objek.");
  const out = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!VALID_KONFIG[k]) throw V(`Kunci pengaturan tidak dikenal: ${k}.`);
    out[k] = VALID_KONFIG[k](v);
  }
  return out;
}

function validasiDokumen(d) {
  if (!d || typeof d !== "object") throw V("Dokumen tidak valid.");
  if (!KATEGORI.includes(d.kategori)) throw V(`Kategori harus salah satu dari: ${KATEGORI.join(", ")}.`);
  const judul = teks(d.judul, 1, 120, "Judul");
  if (typeof d.isi !== "string" || !d.isi.trim()) throw V("Isi wajib diisi.");
  if (d.isi.length > 20000) throw V("Isi maksimal 20.000 karakter per dokumen.");
  const aktif = d.aktif === undefined ? true : boolean(d.aktif, "aktif");
  return { kategori: d.kategori, judul, isi: d.isi, aktif };
}

function validasiSaran(saran) {
  if (!Array.isArray(saran)) throw V("Contoh pertanyaan harus berupa daftar.");
  if (saran.length > 5) throw V("Contoh pertanyaan maksimal 5 per mode.");
  return saran.map((s, i) => {
    if (typeof s !== "string" || s.trim().length < 1 || s.trim().length > 200) throw V(`Contoh pertanyaan ke-${i + 1} harus 1–200 karakter.`);
    return s.trim();
  });
}
function validasiInstruksi(v) {
  if (typeof v !== "string" || !v.trim()) throw V("Instruksi wajib diisi.");
  if (v.length > 4000) throw V("Instruksi maksimal 4.000 karakter.");
  return v;
}

function validasiKpi(rows) {
  if (!Array.isArray(rows)) throw V("Data KPI harus berupa daftar.");
  if (rows.length > 100) throw V("Data KPI maksimal 100 baris.");
  return rows.map((r, i) => {
    const p = `Baris KPI ke-${i + 1}: `;
    if (!r || typeof r !== "object") throw V(p + "tidak valid.");
    if (typeof r.bulan !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.bulan)) throw V(p + "bulan harus berformat YYYY-MM.");
    const num = (v, n) => {
      const x = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
      if (typeof x !== "number" || !Number.isFinite(x)) throw V(p + `${n} harus berupa angka.`);
      return x;
    };
    const indikator = teks(r.indikator, 1, 120, p + "indikator");
    const satuan = teks(r.satuan ?? "", 0, 30, p + "satuan");
    const sumber = teks(r.sumber ?? "", 0, 120, p + "sumber");
    return { bulan: r.bulan, indikator, target: num(r.target, "target"), realisasi: num(r.realisasi, "realisasi"), satuan, sumber };
  });
}

const tglWita = (d) => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
const acak = () => Math.random().toString(36).slice(2, 8);
const bulat = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

const GALAT_PESAN = {
  400: "Permintaan ditolak Gemini (400). Periksa model dan pengaturan.",
  401: "API key tidak valid (401). Periksa GEMINI_API_KEY di Netlify.",
  403: "Akses ditolak (403). Periksa izin API key di Google AI Studio.",
  404: "Model tidak ditemukan (404). Periksa model di Pengaturan.",
  413: "Permintaan terlalu besar (413). Kurangi pengetahuan aktif atau mulai ulang percakapan.",
  429: "Terlalu banyak permintaan atau kuota habis (429). Tunggu sebentar atau cek kuota di Google AI Studio.",
  503: "Server Gemini sedang sibuk (503). Sudah dicoba ulang otomatis, termasuk dengan model cadangan. Coba lagi 1–2 menit lagi.",
  504: "Gemini terlalu lama menjawab (504). Coba lagi, atau persempit permintaan.",
  529: "Server Gemini sedang sibuk (529). Coba lagi beberapa saat.",
};
const STOP_REFUSAL = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "IMAGE_SAFETY", "RECITATION"]);

// Bila Gemini sibuk: coba lagi dengan jeda yang makin panjang, lalu pindah ke model cadangan.
// Seluruh percobaan harus selesai sebelum batas 60 detik fungsi sinkron Netlify.
export const MODEL_CADANGAN = "gemini-3.5-flash-lite";
const BATAS_WAKTU_MS = 50000;
const BATAS_PERCOBAAN_MS = 32000;
const SISA_MINIMAL_MS = 4000;
const bisaDiulang = (status) => status === 0 || status === 408 || status === 429 || status >= 500;
export function urutanModel(model) {
  const cadangan = model === MODEL_CADANGAN ? KONFIG_AWAL.model : MODEL_CADANGAN;
  return [model, model, cadangan, model, cadangan];
}

function konfigThinking(model, thinking, effort) {
  // Gemini 3.x: pakai thinkingLevel (thinkingBudget sudah usang dan tidak boleh dikirim bersamaan).
  if (/^gemini-3/i.test(model)) {
    if (!thinking) return { thinkingLevel: /lite/i.test(model) ? "minimal" : "low" };
    return { thinkingLevel: /^gemini-3\.[5-9]/i.test(model) ? effort : effort === "low" ? "low" : "high" };
  }
  if (!thinking) return { thinkingBudget: /pro/i.test(model) ? 128 : 0 };
  return { thinkingBudget: { low: 1024, medium: 4096, high: 8192 }[effort] };
}

export function olahJawaban(body) {
  const cand = body?.candidates?.[0];
  const finish = cand?.finishReason;
  const blok = body?.promptFeedback?.blockReason;
  const teksJawab = (cand?.content?.parts || [])
    .filter((p) => typeof p.text === "string" && !p.thought)
    .map((p) => p.text).join("\n").trim();
  let stopReason;
  if (blok || STOP_REFUSAL.has(finish)) stopReason = "refusal";
  else if (finish === "STOP") stopReason = "end_turn";
  else if (finish === "MAX_TOKENS") stopReason = "max_tokens";
  else stopReason = String(finish || "unknown").toLowerCase();

  let jawaban = teksJawab;
  if (stopReason === "refusal")
    jawaban = "⚠️ Permintaan ini ditolak oleh model karena alasan keamanan. Ubah rumusan permintaan, pastikan tidak memuat data pasien atau isi yang melanggar etika.";
  else if (stopReason === "max_tokens" && !teksJawab)
    jawaban = "⚠️ Jawaban terpotong sebelum selesai. Naikkan max_tokens di Pengaturan atau persempit permintaan.";
  else if (stopReason === "max_tokens")
    jawaban = teksJawab + '\n\n_(Jawaban terpotong — minta "lanjutkan" atau naikkan max_tokens.)_';
  else if (!teksJawab)
    jawaban = "⚠️ Model tidak menghasilkan jawaban. Coba ubah rumusan permintaan.";

  const u = body?.usageMetadata || {};
  const cache = u.cachedContentTokenCount || 0;
  const usage = {
    input_tokens: Math.max(0, (u.promptTokenCount || 0) - cache),
    output_tokens: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0),
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: cache,
  };
  return { jawaban, stopReason, usage };
}

export function hitungBiaya(model, usage, kurs) {
  const h = hargaModel(model);
  const usd = bulat(
    (usage.input_tokens * h.masuk + usage.output_tokens * h.keluar +
      usage.cache_creation_input_tokens * h.tulis + usage.cache_read_input_tokens * h.baca) / 1e6, 6);
  return { biayaUsd: usd, biayaIdr: bulat(usd * kurs, 2) };
}

/**
 * store: {get(key), set(key,val), list(prefix)->keys[]}  — env: {GEMINI_API_KEY}
 */
export function createApi({ store, env, fetchFn = (...a) => fetch(...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => new Date(), jam = () => Date.now(), panggil }) {
  // Antrian sederhana agar penulisan data tidak saling menimpa dalam satu instance.
  let rantai = Promise.resolve();
  const kunci = (fn) => { const r = rantai.then(() => fn()); rantai = r.catch(() => {}); return r; };

  async function muat(key, seed) {
    let v = await store.get(key);
    if (v == null) { v = seed(); await store.set(key, v); }
    return v;
  }
  // Migrasi satu kali: situs yang sudah berjalan disetel ke gemini-3.5-flash, dan batas token bawaan lama (4000) dinaikkan.
  // Setelah itu pilihan pengguna tidak disentuh lagi.
  async function getCfg() {
    const cfg = await muat("config", () => ({ ...KONFIG_AWAL }));
    if (!(await store.get("migrasi:v21-config"))) {
      cfg.model = KONFIG_AWAL.model;
      if (cfg.max_tokens === 4000) cfg.max_tokens = KONFIG_AWAL.max_tokens;
      await store.set("config", cfg);
      await store.set("migrasi:v21-config", true);
    }
    return cfg;
  }
  const getDocs = () => muat("pengetahuan", dokumenAwal);
  // Migrasi satu kali: instruksi "Tanya jawab" bawaan lama (maksimal 5 kalimat) diganti; instruksi yang sudah diubah pengguna dibiarkan.
  async function getModesData() {
    const modes = await muat("modes", modesAwal);
    if (!(await store.get("migrasi:v21-modes"))) {
      if (modes.tanya?.instruksi?.trim() === INSTRUKSI_TANYA_LAMA) {
        modes.tanya.instruksi = modesAwal().tanya.instruksi;
        await store.set("modes", modes);
      }
      await store.set("migrasi:v21-modes", true);
    }
    return modes;
  }
  const getKpiData = () => muat("kpi", kpiAwal);

  // Tepat satu permintaan HTTP ke Gemini. Pengulangan dilakukan oleh pemanggilnya.
  async function panggilGemini_(payload, batasMs = BATAS_PERCOBAAN_MS) {
    const { model, ...body } = payload;
    try {
      const r = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(batasMs),
      });
      let b = null;
      try { b = await r.json(); } catch (e) { if (e?.name === "TimeoutError") throw e; }
      return { status: r.status, body: b };
    } catch (e) {
      return { status: e?.name === "TimeoutError" ? 504 : 0, body: null };
    }
  }
  const kirimKeGemini = panggil || panggilGemini_;

  async function kirimDenganCadangan(susunPayload, model) {
    const urutan = urutanModel(model);
    const mulai = jam();
    const sisa = () => BATAS_WAKTU_MS - (jam() - mulai);
    let r, pertama;
    for (let i = 0; i < urutan.length; i++) {
      r = { ...(await kirimKeGemini(susunPayload(urutan[i]), Math.min(BATAS_PERCOBAAN_MS, sisa()))), model: urutan[i] };
      pertama ??= r;
      if (r.status === 200) return r;
      // Galat pada model utama yang tidak bisa diulang (400, 401, 403, 404) langsung dilaporkan.
      if (!bisaDiulang(r.status)) return bisaDiulang(pertama.status) ? pertama : r;
      const berikut = urutan[i + 1];
      if (!berikut) break;
      // Kuota habis (429) atau kehabisan waktu (504): percuma mengulang model yang sama, langsung pindah model.
      if ((r.status === 429 || r.status === 504) && berikut === urutan[i]) i++;
      const jeda = Math.round(1000 * 2 ** Math.min(i, 2) * (0.75 + Math.random() * 0.5));
      if (sisa() - jeda < SISA_MINIMAL_MS) break;
      await sleep(jeda);
    }
    return pertama;
  }

  const totalAktif = (docs) => docs.filter((d) => d.aktif === true).reduce((s, d) => s + d.isi.length, 0);
  const cekBatas = (docs) => {
    const t = totalAktif(docs);
    if (t > BATAS_TOTAL) throw new Galat("BATAS_PENGETAHUAN", `Total pengetahuan aktif ${fmt(t)} karakter, melebihi batas ${fmt(BATAS_TOTAL)}. Nonaktifkan atau ringkas dokumen.`);
  };

  function susunSystemPrompt_(cfg, docs, modeObj) {
    const aktif = docs.filter((d) => d.aktif === true);
    const aturan = ATURAN.map((a, i) => `${i + 1}. ${a}`);
    if (cfg.gaya_bahasa) aturan.push(`9. Gaya bahasa: ${cfg.gaya_bahasa}`);
    const kota = cfg.kota ? ` di ${cfg.kota}` : "";
    const kepala = `Kamu adalah Asisten Humas untuk ${cfg.nama_rs}${kota}. Penggunamu adalah staf humas/PR rumah sakit.\n\nATURAN WAJIB:\n${aturan.join("\n")}\n\n=== DOKUMEN PENGETAHUAN RS ===`;
    const isi = aktif.length
      ? aktif.map((d) => `\n\n## [${d.kategori}] ${d.judul}\n${d.isi}`).join("")
      : "\n(Belum ada dokumen pengetahuan aktif.)";
    return [
      kepala + isi + "\n\n=== AKHIR DOKUMEN ===",
      `MODE KERJA SAAT INI: ${modeObj.label.toUpperCase()}\n${modeObj.instruksi}`,
    ];
  }

  function lampiranKpi_(rows) {
    if (!rows.length) return "\n\n=== DATA KPI ===\n(Belum ada data KPI.)";
    const baris = rows.map((r) => `| ${r.bulan} | ${r.indikator} | ${r.target} | ${r.realisasi} | ${r.satuan} | ${r.sumber} |`);
    return "\n\n=== DATA KPI ===\n| Bulan | Indikator | Target | Realisasi | Satuan | Sumber |\n|---|---|---|---|---|---|\n" + baris.join("\n");
  }

  async function siapkan(mode, pesan, riwayat) {
    const modes = await getModesData();
    if (typeof mode !== "string" || !modes[mode]) throw V("Mode tidak dikenal.");
    if (typeof pesan !== "string" || !pesan.trim()) throw V("Pesan tidak boleh kosong.");
    if (pesan.length > 8000) throw V("Pesan maksimal 8.000 karakter.");
    const sm = samarkan(pesan);
    let disamarkan = sm.jumlah;
    let pesanLog = sm.teks;
    let pesanKirim = sm.teks;
    if (mode === "evaluasi") pesanKirim += lampiranKpi_(await getKpiData());

    let hist = (Array.isArray(riwayat) ? riwayat : [])
      .filter((h) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string" && h.content.trim())
      .slice(-10)
      .map((h) => ({ role: h.role, content: h.content }));
    while (hist.length && hist[0].role !== "user") hist.shift();
    hist = hist.map((h) => {
      const s = samarkan(h.content);
      disamarkan += s.jumlah;
      return { role: h.role, content: s.teks };
    });
    const messages = [...hist, { role: "user", content: pesanKirim }];
    const cfg = await getCfg();
    const docs = await getDocs();
    const [b1, b2] = susunSystemPrompt_(cfg, docs, modes[mode]);
    return { cfg, b1, b2, messages, disamarkan, pesanLog };
  }

  async function kuotaInfo(cfg) {
    const tanggal = tglWita(now());
    const terpakai = Number(await store.get(`kuota:${tanggal.replace(/-/g, "")}`)) || 0;
    return { tanggal, terpakai, batas: cfg.batas_harian };
  }

  const api = {
    async infoAplikasi() {
      const cfg = await getCfg();
      return { versi: VERSI, namaRs: cfg.nama_rs, apiKeyTerpasang: !!env.GEMINI_API_KEY, model: cfg.model, kuota: await kuotaInfo(cfg) };
    },
    async getKonfigurasi() { return { ...(await getCfg()) }; },
    simpanKonfigurasi(patch) {
      return kunci(async () => {
        const p = validasiPatchKonfig(patch);
        const cfg = { ...(await getCfg()), ...p };
        await store.set("config", cfg);
        return cfg;
      });
    },
    async getPengetahuan() { return await getDocs(); },
    simpanDokumen(dok) {
      return kunci(async () => {
        const v = validasiDokumen(dok);
        const docs = [...(await getDocs())];
        const waktu = now().toISOString();
        let hasil;
        if (dok.id) {
          const i = docs.findIndex((d) => d.id === dok.id);
          if (i < 0) throw new Galat("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan.");
          hasil = { id: dok.id, ...v, diperbarui: waktu };
          docs[i] = hasil;
        } else {
          hasil = { id: `k_${Date.now().toString(36)}${acak()}`, ...v, diperbarui: waktu };
          docs.push(hasil);
        }
        cekBatas(docs);
        await store.set("pengetahuan", docs);
        return hasil;
      });
    },
    hapusDokumen(id) {
      return kunci(async () => {
        const docs = await getDocs();
        if (!docs.some((d) => d.id === id)) throw new Galat("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan.");
        await store.set("pengetahuan", docs.filter((d) => d.id !== id));
        return { id };
      });
    },
    async getModes() { return await getModesData(); },
    simpanMode(kunciMode, patch) {
      return kunci(async () => {
        const modes = await getModesData();
        if (!modes[kunciMode]) throw new Galat("TIDAK_DITEMUKAN", "Mode tidak ditemukan.");
        if (!patch || typeof patch !== "object") throw V("Perubahan mode tidak valid.");
        const baru = { ...modes[kunciMode] };
        if (patch.instruksi !== undefined) baru.instruksi = validasiInstruksi(patch.instruksi);
        if (patch.saran !== undefined) baru.saran = validasiSaran(patch.saran);
        await store.set("modes", { ...modes, [kunciMode]: baru });
        return baru;
      });
    },
    async getKpi() { return await getKpiData(); },
    simpanKpi(rows) {
      return kunci(async () => {
        const v = validasiKpi(rows);
        await store.set("kpi", v);
        return v;
      });
    },

    async pratinjauPrompt(mode, pesan, riwayat) {
      const s = await siapkan(mode, pesan, riwayat);
      const panjang = s.b1.length + s.b2.length + s.messages.reduce((n, m) => n + m.content.length, 0);
      return {
        model: s.cfg.model,
        system: [{ type: "text", text: s.b1 }, { type: "text", text: s.b2 }],
        messages: s.messages,
        perkiraanToken: Math.ceil(panjang / 3),
        disamarkan: s.disamarkan,
      };
    },

    async kirimPesan(mode, pesan, riwayat, sesi) {
      const s = await siapkan(mode, pesan, riwayat);
      if (!env.GEMINI_API_KEY) throw new Galat("API_KEY_KOSONG", "GEMINI_API_KEY belum diatur di Environment variables Netlify.");

      await kunci(async () => {
        const kk = `kuota:${tglWita(now()).replace(/-/g, "")}`;
        const n = Number(await store.get(kk)) || 0;
        if (n >= s.cfg.batas_harian) throw new Galat("KUOTA_HABIS", `Kuota harian habis (${n}/${s.cfg.batas_harian}). Coba lagi besok atau naikkan batas_harian di Pengaturan.`);
        await store.set(kk, n + 1);
      });

      const susunPayload = (model) => ({
        model,
        system_instruction: { parts: [{ text: s.b1 }, { text: s.b2 }] },
        contents: s.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: {
          maxOutputTokens: s.cfg.max_tokens,
          thinkingConfig: konfigThinking(model, s.cfg.thinking, s.cfg.effort),
        },
      });

      const r = await kirimDenganCadangan(susunPayload, s.cfg.model);
      if (r.status === 0) throw new Galat("GALAT_JARINGAN", "Tidak dapat terhubung ke Gemini. Periksa koneksi internet.");
      if (r.status !== 200) {
        const dasar = GALAT_PESAN[r.status] || `Galat dari Gemini (${r.status}).`;
        const detail = r.body?.error?.message;
        throw new Galat("GALAT_GEMINI", detail ? `${dasar} Detail: ${detail}` : dasar);
      }

      const { jawaban, stopReason, usage } = olahJawaban(r.body);
      const { biayaUsd, biayaIdr } = hitungBiaya(r.model, usage, s.cfg.kurs_idr);
      const logId = `l_${Date.now().toString(36)}${acak()}`;
      await store.set(`log:${logId}`, {
        id: logId, waktu: now().toISOString(), mode,
        sesi: typeof sesi === "string" && /^[a-z0-9_-]{4,40}$/i.test(sesi) ? sesi : "",
        pesan: s.pesanLog.slice(0, 2000), jawaban: jawaban.slice(0, 12000), model: r.model,
        token_masuk: usage.input_tokens, token_keluar: usage.output_tokens,
        token_tulis_cache: usage.cache_creation_input_tokens, token_baca_cache: usage.cache_read_input_tokens,
        biaya_usd: biayaUsd, stop_reason: stopReason, umpan_balik: "", catatan: "",
      });
      return { jawaban, stopReason, usage, biayaUsd, biayaIdr, disamarkan: s.disamarkan, model: r.model, modelCadangan: r.model !== s.cfg.model, logId, kuota: await kuotaInfo(s.cfg) };
    },

    simpanUmpanBalik(logId, nilai, catatan) {
      return kunci(async () => {
        if (nilai !== "suka" && nilai !== "tidak") throw V('Nilai harus "suka" atau "tidak".');
        const cat = catatan == null ? "" : teks(String(catatan), 0, 500, "Catatan");
        if (typeof logId !== "string" || !/^l_[a-z0-9]+$/i.test(logId)) throw new Galat("TIDAK_DITEMUKAN", "Catatan log tidak ditemukan.");
        const item = await store.get(`log:${logId}`);
        if (!item) throw new Galat("TIDAK_DITEMUKAN", "Catatan log tidak ditemukan.");
        await store.set(`log:${logId}`, { ...item, umpan_balik: nilai, catatan: cat });
        return { logId, nilai };
      });
    },

    async getLog(batas) {
      const b = angka(batas, 1, 500, "batas", true);
      const cfg = await getCfg();
      const keys = await store.list("log:");
      const semua = (await Promise.all(keys.map((k) => store.get(k)))).filter(Boolean);
      semua.sort((a, c) => (a.waktu < c.waktu ? 1 : a.waktu > c.waktu ? -1 : 0));
      const perMode = Object.fromEntries(MODE_KEYS.map((m) => [m, 0]));
      let suka = 0, tidak = 0, usd = 0, masuk = 0, keluar = 0;
      for (const x of semua) {
        if (x.mode in perMode) perMode[x.mode]++;
        if (x.umpan_balik === "suka") suka++;
        if (x.umpan_balik === "tidak") tidak++;
        usd += x.biaya_usd || 0; masuk += x.token_masuk || 0; keluar += x.token_keluar || 0;
      }
      const ringkasan = {
        total: semua.length, perMode, suka, tidak,
        kepuasanPersen: suka + tidak ? Math.round((suka / (suka + tidak)) * 100) : null,
        totalBiayaUsd: bulat(usd, 6), totalBiayaIdr: Math.round(usd * cfg.kurs_idr),
        rataBiayaUsd: semua.length ? bulat(usd / semua.length, 6) : 0,
        totalTokenMasuk: masuk, totalTokenKeluar: keluar,
      };
      return { ringkasan, item: semua.slice(0, b) };
    },

    async eksporData() {
      return { versi: VERSI, diekspor: now().toISOString(), config: await getCfg(), pengetahuan: await getDocs(), modes: await getModesData(), kpi: await getKpiData() };
    },
    imporData(data) {
      return kunci(async () => {
        if (!data || typeof data !== "object" || !data.config || !Array.isArray(data.pengetahuan) || !data.modes || !Array.isArray(data.kpi))
          throw V("Berkas impor tidak lengkap atau bukan hasil ekspor aplikasi ini.");
        const config = { ...(await getCfg()), ...validasiPatchKonfig(data.config) };
        const waktu = now().toISOString();
        const pengetahuan = data.pengetahuan.map((d, i) => {
          const v = validasiDokumen(d);
          const id = typeof d.id === "string" && /^k_[a-z0-9]+$/i.test(d.id) ? d.id : `k_${Date.now().toString(36)}${i}${acak()}`;
          return { id, ...v, diperbarui: typeof d.diperbarui === "string" ? d.diperbarui : waktu };
        });
        if (new Set(pengetahuan.map((d) => d.id)).size !== pengetahuan.length) throw V("Ada id dokumen ganda pada berkas impor.");
        cekBatas(pengetahuan);
        const modesLama = await getModesData();
        const modes = { ...modesLama };
        for (const [k, m] of Object.entries(data.modes)) {
          if (!modesLama[k]) throw V(`Mode tidak dikenal pada berkas impor: ${k}.`);
          modes[k] = { ...modesLama[k], instruksi: validasiInstruksi(m?.instruksi), saran: validasiSaran(m?.saran) };
        }
        const kpi = validasiKpi(data.kpi);
        await store.set("config", config);
        await store.set("pengetahuan", pengetahuan);
        await store.set("modes", modes);
        await store.set("kpi", kpi);
        return { jumlah: { pengetahuan: pengetahuan.length, kpi: kpi.length } };
      });
    },
  };

  const publik = {};
  for (const nama of FUNGSI) {
    publik[nama] = async (...args) => {
      try { return { ok: true, data: await api[nama](...args) }; }
      catch (e) {
        if (e instanceof Galat) return { ok: false, kode: e.kode, error: e.message };
        return { ok: false, kode: "GALAT_SERVER", error: `Galat server: ${e.message}` };
      }
    };
  }
  publik.panggilGemini_ = panggilGemini_;
  publik.susunSystemPrompt_ = susunSystemPrompt_;
  return publik;
}
