import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";
import { createApi, FUNGSI } from "./lib/core.mjs";

export const config = { path: "/api/*" };

const JSON_HDR = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const balas = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: JSON_HDR });

const hash = (s) => crypto.createHash("sha256").update(String(s)).digest();
const samaAman = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

function bukaStore() {
  const s = getStore({ name: "asisten-humas", consistency: "strong" });
  return {
    get: (k) => s.get(k, { type: "json" }),
    set: (k, v) => s.setJSON(k, v),
    list: async (prefix) => {
      const r = await s.list({ prefix });
      return r.blobs.map((b) => b.key);
    },
  };
}

export default async (req) => {
  if (req.method !== "POST") return balas({ ok: false, kode: "VALIDASI", error: "Gunakan metode POST." }, 405);

  const nama = new URL(req.url).pathname.replace(/^\/api\//, "").replace(/\/+$/, "");
  const sandi = process.env.APP_PASSWORD || "";
  const kiriman = req.headers.get("x-app-password") || "";
  const cocok = !sandi || samaAman(kiriman, sandi);

  if (nama === "cekSandi") return balas({ ok: true, data: { perluSandi: !!sandi, valid: cocok } });
  if (!cocok) return balas({ ok: false, kode: "TIDAK_AUTENTIK", error: "Kata sandi aplikasi salah atau belum diisi." }, 401);
  if (!FUNGSI.includes(nama)) return balas({ ok: false, kode: "TIDAK_DITEMUKAN", error: `Fungsi tidak ditemukan: ${nama}.` }, 404);

  let args = [];
  try {
    const body = await req.json();
    if (Array.isArray(body?.args)) args = body.args;
  } catch { /* tanpa argumen */ }

  const app = createApi({ store: bukaStore(), env: process.env });
  return balas(await app[nama](...args));
};
