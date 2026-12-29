// Uji kesesuaian (setara Uji.gs). Tanpa API key, tanpa biaya: Gemini ditiru, penyimpanan di memori.
import assert from "node:assert/strict";
import { INSTRUKSI_TANYA_LAMA, modesAwal } from "../netlify/functions/lib/seed.mjs";
import { createApi, FUNGSI, samarkan, olahJawaban, hitungBiaya } from "../netlify/functions/lib/core.mjs";

function memStore() {
  const m = new Map();
  return {
    get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null),
    set: async (k, v) => { m.set(k, structuredClone(v)); },
    list: async (p) => [...m.keys()].filter((k) => k.startsWith(p)),
  };
}
const balasanOk = (teks = "Halo (Rujukan: Profil singkat RS)", extra = {}) => ({
  status: 200,
  body: { candidates: [{ content: { parts: [{ text: teks }] }, finishReason: "STOP", ...extra }],
    usageMetadata: { promptTokenCount: 1200, cachedContentTokenCount: 200, candidatesTokenCount: 300, thoughtsTokenCount: 0 } },
});

function baru({ key = "KEY", antrean = [] } = {}) {
  const panggilan = [];
  const panggil = async (p) => { panggilan.push(p); return antrean.length ? antrean.shift() : balasanOk(); };
  const store = memStore();
  const app = createApi({ store, env: { GEMINI_API_KEY: key }, sleep: async () => {}, panggil });
  return { app, panggilan, store };
}

const daftar = [];
const uji = (nama, fn) => daftar.push([nama, fn]);

uji("U-01 Data awal dan struktur", async () => {
  const { app } = baru();
  const modes = (await app.getModes()).data;
  assert.deepEqual(Object.keys(modes), ["tanya", "rencana", "konten", "krisis", "evaluasi"]);
  assert.equal((await app.getPengetahuan()).data.length, 9);
  assert.equal(Object.keys((await app.getKonfigurasi()).data).length, 9);
  assert.ok((await app.getKpi()).data.length > 0);
});
uji("U-02 infoAplikasi", async () => {
  const { app } = baru();
  const r = (await app.infoAplikasi()).data;
  assert.equal(r.versi, "2.0"); assert.equal(r.apiKeyTerpasang, true);
  assert.ok(!JSON.stringify(r).includes("KEY"));
  assert.equal((await baru({ key: "" }).app.infoAplikasi()).data.apiKeyTerpasang, false);
});
uji("U-03 Konfigurasi", async () => {
  const { app } = baru();
  for (const p of [{ nama_rs: "" }, { model: "gpt-4" }, { effort: "x" }, { max_tokens: 10 }, { batas_harian: 0 }, { kurs_idr: 5 }, { thinking: "mungkin" }, { aneh: 1 }])
    assert.equal((await app.simpanKonfigurasi(p)).kode, "VALIDASI", JSON.stringify(p));
  const r = await app.simpanKonfigurasi({ nama_rs: "RS Baru", max_tokens: "2000", thinking: true, model: "gemini-2.5-pro" });
  assert.ok(r.ok); assert.equal((await app.getKonfigurasi()).data.max_tokens, 2000);
  assert.equal((await app.getKonfigurasi()).data.thinking, true);
});
uji("U-03b Migrasi model lama ke gemini-3.5-flash", async () => {
  const { app, store } = baru();
  await store.set("config", { nama_rs: "RS Lama", kota: "", gaya_bahasa: "", model: "gemini-2.5-flash", effort: "low", thinking: false, max_tokens: 4000, batas_harian: 100, kurs_idr: 16500 });
  assert.equal((await app.infoAplikasi()).data.model, "gemini-3.5-flash");
  await app.simpanKonfigurasi({ model: "gemini-2.5-flash" });
  assert.equal((await app.getKonfigurasi()).data.model, "gemini-2.5-flash");
  assert.equal((await app.getKonfigurasi()).data.max_tokens, 8000);
});
uji("U-03c Migrasi instruksi Tanya jawab", async () => {
  for (const [isi, diganti] of [[INSTRUKSI_TANYA_LAMA, true], ["Instruksi buatan sendiri", false]]) {
    const { app, store } = baru();
    const m = modesAwal(); m.tanya.instruksi = isi; await store.set("modes", m);
    const hasil = (await app.getModes()).data.tanya.instruksi;
    assert.equal(hasil, diganti ? modesAwal().tanya.instruksi : isi);
  }
});
uji("U-04 Pengetahuan CRUD", async () => {
  const { app } = baru();
  const t = (await app.simpanDokumen({ kategori: "Media", judul: "Uji", isi: "isi", aktif: true })).data;
  assert.ok(t.id.startsWith("k_"));
  assert.equal((await app.simpanDokumen({ ...t, judul: "Uji2" })).data.judul, "Uji2");
  assert.ok((await app.hapusDokumen(t.id)).ok);
  assert.equal((await app.hapusDokumen(t.id)).kode, "TIDAK_DITEMUKAN");
  assert.equal((await app.simpanDokumen({ id: "k_tidakada", kategori: "Media", judul: "x", isi: "x" })).kode, "TIDAK_DITEMUKAN");
  assert.equal((await app.simpanDokumen({ kategori: "Aneh", judul: "x", isi: "x" })).kode, "VALIDASI");
});
uji("U-05 Batas pengetahuan", async () => {
  const { app } = baru();
  assert.equal((await app.simpanDokumen({ kategori: "Media", judul: "Besar", isi: "a".repeat(20001) })).kode, "VALIDASI");
  for (let i = 0; i < 7; i++) assert.ok((await app.simpanDokumen({ kategori: "Media", judul: "B" + i, isi: "a".repeat(20000) })).ok);
  assert.equal((await app.simpanDokumen({ kategori: "Media", judul: "Lebih", isi: "a".repeat(20000) })).kode, "BATAS_PENGETAHUAN");
});
uji("U-06 Instruksi mode", async () => {
  const { app } = baru();
  assert.equal((await app.simpanMode("tanya", { saran: ["1", "2", "3", "4", "5", "6"] })).kode, "VALIDASI");
  assert.equal((await app.simpanMode("xx", { instruksi: "a" })).kode, "TIDAK_DITEMUKAN");
  const r = (await app.simpanMode("tanya", { instruksi: "Baru", saran: ["a"] })).data;
  assert.equal(r.instruksi, "Baru"); assert.equal(r.label, "Tanya jawab");
});
uji("U-07 Data KPI", async () => {
  const { app } = baru();
  assert.equal((await app.simpanKpi([{ bulan: "2026-13", indikator: "x", target: 1, realisasi: 1 }])).kode, "VALIDASI");
  assert.equal((await app.simpanKpi([{ bulan: "2026-11", indikator: "x", target: "abc", realisasi: 1 }])).kode, "VALIDASI");
  const r = (await app.simpanKpi([{ bulan: "2026-11", indikator: "A", target: 10, realisasi: 7, satuan: "%", sumber: "S" }])).data;
  assert.deepEqual(r[0], { bulan: "2026-11", indikator: "A", target: 10, realisasi: 7, satuan: "%", sumber: "S" });
});
uji("U-08 Pratinjau prompt", async () => {
  const { app, panggilan } = baru();
  await app.simpanKonfigurasi({ nama_rs: "RS Uji", kota: "Banjarbaru", gaya_bahasa: "Santai" });
  const d = (await app.getPengetahuan()).data[0];
  await app.simpanDokumen({ ...d, aktif: false });
  const r = (await app.pratinjauPrompt("tanya", "Halo")).data;
  const b1 = r.system[0].text;
  assert.ok(b1.startsWith("Kamu adalah Asisten Humas untuk RS Uji di Banjarbaru. Penggunamu adalah staf humas/PR rumah sakit.\n\nATURAN WAJIB:\n1. Selalu jawab"));
  assert.ok(b1.includes("\n9. Gaya bahasa: Santai\n\n=== DOKUMEN PENGETAHUAN RS ===\n\n## ["));
  assert.ok(b1.endsWith("\n\n=== AKHIR DOKUMEN ==="));
  assert.ok(!b1.includes(`] ${d.judul}\n`));
  assert.equal(r.system[1].text.split("\n")[0], "MODE KERJA SAAT INI: TANYA JAWAB");
  assert.equal(panggilan.length, 0);
  assert.equal((await app.infoAplikasi()).data.kuota.terpakai, 0);
  await app.simpanKonfigurasi({ kota: "", gaya_bahasa: "" });
  const b1b = (await app.pratinjauPrompt("tanya", "Halo")).data.system[0].text;
  assert.ok(b1b.includes("untuk RS Uji. Penggunamu") && !b1b.includes("9. Gaya"));
});
uji("U-09 Isi payload", async () => {
  const { app, panggilan } = baru();
  await app.simpanKonfigurasi({ max_tokens: 3000, thinking: false });
  const riw = [{ role: "assistant", content: "x" }];
  for (let i = 0; i < 8; i++) riw.push({ role: "user", content: "u" + i }, { role: "assistant", content: "a" + i });
  assert.ok((await app.kirimPesan("tanya", "Pertanyaan", riw)).ok);
  const p = panggilan[0];
  assert.equal(p.model, "gemini-3.5-flash");
  assert.equal(p.generationConfig.maxOutputTokens, 3000);
  assert.deepEqual(p.generationConfig.thinkingConfig, { thinkingLevel: "low" });
  assert.ok(!("temperature" in p) && !("temperature" in p.generationConfig));
  assert.equal(p.system_instruction.parts.length, 2);
  assert.ok(p.contents.length <= 11 && p.contents[0].role === "user" && p.contents.at(-1).role === "user");
  await app.simpanKonfigurasi({ thinking: true, effort: "medium" });
  await app.kirimPesan("tanya", "Lagi", []);
  assert.deepEqual(panggilan[1].generationConfig.thinkingConfig, { thinkingLevel: "medium" });
  await app.simpanKonfigurasi({ model: "gemini-2.5-flash" });
  await app.kirimPesan("tanya", "Model lama", []);
  assert.deepEqual(panggilan[2].generationConfig.thinkingConfig, { thinkingBudget: 4096 });
  await app.simpanKonfigurasi({ model: "gemini-3.5-flash-lite", thinking: false });
  await app.kirimPesan("tanya", "Lite", []);
  assert.deepEqual(panggilan[3].generationConfig.thinkingConfig, { thinkingLevel: "minimal" });
});
uji("U-10 Penyamaran", async () => {
  const { app, panggilan } = baru();
  const asli = "NIK 6372011234567890, HP 0812-3456-7890, email budi@contoh.id, No. RM 123456";
  const r = (await app.kirimPesan("tanya", asli, [])).data;
  assert.equal(r.disamarkan, 4);
  const kirim = panggilan[0].contents.at(-1).parts[0].text;
  for (const s of ["6372011234567890", "0812-3456-7890", "budi@contoh.id", "123456"]) assert.ok(!kirim.includes(s));
  const log = (await app.getLog(5)).data.item[0];
  assert.ok(log.pesan.includes("[NIK DISAMARKAN]") && !log.pesan.includes("6372011234567890"));
  assert.equal(samarkan("+6281234567890 rekam medis: 99887").jumlah, 2);
});
uji("U-11 Mode evaluasi", async () => {
  const { app, panggilan, store } = baru();
  await app.kirimPesan("evaluasi", "Analisis", []);
  assert.ok(panggilan[0].contents.at(-1).parts[0].text.includes("=== DATA KPI ===\n| Bulan |"));
  const log = (await app.getLog(5)).data.item[0];
  assert.equal(log.pesan, "Analisis");
});
uji("U-12 Jawaban dan biaya", async () => {
  const { app } = baru({ antrean: [{ status: 200, body: { candidates: [{ content: { parts: [{ text: "A" }, { text: "B" }, { thought: true, text: "rahasia" }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 1000, cachedContentTokenCount: 400, candidatesTokenCount: 400, thoughtsTokenCount: 100 } } }] });
  const r = (await app.kirimPesan("tanya", "x", [])).data;
  assert.equal(r.jawaban, "A\nB");
  assert.deepEqual(r.usage, { input_tokens: 600, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 400 });
  assert.equal(r.biayaUsd, 0.00546); // (600*1.5 + 500*9 + 400*0.15)/1e6
  assert.equal(r.biayaIdr, 90.09);
  assert.equal((await app.getLog(5)).data.ringkasan.total, 1);
  assert.equal(hitungBiaya("gemini-2.5-pro", { input_tokens: 1e6, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, 16500).biayaUsd, 1.25);
});
uji("U-13 Stop reason", async () => {
  assert.ok(olahJawaban({ candidates: [{ finishReason: "SAFETY" }] }).jawaban.startsWith("⚠️ Permintaan ini ditolak"));
  assert.ok(olahJawaban({ promptFeedback: { blockReason: "OTHER" } }).jawaban.startsWith("⚠️ Permintaan ini ditolak"));
  assert.ok(olahJawaban({ candidates: [{ finishReason: "MAX_TOKENS" }] }).jawaban.startsWith("⚠️ Jawaban terpotong"));
  const t = olahJawaban({ candidates: [{ content: { parts: [{ text: "Isi" }] }, finishReason: "MAX_TOKENS" }] }).jawaban;
  assert.ok(t.startsWith("Isi\n\n_(Jawaban terpotong"));
});
uji("U-14 Galat Gemini dan pengulangan", async () => {
  let t = baru({ antrean: [{ status: 401, body: { error: { message: "bad" } } }] });
  let r = await t.app.kirimPesan("tanya", "x", []);
  assert.equal(r.kode, "GALAT_GEMINI"); assert.ok(r.error.startsWith("API key tidak valid (401)") && r.error.includes("Detail: bad"));
  assert.equal(t.panggilan.length, 1);
  t = baru({ antrean: [{ status: 503, body: null }, balasanOk()] });
  assert.ok((await t.app.kirimPesan("tanya", "x", [])).ok); assert.equal(t.panggilan.length, 2);
  const gagal = (status, n) => Array.from({ length: n }, () => ({ status, body: null }));
  // Model utama sibuk dua kali: pindah ke model cadangan.
  t = baru({ antrean: gagal(503, 2) });
  r = await t.app.kirimPesan("tanya", "x", []);
  assert.ok(r.ok); assert.equal(r.data.model, "gemini-3.5-flash-lite"); assert.equal(r.data.modelCadangan, true);
  assert.deepEqual(t.panggilan.map((p) => p.model), ["gemini-3.5-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"]);
  assert.deepEqual(t.panggilan[2].generationConfig.thinkingConfig, { thinkingLevel: "minimal" });
  // Kuota model habis: langsung pindah model.
  t = baru({ antrean: gagal(429, 1) });
  assert.ok((await t.app.kirimPesan("tanya", "x", [])).ok);
  assert.deepEqual(t.panggilan.map((p) => p.model), ["gemini-3.5-flash", "gemini-3.5-flash-lite"]);
  t = baru({ antrean: gagal(503, 5) });
  r = await t.app.kirimPesan("tanya", "x", []);
  assert.equal(r.kode, "GALAT_GEMINI"); assert.ok(r.error.includes("503")); assert.equal(t.panggilan.length, 5);
  t = baru({ antrean: gagal(0, 5) });
  assert.equal((await t.app.kirimPesan("tanya", "x", [])).kode, "GALAT_JARINGAN");
  assert.equal((await baru({ key: "" }).app.kirimPesan("tanya", "x", [])).kode, "API_KEY_KOSONG");
});
uji("U-14b Percobaan ulang berhenti sebelum batas 60 detik", async () => {
  let t = 0; const batas = [];
  const app = createApi({ store: memStore(), env: { GEMINI_API_KEY: "K" }, jam: () => t, sleep: async (ms) => { t += ms; },
    panggil: async (p, ms) => { batas.push(ms); t += ms; return { status: 504, body: null }; } });
  const r = await app.kirimPesan("tanya", "x", []);
  assert.equal(r.kode, "GALAT_GEMINI"); assert.ok(t <= 50000, String(t)); assert.equal(batas.length, 2);
});
uji("U-15 Kuota harian", async () => {
  const { app, panggilan } = baru();
  await app.simpanKonfigurasi({ batas_harian: 2 });
  await app.kirimPesan("tanya", "1", []); await app.kirimPesan("tanya", "2", []);
  assert.equal((await app.kirimPesan("tanya", "3", [])).kode, "KUOTA_HABIS");
  assert.equal(panggilan.length, 2);
  assert.equal((await app.infoAplikasi()).data.kuota.terpakai, 2);
});
uji("U-16 Umpan balik dan log", async () => {
  const { app } = baru();
  const a = (await app.kirimPesan("tanya", "1", [], "s_abc123")).data;
  await new Promise((r) => setTimeout(r, 5));
  const b = (await app.kirimPesan("krisis", "2", [])).data;
  assert.ok((await app.simpanUmpanBalik(a.logId, "suka", "bagus")).ok);
  assert.ok((await app.simpanUmpanBalik(b.logId, "tidak", "")).ok);
  assert.equal((await app.simpanUmpanBalik("l_nggak", "suka", "")).kode, "TIDAK_DITEMUKAN");
  assert.equal((await app.simpanUmpanBalik(a.logId, "mungkin", "")).kode, "VALIDASI");
  const r = (await app.getLog(1)).data;
  assert.equal(r.item.length, 1); assert.equal(r.item[0].id, b.logId);
  assert.equal(r.ringkasan.total, 2); assert.equal(r.ringkasan.perMode.konten, 0); assert.equal(r.ringkasan.perMode.krisis, 1);
  assert.equal(r.ringkasan.kepuasanPersen, 50);
  assert.equal(r.ringkasan.total, 2);
  assert.equal((await app.getLog(5)).data.item.find((x) => x.id === a.logId).sesi, "s_abc123");
  assert.equal((await app.getLog(0)).kode, "VALIDASI");
  assert.equal((await baru().app.getLog(5)).data.ringkasan.kepuasanPersen, null);
});
uji("U-17 Ekspor dan impor", async () => {
  const { app } = baru();
  await app.kirimPesan("tanya", "x", []);
  const e = (await app.eksporData()).data;
  assert.ok(!("log" in e) && !JSON.stringify(e).includes("KEY"));
  const bad = structuredClone(e); bad.kpi[0].bulan = "salah";
  assert.equal((await app.imporData(bad)).kode, "VALIDASI");
  const bad2 = structuredClone(e); bad2.modes.tanya.label = "Diubah"; bad2.modes.tanya.saran = ["1", "2", "3", "4", "5", "6"];
  assert.equal((await app.imporData(bad2)).kode, "VALIDASI");
  assert.deepEqual((await app.eksporData()).data.pengetahuan, e.pengetahuan);
  const ok = structuredClone(e); ok.pengetahuan = ok.pengetahuan.slice(0, 3); ok.modes.tanya.label = "Diubah"; ok.modes.tanya.instruksi = "Baru";
  assert.deepEqual((await app.imporData(ok)).data.jumlah, { pengetahuan: 3, kpi: e.kpi.length });
  const m = (await app.getModes()).data.tanya;
  assert.equal(m.instruksi, "Baru"); assert.equal(m.label, "Tanya jawab");
});
uji("U-18 Validasi kirimPesan", async () => {
  const { app, panggilan } = baru();
  for (const [m, p] of [["tanya", ""], ["tanya", "   "], ["salah", "x"], ["tanya", "a".repeat(8001)]])
    assert.equal((await app.kirimPesan(m, p, [])).kode, "VALIDASI");
  assert.equal(panggilan.length, 0);
});
uji("U-19 Nama fungsi", async () => {
  const { app } = baru();
  assert.equal(FUNGSI.length, 16);
  for (const f of FUNGSI) { assert.equal(typeof app[f], "function", f); assert.ok(!f.endsWith("_")); }
  assert.equal(typeof app.panggilGemini_, "function");
});

let lulus = 0;
console.log("Uji kesesuaian Asisten Humas RS v2.0 (Netlify + Gemini)");
for (const [nama, fn] of daftar) {
  try { await fn(); lulus++; console.log("OK    " + nama); }
  catch (e) { console.log("GAGAL " + nama + "\n      " + String(e.message).split("\n").slice(0, 6).join("\n      ")); }
}
console.log(lulus === daftar.length ? `LULUS ${lulus}/${daftar.length}` : `BELUM LULUS: ${lulus}/${daftar.length}`);
process.exit(lulus === daftar.length ? 0 : 1);
